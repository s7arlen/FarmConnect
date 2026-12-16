import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth";
import { getVerifiedSession, revokeSessionToken } from "@/lib/session-server";
import {
  deleteFromCloudinary,
  extractCloudinaryPublicId,
} from "@/lib/cloudinary.server";
import { logSecurityEvent } from "@/lib/security-log";
import { getClientIp } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  try {
    const session = await getVerifiedSession(request);
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    try {
      const { db } = await import("@/db");
      const { users, farmers } = await import("@/db/schema");
      const { eq } = await import("drizzle-orm");

      const [user] = await db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          phone: users.phone,
          role: users.role,
          status: users.status,
          avatar: users.avatar,
          defaultAddress: users.defaultAddress,
          preferences: users.preferences,
          emailVerified: users.emailVerified,
          createdAt: users.createdAt,
        })
        .from(users)
        .where(eq(users.id, session.userId));

      if (!user) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }

      let farmerId: string | undefined;
      if (user.role === "FARMER") {
        const [farmer] = await db
          .select({ id: farmers.id })
          .from(farmers)
          .where(eq(farmers.userId, user.id));
        farmerId = farmer?.id;
      }

      return NextResponse.json({
        user: {
          ...user,
          farmerId,
        },
      });
    } catch {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json({ error: "Failed to fetch profile" }, { status: 503 });
      }
      return NextResponse.json({
        user: {
          id: session.userId,
          name: session.name,
          email: session.email,
          role: session.role,
          farmerId: session.farmerId,
        },
      });
    }
  } catch {
    return NextResponse.json({ error: "Failed to fetch profile" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getVerifiedSession(request);
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const body = await request.json();
    const { z } = await import("zod");
    const schema = z.object({
      name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
      phone: z
        .string()
        .trim()
        .max(20)
        .optional()
        .or(z.literal("")),
      defaultAddress: z.string().trim().max(500).optional().or(z.literal("")),
      preferences: z.record(z.string(), z.unknown()).optional(),
    });

    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid profile data" },
        { status: 400 }
      );
    }

    try {
      const { db } = await import("@/db");
      const { users } = await import("@/db/schema");
      const { eq } = await import("drizzle-orm");

      const updateValues: {
        name: string;
        phone: string | null;
        updatedAt: Date;
        defaultAddress?: string | null;
        preferences?: string | null;
      } = {
        name: parsed.data.name,
        phone: parsed.data.phone || null,
        updatedAt: new Date(),
      };
      if (parsed.data.defaultAddress !== undefined) {
        updateValues.defaultAddress = parsed.data.defaultAddress || null;
      }
      if (parsed.data.preferences !== undefined) {
        updateValues.preferences = JSON.stringify(parsed.data.preferences);
      }

      const [updated] = await db
        .update(users)
        .set(updateValues)
        .where(eq(users.id, session.userId))
        .returning({
          id: users.id,
          name: users.name,
          email: users.email,
          phone: users.phone,
          role: users.role,
          avatar: users.avatar,
          defaultAddress: users.defaultAddress,
          preferences: users.preferences,
        });

      if (!updated) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }

      return NextResponse.json({ user: updated });
    } catch {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json({ error: "Failed to update profile" }, { status: 503 });
      }
      return NextResponse.json({
        user: {
          id: session.userId,
          name: parsed.data.name,
          email: session.email,
          phone: parsed.data.phone || null,
          role: session.role,
        },
      });
    }
  } catch {
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}

/**
 * DELETE /api/users/profile
 * Permanently removes the authenticated user's account, dependent records, and uploaded media.
 */
export async function DELETE(request: NextRequest) {
  try {
    const session = await getVerifiedSession(request);
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const clientIp = getClientIp(request.headers);
    const mediaToDelete: string[] = [];

    try {
      const { db } = await import("@/db");
      const {
        users,
        farmers,
        products,
        orders,
        orderItems,
        reviews,
        bulkRequests,
        bulkMatches,
        bulkOffers,
        notifications,
        passwordResetTokens,
        emailVerificationTokens,
        disputeReports,
      } = await import("@/db/schema");
      const { eq, inArray, or } = await import("drizzle-orm");

      await db.transaction(async (tx) => {
        const [userRow] = await tx
          .select({ id: users.id, avatar: users.avatar })
          .from(users)
          .where(eq(users.id, session.userId));

        if (userRow?.avatar) {
          const pid = extractCloudinaryPublicId(userRow.avatar);
          if (pid) mediaToDelete.push(pid);
        }

        const [farmerRow] = await tx
          .select({
            id: farmers.id,
            coverImage: farmers.coverImage,
            profileImage: farmers.profileImage,
          })
          .from(farmers)
          .where(eq(farmers.userId, session.userId));

        if (farmerRow) {
          for (const url of [farmerRow.coverImage, farmerRow.profileImage]) {
            const pid = extractCloudinaryPublicId(url);
            if (pid) mediaToDelete.push(pid);
          }

          const farmerProducts = await tx
            .select({ id: products.id, image: products.image })
            .from(products)
            .where(eq(products.farmerId, farmerRow.id));

          for (const prod of farmerProducts) {
            const pid = extractCloudinaryPublicId(prod.image);
            if (pid) mediaToDelete.push(pid);
          }
        }

        // Gather related orders (as buyer or as farmer)
        const orderFilters = farmerRow
          ? or(eq(orders.buyerId, session.userId), eq(orders.farmerId, farmerRow.id))
          : eq(orders.buyerId, session.userId);

        const relatedOrders = await tx
          .select({ id: orders.id })
          .from(orders)
          .where(orderFilters);
        const relatedOrderIds = relatedOrders.map((o) => o.id);

        // Delete reviews referencing user, farmer, or related orders
        const reviewConditions = [eq(reviews.buyerId, session.userId)];
        if (farmerRow) reviewConditions.push(eq(reviews.farmerId, farmerRow.id));
        if (relatedOrderIds.length > 0) {
          reviewConditions.push(inArray(reviews.orderId, relatedOrderIds));
        }
        await tx.delete(reviews).where(or(...reviewConditions));

        // Delete order items referencing related orders or farmer products
        if (relatedOrderIds.length > 0) {
          await tx.delete(orderItems).where(inArray(orderItems.orderId, relatedOrderIds));
          await tx.delete(orders).where(inArray(orders.id, relatedOrderIds));
        }

        if (farmerRow) {
          const farmerProductIds = (
            await tx
              .select({ id: products.id })
              .from(products)
              .where(eq(products.farmerId, farmerRow.id))
          ).map((p) => p.id);

          if (farmerProductIds.length > 0) {
            await tx.delete(orderItems).where(inArray(orderItems.productId, farmerProductIds));
            await tx.delete(products).where(eq(products.farmerId, farmerRow.id));
          }

          await tx.delete(bulkOffers).where(eq(bulkOffers.farmerId, farmerRow.id));
          await tx.delete(bulkMatches).where(eq(bulkMatches.farmerId, farmerRow.id));
          await tx.delete(disputeReports).where(eq(disputeReports.farmerId, farmerRow.id));
          await tx.delete(farmers).where(eq(farmers.id, farmerRow.id));
        }

        // Delete bulk requests authored by the user
        const userBulkReqs = await tx
          .select({ id: bulkRequests.id })
          .from(bulkRequests)
          .where(eq(bulkRequests.buyerId, session.userId));
        if (userBulkReqs.length > 0) {
          const reqIds = userBulkReqs.map((r) => r.id);
          await tx.delete(bulkOffers).where(inArray(bulkOffers.requestId, reqIds));
          await tx.delete(bulkMatches).where(inArray(bulkMatches.requestId, reqIds));
          await tx.delete(bulkRequests).where(inArray(bulkRequests.id, reqIds));
        }

        await tx.delete(disputeReports).where(eq(disputeReports.reporterId, session.userId));
        await tx.delete(notifications).where(eq(notifications.userId, session.userId));
        await tx
          .delete(emailVerificationTokens)
          .where(eq(emailVerificationTokens.userId, session.userId));
        await tx
          .delete(passwordResetTokens)
          .where(eq(passwordResetTokens.userId, session.userId));

        await tx.delete(users).where(eq(users.id, session.userId));
      });
    } catch (dbErr) {
      if (process.env.NODE_ENV === "production" || !session.userId.startsWith("demo-")) {
        console.error("Account deletion DB error:", dbErr);
        return NextResponse.json(
          { error: "Failed to delete account data. Please try again." },
          { status: 500 }
        );
      }
    }

    // Best-effort cleanup of Cloudinary assets & immediate token revocation
    await Promise.all([
      ...mediaToDelete.map((pid) => deleteFromCloudinary(pid)),
      revokeSessionToken(session),
      logSecurityEvent({
        eventType: "ACCOUNT_DELETED",
        actorId: session.userId,
        ip: clientIp,
      }),
    ]);

    const response = NextResponse.json({
      success: true,
      message: "Your account and associated personal data have been permanently deleted.",
    });

    return clearSessionCookie(response);
  } catch {
    console.error("Account deletion error");
    return NextResponse.json(
      { error: "Failed to delete account. Please try again." },
      { status: 500 }
    );
  }
}

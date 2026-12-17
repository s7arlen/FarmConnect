import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getVerifiedSession } from "@/lib/session-server";
import { computeMatchScore } from "@/lib/matching";
import { createNotification } from "@/lib/notifications";
import type { BulkRequest } from "@/types/bulkRequest";

const patchBulkSchema = z.object({
  action: z.enum(["ACCEPT_OFFER", "REJECT_OFFER", "REQUEST_QUOTE", "CANCEL"]),
  offerId: z.string().min(1).max(128).optional(),
  farmerId: z.string().min(1).max(128).optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getVerifiedSession(request);
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const { id } = await params;

    try {
      const { db } = await import("@/db");
      const { bulkRequests, bulkMatches, bulkOffers, farmers } = await import("@/db/schema");
      const { eq, desc } = await import("drizzle-orm");

      const [req] = await db
        .select()
        .from(bulkRequests)
        .where(eq(bulkRequests.id, id));

      if (!req) {
        return NextResponse.json({ error: "Requirement not found" }, { status: 404 });
      }

      const matchesRows = await db
        .select({
          matchId: bulkMatches.id,
          matchScore: bulkMatches.matchScore,
          status: bulkMatches.status,
          farmerId: farmers.id,
          farmName: farmers.farmName,
          address: farmers.address,
          rating: farmers.rating,
          reviewCount: farmers.reviewCount,
          verified: farmers.verified,
        })
        .from(bulkMatches)
        .leftJoin(farmers, eq(bulkMatches.farmerId, farmers.id))
        .where(eq(bulkMatches.requestId, id));

      const offersRows = await db
        .select({
          id: bulkOffers.id,
          requestId: bulkOffers.requestId,
          farmerId: bulkOffers.farmerId,
          offeredPrice: bulkOffers.offeredPrice,
          offeredQuantity: bulkOffers.offeredQuantity,
          notes: bulkOffers.notes,
          status: bulkOffers.status,
          createdAt: bulkOffers.createdAt,
          farmName: farmers.farmName,
          address: farmers.address,
          verified: farmers.verified,
          rating: farmers.rating,
        })
        .from(bulkOffers)
        .leftJoin(farmers, eq(bulkOffers.farmerId, farmers.id))
        .where(eq(bulkOffers.requestId, id))
        .orderBy(desc(bulkOffers.createdAt));

      const isOwner = req.buyerId === session.userId;
      const isAdmin = session.role === "ADMIN";
      let effectiveFarmerId = session.farmerId;
      let isAuthorizedFarmer = false;

      if (session.role === "FARMER") {
        if (!effectiveFarmerId) {
          const [f] = await db
            .select({ id: farmers.id })
            .from(farmers)
            .where(eq(farmers.userId, session.userId));
          effectiveFarmerId = f?.id;
        }
        isAuthorizedFarmer =
          req.status === "OPEN" ||
          Boolean(effectiveFarmerId && matchesRows.some((m) => m.farmerId === effectiveFarmerId));
      }

      if (!isOwner && !isAdmin && !isAuthorizedFarmer) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      const visibleOffers =
        isOwner || isAdmin
          ? offersRows
          : offersRows.filter((o) => o.farmerId === effectiveFarmerId);

      return NextResponse.json({
        request: req,
        matches: matchesRows,
        offers: visibleOffers,
      });
    } catch {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json(
          { error: "Failed to fetch requirement" },
          { status: 503 }
        );
      }

      const { DEMO_FARMERS, DEMO_PRODUCTS } = await import("@/data/demo");
      const mockReq: BulkRequest = {
        id,
        buyerId: session.userId,
        productName: "Fresh Tomatoes",
        quantity: 200,
        unit: "kg",
        maxPrice: 40,
        requiredDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        status: "OPEN",
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const matches = DEMO_FARMERS.map((farmer) => {
        const farmerProds = DEMO_PRODUCTS.filter((p) => p.farmerId === farmer.id);
        const scored = computeMatchScore(
          mockReq,
          farmer as Parameters<typeof computeMatchScore>[1],
          farmerProds
        );
        return {
          farmer,
          result: scored,
        };
      }).sort((a, b) => b.result.matchScore - a.result.matchScore);

      return NextResponse.json({ request: mockReq, matches, offers: [] });
    }
  } catch {
    return NextResponse.json({ error: "Failed to fetch requirement" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getVerifiedSession(request);
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = patchBulkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
    }

    const { id } = await params;
    const { action, offerId, farmerId } = parsed.data;

    try {
      const { db } = await import("@/db");
      const { bulkRequests, bulkMatches, bulkOffers, farmers } = await import("@/db/schema");
      const { and, eq, ne } = await import("drizzle-orm");

      const [reqRow] = await db
        .select()
        .from(bulkRequests)
        .where(eq(bulkRequests.id, id));

      if (!reqRow) {
        return NextResponse.json({ error: "Requirement not found" }, { status: 404 });
      }

      if (reqRow.buyerId !== session.userId && session.role !== "ADMIN") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      if (action === "CANCEL") {
        const [updated] = await db
          .update(bulkRequests)
          .set({ status: "CANCELLED", updatedAt: new Date() })
          .where(eq(bulkRequests.id, id))
          .returning();
        return NextResponse.json({ request: updated });
      }

      if (action === "REQUEST_QUOTE" && farmerId) {
        const [farmer] = await db
          .select({ id: farmers.id, userId: farmers.userId, farmName: farmers.farmName })
          .from(farmers)
          .where(eq(farmers.id, farmerId));

        if (!farmer) {
          return NextResponse.json({ error: "Farmer not found" }, { status: 404 });
        }

        await db
          .update(bulkMatches)
          .set({ status: "ACCEPTED" })
          .where(and(eq(bulkMatches.requestId, id), eq(bulkMatches.farmerId, farmerId)));

        await createNotification({
          userId: farmer.userId,
          type: "BULK_MATCH",
          title: `Quote Requested: ${reqRow.productName}`,
          message: `A commercial buyer requested a quote for ${reqRow.quantity} ${reqRow.unit} of ${reqRow.productName}.`,
        });

        return NextResponse.json({ success: true });
      }

      if ((action === "ACCEPT_OFFER" || action === "REJECT_OFFER") && offerId) {
        if (reqRow.status === "CANCELLED" || reqRow.status === "COMPLETED") {
          return NextResponse.json(
            { error: "This requirement is no longer active." },
            { status: 400 }
          );
        }

        const [offer] = await db
          .select()
          .from(bulkOffers)
          .where(and(eq(bulkOffers.id, offerId), eq(bulkOffers.requestId, id)));

        if (!offer) {
          return NextResponse.json({ error: "Offer not found" }, { status: 404 });
        }

        if (offer.status !== "PENDING") {
          return NextResponse.json(
            { error: "This offer has already been processed." },
            { status: 409 }
          );
        }

        const [farmer] = await db
          .select({ userId: farmers.userId, farmName: farmers.farmName })
          .from(farmers)
          .where(eq(farmers.id, offer.farmerId));

        if (action === "ACCEPT_OFFER") {
          await db.transaction(async (tx) => {
            await tx
              .update(bulkOffers)
              .set({ status: "ACCEPTED", updatedAt: new Date() })
              .where(eq(bulkOffers.id, offerId));

            await tx
              .update(bulkOffers)
              .set({ status: "REJECTED", updatedAt: new Date() })
              .where(and(eq(bulkOffers.requestId, id), ne(bulkOffers.id, offerId)));

            await tx
              .update(bulkRequests)
              .set({ status: "MATCHED", updatedAt: new Date() })
              .where(eq(bulkRequests.id, id));
          });

          if (farmer) {
            await createNotification({
              userId: farmer.userId,
              type: "BULK_MATCH",
              title: `Bulk Offer Accepted: ${reqRow.productName}`,
              message: `Your offer of ${offer.offeredQuantity} ${reqRow.unit} at ₹${offer.offeredPrice}/${reqRow.unit} was accepted!`,
            });
          }
        } else {
          await db
            .update(bulkOffers)
            .set({ status: "REJECTED", updatedAt: new Date() })
            .where(eq(bulkOffers.id, offerId));

          if (farmer) {
            await createNotification({
              userId: farmer.userId,
              type: "BULK_MATCH",
              title: `Bulk Offer Declined`,
              message: `Your bid for ${reqRow.productName} was not selected by the buyer.`,
            });
          }
        }

        return NextResponse.json({ success: true });
      }

      return NextResponse.json({ error: "Missing action parameters" }, { status: 400 });
    } catch {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json({ error: "Failed to update requirement" }, { status: 503 });
      }
      return NextResponse.json({ success: true });
    }
  } catch {
    return NextResponse.json({ error: "Failed to update requirement" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getVerifiedSession(request);
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const { id } = await params;
    try {
      const { db } = await import("@/db");
      const { bulkRequests } = await import("@/db/schema");
      const { eq } = await import("drizzle-orm");

      const [reqRow] = await db
        .select()
        .from(bulkRequests)
        .where(eq(bulkRequests.id, id));

      if (!reqRow) {
        return NextResponse.json({ error: "Requirement not found" }, { status: 404 });
      }
      if (reqRow.buyerId !== session.userId && session.role !== "ADMIN") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      await db.delete(bulkRequests).where(eq(bulkRequests.id, id));
      return NextResponse.json({ success: true });
    } catch {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json({ error: "Failed to delete requirement" }, { status: 503 });
      }
      return NextResponse.json({ success: true });
    }
  } catch {
    return NextResponse.json({ error: "Failed to delete requirement" }, { status: 500 });
  }
}

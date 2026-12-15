import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getVerifiedSession } from "@/lib/session-server";
import { farmProfileSchema } from "@/lib/validations";

export async function GET(request: NextRequest) {
  try {
    const session = await getVerifiedSession(request);
    const { authorized, error } = requireRole(session, ["FARMER"]);
    if (!authorized || !session) {
      return NextResponse.json({ error }, { status: 403 });
    }

    try {
      const { db } = await import("@/db");
      const { farmers } = await import("@/db/schema");
      const { eq } = await import("drizzle-orm");

      const [farmer] = await db
        .select()
        .from(farmers)
        .where(eq(farmers.userId, session.userId));

      if (!farmer) {
        return NextResponse.json({ error: "Farm profile not found" }, { status: 404 });
      }

      return NextResponse.json({ farmer });
    } catch {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json({ error: "Failed to fetch profile" }, { status: 503 });
      }
      const { DEMO_FARMERS } = await import("@/data/demo");
      return NextResponse.json({ farmer: DEMO_FARMERS[0] });
    }
  } catch {
    return NextResponse.json({ error: "Failed to fetch profile" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getVerifiedSession(request);
    const { authorized, error } = requireRole(session, ["FARMER"]);
    if (!authorized || !session) {
      return NextResponse.json({ error }, { status: 403 });
    }

    const body = await request.json();
    const result = farmProfileSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: "Invalid farm profile data", details: result.error.flatten() },
        { status: 400 }
      );
    }

    try {
      const { db } = await import("@/db");
      const { farmers } = await import("@/db/schema");
      const { eq } = await import("drizzle-orm");

      const [existingFarmer] = await db
        .select()
        .from(farmers)
        .where(eq(farmers.userId, session.userId));

      let savedFarmer;
      if (existingFarmer) {
        const [updated] = await db
          .update(farmers)
          .set({
            farmName: result.data.farmName,
            description: result.data.description,
            address: result.data.address,
            farmingPractices: result.data.farmingPractices,
            establishedYear: result.data.establishedYear,
            coverImage: result.data.coverImage || undefined,
            profileImage: result.data.profileImage || undefined,
            upiId: result.data.upiId ? result.data.upiId.trim() : null,
            latitude: result.data.latitude ?? existingFarmer.latitude,
            longitude: result.data.longitude ?? existingFarmer.longitude,
            updatedAt: new Date(),
          })
          .where(eq(farmers.userId, session.userId))
          .returning();
        savedFarmer = updated;
      } else {
        const [inserted] = await db
          .insert(farmers)
          .values({
            userId: session.userId,
            farmName: result.data.farmName,
            description: result.data.description,
            address: result.data.address,
            farmingPractices: result.data.farmingPractices,
            establishedYear: result.data.establishedYear,
            coverImage: result.data.coverImage || undefined,
            profileImage: result.data.profileImage || undefined,
            upiId: result.data.upiId ? result.data.upiId.trim() : null,
            latitude: result.data.latitude ?? null,
            longitude: result.data.longitude ?? null,
            verified: false,
            verificationStatus: "PENDING",
          })
          .returning();
        savedFarmer = inserted;
      }

      return NextResponse.json({
        farmer: savedFarmer,
        message: "Profile updated successfully",
      });
    } catch {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json(
          { error: "Failed to update farm profile" },
          { status: 503 }
        );
      }
      return NextResponse.json({
        farmer: { ...result.data, updatedAt: new Date() },
        message: "Profile updated (demo mode)",
      });
    }
  } catch {
    return NextResponse.json(
      { error: "Failed to update farm profile" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getVerifiedSession(request);
    const { authorized, error } = requireRole(session, ["FARMER"]);
    if (!authorized || !session) {
      return NextResponse.json({ error }, { status: 403 });
    }

    const body = await request.json();
    const { z } = await import("zod");
    const opsSchema = z.object({
      minOrderAmount: z.number().min(0).max(1_000_000).optional(),
      pickupHours: z.string().trim().max(120).optional(),
      deliveryRadiusKm: z.number().int().min(0).max(500).optional(),
    });
    const parsed = opsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid operational settings" }, { status: 400 });
    }

    try {
      const { db } = await import("@/db");
      const { farmers } = await import("@/db/schema");
      const { eq } = await import("drizzle-orm");

      const [updated] = await db
        .update(farmers)
        .set({
          ...(parsed.data.minOrderAmount !== undefined
            ? { minOrderAmount: parsed.data.minOrderAmount.toString() }
            : {}),
          ...(parsed.data.pickupHours !== undefined
            ? { pickupHours: parsed.data.pickupHours }
            : {}),
          ...(parsed.data.deliveryRadiusKm !== undefined
            ? { deliveryRadiusKm: parsed.data.deliveryRadiusKm }
            : {}),
          updatedAt: new Date(),
        })
        .where(eq(farmers.userId, session.userId))
        .returning();

      if (!updated) {
        return NextResponse.json({ error: "Farm profile not found" }, { status: 404 });
      }

      return NextResponse.json({ farmer: updated });
    } catch {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json({ error: "Failed to save settings" }, { status: 503 });
      }
      return NextResponse.json({ farmer: parsed.data });
    }
  } catch {
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}

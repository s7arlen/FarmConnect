import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { getVerifiedSession } from "@/lib/session-server";
import { logSecurityEvent } from "@/lib/security-log";
import { getClientIp } from "@/lib/rate-limit";

const settingsSchema = z.object({
  platformFeePercent: z.number().min(0).max(100),
  maxDiscoveryRadiusKm: z.number().int().min(1).max(500),
  autoVerifyMinRating: z.number().min(1).max(5),
  maintenanceMode: z.boolean(),
});

const DEFAULT_SETTINGS = {
  id: "default",
  platformFeePercent: 0,
  maxDiscoveryRadiusKm: 50,
  autoVerifyMinRating: 4.5,
  maintenanceMode: false,
};

export async function GET(request: NextRequest) {
  try {
    const session = await getVerifiedSession(request);
    const { authorized, error } = requireRole(session, ["ADMIN"]);
    if (!authorized || !session) {
      return NextResponse.json({ error }, { status: 403 });
    }

    try {
      const { db } = await import("@/db");
      const { platformSettings } = await import("@/db/schema");
      const { eq } = await import("drizzle-orm");

      const [row] = await db
        .select()
        .from(platformSettings)
        .where(eq(platformSettings.id, "default"));

      if (!row) {
        return NextResponse.json({ settings: DEFAULT_SETTINGS });
      }

      return NextResponse.json({
        settings: {
          id: row.id,
          platformFeePercent: Number(row.platformFeePercent),
          maxDiscoveryRadiusKm: row.maxDiscoveryRadiusKm,
          autoVerifyMinRating: Number(row.autoVerifyMinRating),
          maintenanceMode: row.maintenanceMode,
        },
      });
    } catch {
      return NextResponse.json({ settings: DEFAULT_SETTINGS });
    }
  } catch {
    return NextResponse.json({ error: "Failed to load settings" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getVerifiedSession(request);
    const { authorized, error } = requireRole(session, ["ADMIN"]);
    if (!authorized || !session) {
      return NextResponse.json({ error }, { status: 403 });
    }

    const body = await request.json();
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid platform settings", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const clientIp = getClientIp(request.headers);

    try {
      const { db } = await import("@/db");
      const { platformSettings } = await import("@/db/schema");

      const [saved] = await db
        .insert(platformSettings)
        .values({
          id: "default",
          platformFeePercent: parsed.data.platformFeePercent.toString(),
          maxDiscoveryRadiusKm: parsed.data.maxDiscoveryRadiusKm,
          autoVerifyMinRating: parsed.data.autoVerifyMinRating.toString(),
          maintenanceMode: parsed.data.maintenanceMode,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: platformSettings.id,
          set: {
            platformFeePercent: parsed.data.platformFeePercent.toString(),
            maxDiscoveryRadiusKm: parsed.data.maxDiscoveryRadiusKm,
            autoVerifyMinRating: parsed.data.autoVerifyMinRating.toString(),
            maintenanceMode: parsed.data.maintenanceMode,
            updatedAt: new Date(),
          },
        })
        .returning();

      await logSecurityEvent({
        eventType: "ADMIN_SETTINGS_UPDATED",
        actorId: session.userId,
        ip: clientIp,
        details: `maintenanceMode=${parsed.data.maintenanceMode}`,
      });

      return NextResponse.json({
        settings: {
          id: saved.id,
          platformFeePercent: Number(saved.platformFeePercent),
          maxDiscoveryRadiusKm: saved.maxDiscoveryRadiusKm,
          autoVerifyMinRating: Number(saved.autoVerifyMinRating),
          maintenanceMode: saved.maintenanceMode,
        },
      });
    } catch {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json({ error: "Failed to save settings" }, { status: 503 });
      }
      return NextResponse.json({ settings: { id: "default", ...parsed.data } });
    }
  } catch {
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}

import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { db } = await import("@/db");
    const { platformSettings } = await import("@/db/schema");
    const { eq } = await import("drizzle-orm");

    const [row] = await db
      .select()
      .from(platformSettings)
      .where(eq(platformSettings.id, "default"));

    return NextResponse.json({
      maintenanceMode: row?.maintenanceMode ?? false,
      platformFeePercent: row ? Number(row.platformFeePercent) : 0,
      maxDiscoveryRadiusKm: row?.maxDiscoveryRadiusKm ?? 50,
    });
  } catch {
    return NextResponse.json({
      maintenanceMode: false,
      platformFeePercent: 0,
      maxDiscoveryRadiusKm: 50,
    });
  }
}

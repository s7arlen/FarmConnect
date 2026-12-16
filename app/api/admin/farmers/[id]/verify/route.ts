import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getVerifiedSession } from "@/lib/session-server";
import { adminFarmerVerifySchema } from "@/lib/validations";
import { logSecurityEvent } from "@/lib/security-log";
import { getClientIp } from "@/lib/rate-limit";
import { createNotification } from "@/lib/notifications";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getVerifiedSession(request);
    const { authorized, error } = requireRole(session, ["ADMIN"]);
    if (!authorized || !session) {
      return NextResponse.json({ error }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const parsed = adminFarmerVerifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid verification payload" }, { status: 400 });
    }

    const { verified, verificationStatus } = parsed.data;
    const nextVerificationStatus =
      verificationStatus || (verified ? "VERIFIED" : "REJECTED");
    const clientIp = getClientIp(request.headers);

    try {
      const { db } = await import("@/db");
      const { farmers } = await import("@/db/schema");
      const { eq } = await import("drizzle-orm");

      const [updated] = await db
        .update(farmers)
        .set({
          verified,
          verificationStatus: nextVerificationStatus,
          updatedAt: new Date(),
        })
        .where(eq(farmers.id, id))
        .returning();

      if (!updated) {
        return NextResponse.json({ error: "Farmer not found" }, { status: 404 });
      }

      await logSecurityEvent({
        eventType: "ADMIN_FARMER_VERIFY",
        actorId: session.userId,
        targetId: id,
        ip: clientIp,
        details: `verified=${verified} status=${nextVerificationStatus}`,
      });

      await createNotification({
        userId: updated.userId,
        type: verified ? "VERIFICATION_APPROVED" : "VERIFICATION_REJECTED",
        title: verified
          ? "Farm Verified!"
          : nextVerificationStatus === "MORE_INFO_REQUESTED"
          ? "Verification: More Info Requested"
          : "Verification Status Updated",
        message: verified
          ? `${updated.farmName} is now verified and displays a Verified Farm badge to buyers.`
          : `Your farm verification status was updated to ${nextVerificationStatus.replaceAll("_", " ")}.`,
      });

      return NextResponse.json({ farmer: updated });
    } catch {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json(
          { error: "Failed to update farmer verification" },
          { status: 503 }
        );
      }
      return NextResponse.json({
        farmer: {
          id,
          verified,
          verificationStatus: nextVerificationStatus,
        },
      });
    }
  } catch {
    return NextResponse.json(
      { error: "Failed to update farmer verification" },
      { status: 500 }
    );
  }
}

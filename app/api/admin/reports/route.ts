import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { getVerifiedSession } from "@/lib/session-server";
import { logSecurityEvent } from "@/lib/security-log";
import { getClientIp } from "@/lib/rate-limit";

const patchReportSchema = z.object({
  reportId: z.string().min(1).max(128),
  status: z.enum(["OPEN", "UNDER_REVIEW", "RESOLVED"]),
  resolutionNote: z.string().max(1000).optional(),
});

export async function PATCH(request: NextRequest) {
  try {
    const session = await getVerifiedSession(request);
    const { authorized, error } = requireRole(session, ["ADMIN"]);
    if (!authorized || !session) {
      return NextResponse.json({ error }, { status: 403 });
    }

    const body = await request.json();
    const parsed = patchReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid report update payload" }, { status: 400 });
    }

    const { reportId, status, resolutionNote } = parsed.data;
    const clientIp = getClientIp(request.headers);

    try {
      const { db } = await import("@/db");
      const { disputeReports } = await import("@/db/schema");
      const { eq } = await import("drizzle-orm");

      const [updated] = await db
        .update(disputeReports)
        .set({
          status,
          resolutionNote: resolutionNote || undefined,
          resolvedAt: status === "RESOLVED" ? new Date() : null,
          updatedAt: new Date(),
        })
        .where(eq(disputeReports.id, reportId))
        .returning();

      if (!updated) {
        return NextResponse.json({ error: "Report not found" }, { status: 404 });
      }

      await logSecurityEvent({
        eventType: "ADMIN_REPORT_UPDATED",
        actorId: session.userId,
        targetId: reportId,
        ip: clientIp,
        details: `status=${status}`,
      });

      return NextResponse.json({ report: updated });
    } catch {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json({ error: "Failed to update report" }, { status: 503 });
      }
      return NextResponse.json({ report: { id: reportId, status } });
    }
  } catch {
    return NextResponse.json({ error: "Failed to update report" }, { status: 500 });
  }
}

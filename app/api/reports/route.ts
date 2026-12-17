import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getVerifiedSession } from "@/lib/session-server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const createReportSchema = z.object({
  orderId: z.string().min(1).max(128).optional(),
  farmerId: z.string().min(1).max(128),
  type: z.enum(["QUALITY_ISSUE", "DELIVERY_DELAY", "INCORRECT_QUANTITY", "OTHER"]),
  details: z.string().trim().min(10, "Please describe the issue (min 10 chars)").max(1500),
});

export async function GET(request: NextRequest) {
  try {
    const session = await getVerifiedSession(request);
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    try {
      const { db } = await import("@/db");
      const { disputeReports, farmers, users } = await import("@/db/schema");
      const { eq, desc } = await import("drizzle-orm");

      const baseQuery = db
        .select({
          id: disputeReports.id,
          type: disputeReports.type,
          orderId: disputeReports.orderId,
          farmerId: disputeReports.farmerId,
          details: disputeReports.details,
          status: disputeReports.status,
          resolutionNote: disputeReports.resolutionNote,
          resolvedAt: disputeReports.resolvedAt,
          createdAt: disputeReports.createdAt,
          submittedBy: users.name,
          targetFarm: farmers.farmName,
        })
        .from(disputeReports)
        .leftJoin(users, eq(disputeReports.reporterId, users.id))
        .leftJoin(farmers, eq(disputeReports.farmerId, farmers.id));

      const rows =
        session.role === "ADMIN"
          ? await baseQuery.orderBy(desc(disputeReports.createdAt)).limit(50)
          : await baseQuery
              .where(eq(disputeReports.reporterId, session.userId))
              .orderBy(desc(disputeReports.createdAt))
              .limit(50);

      return NextResponse.json({ reports: rows });
    } catch {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json({ error: "Failed to load reports" }, { status: 503 });
      }
      return NextResponse.json({ reports: [] });
    }
  } catch {
    return NextResponse.json({ error: "Failed to load reports" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getVerifiedSession(request);
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const clientIp = getClientIp(request.headers);
    const rateLimit = await checkRateLimit(`report_${session.userId}_${clientIp}`, 5, 15 * 60 * 1000);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many reports submitted. Please wait a moment." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = createReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid report payload" },
        { status: 400 }
      );
    }

    const { orderId, farmerId, type, details } = parsed.data;

    try {
      const { db } = await import("@/db");
      const { disputeReports, orders, farmers } = await import("@/db/schema");
      const { eq } = await import("drizzle-orm");

      const [farmer] = await db
        .select({ id: farmers.id })
        .from(farmers)
        .where(eq(farmers.id, farmerId));

      if (!farmer) {
        return NextResponse.json({ error: "Target farm not found" }, { status: 404 });
      }

      if (orderId) {
        const [order] = await db
          .select({ id: orders.id, buyerId: orders.buyerId, farmerId: orders.farmerId })
          .from(orders)
          .where(eq(orders.id, orderId));
        if (!order || order.buyerId !== session.userId) {
          return NextResponse.json(
            { error: "You can only report your own orders" },
            { status: 403 }
          );
        }
        if (order.farmerId !== farmerId) {
          return NextResponse.json(
            { error: "Target farm does not match the selected order" },
            { status: 400 }
          );
        }
      }

      const [created] = await db
        .insert(disputeReports)
        .values({
          reporterId: session.userId,
          farmerId,
          orderId: orderId || null,
          type,
          details,
          status: "OPEN",
        })
        .returning();

      return NextResponse.json({ report: created }, { status: 201 });
    } catch {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json({ error: "Failed to submit report" }, { status: 503 });
      }
      return NextResponse.json(
        { report: { id: `rep-${Date.now()}`, type, details, status: "OPEN" } },
        { status: 201 }
      );
    }
  } catch {
    return NextResponse.json({ error: "Failed to submit report" }, { status: 500 });
  }
}

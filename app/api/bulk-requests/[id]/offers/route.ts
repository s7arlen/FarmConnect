import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { getVerifiedSession } from "@/lib/session-server";
import { createNotification } from "@/lib/notifications";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const submitOfferSchema = z.object({
  offeredPrice: z.number().positive("Price must be greater than 0").max(1_000_000),
  offeredQuantity: z.number().int().positive("Quantity must be greater than 0").max(1_000_000),
  notes: z.string().trim().max(1000).optional(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getVerifiedSession(request);
    const { authorized, error } = requireRole(session, ["FARMER"]);
    if (!authorized || !session) {
      return NextResponse.json({ error }, { status: 403 });
    }

    const clientIp = getClientIp(request.headers);
    const rateLimit = await checkRateLimit(`bulk_offer_${session.userId}_${clientIp}`, 20, 15 * 60 * 1000);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many bid submissions. Please wait a moment." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = submitOfferSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid bid details" },
        { status: 400 }
      );
    }

    const { offeredPrice, offeredQuantity, notes } = parsed.data;
    const { id: requestId } = await params;

    try {
      const { db } = await import("@/db");
      const { bulkRequests, bulkOffers, farmers } = await import("@/db/schema");
      const { and, eq } = await import("drizzle-orm");

      const [farmer] = await db
        .select({ id: farmers.id, farmName: farmers.farmName })
        .from(farmers)
        .where(eq(farmers.userId, session.userId));

      if (!farmer) {
        return NextResponse.json({ error: "Farm profile not found" }, { status: 404 });
      }

      const [reqRow] = await db
        .select()
        .from(bulkRequests)
        .where(eq(bulkRequests.id, requestId));

      if (!reqRow) {
        return NextResponse.json({ error: "Bulk requirement not found" }, { status: 404 });
      }
      if (reqRow.status !== "OPEN" && reqRow.status !== "MATCHED") {
        return NextResponse.json(
          { error: "This requirement is no longer accepting bids" },
          { status: 400 }
        );
      }

      const [existing] = await db
        .select()
        .from(bulkOffers)
        .where(and(eq(bulkOffers.requestId, requestId), eq(bulkOffers.farmerId, farmer.id)));

      let savedOffer;
      if (existing) {
        const [updated] = await db
          .update(bulkOffers)
          .set({
            offeredPrice: offeredPrice.toString(),
            offeredQuantity,
            notes: notes || null,
            status: "PENDING",
            updatedAt: new Date(),
          })
          .where(eq(bulkOffers.id, existing.id))
          .returning();
        savedOffer = updated;
      } else {
        const [inserted] = await db
          .insert(bulkOffers)
          .values({
            requestId,
            farmerId: farmer.id,
            offeredPrice: offeredPrice.toString(),
            offeredQuantity,
            notes: notes || null,
            status: "PENDING",
          })
          .returning();
        savedOffer = inserted;
      }

      await createNotification({
        userId: reqRow.buyerId,
        type: "BULK_MATCH",
        title: `New Bid on ${reqRow.productName}`,
        message: `${farmer.farmName} offered ${offeredQuantity} ${reqRow.unit} at ₹${offeredPrice}/${reqRow.unit}.`,
      });

      return NextResponse.json({ offer: savedOffer }, { status: existing ? 200 : 201 });
    } catch {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json({ error: "Failed to submit offer" }, { status: 503 });
      }
      return NextResponse.json(
        {
          offer: {
            id: `demo-offer-${Date.now()}`,
            requestId,
            offeredPrice,
            offeredQuantity,
            notes,
            status: "PENDING",
          },
        },
        { status: 201 }
      );
    }
  } catch {
    return NextResponse.json({ error: "Failed to submit offer" }, { status: 500 });
  }
}

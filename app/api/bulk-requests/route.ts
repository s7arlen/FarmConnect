import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getVerifiedSession } from "@/lib/session-server";
import { bulkRequestSchema, paginationQuerySchema } from "@/lib/validations";
import { computeMatchScore } from "@/lib/matching";
import { calculateDistance, toIsoDateString } from "@/lib/utils";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import type { BulkRequest } from "@/types/bulkRequest";

export async function GET(request: NextRequest) {
  try {
    const session = await getVerifiedSession(request);
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const pagination = paginationQuerySchema.safeParse({
      page: searchParams.get("page") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
    });
    const page = pagination.success ? pagination.data.page : 1;
    const limit = pagination.success ? pagination.data.limit : 20;

    try {
      const { db } = await import("@/db");
      const { bulkRequests, bulkMatches, bulkOffers, farmers, users } = await import("@/db/schema");
      const { eq, desc, inArray } = await import("drizzle-orm");

      let condition;
      if (session.role === "BUYER" || session.role === "BULK_BUYER") {
        condition = eq(bulkRequests.buyerId, session.userId);
      } else if (session.role === "FARMER") {
        condition = eq(bulkRequests.status, "OPEN");
      } else if (session.role !== "ADMIN") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      const rows = await db
        .select({
          id: bulkRequests.id,
          buyerId: bulkRequests.buyerId,
          productName: bulkRequests.productName,
          quantity: bulkRequests.quantity,
          unit: bulkRequests.unit,
          maxPrice: bulkRequests.maxPrice,
          requiredDate: bulkRequests.requiredDate,
          maxDistance: bulkRequests.maxDistance,
          notes: bulkRequests.notes,
          status: bulkRequests.status,
          createdAt: bulkRequests.createdAt,
          buyerName: users.name,
        })
        .from(bulkRequests)
        .leftJoin(users, eq(bulkRequests.buyerId, users.id))
        .where(condition)
        .orderBy(desc(bulkRequests.createdAt))
        .limit(limit)
        .offset((page - 1) * limit);

      const reqIds = rows.map((r) => r.id);
      const matchCounts: Record<string, number> = {};
      const offerCounts: Record<string, number> = {};
      const myOffersByReq: Record<string, { id: string; status: string; offeredPrice: string; offeredQuantity: number }> = {};

      if (reqIds.length > 0) {
        const [allMatches, allOffers] = await Promise.all([
          db
            .select({ requestId: bulkMatches.requestId, farmerId: bulkMatches.farmerId, matchScore: bulkMatches.matchScore })
            .from(bulkMatches)
            .where(inArray(bulkMatches.requestId, reqIds)),
          db
            .select({
              id: bulkOffers.id,
              requestId: bulkOffers.requestId,
              farmerId: bulkOffers.farmerId,
              status: bulkOffers.status,
              offeredPrice: bulkOffers.offeredPrice,
              offeredQuantity: bulkOffers.offeredQuantity,
            })
            .from(bulkOffers)
            .where(inArray(bulkOffers.requestId, reqIds)),
        ]);

        for (const m of allMatches) {
          matchCounts[m.requestId] = (matchCounts[m.requestId] || 0) + 1;
        }
        for (const o of allOffers) {
          offerCounts[o.requestId] = (offerCounts[o.requestId] || 0) + 1;
        }

        if (session.role === "FARMER") {
          let farmerId = session.farmerId;
          if (!farmerId) {
            const [f] = await db
              .select({ id: farmers.id })
              .from(farmers)
              .where(eq(farmers.userId, session.userId));
            farmerId = f?.id;
          }
          if (farmerId) {
            for (const o of allOffers) {
              if (o.farmerId === farmerId) {
                myOffersByReq[o.requestId] = o;
              }
            }
          }
        }
      }

      const enriched = rows.map((r) => ({
        ...r,
        matchCount: matchCounts[r.id] || 0,
        offerCount: offerCounts[r.id] || 0,
        myOffer: myOffersByReq[r.id] || null,
      }));

      return NextResponse.json({ requests: enriched, page, limit });
    } catch {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json(
          { error: "Failed to fetch bulk requests" },
          { status: 503 }
        );
      }
      const demoReqs = [
        {
          id: "r1",
          productName: "Fresh Tomatoes",
          quantity: 200,
          unit: "kg",
          maxPrice: "40.00",
          requiredDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          status: "OPEN",
          notes: "Need grade A ripe tomatoes for restaurant supply.",
          matchCount: 3,
          createdAt: new Date(),
        },
        {
          id: "r2",
          productName: "Onions",
          quantity: 100,
          unit: "kg",
          maxPrice: "30.00",
          requiredDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
          status: "MATCHED",
          notes: "Medium sized red onions.",
          matchCount: 5,
          createdAt: new Date(),
        },
      ];
      return NextResponse.json({ requests: demoReqs, page, limit });
    }
  } catch {
    return NextResponse.json({ error: "Failed to fetch bulk requests" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getVerifiedSession(request);
    const { authorized, error } = requireRole(session, ["BUYER", "BULK_BUYER", "ADMIN"]);
    if (!authorized || !session) {
      return NextResponse.json({ error }, { status: 403 });
    }

    const clientIp = getClientIp(request.headers);
    const rateLimit = await checkRateLimit(`bulk_req_${session.userId}_${clientIp}`, 10, 15 * 60 * 1000);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many bulk requests. Please wait before submitting another." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const result = bulkRequestSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: "Invalid requirement data", details: result.error.flatten() },
        { status: 400 }
      );
    }

    const reqData = result.data;
    const normalizedRequiredDate = toIsoDateString(reqData.requiredDate);
    if (!normalizedRequiredDate) {
      return NextResponse.json(
        { error: "Please provide a valid required date (YYYY-MM-DD)." },
        { status: 400 }
      );
    }

    try {
      const { db } = await import("@/db");
      const { bulkRequests, bulkMatches, farmers, products, users } = await import("@/db/schema");
      const { eq } = await import("drizzle-orm");

      const [buyerRecord] = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, session.userId));

      if (!buyerRecord) {
        return NextResponse.json(
          { error: "Your session is not linked to a registered account. Please log in again." },
          { status: 401 }
        );
      }

      const [newRequest] = await db
        .insert(bulkRequests)
        .values({
          buyerId: session.userId,
          productName: reqData.productName,
          quantity: reqData.quantity,
          unit: reqData.unit,
          maxPrice: reqData.maxPrice.toString(),
          requiredDate: normalizedRequiredDate,
          maxDistance: reqData.maxDistance,
          notes: reqData.notes,
          status: "OPEN",
        })
        .returning();

      const allFarmers = await db.select().from(farmers);
      const allProducts = await db.select().from(products);

      const targetReq: BulkRequest = {
        id: newRequest.id,
        buyerId: session.userId,
        productName: newRequest.productName,
        quantity: newRequest.quantity,
        unit: newRequest.unit,
        maxPrice: parseFloat(newRequest.maxPrice),
        requiredDate: new Date(newRequest.requiredDate),
        maxDistance: newRequest.maxDistance ?? undefined,
        notes: newRequest.notes ?? undefined,
        status: newRequest.status as BulkRequest["status"],
        createdAt: newRequest.createdAt,
        updatedAt: newRequest.updatedAt,
      };

      // Default buyer cluster reference (Bantwal) when explicit coordinates aren't supplied
      const refLat = typeof body?.latitude === "number" ? body.latitude : 12.8914;
      const refLng = typeof body?.longitude === "number" ? body.longitude : 75.0352;

      const matchedResults = allFarmers
        .map((farmer) => {
          const farmerProds = allProducts.filter((p) => p.farmerId === farmer.id);
          const distanceKm =
            typeof farmer.latitude === "number" && typeof farmer.longitude === "number"
              ? calculateDistance(refLat, refLng, farmer.latitude, farmer.longitude)
              : undefined;
          const scored = computeMatchScore(
            targetReq,
            {
              ...farmer,
              rating: parseFloat(farmer.rating),
              description: farmer.description ?? undefined,
              coverImage: farmer.coverImage ?? undefined,
              profileImage: farmer.profileImage ?? undefined,
              farmingPractices: farmer.farmingPractices ?? undefined,
              establishedYear: farmer.establishedYear ?? undefined,
              latitude: farmer.latitude ?? undefined,
              longitude: farmer.longitude ?? undefined,
              distanceKm,
            } as Parameters<typeof computeMatchScore>[1],
            farmerProds.map((p) => ({
              ...p,
              description: p.description ?? undefined,
              image: p.image ?? undefined,
              price: parseFloat(p.price),
              createdAt: p.createdAt,
              updatedAt: p.updatedAt,
              harvestDate: p.harvestDate ? new Date(p.harvestDate) : undefined,
            }))
          );
          return { farmer, ...scored };
        })
        .filter((m) => m.matchScore > 20)
        .sort((a, b) => b.matchScore - a.matchScore);

      if (matchedResults.length > 0) {
        await db.insert(bulkMatches).values(
          matchedResults.map((m) => ({
            requestId: newRequest.id,
            farmerId: m.farmerId,
            matchScore: Math.round(m.matchScore),
            status: "PENDING" as const,
          }))
        );
      }

      return NextResponse.json(
        {
          request: newRequest,
          matches: matchedResults,
        },
        { status: 201 }
      );
    } catch {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json(
          { error: "Failed to create bulk requirement" },
          { status: 503 }
        );
      }
      const { DEMO_FARMERS, DEMO_PRODUCTS } = await import("@/data/demo");
      const mockReq: BulkRequest = {
        id: `demo-req-${Date.now()}`,
        buyerId: session.userId,
        productName: reqData.productName,
        quantity: reqData.quantity,
        unit: reqData.unit,
        maxPrice: reqData.maxPrice,
        requiredDate: new Date(reqData.requiredDate),
        maxDistance: reqData.maxDistance,
        notes: reqData.notes,
        status: "OPEN",
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const matchedResults = DEMO_FARMERS.map((farmer) => {
        const farmerProds = DEMO_PRODUCTS.filter((p) => p.farmerId === farmer.id);
        const scored = computeMatchScore(
          mockReq,
          farmer as Parameters<typeof computeMatchScore>[1],
          farmerProds
        );
        return { farmer, ...scored };
      }).sort((a, b) => b.matchScore - a.matchScore);

      return NextResponse.json(
        {
          request: mockReq,
          matches: matchedResults,
        },
        { status: 201 }
      );
    }
  } catch {
    return NextResponse.json(
      { error: "Failed to create bulk requirement" },
      { status: 500 }
    );
  }
}

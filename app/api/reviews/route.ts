import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getVerifiedSession } from "@/lib/session-server";
import { paginationQuerySchema, reviewSchema } from "@/lib/validations";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const farmerId = searchParams.get("farmerId")?.slice(0, 100) || null;
    const productId = searchParams.get("productId")?.slice(0, 100) || null;

    const pagination = paginationQuerySchema.safeParse({
      page: searchParams.get("page") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
    });
    if (!pagination.success) {
      return NextResponse.json(
        { error: "Invalid pagination parameters" },
        { status: 400 }
      );
    }
    const { page, limit } = pagination.data;

    try {
      const { db } = await import("@/db");
      const { reviews, users } = await import("@/db/schema");
      const { eq, and, desc } = await import("drizzle-orm");

      const conditions = [];
      if (farmerId) conditions.push(eq(reviews.farmerId, farmerId));
      if (productId) conditions.push(eq(reviews.productId, productId));

      const rows = await db
        .select({
          id: reviews.id,
          rating: reviews.rating,
          comment: reviews.comment,
          createdAt: reviews.createdAt,
          buyerName: users.name,
        })
        .from(reviews)
        .leftJoin(users, eq(reviews.buyerId, users.id))
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(reviews.createdAt))
        .limit(limit)
        .offset((page - 1) * limit);

      return NextResponse.json({ reviews: rows, page, limit });
    } catch {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json({ error: "Failed to fetch reviews" }, { status: 503 });
      }
      const { DEMO_REVIEWS } = await import("@/data/demo");
      let list = [...DEMO_REVIEWS];
      if (farmerId) list = list.filter((r) => r.farmerId === farmerId);
      return NextResponse.json({ reviews: list.slice(0, limit), page, limit });
    }
  } catch {
    return NextResponse.json({ error: "Failed to fetch reviews" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getVerifiedSession(request);
    const { authorized, error } = requireRole(session, ["BUYER", "BULK_BUYER"]);
    if (!authorized || !session) {
      return NextResponse.json({ error }, { status: 403 });
    }

    const clientIp = getClientIp(request.headers);
    const rateLimit = await checkRateLimit(`review_${session.userId}_${clientIp}`, 10, 15 * 60 * 1000);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many review submissions. Please wait a moment." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const result = reviewSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: "Invalid review data", details: result.error.flatten() },
        { status: 400 }
      );
    }

    const { orderId, farmerId, productId, rating, comment } = result.data;

    try {
      const { db } = await import("@/db");
      const { reviews, farmers, orders, products } = await import("@/db/schema");
      const { and, eq } = await import("drizzle-orm");

      const [order] = await db
        .select()
        .from(orders)
        .where(eq(orders.id, orderId));

      if (!order) {
        return NextResponse.json({ error: "Order not found" }, { status: 404 });
      }

      if (order.buyerId !== session.userId) {
        return NextResponse.json(
          { error: "You can only submit reviews for your own orders" },
          { status: 403 }
        );
      }

      if (order.farmerId !== farmerId) {
        return NextResponse.json(
          { error: "Farmer does not match the selected order" },
          { status: 400 }
        );
      }

      if (order.status !== "COMPLETED") {
        return NextResponse.json(
          { error: "Reviews can only be submitted for completed orders" },
          { status: 400 }
        );
      }

      const [existingReview] = await db
        .select({ id: reviews.id })
        .from(reviews)
        .where(and(eq(reviews.buyerId, session.userId), eq(reviews.orderId, orderId)));

      if (existingReview) {
        return NextResponse.json(
          { error: "You have already submitted a review for this order" },
          { status: 409 }
        );
      }

      if (productId) {
        const [prod] = await db
          .select({ id: products.id })
          .from(products)
          .where(eq(products.id, productId));
        if (!prod) {
          return NextResponse.json(
            { error: "Referenced product not found" },
            { status: 404 }
          );
        }
      }

      const [newReview] = await db.transaction(async (tx) => {
        const [inserted] = await tx
          .insert(reviews)
          .values({
            buyerId: session.userId,
            farmerId,
            productId: productId || null,
            orderId,
            rating,
            comment,
          })
          .returning();

        const allFarmerReviews = await tx
          .select({ rating: reviews.rating })
          .from(reviews)
          .where(eq(reviews.farmerId, farmerId));

        const totalRating = allFarmerReviews.reduce((sum, r) => sum + r.rating, 0);
        const avgRating =
          allFarmerReviews.length > 0
            ? (totalRating / allFarmerReviews.length).toFixed(2)
            : Number(rating || 5).toFixed(2);

        await tx
          .update(farmers)
          .set({
            rating: avgRating,
            reviewCount: allFarmerReviews.length,
            updatedAt: new Date(),
          })
          .where(eq(farmers.id, farmerId));

        return [inserted];
      });

      return NextResponse.json({ review: newReview }, { status: 201 });
    } catch {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json({ error: "Failed to submit review" }, { status: 503 });
      }
      return NextResponse.json(
        {
          review: {
            id: `review_${Date.now()}`,
            rating,
            comment,
            buyerName: session.name,
            createdAt: new Date(),
          },
        },
        { status: 201 }
      );
    }
  } catch {
    return NextResponse.json({ error: "Failed to submit review" }, { status: 500 });
  }
}

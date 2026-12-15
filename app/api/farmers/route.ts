import { NextRequest, NextResponse } from "next/server";
import { paginationQuerySchema } from "@/lib/validations";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  try {
    const clientIp = getClientIp(request.headers);
    const rateLimit = await checkRateLimit(`farmers_list_${clientIp}`, 120, 60 * 1000);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please slow down." },
        { status: 429 }
      );
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.slice(0, 100) || null;
    const verifiedOnly = searchParams.get("verified") === "true";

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
      const { farmers, users } = await import("@/db/schema");
      const { eq, and, ilike } = await import("drizzle-orm");

      const conditions = [];
      if (verifiedOnly) conditions.push(eq(farmers.verified, true));
      if (search) conditions.push(ilike(farmers.farmName, `%${search}%`));

      const rows = await db
        .select({
          id: farmers.id,
          userId: farmers.userId,
          farmName: farmers.farmName,
          description: farmers.description,
          address: farmers.address,
          latitude: farmers.latitude,
          longitude: farmers.longitude,
          verified: farmers.verified,
          verificationStatus: farmers.verificationStatus,
          rating: farmers.rating,
          reviewCount: farmers.reviewCount,
          coverImage: farmers.coverImage,
          profileImage: farmers.profileImage,
          farmingPractices: farmers.farmingPractices,
          establishedYear: farmers.establishedYear,
          ownerName: users.name,
        })
        .from(farmers)
        .leftJoin(users, eq(farmers.userId, users.id))
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .limit(limit)
        .offset((page - 1) * limit);

      return NextResponse.json({ farmers: rows, page, limit });
    } catch {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json({ error: "Failed to fetch farmers" }, { status: 503 });
      }
      const { DEMO_FARMERS } = await import("@/data/demo");
      let list = [...DEMO_FARMERS];
      if (verifiedOnly) list = list.filter((f) => f.verified);
      if (search) {
        const q = search.toLowerCase();
        list = list.filter(
          (f) =>
            f.farmName.toLowerCase().includes(q) ||
            f.address.toLowerCase().includes(q)
        );
      }
      return NextResponse.json({ farmers: list.slice(0, limit), page, limit });
    }
  } catch {
    return NextResponse.json({ error: "Failed to fetch farmers" }, { status: 500 });
  }
}

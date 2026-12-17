import { NextRequest, NextResponse } from "next/server";
import { paginationQuerySchema, productSchema } from "@/lib/validations";
import { requireRole } from "@/lib/auth";
import { getVerifiedSession } from "@/lib/session-server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { toIsoDateString } from "@/lib/utils";

export async function GET(request: NextRequest) {
  try {
    const clientIp = getClientIp(request.headers);
    const rateLimit = await checkRateLimit(`products_list_${clientIp}`, 120, 60 * 1000);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please slow down." },
        { status: 429 }
      );
    }

    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category")?.slice(0, 100) || null;
    const search = searchParams.get("search")?.slice(0, 100) || null;
    const farmerId = searchParams.get("farmerId")?.slice(0, 100) || null;

    const pagination = paginationQuerySchema.safeParse({
      page: searchParams.get("page") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
    });
    if (!pagination.success) {
      return NextResponse.json(
        { error: "Invalid pagination parameters (page >= 1, limit 1..50)" },
        { status: 400 }
      );
    }
    const { page, limit } = pagination.data;

    try {
      const { db } = await import("@/db");
      const { products, farmers, users } = await import("@/db/schema");
      const { eq, and, ilike, desc, asc } = await import("drizzle-orm");

      const conditions = [];
      if (category) conditions.push(eq(products.category, category));
      if (farmerId) conditions.push(eq(products.farmerId, farmerId));
      if (search) conditions.push(ilike(products.name, `%${search}%`));

      const rows = await db
        .select({
          id: products.id,
          farmerId: products.farmerId,
          name: products.name,
          category: products.category,
          description: products.description,
          price: products.price,
          quantity: products.quantity,
          unit: products.unit,
          image: products.image,
          harvestDate: products.harvestDate,
          status: products.status,
          createdAt: products.createdAt,
          farmName: farmers.farmName,
          farmerVerified: farmers.verified,
          farmerLat: farmers.latitude,
          farmerLng: farmers.longitude,
          ownerName: users.name,
        })
        .from(products)
        .leftJoin(farmers, eq(products.farmerId, farmers.id))
        .leftJoin(users, eq(farmers.userId, users.id))
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(products.createdAt), asc(products.id))
        .limit(limit)
        .offset((page - 1) * limit);

      return NextResponse.json({ products: rows, page, limit });
    } catch {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json({ error: "Failed to fetch products" }, { status: 503 });
      }
      const { DEMO_PRODUCTS } = await import("@/data/demo");
      return NextResponse.json({ products: DEMO_PRODUCTS.slice(0, limit), page, limit });
    }
  } catch {
    return NextResponse.json({ error: "Failed to fetch products" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getVerifiedSession(request);
    const { authorized, error } = requireRole(session, ["FARMER"]);

    if (!authorized || !session) {
      return NextResponse.json({ error }, { status: 403 });
    }

    const body = await request.json();
    const result = productSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: "Invalid product data", details: result.error.flatten() },
        { status: 400 }
      );
    }

    try {
      const { db } = await import("@/db");
      const { farmers, products } = await import("@/db/schema");
      const { eq } = await import("drizzle-orm");

      const [farmer] = await db
        .select()
        .from(farmers)
        .where(eq(farmers.userId, session.userId));

      if (!farmer) {
        return NextResponse.json({ error: "Farm profile not found" }, { status: 404 });
      }

      const normalizedHarvestDate = toIsoDateString(result.data.harvestDate);

      const [newProduct] = await db
        .insert(products)
        .values({
          farmerId: farmer.id,
          name: result.data.name,
          category: result.data.category,
          description: result.data.description || null,
          price: result.data.price.toString(),
          quantity: result.data.quantity,
          unit: result.data.unit,
          image: result.data.image || null,
          harvestDate: normalizedHarvestDate,
          status: result.data.status,
        })
        .returning();

      return NextResponse.json({ product: newProduct }, { status: 201 });
    } catch {
      return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
    }
  } catch {
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { productUpdateSchema, productStockPatchSchema } from "@/lib/validations";
import { requireRole } from "@/lib/auth";
import { getVerifiedSession } from "@/lib/session-server";
import { toIsoDateString } from "@/lib/utils";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const { db } = await import("@/db");
    const { products, farmers, users } = await import("@/db/schema");
    const { eq } = await import("drizzle-orm");

    const [row] = await db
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
        updatedAt: products.updatedAt,
        farmName: farmers.farmName,
        farmerAddress: farmers.address,
        farmerRating: farmers.rating,
        farmerVerified: farmers.verified,
        ownerName: users.name,
      })
      .from(products)
      .leftJoin(farmers, eq(products.farmerId, farmers.id))
      .leftJoin(users, eq(farmers.userId, users.id))
      .where(eq(products.id, id));

    if (!row) {
      if (process.env.NODE_ENV !== "production") {
        const { DEMO_PRODUCTS, DEMO_FARMERS } = await import("@/data/demo");
        const demoProd = DEMO_PRODUCTS.find((p) => p.id === id);
        if (demoProd) {
          const demoFarmer = DEMO_FARMERS.find((f) => f.id === demoProd.farmerId);
          return NextResponse.json({
            product: {
              ...demoProd,
              farmName: demoFarmer?.farmName || "Demo Farm",
              farmerAddress: demoFarmer?.address || "Goa, India",
              farmerRating: demoFarmer?.rating || 4.5,
              farmerVerified: demoFarmer?.verified || true,
            },
          });
        }
      }
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json({ product: row });
  } catch {
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json({ error: "Failed to fetch product" }, { status: 503 });
    }
    const { DEMO_PRODUCTS, DEMO_FARMERS } = await import("@/data/demo");
    const demoProd = DEMO_PRODUCTS.find((p) => p.id === id);
    if (demoProd) {
      const demoFarmer = DEMO_FARMERS.find((f) => f.id === demoProd.farmerId);
      return NextResponse.json({
        product: {
          ...demoProd,
          farmName: demoFarmer?.farmName || "Demo Farm",
          farmerAddress: demoFarmer?.address || "Goa, India",
          farmerRating: demoFarmer?.rating || 4.5,
          farmerVerified: demoFarmer?.verified || true,
        },
      });
    }
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getVerifiedSession(request);
    const { authorized, error } = requireRole(session, ["FARMER", "ADMIN"]);

    if (!authorized || !session) {
      return NextResponse.json({ error }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const result = productUpdateSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: "Invalid product data", details: result.error.flatten() },
        { status: 400 }
      );
    }

    try {
      const { db } = await import("@/db");
      const { products, farmers } = await import("@/db/schema");
      const { eq, and } = await import("drizzle-orm");

      if (session.role === "FARMER") {
        const [farmer] = await db
          .select({ id: farmers.id })
          .from(farmers)
          .where(eq(farmers.userId, session.userId));

        if (!farmer) {
          return NextResponse.json({ error: "Farm profile not found" }, { status: 404 });
        }

        const [product] = await db
          .select({ id: products.id })
          .from(products)
          .where(and(eq(products.id, id), eq(products.farmerId, farmer.id)));

        if (!product) {
          return NextResponse.json(
            { error: "Product not found or unauthorized to edit" },
            { status: 403 }
          );
        }
      }

      const normalizedHarvestDate = toIsoDateString(result.data.harvestDate);
      const normalizedStatus =
        result.data.quantity === 0 ? "UNAVAILABLE" : result.data.status;

      const [updated] = await db
        .update(products)
        .set({
          name: result.data.name,
          category: result.data.category,
          description: result.data.description || null,
          price: result.data.price.toString(),
          quantity: result.data.quantity,
          unit: result.data.unit,
          image: result.data.image || null,
          harvestDate: normalizedHarvestDate,
          status: normalizedStatus,
          updatedAt: new Date(),
        })
        .where(eq(products.id, id))
        .returning();

      if (!updated) {
        return NextResponse.json({ error: "Product not found" }, { status: 404 });
      }

      return NextResponse.json({ product: updated });
    } catch {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json({ error: "Failed to update product" }, { status: 503 });
      }
      return NextResponse.json({
        product: { id, ...result.data, updatedAt: new Date() },
        message: "Updated in demo mode",
      });
    }
  } catch {
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getVerifiedSession(request);
    const { authorized, error } = requireRole(session, ["FARMER", "ADMIN"]);

    if (!authorized || !session) {
      return NextResponse.json({ error }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const parsed = productStockPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid stock update payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { quantity, delta, status } = parsed.data;

    try {
      const { db } = await import("@/db");
      const { products, farmers } = await import("@/db/schema");
      const { eq, and } = await import("drizzle-orm");

      let whereCondition = eq(products.id, id);

      if (session.role === "FARMER") {
        const [farmer] = await db
          .select({ id: farmers.id })
          .from(farmers)
          .where(eq(farmers.userId, session.userId));

        if (!farmer) {
          return NextResponse.json({ error: "Farm profile not found" }, { status: 404 });
        }

        whereCondition = and(eq(products.id, id), eq(products.farmerId, farmer.id))!;
      }

      const [existing] = await db
        .select()
        .from(products)
        .where(whereCondition);

      if (!existing) {
        return NextResponse.json(
          { error: "Product not found or unauthorized" },
          { status: 403 }
        );
      }

      let newQty = existing.quantity;
      if (typeof quantity === "number") {
        newQty = Math.max(0, quantity);
      } else if (typeof delta === "number") {
        newQty = Math.max(0, existing.quantity + delta);
      }

      const computedStatus =
        status || (newQty === 0 ? "UNAVAILABLE" : newQty < 30 ? "LIMITED" : "AVAILABLE");

      const [updated] = await db
        .update(products)
        .set({
          quantity: newQty,
          status: computedStatus,
          updatedAt: new Date(),
        })
        .where(eq(products.id, id))
        .returning();

      return NextResponse.json({ product: updated, success: true });
    } catch {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json({ error: "Failed to adjust stock" }, { status: 503 });
      }
      let newQty = typeof quantity === "number" ? Math.max(0, quantity) : 100;
      if (typeof delta === "number") newQty = Math.max(0, newQty + delta);
      const computedStatus =
        status || (newQty === 0 ? "UNAVAILABLE" : newQty < 30 ? "LIMITED" : "AVAILABLE");
      return NextResponse.json({
        product: { id, quantity: newQty, status: computedStatus, updatedAt: new Date() },
        success: true,
        message: "Updated in demo mode",
      });
    }
  } catch {
    return NextResponse.json({ error: "Failed to adjust stock" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getVerifiedSession(request);
    const { authorized, error } = requireRole(session, ["FARMER", "ADMIN"]);

    if (!authorized || !session) {
      return NextResponse.json({ error }, { status: 403 });
    }

    const { id } = await params;

    try {
      const { db } = await import("@/db");
      const { products, farmers, orderItems } = await import("@/db/schema");
      const { eq, and } = await import("drizzle-orm");

      if (session.role === "FARMER") {
        const [farmer] = await db
          .select({ id: farmers.id })
          .from(farmers)
          .where(eq(farmers.userId, session.userId));

        if (!farmer) {
          return NextResponse.json({ error: "Farm profile not found" }, { status: 404 });
        }

        const [product] = await db
          .select({ id: products.id })
          .from(products)
          .where(and(eq(products.id, id), eq(products.farmerId, farmer.id)));

        if (!product) {
          return NextResponse.json(
            { error: "Product not found or unauthorized to delete" },
            { status: 403 }
          );
        }
      }

      const [linkedOrderItem] = await db
        .select({ id: orderItems.id })
        .from(orderItems)
        .where(eq(orderItems.productId, id))
        .limit(1);

      if (linkedOrderItem) {
        return NextResponse.json(
          {
            error:
              "Cannot delete a product with existing orders. Set its status to Unavailable instead.",
          },
          { status: 409 }
        );
      }

      await db.delete(products).where(eq(products.id, id));
      return NextResponse.json({ success: true, message: "Product deleted" });
    } catch {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json({ error: "Failed to delete product" }, { status: 503 });
      }
      return NextResponse.json({ success: true, message: "Deleted (demo mode)" });
    }
  } catch {
    return NextResponse.json({ error: "Failed to delete product" }, { status: 500 });
  }
}

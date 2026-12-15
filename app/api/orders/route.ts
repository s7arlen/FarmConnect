import { NextRequest, NextResponse } from "next/server";
import { orderSchema, paginationQuerySchema } from "@/lib/validations";
import { requireRole } from "@/lib/auth";
import { getVerifiedSession } from "@/lib/session-server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { createNotification } from "@/lib/notifications";

export async function POST(request: NextRequest) {
  try {
    const session = await getVerifiedSession(request);
    const { authorized, error } = requireRole(session, ["BUYER", "BULK_BUYER"]);

    if (!authorized || !session) {
      return NextResponse.json({ error }, { status: 403 });
    }

    const clientIp = getClientIp(request.headers);
    const rateLimit = await checkRateLimit(`order_create_${session.userId}_${clientIp}`, 20, 10 * 60 * 1000);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many order requests. Please wait a moment." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const result = orderSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: "Invalid order data", details: result.error.flatten() },
        { status: 400 }
      );
    }

    const {
      farmerId,
      fulfillmentMethod,
      paymentMethod,
      paymentReference,
      preferredDate,
      notes,
      items,
    } = result.data;

    try {
      const { db } = await import("@/db");
      const { orders, orderItems, products, farmers, platformSettings } = await import("@/db/schema");
      const { and, eq, gte, sql } = await import("drizzle-orm");

      const [settings] = await db
        .select({ maintenanceMode: platformSettings.maintenanceMode })
        .from(platformSettings)
        .where(eq(platformSettings.id, "default"));

      if (settings?.maintenanceMode) {
        return NextResponse.json(
          { error: "Marketplace is currently in maintenance mode. Please try again shortly." },
          { status: 503 }
        );
      }

      // Execute validation, atomic conditional stock decrement, and order creation inside ONE transaction
      const txResult = await db.transaction(async (tx) => {
        let totalAmount = 0;
        const validatedItems: Array<{
          productId: string;
          quantity: number;
          unitPrice: number;
          subtotal: number;
        }> = [];

        for (const item of items) {
          // Atomically decrement stock only if product belongs to farmerId and has enough stock
          const [decremented] = await tx
            .update(products)
            .set({
              quantity: sql`${products.quantity} - ${item.quantity}`,
              updatedAt: new Date(),
            })
            .where(
              and(
                eq(products.id, item.productId),
                eq(products.farmerId, farmerId),
                gte(products.quantity, item.quantity)
              )
            )
            .returning({
              id: products.id,
              name: products.name,
              price: products.price,
              farmerId: products.farmerId,
            });

          if (!decremented) {
            const [existing] = await tx
              .select({
                id: products.id,
                name: products.name,
                quantity: products.quantity,
                farmerId: products.farmerId,
              })
              .from(products)
              .where(eq(products.id, item.productId));

            if (!existing) {
              return { error: `Product ${item.productId} not found`, status: 404 as const };
            }
            if (existing.farmerId !== farmerId) {
              return {
                error: "All items in an order must belong to the selected farmer.",
                status: 400 as const,
              };
            }
            return {
              error: `Insufficient stock for ${existing.name}. Available: ${existing.quantity}`,
              status: 400 as const,
            };
          }

          const unitPrice = parseFloat(decremented.price);
          const subtotal = unitPrice * item.quantity;
          totalAmount += subtotal;
          validatedItems.push({
            productId: item.productId,
            quantity: item.quantity,
            unitPrice,
            subtotal,
          });
        }

        const [order] = await tx
          .insert(orders)
          .values({
            buyerId: session.userId,
            farmerId,
            totalAmount: totalAmount.toString(),
            fulfillmentMethod: fulfillmentMethod as "PICKUP" | "LOCAL_DELIVERY",
            paymentMethod: (paymentMethod || "COD") as "COD" | "UPI",
            paymentStatus: "PENDING",
            paymentReference: paymentReference || null,
            preferredDate,
            notes,
            status: "REQUESTED",
          })
          .returning();

        await tx.insert(orderItems).values(
          validatedItems.map((item) => ({
            orderId: order.id,
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: item.unitPrice.toString(),
            subtotal: item.subtotal.toString(),
          }))
        );

        return { order };
      });

      if ("error" in txResult) {
        return NextResponse.json({ error: txResult.error }, { status: txResult.status });
      }

      const [farmerOwner] = await db
        .select({ userId: farmers.userId, farmName: farmers.farmName })
        .from(farmers)
        .where(eq(farmers.id, farmerId));

      if (farmerOwner) {
        await createNotification({
          userId: farmerOwner.userId,
          type: "ORDER_PLACED",
          title: "New Harvest Order Received",
          message: `${session.name || "A buyer"} placed an order for ₹${txResult.order.totalAmount}.`,
        });
      }

      return NextResponse.json({ order: txResult.order }, { status: 201 });
    } catch {
      if (process.env.NODE_ENV === "production") {
        console.error("Order creation DB error");
        return NextResponse.json(
          { error: "Unable to place order right now. Please try again." },
          { status: 503 }
        );
      }

      const { DEMO_PRODUCTS } = await import("@/data/demo");
      const demoOrderId = `demo-order-${Date.now()}`;
      const calculatedTotal = items.reduce((sum, i) => {
        const prod = DEMO_PRODUCTS.find((p) => p.id === i.productId);
        return sum + (prod ? prod.price * i.quantity : 100 * i.quantity);
      }, 0);

      return NextResponse.json(
        {
          order: {
            id: demoOrderId,
            status: "REQUESTED",
            paymentMethod: paymentMethod || "COD",
            paymentStatus: "PENDING",
            paymentReference: paymentReference || null,
            totalAmount: calculatedTotal,
          },
        },
        { status: 201 }
      );
    }
  } catch {
    console.error("Order creation error");
    return NextResponse.json({ error: "Failed to create order" }, { status: 500 });
  }
}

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
      const { orders, orderItems, products, farmers, users } = await import("@/db/schema");
      const { eq, desc, inArray } = await import("drizzle-orm");

      let condition;
      if (session.role === "ADMIN") {
        condition = undefined;
      } else if (session.role === "BUYER" || session.role === "BULK_BUYER") {
        condition = eq(orders.buyerId, session.userId);
      } else if (session.role === "FARMER") {
        let resolvedFarmerId = session.farmerId;
        if (!resolvedFarmerId) {
          const [farmer] = await db
            .select({ id: farmers.id })
            .from(farmers)
            .where(eq(farmers.userId, session.userId));
          resolvedFarmerId = farmer?.id;
        }
        // Fail closed: never return all orders if farmer profile is missing
        if (!resolvedFarmerId) {
          return NextResponse.json({ orders: [], page, limit });
        }
        condition = eq(orders.farmerId, resolvedFarmerId);
      } else {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      const result = await db
        .select({
          id: orders.id,
          buyerId: orders.buyerId,
          farmerId: orders.farmerId,
          totalAmount: orders.totalAmount,
          fulfillmentMethod: orders.fulfillmentMethod,
          preferredDate: orders.preferredDate,
          status: orders.status,
          paymentMethod: orders.paymentMethod,
          paymentStatus: orders.paymentStatus,
          paymentReference: orders.paymentReference,
          createdAt: orders.createdAt,
          farmName: farmers.farmName,
          buyerName: users.name,
        })
        .from(orders)
        .leftJoin(farmers, eq(orders.farmerId, farmers.id))
        .leftJoin(users, eq(orders.buyerId, users.id))
        .where(condition)
        .orderBy(desc(orders.createdAt))
        .limit(limit)
        .offset((page - 1) * limit);

      const orderIds = result.map((o) => o.id);
      const itemsByOrder: Record<
        string,
        Array<{
          id: string;
          orderId: string;
          productId: string;
          productName: string | null;
          productImage: string | null;
          quantity: number;
          unitPrice: string;
          subtotal: string;
        }>
      > = {};

      if (orderIds.length > 0) {
        const allItems = await db
          .select({
            id: orderItems.id,
            orderId: orderItems.orderId,
            productId: orderItems.productId,
            productName: products.name,
            productImage: products.image,
            quantity: orderItems.quantity,
            unitPrice: orderItems.unitPrice,
            subtotal: orderItems.subtotal,
          })
          .from(orderItems)
          .leftJoin(products, eq(orderItems.productId, products.id))
          .where(inArray(orderItems.orderId, orderIds));

        for (const item of allItems) {
          if (!itemsByOrder[item.orderId]) itemsByOrder[item.orderId] = [];
          itemsByOrder[item.orderId].push(item);
        }
      }

      const enriched = result.map((o) => ({
        ...o,
        items: itemsByOrder[o.id] || [],
      }));

      return NextResponse.json({ orders: enriched, page, limit });
    } catch {
      if (process.env.NODE_ENV === "production") {
        console.error("Failed to query orders");
        return NextResponse.json({ error: "Failed to fetch orders" }, { status: 503 });
      }
      const { DEMO_ORDERS } = await import("@/data/demo");
      return NextResponse.json({ orders: DEMO_ORDERS, page, limit });
    }
  } catch {
    return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
  }
}

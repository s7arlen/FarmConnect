import { NextRequest, NextResponse } from "next/server";
import { orderSchema, paginationQuerySchema } from "@/lib/validations";
import { requireRole } from "@/lib/auth";
import { getVerifiedSession } from "@/lib/session-server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { createNotification } from "@/lib/notifications";
import { toIsoDateString } from "@/lib/utils";

class TxError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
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

    let normalizedPreferredDate: string | null = null;
    if (preferredDate && preferredDate.trim()) {
      normalizedPreferredDate = toIsoDateString(preferredDate);
      if (!normalizedPreferredDate) {
        return NextResponse.json(
          { error: "Invalid preferred delivery date" },
          { status: 400 }
        );
      }
    }

    // Merge duplicate productIds in items so each product stock check/decrement runs atomically once
    const mergedItemsMap = new Map<string, number>();
    for (const item of items) {
      mergedItemsMap.set(
        item.productId,
        (mergedItemsMap.get(item.productId) || 0) + item.quantity
      );
    }
    const mergedItems = Array.from(mergedItemsMap.entries()).map(
      ([productId, quantity]) => ({ productId, quantity })
    );

    try {
      const { db } = await import("@/db");
      const { orders, orderItems, products, farmers, platformSettings, users } = await import("@/db/schema");
      const { and, eq, gte, ne, sql } = await import("drizzle-orm");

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

      // Execute validation, atomic conditional stock decrement, and order creation inside ONE transaction.
      // Throwing TxError ensures Drizzle issues a full ROLLBACK if any later item fails.
      let order;
      try {
        order = await db.transaction(async (tx) => {
          const [buyerRecord] = await tx
            .select({ id: users.id })
            .from(users)
            .where(eq(users.id, session.userId));

          if (!buyerRecord) {
            throw new TxError(
              "Your session is not linked to a registered account. Please log in again.",
              401
            );
          }

          const [targetFarmer] = await tx
            .select({ id: farmers.id })
            .from(farmers)
            .where(eq(farmers.id, farmerId));

          if (!targetFarmer) {
            throw new TxError("Selected farm was not found.", 404);
          }

          let totalAmount = 0;
          const validatedItems: Array<{
            productId: string;
            quantity: number;
            unitPrice: number;
            subtotal: number;
          }> = [];

          for (const item of mergedItems) {
            // Atomically decrement stock and update status only if product belongs to farmerId, is active, and has enough stock
            const [decremented] = await tx
              .update(products)
              .set({
                quantity: sql`${products.quantity} - ${item.quantity}`,
                status: sql`CASE WHEN ${products.quantity} - ${item.quantity} <= 0 THEN 'UNAVAILABLE'::product_status WHEN ${products.quantity} - ${item.quantity} < 30 THEN 'LIMITED'::product_status ELSE ${products.status} END`,
                updatedAt: new Date(),
              })
              .where(
                and(
                  eq(products.id, item.productId),
                  eq(products.farmerId, farmerId),
                  ne(products.status, "UNAVAILABLE"),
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
                  status: products.status,
                  farmerId: products.farmerId,
                })
                .from(products)
                .where(eq(products.id, item.productId));

              if (!existing) {
                throw new TxError(`Product ${item.productId} not found`, 404);
              }
              if (existing.farmerId !== farmerId) {
                throw new TxError(
                  "All items in an order must belong to the selected farmer.",
                  400
                );
              }
              if (existing.status === "UNAVAILABLE" || existing.quantity <= 0) {
                throw new TxError(
                  `${existing.name} is currently out of stock.`,
                  400
                );
              }
              throw new TxError(
                `Insufficient stock for ${existing.name}. Available: ${existing.quantity}`,
                400
              );
            }

            const unitPrice = parseFloat(decremented.price);
            const subtotal = Math.round(unitPrice * item.quantity * 100) / 100;
            totalAmount += subtotal;
            validatedItems.push({
              productId: item.productId,
              quantity: item.quantity,
              unitPrice,
              subtotal,
            });
          }

          const [createdOrder] = await tx
            .insert(orders)
            .values({
              buyerId: session.userId,
              farmerId,
              totalAmount: (Math.round(totalAmount * 100) / 100).toString(),
              fulfillmentMethod: fulfillmentMethod as "PICKUP" | "LOCAL_DELIVERY",
              paymentMethod: (paymentMethod || "COD") as "COD" | "UPI",
              paymentStatus: "PENDING",
              paymentReference: paymentReference || null,
              preferredDate: normalizedPreferredDate,
              notes: notes || null,
              status: "REQUESTED",
            })
            .returning();

          await tx.insert(orderItems).values(
            validatedItems.map((item) => ({
              orderId: createdOrder.id,
              productId: item.productId,
              quantity: item.quantity,
              unitPrice: item.unitPrice.toString(),
              subtotal: item.subtotal.toString(),
            }))
          );

          return createdOrder;
        });
      } catch (err) {
        if (err instanceof TxError) {
          return NextResponse.json({ error: err.message }, { status: err.status });
        }
        throw err;
      }

      const [farmerOwner] = await db
        .select({ userId: farmers.userId, farmName: farmers.farmName })
        .from(farmers)
        .where(eq(farmers.id, farmerId));

      if (farmerOwner) {
        await createNotification({
          userId: farmerOwner.userId,
          type: "ORDER_PLACED",
          title: "New Order Request Received",
          message: `${session.name || "A buyer"} requested an order (#FC-${order.id.slice(-4).toUpperCase()}) for ₹${order.totalAmount}. Approve to confirm.`,
        });
      }

      return NextResponse.json({ order }, { status: 201 });
    } catch (dbErr) {
      console.error("Order creation DB error:", dbErr);
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json(
          { error: "Unable to place order right now. Please try again." },
          { status: 503 }
        );
      }

      const { DEMO_PRODUCTS } = await import("@/data/demo");
      const demoOrderId = `demo-order-${Date.now()}`;
      const calculatedTotal = mergedItems.reduce((sum, i) => {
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
      const { alias } = await import("drizzle-orm/pg-core");

      const buyerUsers = alias(users, "buyer_users");
      const farmerUsers = alias(users, "farmer_users");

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
          paidAt: orders.paidAt,
          notes: orders.notes,
          createdAt: orders.createdAt,
          updatedAt: orders.updatedAt,
          farmName: farmers.farmName,
          farmerName: farmerUsers.name,
          buyerName: buyerUsers.name,
        })
        .from(orders)
        .leftJoin(farmers, eq(orders.farmerId, farmers.id))
        .leftJoin(buyerUsers, eq(orders.buyerId, buyerUsers.id))
        .leftJoin(farmerUsers, eq(farmers.userId, farmerUsers.id))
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
          productUnit: string | null;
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
            productUnit: products.unit,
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

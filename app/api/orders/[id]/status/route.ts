import { NextRequest, NextResponse } from "next/server";
import { getVerifiedSession } from "@/lib/session-server";
import { getNextOrderStatuses } from "@/lib/utils";
import { orderStatusPatchSchema } from "@/lib/validations";
import { logSecurityEvent } from "@/lib/security-log";
import { getClientIp } from "@/lib/rate-limit";
import { createNotification, type AppNotificationType } from "@/lib/notifications";

class TxError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getVerifiedSession(request);
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const { id: orderId } = await params;

    const body = await request.json();
    const parsed = orderStatusPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid order status payload" },
        { status: 400 }
      );
    }

    const { status, paymentStatus } = parsed.data;
    if (!status && !paymentStatus) {
      return NextResponse.json(
        { error: "No status update provided" },
        { status: 400 }
      );
    }

    const clientIp = getClientIp(request.headers);

    try {
      const { db } = await import("@/db");
      const { orders, orderItems, products, farmers } = await import("@/db/schema");
      const { and, eq, sql } = await import("drizzle-orm");

      let txOutcome: {
        updated: typeof orders.$inferSelect;
        paymentChanged: boolean;
        nextPaymentStatus: string;
        farmerUserId?: string;
        farmName?: string;
      };
      try {
        txOutcome = await db.transaction(async (tx) => {
          const [order] = await tx
            .select()
            .from(orders)
            .where(eq(orders.id, orderId));

          if (!order) {
            throw new TxError("Order not found", 404);
          }

          let effectiveFarmerId = session.farmerId;
          if (session.role === "FARMER" && !effectiveFarmerId) {
            const [farmer] = await tx
              .select({ id: farmers.id })
              .from(farmers)
              .where(eq(farmers.userId, session.userId));
            effectiveFarmerId = farmer?.id;
          }

          const isAdmin = session.role === "ADMIN";
          const isFarmer = session.role === "FARMER";
          const isBuyer = session.role === "BUYER" || session.role === "BULK_BUYER";

          if (isFarmer && (!effectiveFarmerId || order.farmerId !== effectiveFarmerId)) {
            throw new TxError("Forbidden", 403);
          }

          if (isBuyer) {
            // Buyers can only cancel their own REQUESTED order, and can never modify paymentStatus
            if (
              order.buyerId !== session.userId ||
              status !== "CANCELLED" ||
              paymentStatus !== undefined ||
              order.status !== "REQUESTED"
            ) {
              throw new TxError("Forbidden", 403);
            }
          } else if (!isFarmer && !isAdmin) {
            throw new TxError("Forbidden", 403);
          }

          let targetStatus = order.status;
          if (status) {
            const allowedNext = getNextOrderStatuses(order.status);
            if (!allowedNext.includes(status)) {
              throw new TxError(
                `Cannot transition from ${order.status} to ${status}`,
                400
              );
            }
            targetStatus = status;
          }

          const nextPaymentStatus =
            paymentStatus || (targetStatus === "COMPLETED" ? "PAID" : order.paymentStatus);
          const paidAt =
            nextPaymentStatus === "PAID" ? order.paidAt || new Date() : null;

          // Atomic conditional update prevents concurrent double-cancellation stock restoration
          const [updated] = await tx
            .update(orders)
            .set({
              status: targetStatus as import("@/db/schema").OrderSelect["status"],
              paymentStatus: nextPaymentStatus as "PENDING" | "PAID" | "FAILED",
              paidAt,
              updatedAt: new Date(),
            })
            .where(and(eq(orders.id, orderId), eq(orders.status, order.status)))
            .returning();

          if (!updated) {
            throw new TxError(
              "Order status changed concurrently. Please refresh.",
              409
            );
          }

          const isCancellationOrRejection =
            (targetStatus === "CANCELLED" && order.status !== "CANCELLED") ||
            (targetStatus === "REJECTED" && order.status !== "REJECTED");

          if (isCancellationOrRejection) {
            const items = await tx
              .select()
              .from(orderItems)
              .where(eq(orderItems.orderId, orderId));

            for (const item of items) {
              await tx
                .update(products)
                .set({
                  quantity: sql`${products.quantity} + ${item.quantity}`,
                  status: sql`CASE WHEN ${products.quantity} + ${item.quantity} <= 0 THEN 'UNAVAILABLE'::product_status WHEN ${products.quantity} + ${item.quantity} < 30 THEN 'LIMITED'::product_status ELSE 'AVAILABLE'::product_status END`,
                  updatedAt: new Date(),
                })
                .where(eq(products.id, item.productId));
            }
          }

          const [farmerOwner] = await tx
            .select({ userId: farmers.userId, farmName: farmers.farmName })
            .from(farmers)
            .where(eq(farmers.id, order.farmerId));

          return {
            updated,
            paymentChanged: nextPaymentStatus !== order.paymentStatus,
            nextPaymentStatus,
            farmerUserId: farmerOwner?.userId,
            farmName: farmerOwner?.farmName,
          };
        });
      } catch (err) {
        if (err instanceof TxError) {
          return NextResponse.json({ error: err.message }, { status: err.status });
        }
        throw err;
      }

      if (txOutcome.paymentChanged) {
        await logSecurityEvent({
          eventType: "ORDER_PAYMENT_UPDATED",
          actorId: session.userId,
          targetId: orderId,
          ip: clientIp,
          details: `paymentStatus=${txOutcome.nextPaymentStatus}`,
        });
      }

      if (status) {
        const shortCode = `FC-${orderId.slice(-4).toUpperCase()}`;
        const farmLabel = txOutcome.farmName || "The farmer";

        if (status === "CANCELLED" && txOutcome.farmerUserId && session.role !== "FARMER") {
          await createNotification({
            userId: txOutcome.farmerUserId,
            type: "ORDER_REJECTED",
            title: "Order Request Cancelled by Buyer",
            message: `Order request #${shortCode} was cancelled by the buyer. Reserved stock has been restored.`,
          });
        } else {
          const notifMap: Partial<Record<string, { type: AppNotificationType; title: string; msg: string }>> = {
            ACCEPTED: {
              type: "ORDER_ACCEPTED",
              title: "Order Confirmed!",
              msg: `${farmLabel} approved and confirmed your order (#${shortCode}). Harvest preparation will begin shortly.`,
            },
            PREPARING: {
              type: "ORDER_ACCEPTED",
              title: "Preparing Your Harvest",
              msg: `${farmLabel} is packing your order (#${shortCode}).`,
            },
            REJECTED: {
              type: "ORDER_REJECTED",
              title: "Order Request Declined",
              msg: `${farmLabel} could not fulfill order #${shortCode}. Any reserved stock has been released.`,
            },
            CANCELLED: {
              type: "ORDER_REJECTED",
              title: "Order Cancelled",
              msg: `${farmLabel} cancelled order #${shortCode} and any reserved stock has been released.`,
            },
            READY: {
              type: "ORDER_READY",
              title: "Order Ready!",
              msg: `Your order #${shortCode} from ${farmLabel} is ready for pickup or delivery.`,
            },
            COMPLETED: {
              type: "ORDER_COMPLETED",
              title: "Order Delivered",
              msg: `Your order #${shortCode} from ${farmLabel} is complete. Share a review to help other local buyers!`,
            },
          };
          const info = notifMap[status];
          if (info && txOutcome.updated.buyerId) {
            await createNotification({
              userId: txOutcome.updated.buyerId,
              type: info.type,
              title: info.title,
              message: info.msg,
            });
          }
        }
      }

      return NextResponse.json({ order: txOutcome.updated });
    } catch {
      if (process.env.NODE_ENV === "production") {
        console.error("Order status update DB error");
        return NextResponse.json(
          { error: "Failed to update order status" },
          { status: 503 }
        );
      }
      return NextResponse.json({ order: { id: orderId, status, paymentStatus } });
    }
  } catch {
    return NextResponse.json(
      { error: "Failed to update order status" },
      { status: 500 }
    );
  }
}

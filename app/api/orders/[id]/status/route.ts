import { NextRequest, NextResponse } from "next/server";
import { getVerifiedSession } from "@/lib/session-server";
import { getNextOrderStatuses } from "@/lib/utils";
import { orderStatusPatchSchema } from "@/lib/validations";
import { logSecurityEvent } from "@/lib/security-log";
import { getClientIp } from "@/lib/rate-limit";
import { createNotification, type AppNotificationType } from "@/lib/notifications";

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

      const txOutcome = await db.transaction(async (tx) => {
        const [order] = await tx
          .select()
          .from(orders)
          .where(eq(orders.id, orderId));

        if (!order) {
          return { error: "Order not found", status: 404 as const };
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
          return { error: "Forbidden", status: 403 as const };
        }

        if (isBuyer) {
          // Buyers can only cancel their own REQUESTED order, and can never modify paymentStatus
          if (
            order.buyerId !== session.userId ||
            status !== "CANCELLED" ||
            paymentStatus !== undefined ||
            order.status !== "REQUESTED"
          ) {
            return { error: "Forbidden", status: 403 as const };
          }
        } else if (!isFarmer && !isAdmin) {
          return { error: "Forbidden", status: 403 as const };
        }

        let targetStatus = order.status;
        if (status) {
          const allowedNext = getNextOrderStatuses(order.status);
          if (!allowedNext.includes(status)) {
            return {
              error: `Cannot transition from ${order.status} to ${status}`,
              status: 400 as const,
            };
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
          return {
            error: "Order status changed concurrently. Please refresh.",
            status: 409 as const,
          };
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
                updatedAt: new Date(),
              })
              .where(eq(products.id, item.productId));
          }
        }

        return {
          updated,
          paymentChanged: nextPaymentStatus !== order.paymentStatus,
          nextPaymentStatus,
        };
      });

      if ("error" in txOutcome) {
        return NextResponse.json(
          { error: txOutcome.error },
          { status: txOutcome.status }
        );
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
        const notifMap: Partial<Record<string, { type: AppNotificationType; title: string; msg: string }>> = {
          ACCEPTED: { type: "ORDER_ACCEPTED", title: "Order Accepted", msg: "The farmer accepted your order and will begin preparing it." },
          REJECTED: { type: "ORDER_REJECTED", title: "Order Declined", msg: "The farmer could not fulfill this order. Any reserved stock has been restored." },
          READY: { type: "ORDER_READY", title: "Order Ready!", msg: "Your fresh produce order is ready for pickup or delivery." },
          COMPLETED: { type: "ORDER_COMPLETED", title: "Order Completed", msg: "Your order is complete. Share a review to help other local buyers!" },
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

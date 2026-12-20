import "server-only";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import type { OrderStatusValue } from "@/db/schema";
import { canTransition, ORDER_STATUS_LABELS, type Actor } from "../transitions";
import { sendOrderStatusEmail } from "./emails";
import { pointsEarned } from "@/features/checkout/totals";

const { orders, orderStatusHistory, deliveries, notifications, loyaltyLedger } = schema;

export class TransitionError extends Error {}

type Input = {
  orderId: string;
  to: OrderStatusValue;
  actor: Actor;
  /** Null for automatic changes (e.g. unpaid orders cancelled by the system). */
  actorUserId: string | null;
  reason?: string;
  /** For restaurant staff: the order must belong to this restaurant. */
  restaurantId?: string;
};

/**
 * The single place order status changes happen. Checks the state machine for
 * the actor, records history, keeps deliveries in step and notifies the
 * customer, all in one transaction.
 */
export async function transitionOrder({ orderId, to, actor, actorUserId, reason, restaurantId }: Input) {
  const order = await db.query.orders.findFirst({
    where: restaurantId ? and(eq(orders.id, orderId), eq(orders.restaurantId, restaurantId)) : eq(orders.id, orderId),
  });
  if (!order) throw new TransitionError("Order not found.");
  if (!canTransition(order.status, to, actor)) {
    throw new TransitionError(
      `This order can't go from "${ORDER_STATUS_LABELS[order.status]}" to "${ORDER_STATUS_LABELS[to]}".`,
    );
  }
  if (to === "cancelled" && !reason) throw new TransitionError("Give a reason.");

  const now = new Date();
  await db.transaction(async (tx) => {
    // Guard against two people acting at once: only update if the status is still what we checked.
    const updated = await tx
      .update(orders)
      .set({
        status: to,
        ...(to === "placed" && { placedAt: now }),
        ...(to === "delivered" && {
          deliveredAt: now,
          ...(order.paymentMethod === "cash_on_delivery" && { isPaid: true }),
        }),
        ...(to === "cancelled" && { cancelReason: reason, cancelledBy: actorUserId }),
      })
      .where(and(eq(orders.id, orderId), eq(orders.status, order.status)))
      .returning({ id: orders.id });
    if (updated.length === 0)
      throw new TransitionError("This order was just updated by someone else. Refresh and try again.");

    await tx
      .insert(orderStatusHistory)
      .values({ orderId, fromStatus: order.status, toStatus: to, changedBy: actorUserId, reason });
    if (to === "delivered") {
      await tx.update(deliveries).set({ status: "delivered", deliveredAt: now }).where(eq(deliveries.orderId, orderId));
      const earned = pointsEarned(order.subtotalKobo);
      if (earned > 0)
        await tx
          .insert(loyaltyLedger)
          .values({ userId: order.customerId, orderId, points: earned, reason: "earned" })
          .onConflictDoNothing();
    }
    if (to === "cancelled" && order.pointsRedeemed > 0) {
      await tx
        .insert(loyaltyLedger)
        .values({ userId: order.customerId, orderId, points: order.pointsRedeemed, reason: "refunded" })
        .onConflictDoNothing();
    }
    await tx.insert(notifications).values({
      userId: order.customerId,
      type: "order_status",
      title: `Order ${order.orderNumber}: ${ORDER_STATUS_LABELS[to]}`,
      body: to === "cancelled" ? `Your order was cancelled. Reason: ${reason}` : null,
      link: `/orders/${order.orderNumber}`,
    });
  });
  void sendOrderStatusEmail(orderId, to, reason);
  return { order, from: order.status };
}

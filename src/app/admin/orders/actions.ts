"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { audit } from "@/features/admin/server/audit";
import { ActionError, adminAction, zId, zOptionalText } from "@/features/admin/server/action";
import { canTransition, ORDER_STATUS_LABELS } from "@/features/orders/transitions";

const { orders, orderStatusHistory, deliveries, deliveryRiders, notifications } = schema;

export const changeOrderStatus = adminAction(
  z.object({ id: zId, to: z.enum(orders.status.enumValues), reason: zOptionalText(500) }),
  async ({ id, to, reason }, admin) => {
    const order = await db.query.orders.findFirst({ where: eq(orders.id, id) });
    if (!order) throw new ActionError("Order not found.");
    if (!canTransition(order.status, to, "admin")) {
      throw new ActionError(
        `An order can't go from "${ORDER_STATUS_LABELS[order.status]}" to "${ORDER_STATUS_LABELS[to]}".`,
      );
    }
    if (to === "cancelled" && !reason) throw new ActionError("Give a reason for cancelling.");
    if (to === "rider_assigned") throw new ActionError("Assign a rider to move the order to this step.");

    const now = new Date();
    await db.transaction(async (tx) => {
      await tx
        .update(orders)
        .set({
          status: to,
          ...(to === "placed" && { placedAt: now }),
          ...(to === "delivered" && {
            deliveredAt: now,
            ...(order.paymentMethod === "cash_on_delivery" && { isPaid: true }),
          }),
          ...(to === "cancelled" && { cancelReason: reason, cancelledBy: admin.id }),
        })
        .where(eq(orders.id, id));
      await tx
        .insert(orderStatusHistory)
        .values({ orderId: id, fromStatus: order.status, toStatus: to, changedBy: admin.id, reason });
      if (to === "delivered") {
        await tx.update(deliveries).set({ status: "delivered", deliveredAt: now }).where(eq(deliveries.orderId, id));
      }
      await tx.insert(notifications).values({
        userId: order.customerId,
        type: "order_status",
        title: `Order ${order.orderNumber}: ${ORDER_STATUS_LABELS[to]}`,
        body: to === "cancelled" ? `Your order was cancelled. Reason: ${reason}` : null,
        link: `/orders/${order.orderNumber}`,
      });
    });
    await audit(admin, {
      action: `order:${to}`,
      entityType: "order",
      entityId: id,
      summary: `Order ${order.orderNumber}: ${ORDER_STATUS_LABELS[order.status]} → ${ORDER_STATUS_LABELS[to]}${reason ? ` (${reason})` : ""}`,
    });
    revalidatePath(`/admin/orders/${id}`);
    revalidatePath("/admin/orders");
    return {
      ok: true,
      message:
        to === "cancelled" && order.isPaid
          ? "Order cancelled. It was paid online, so record the refund under Payments."
          : `Order moved to ${ORDER_STATUS_LABELS[to]}`,
    };
  },
);

export const assignRider = adminAction(
  z.object({ orderId: zId, riderId: zId }),
  async ({ orderId, riderId }, admin) => {
    const order = await db.query.orders.findFirst({ where: eq(orders.id, orderId) });
    if (!order) throw new ActionError("Order not found.");
    if (order.status !== "ready_for_pickup" && order.status !== "rider_assigned") {
      throw new ActionError("Assign a rider once the restaurant marks the order ready for pickup.");
    }
    const rider = await db.query.deliveryRiders.findFirst({
      where: eq(deliveryRiders.id, riderId),
      with: { user: true },
    });
    if (!rider || rider.status !== "approved") throw new ActionError("Choose an approved rider.");

    await db.transaction(async (tx) => {
      await tx
        .insert(deliveries)
        .values({ orderId, riderId, status: "offered", assignedBy: admin.id })
        .onConflictDoUpdate({
          target: deliveries.orderId,
          set: { riderId, status: "offered", assignedBy: admin.id, assignedAt: new Date() },
        });
      if (order.status === "ready_for_pickup") {
        await tx.update(orders).set({ status: "rider_assigned" }).where(eq(orders.id, orderId));
        await tx.insert(orderStatusHistory).values({
          orderId,
          fromStatus: order.status,
          toStatus: "rider_assigned",
          changedBy: admin.id,
        });
      }
      await tx.insert(notifications).values({
        userId: rider.userId,
        type: "delivery_assigned",
        title: `New delivery: order ${order.orderNumber}`,
        link: "/rider",
      });
    });
    await audit(admin, {
      action: "order:assign_rider",
      entityType: "order",
      entityId: orderId,
      summary: `Assigned ${rider.user.name} to order ${order.orderNumber}`,
    });
    revalidatePath(`/admin/orders/${orderId}`);
    return { ok: true, message: `${rider.user.name} assigned` };
  },
);

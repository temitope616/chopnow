"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { ActionError, guardedAction, zBool } from "@/features/admin/server/action";
import { transitionOrder, TransitionError } from "@/features/orders/server/transition";
import { requireRider } from "@/features/rider/server";

const { deliveries, deliveryRiders, orders, orderStatusHistory } = schema;
const riderAction = guardedAction(requireRider);

/** Loads a delivery only if it's assigned to this rider. */
async function ownDelivery(id: string, riderId: string) {
  const d = await db.query.deliveries.findFirst({ where: and(eq(deliveries.id, id), eq(deliveries.riderId, riderId)) });
  if (!d) throw new ActionError("Delivery not found.");
  return d;
}

export const setAvailability = riderAction(z.object({ available: zBool }), async ({ available }, ctx) => {
  await db.update(deliveryRiders).set({ isAvailable: available }).where(eq(deliveryRiders.id, ctx.rider.id));
  revalidatePath("/rider");
  return { ok: true, message: available ? "You're online" : "You're offline" };
});

export const respondToDelivery = riderAction(z.object({ id: z.uuid(), accept: zBool }), async ({ id, accept }, ctx) => {
  const d = await ownDelivery(id, ctx.rider.id);
  if (d.status !== "offered") throw new ActionError("This delivery was already answered.");
  await db.transaction(async (tx) => {
    await tx
      .update(deliveries)
      .set({ status: accept ? "accepted" : "declined" })
      .where(eq(deliveries.id, id));
    if (!accept) {
      // Hand the order back to admin for reassignment.
      const order = await tx.query.orders.findFirst({ where: eq(orders.id, d.orderId) });
      if (order?.status === "rider_assigned") {
        await tx.update(orders).set({ status: "ready_for_pickup" }).where(eq(orders.id, d.orderId));
        await tx.insert(orderStatusHistory).values({
          orderId: d.orderId,
          fromStatus: "rider_assigned",
          toStatus: "ready_for_pickup",
          changedBy: ctx.user.id,
          reason: "Rider declined; reassigning",
        });
      }
    }
  });
  revalidatePath("/rider");
  return { ok: true, message: accept ? "Delivery accepted" : "Delivery declined" };
});

/** Picked up → order "out for delivery"; delivered → order "delivered" (cash orders marked paid). */
export const advanceDelivery = riderAction(
  z.object({ id: z.uuid(), step: z.enum(["picked_up", "delivered"]) }),
  async ({ id, step }, ctx) => {
    const d = await ownDelivery(id, ctx.rider.id);
    const expected = step === "picked_up" ? "accepted" : "picked_up";
    if (d.status !== expected)
      throw new ActionError(step === "picked_up" ? "Accept the delivery first." : "Mark it picked up first.");
    try {
      await transitionOrder({
        orderId: d.orderId,
        to: step === "picked_up" ? "out_for_delivery" : "delivered",
        actor: "rider",
        actorUserId: ctx.user.id,
      });
    } catch (err) {
      if (err instanceof TransitionError) throw new ActionError(err.message);
      throw err;
    }
    await db
      .update(deliveries)
      .set(
        step === "picked_up"
          ? { status: "picked_up", pickedUpAt: new Date() }
          : { status: "delivered", deliveredAt: new Date() },
      )
      .where(eq(deliveries.id, id));
    revalidatePath("/rider");
    return { ok: true, message: step === "picked_up" ? "On your way!" : "Delivered. Great job!" };
  },
);

"use server";

import { and, avg, count, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { ActionError, customerAction } from "@/features/account/server/action";
import { transitionOrder, TransitionError } from "@/features/orders/server/transition";
import { initializePayment, paystackEnabled } from "@/features/payments/paystack";
import { requireUser } from "@/lib/dal";
import { rateLimit } from "@/lib/rate-limit";

const { orders, reviews, restaurants, foodItems, foodItemOptions } = schema;

async function ownOrder(userId: string, orderNumber: string) {
  const order = await db.query.orders.findFirst({
    where: and(eq(orders.orderNumber, orderNumber), eq(orders.customerId, userId)),
  });
  if (!order) throw new ActionError("Order not found.");
  return order;
}

/** Customers can cancel until the restaurant confirms (state machine enforces it). */
export const cancelMyOrder = customerAction(
  z.object({ orderNumber: z.string().max(40), reason: z.string().trim().max(300).optional() }),
  async ({ orderNumber, reason }, u) => {
    const order = await ownOrder(u.id, orderNumber);
    try {
      await transitionOrder({
        orderId: order.id,
        to: "cancelled",
        actor: "customer",
        actorUserId: u.id,
        reason: reason || "Cancelled by customer",
      });
    } catch (err) {
      if (err instanceof TransitionError)
        throw new ActionError(
          "The restaurant has already started on this order, so it can't be cancelled here. Contact support for help.",
        );
      throw err;
    }
    revalidatePath(`/orders/${orderNumber}`);
    return { ok: true, message: "Order cancelled" };
  },
);

/** One review per delivered order. Updates the restaurant's real average rating. */
export const submitReview = customerAction(
  z.object({
    orderNumber: z.string().max(40),
    rating: z.coerce.number().int().min(1, "Choose a rating").max(5),
    comment: z.string().trim().max(500).optional(),
  }),
  async ({ orderNumber, rating, comment }, u) => {
    const order = await ownOrder(u.id, orderNumber);
    if (order.status !== "delivered") throw new ActionError("You can review an order after it's delivered.");
    await db.transaction(async (tx) => {
      const inserted = await tx
        .insert(reviews)
        .values({
          orderId: order.id,
          customerId: u.id,
          restaurantId: order.restaurantId,
          rating,
          comment: comment || null,
        })
        .onConflictDoNothing()
        .returning({ id: reviews.id });
      if (inserted.length === 0) throw new ActionError("You've already reviewed this order.");
      const [stats] = await tx
        .select({ avg: avg(reviews.rating).mapWith(Number), n: count() })
        .from(reviews)
        .where(and(eq(reviews.restaurantId, order.restaurantId), eq(reviews.isHidden, false)));
      await tx
        .update(restaurants)
        .set({ ratingAvg: stats.n ? Math.round(stats.avg * 10) / 10 : null, ratingCount: stats.n })
        .where(eq(restaurants.id, order.restaurantId));
    });
    revalidatePath(`/orders/${orderNumber}`);
    return { ok: true, message: "Thanks for your review!" };
  },
);

/**
 * "Order again": rebuilds cart lines from a past order, keeping only meals and
 * choices that are still on the menu. The cart then re-prices them as usual.
 */
export async function reorderLines(orderNumber: string) {
  const u = await requireUser();
  const order = await db.query.orders.findFirst({
    where: and(eq(orders.orderNumber, orderNumber), eq(orders.customerId, u.id)),
    with: { items: true },
  });
  if (!order) return { ok: false as const, message: "Order not found." };
  const lines: { foodItemId: string; quantity: number; optionIds: string[]; note?: string }[] = [];
  let skipped = 0;
  for (const item of order.items) {
    if (!item.foodItemId) {
      skipped++;
      continue;
    }
    const food = await db.query.foodItems.findFirst({ where: eq(foodItems.id, item.foodItemId) });
    if (!food || !food.isAvailable || food.isRemoved) {
      skipped++;
      continue;
    }
    const options = await db
      .select({ id: foodItemOptions.id })
      .from(foodItemOptions)
      .where(eq(foodItemOptions.foodItemId, food.id));
    const optionIds = item.optionsSnapshot.map((o) => o.id).filter((id) => options.some((o) => o.id === id));
    lines.push({ foodItemId: food.id, quantity: item.quantity, optionIds, note: item.note ?? undefined });
  }
  return { ok: true as const, restaurantId: order.restaurantId, lines, skipped };
}

/** Starts a fresh Paystack attempt for an unpaid online order. Amount comes from the saved order. */
export const payOrderNow = customerAction(z.object({ orderNumber: z.string().max(40) }), async ({ orderNumber }, u) => {
  if (!paystackEnabled()) throw new ActionError("Online payment isn't available right now.");
  await rateLimit(`pay:${u.id}`, 6, 600);
  const order = await ownOrder(u.id, orderNumber);
  if (order.status !== "pending_payment" || order.isPaid) throw new ActionError("This order doesn't need payment.");
  try {
    const url = await initializePayment({
      orderId: order.id,
      orderNumber: order.orderNumber,
      email: u.email,
      amountKobo: order.totalKobo,
    });
    return { ok: true, message: "Taking you to Paystack…", redirectTo: url };
  } catch {
    throw new ActionError("We couldn't reach Paystack. Please try again in a moment.");
  }
});

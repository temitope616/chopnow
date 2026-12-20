import "server-only";
import { and, desc, eq, lt, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { transitionOrder, TransitionError } from "@/features/orders/server/transition";
import { confirmPayment, paystackEnabled, verifyWithPaystack } from "./paystack";

const { orders, payments } = schema;

/** Unpaid card orders older than this are cancelled. */
export const UNPAID_TIMEOUT_MINUTES = 30;

/**
 * Cancels card orders that were never paid. Before cancelling, it asks
 * Paystack about the latest attempt: if the money did arrive (e.g. a late
 * webhook), the order is confirmed instead. Safe to run often and in parallel:
 * every change goes through the state machine with optimistic locking.
 */
export async function cancelStaleUnpaidOrders(limit = 20): Promise<{ cancelled: number; confirmed: number }> {
  const stale = await db
    .select({ id: orders.id })
    .from(orders)
    .where(
      and(
        eq(orders.status, "pending_payment"),
        lt(orders.createdAt, sql`now() - make_interval(mins => ${UNPAID_TIMEOUT_MINUTES})`),
      ),
    )
    .limit(limit);

  let cancelled = 0;
  let confirmed = 0;
  for (const o of stale) {
    try {
      if (paystackEnabled()) {
        const [latest] = await db
          .select({ reference: payments.reference })
          .from(payments)
          .where(eq(payments.orderId, o.id))
          .orderBy(desc(payments.createdAt))
          .limit(1);
        if (latest) {
          const data = await verifyWithPaystack(latest.reference).catch(() => null);
          if (data?.status === "success") {
            const res = await confirmPayment(data);
            if (res?.paid) {
              confirmed++;
              continue;
            }
          }
          // Paystack couldn't be reached: try again next time rather than cancel a possibly paid order.
          if (!data) continue;
        }
      }
      await transitionOrder({
        orderId: o.id,
        to: "cancelled",
        actor: "system",
        actorUserId: null,
        reason: `Payment wasn't completed within ${UNPAID_TIMEOUT_MINUTES} minutes`,
      });
      cancelled++;
    } catch (err) {
      if (!(err instanceof TransitionError)) console.error("Unpaid order cleanup failed", err);
    }
  }
  return { cancelled, confirmed };
}

let lastRun = 0;

/**
 * Runs the cleanup at most once a minute per server instance. Pages call this
 * through `after()`, so it never slows a response down. A daily Vercel cron
 * (vercel.json) is the safety net.
 */
export async function maybeCancelStaleUnpaidOrders(): Promise<void> {
  const now = performance.timeOrigin + performance.now();
  if (now - lastRun < 60_000) return;
  lastRun = now;
  await cancelStaleUnpaidOrders().catch((err) => console.error("Unpaid order cleanup failed", err));
}

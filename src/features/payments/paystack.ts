import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { sendOrderPlacedEmails } from "@/features/orders/server/emails";

const { payments, orders, orderStatusHistory, notifications, restaurantMembers } = schema;
const API = "https://api.paystack.co";

/** Paystack is switched on when the secret key is configured (test or live). */
export const paystackEnabled = () => Boolean(process.env.PAYSTACK_SECRET_KEY);

async function paystack<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
    cache: "no-store",
  });
  const body = (await res.json()) as { status: boolean; message: string; data: T };
  if (!res.ok || !body.status) throw new Error(`Paystack: ${body.message}`);
  return body.data;
}

/** Starts a payment for an order and returns Paystack's hosted payment page URL. */
export async function initializePayment(input: {
  orderId: string;
  orderNumber: string;
  email: string;
  amountKobo: number;
}) {
  const attempts = await db.select({ id: payments.id }).from(payments).where(eq(payments.orderId, input.orderId));
  const reference = `CN_${input.orderNumber}_${attempts.length + 1}`;
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const data = await paystack<{ authorization_url: string; reference: string }>("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email: input.email,
      amount: input.amountKobo, // kobo, calculated on the server
      currency: "NGN",
      reference,
      callback_url: `${site}/checkout/callback`,
      metadata: { orderNumber: input.orderNumber },
    }),
  });
  await db
    .insert(payments)
    .values({ orderId: input.orderId, reference, amountKobo: input.amountKobo, status: "initialized" });
  return data.authorization_url;
}

type VerifyData = {
  status: string;
  reference: string;
  amount: number;
  currency: string;
  channel?: string;
  paid_at?: string;
  id?: number;
};

/** Asks Paystack directly whether a payment succeeded (never trust the browser). */
export async function verifyWithPaystack(reference: string) {
  return paystack<VerifyData>(`/transaction/verify/${encodeURIComponent(reference)}`);
}

/** Checks the x-paystack-signature header: HMAC-SHA512 of the raw body with the secret key. */
export function validWebhookSignature(rawBody: string, signature: string | null): boolean {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret || !signature) return false;
  const expected = createHmac("sha512", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Applies a verified Paystack result. Idempotent: the callback page and the
 * webhook can both call it, in any order, any number of times.
 * Amount and currency must match the order exactly.
 */
export async function confirmPayment(
  data: VerifyData,
  eventId?: string,
): Promise<{ orderNumber: string; paid: boolean } | null> {
  const result = await db.transaction(async (tx) => {
    const [payment] = await tx.select().from(payments).where(eq(payments.reference, data.reference)).for("update");
    if (!payment) return null;
    const order = await tx.query.orders.findFirst({ where: eq(orders.id, payment.orderId) });
    if (!order) return null;
    if (payment.status === "success")
      return { orderNumber: order.orderNumber, paid: true, fresh: false, orderId: order.id };

    const ok =
      data.status === "success" &&
      data.amount === order.totalKobo &&
      data.amount === payment.amountKobo &&
      data.currency === "NGN";
    await tx
      .update(payments)
      .set({
        status: ok ? "success" : data.status === "abandoned" ? "abandoned" : "failed",
        channel: data.channel ?? null,
        paidAt: ok ? new Date(data.paid_at ?? Date.now()) : null,
        rawVerify: data,
        ...(eventId && { lastEventId: eventId }),
      })
      .where(eq(payments.id, payment.id));
    if (!ok) return { orderNumber: order.orderNumber, paid: false, fresh: false, orderId: order.id };

    const moved = await tx
      .update(orders)
      .set({ status: "placed", isPaid: true, placedAt: new Date() })
      .where(and(eq(orders.id, order.id), eq(orders.status, "pending_payment")))
      .returning({ id: orders.id });
    if (moved.length) {
      await tx
        .insert(orderStatusHistory)
        .values({
          orderId: order.id,
          fromStatus: "pending_payment",
          toStatus: "placed",
          reason: "Payment verified with Paystack",
        });
      const team = await tx
        .select({ userId: restaurantMembers.userId })
        .from(restaurantMembers)
        .where(eq(restaurantMembers.restaurantId, order.restaurantId));
      await tx
        .insert(notifications)
        .values([
          {
            userId: order.customerId,
            type: "order_status",
            title: `Payment received for ${order.orderNumber}`,
            body: "The restaurant will confirm your order shortly.",
            link: `/orders/${order.orderNumber}`,
          },
          ...team.map((m) => ({
            userId: m.userId,
            type: "new_order",
            title: `New order ${order.orderNumber}`,
            link: "/vendor/orders",
          })),
        ]);
    }
    return { orderNumber: order.orderNumber, paid: true, fresh: moved.length > 0, orderId: order.id };
  });
  if (result?.fresh) void sendOrderPlacedEmails(result.orderId);
  return result ? { orderNumber: result.orderNumber, paid: result.paid } : null;
}

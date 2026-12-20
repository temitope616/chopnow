import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { sendOrderPlacedEmails } from "@/features/orders/server/emails";

const { payments, orders, orderStatusHistory, notifications, restaurantMembers, user, restaurants } = schema;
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

  // Paystack Split: if the restaurant has a subaccount, Paystack pays it its
  // earnings directly and ChopNow keeps the rest (commission, delivery, service fee).
  const [split] = await db
    .select({
      subaccount: restaurants.paystackSubaccountCode,
      earning: orders.restaurantEarningKobo,
    })
    .from(orders)
    .innerJoin(restaurants, eq(restaurants.id, orders.restaurantId))
    .where(eq(orders.id, input.orderId));
  const useSplit = Boolean(split?.subaccount) && split.earning > 0 && split.earning < input.amountKobo;
  await db.update(orders).set({ settledBySplit: useSplit }).where(eq(orders.id, input.orderId));

  const data = await paystack<{ authorization_url: string; reference: string }>("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email: input.email,
      amount: input.amountKobo, // kobo, calculated on the server
      currency: "NGN",
      reference,
      callback_url: `${site}/checkout/callback`,
      metadata: { orderNumber: input.orderNumber },
      ...(useSplit && {
        subaccount: split.subaccount,
        transaction_charge: input.amountKobo - split.earning, // ChopNow's share, in kobo
        bearer: "account", // ChopNow pays Paystack's fee, so the restaurant gets its full earnings
      }),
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
      await tx.insert(orderStatusHistory).values({
        orderId: order.id,
        fromStatus: "pending_payment",
        toStatus: "placed",
        reason: "Payment verified with Paystack",
      });
      const team = await tx
        .select({ userId: restaurantMembers.userId })
        .from(restaurantMembers)
        .where(eq(restaurantMembers.restaurantId, order.restaurantId));
      await tx.insert(notifications).values([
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
    } else if (order.status === "cancelled") {
      // Money arrived for an order that was already cancelled: record it and ask an admin to refund.
      await tx.update(orders).set({ isPaid: true }).where(eq(orders.id, order.id));
      const admins = await tx.select({ id: user.id }).from(user).where(eq(user.role, "admin"));
      if (admins.length)
        await tx.insert(notifications).values(
          admins.map((a) => ({
            userId: a.id,
            type: "refund_needed",
            title: `Refund needed: ${order.orderNumber} was paid after it was cancelled`,
            body: `Refund ${data.reference} in your Paystack dashboard, then record it under Payments.`,
            link: "/admin/payments",
          })),
        );
    }
    return { orderNumber: order.orderNumber, paid: true, fresh: moved.length > 0, orderId: order.id };
  });
  if (result?.fresh) void sendOrderPlacedEmails(result.orderId);
  return result ? { orderNumber: result.orderNumber, paid: result.paid } : null;
}

/* ---------- Paystack Split (subaccounts) ---------- */

type Bank = { name: string; code: string };
let banksCache: { at: number; banks: Bank[] } | null = null;

/** Nigerian banks Paystack can settle to (cached for an hour). */
export async function listBanks(): Promise<Bank[]> {
  if (banksCache && Date.now() - banksCache.at < 3_600_000) return banksCache.banks;
  const rows = await paystack<{ name: string; code: string; active: boolean }[]>("/bank?country=nigeria&currency=NGN");
  const banks = rows.filter((b) => b.active).map((b) => ({ name: b.name, code: b.code }));
  banksCache = { at: Date.now(), banks };
  return banks;
}

/** Looks up the account holder's name, so the admin can check it before saving. */
export async function resolveAccount(accountNumber: string, bankCode: string): Promise<string> {
  const data = await paystack<{ account_name: string }>(
    `/bank/resolve?account_number=${encodeURIComponent(accountNumber)}&bank_code=${encodeURIComponent(bankCode)}`,
  );
  return data.account_name;
}

/** Creates a Paystack subaccount for a restaurant. The per-order split is set on each payment. */
export async function createSubaccount(input: {
  businessName: string;
  bankCode: string;
  accountNumber: string;
  commissionPercent: number;
}): Promise<string> {
  const data = await paystack<{ subaccount_code: string }>("/subaccount", {
    method: "POST",
    body: JSON.stringify({
      business_name: input.businessName,
      settlement_bank: input.bankCode,
      account_number: input.accountNumber,
      percentage_charge: input.commissionPercent,
    }),
  });
  return data.subaccount_code;
}

"use server";

import { z } from "zod";
import { getOwnAddress } from "@/features/account/server/addresses";
import { placeOrder, quoteCheckout, type CheckoutQuote } from "@/features/checkout/server/checkout";
import { initializePayment, paystackEnabled } from "@/features/payments/paystack";
import { requireUser } from "@/lib/dal";
import { rateLimit } from "@/lib/rate-limit";

const linesSchema = z
  .array(
    z.object({
      foodItemId: z.uuid(),
      quantity: z.number().int(),
      optionIds: z.array(z.uuid()).max(20),
      note: z.string().max(200).optional(),
    }),
  )
  .max(50);

const input = z.object({
  lines: linesSchema,
  addressId: z.uuid().nullable(),
  promoCode: z.string().trim().max(20).nullable(),
  notes: z.string().trim().max(300).nullable().optional(),
  paymentMethod: z.enum(["cash_on_delivery", "paystack"]).optional(),
  usePoints: z.boolean().optional(),
});

/** Live order summary for the checkout page. Prices always come from the database. */
export async function getCheckoutQuote(raw: unknown): Promise<CheckoutQuote | null> {
  const user = await requireUser("/checkout");
  const parsed = input.safeParse(raw);
  if (!parsed.success) return null;
  const address = parsed.data.addressId ? await getOwnAddress(user.id, parsed.data.addressId) : null;
  return quoteCheckout({
    lines: parsed.data.lines,
    area: address?.area ?? null,
    promoCode: parsed.data.promoCode,
    userId: user.id,
    usePoints: parsed.data.usePoints,
  });
}

type PlaceResult = { ok: true; orderNumber: string; redirectUrl?: string } | { ok: false; problems: string[] };

export async function placeOrderAction(raw: unknown): Promise<PlaceResult> {
  const user = await requireUser("/checkout");
  try {
    await rateLimit(`checkout:${user.id}`, 8, 600);
  } catch {
    return { ok: false, problems: ["Too many attempts. Please wait a few minutes and try again."] };
  }
  const parsed = input.safeParse(raw);
  if (!parsed.success) return { ok: false, problems: ["Something in your order isn't valid. Refresh and try again."] };
  if (!parsed.data.addressId) return { ok: false, problems: ["Choose a delivery address."] };
  const address = await getOwnAddress(user.id, parsed.data.addressId);
  if (!address) return { ok: false, problems: ["Choose a delivery address."] };
  const method = parsed.data.paymentMethod === "paystack" && paystackEnabled() ? "paystack" : "cash_on_delivery";

  const res = await placeOrder({
    method,
    userId: user.id,
    lines: parsed.data.lines,
    address: {
      fullName: address.fullName,
      phone: address.phone,
      state: address.state,
      city: address.city,
      area: address.area,
      street: address.street,
      directions: address.directions,
    },
    promoCode: parsed.data.promoCode,
    notes: parsed.data.notes,
    usePoints: parsed.data.usePoints,
  });
  if (!res.ok || method === "cash_on_delivery") return res.ok ? { ok: true, orderNumber: res.orderNumber } : res;

  try {
    const redirectUrl = await initializePayment({
      orderId: res.orderId,
      orderNumber: res.orderNumber,
      email: user.email,
      amountKobo: res.totalKobo,
    });
    return { ok: true, orderNumber: res.orderNumber, redirectUrl };
  } catch (err) {
    console.error("[paystack init]", err);
    return { ok: false, problems: ["We couldn't start the card payment. Try again, or choose cash on delivery."] };
  }
}

/** Whether card payments are switched on (Paystack key configured). */
export async function isPaystackEnabled() {
  return paystackEnabled();
}

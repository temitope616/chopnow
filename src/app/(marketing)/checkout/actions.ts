"use server";

import { z } from "zod";
import { getOwnAddress } from "@/features/account/server/addresses";
import { placeCodOrder, quoteCheckout, type CheckoutQuote } from "@/features/checkout/server/checkout";
import { requireUser } from "@/lib/dal";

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
  });
}

export async function placeOrderAction(
  raw: unknown,
): Promise<{ ok: true; orderNumber: string } | { ok: false; problems: string[] }> {
  const user = await requireUser("/checkout");
  const parsed = input.safeParse(raw);
  if (!parsed.success) return { ok: false, problems: ["Something in your order isn't valid. Refresh and try again."] };
  if (!parsed.data.addressId) return { ok: false, problems: ["Choose a delivery address."] };
  const address = await getOwnAddress(user.id, parsed.data.addressId);
  if (!address) return { ok: false, problems: ["Choose a delivery address."] };
  return placeCodOrder({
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
  });
}

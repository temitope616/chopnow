"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { zBool, zId } from "@/features/admin/server/action";
import { promoSchema } from "@/features/promotions/schema";
import { ActionError, vendorAction } from "@/features/vendor/server/action";
import { assertCanPostFood } from "@/features/vendor/server/kyc";

const { promoCodes } = schema;

/** A promo code paid for by this restaurant and only valid at this restaurant. */
export const createVendorPromo = vendorAction(promoSchema, async (input, ctx) => {
  assertCanPostFood(ctx);
  const existing = await db.query.promoCodes.findFirst({ where: eq(promoCodes.code, input.code) });
  if (existing) throw new ActionError(`The code ${input.code} is taken. Try another.`);
  await db.insert(promoCodes).values({
    code: input.code,
    description: input.description ?? null,
    discountType: input.discountType,
    value: input.value,
    maxDiscountKobo: input.maxDiscount ?? null,
    minOrderKobo: input.minOrder ?? 0,
    startsAt: input.startsAt ?? null,
    expiresAt: input.expiresAt ?? null,
    usageLimit: input.usageLimit ?? null,
    perUserLimit: input.perUserLimit,
    restaurantId: ctx.restaurant.id, // never from the form
    isActive: input.isActive,
  });
  revalidatePath("/vendor/promotions");
  return { ok: true, message: `Promo code ${input.code} created` };
});

export const setVendorPromoActive = vendorAction(z.object({ id: zId, active: zBool }), async ({ id, active }, ctx) => {
  const [row] = await db
    .update(promoCodes)
    .set({ isActive: active })
    .where(and(eq(promoCodes.id, id), eq(promoCodes.restaurantId, ctx.restaurant.id)))
    .returning({ code: promoCodes.code });
  if (!row) throw new ActionError("Promo code not found.");
  revalidatePath("/vendor/promotions");
  return { ok: true, message: active ? `${row.code} is active` : `${row.code} paused` };
});

"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { audit } from "@/features/admin/server/audit";
import { ActionError, adminAction, zBool, zId } from "@/features/admin/server/action";
import { promoSchema } from "@/features/promotions/schema";

const { promoCodes } = schema;

export const createPromo = adminAction(promoSchema, async (input, admin) => {
  const [row] = await db
    .insert(promoCodes)
    .values({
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
      restaurantId: input.restaurantId ?? null,
      isActive: input.isActive,
    })
    .returning();
  await audit(admin, {
    action: "create",
    entityType: "promo_code",
    entityId: row.id,
    summary: `Created promo code ${row.code}`,
    after: row,
  });
  revalidatePath("/admin/promotions");
  return { ok: true, message: `Promo code ${row.code} created` };
});

export const setPromoActive = adminAction(z.object({ id: zId, active: zBool }), async ({ id, active }, admin) => {
  const [row] = await db.update(promoCodes).set({ isActive: active }).where(eq(promoCodes.id, id)).returning();
  if (!row) throw new ActionError("Promo code not found.");
  await audit(admin, {
    action: active ? "activate" : "deactivate",
    entityType: "promo_code",
    entityId: id,
    summary: `${active ? "Activated" : "Paused"} ${row.code}`,
  });
  revalidatePath("/admin/promotions");
  return { ok: true, message: active ? `${row.code} is active` : `${row.code} paused` };
});

export const deletePromo = adminAction(z.object({ id: zId }), async ({ id }, admin) => {
  const [row] = await db.delete(promoCodes).where(eq(promoCodes.id, id)).returning();
  if (!row) throw new ActionError("Promo code not found.");
  await audit(admin, { action: "delete", entityType: "promo_code", entityId: id, summary: `Deleted ${row.code}` });
  revalidatePath("/admin/promotions");
  return { ok: true, message: "Promo code deleted" };
});

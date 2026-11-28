"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { audit } from "@/features/admin/server/audit";
import {
  ActionError,
  adminAction,
  zBool,
  zId,
  zInt,
  zNairaToKobo,
  zOptionalText,
} from "@/features/admin/server/action";

const { promoCodes } = schema;

/** "2026-12-31" from a date input → end of that day in Lagos (UTC+1). */
const zDate = (endOfDay: boolean) =>
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .transform((d) => new Date(`${d}T${endOfDay ? "23:59:59" : "00:00:00"}+01:00`))
    .optional();

const promoSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9_-]{3,20}$/, "Use 3–20 letters, numbers, - or _"),
    description: zOptionalText(200),
    discountType: z.enum(["percentage", "fixed"]),
    value: z.string().trim().min(1, "Enter the discount"),
    maxDiscount: zNairaToKobo.optional(),
    minOrder: zNairaToKobo.optional(),
    startsAt: zDate(false),
    expiresAt: zDate(true),
    usageLimit: zInt(1, 1_000_000).optional(),
    perUserLimit: zInt(1, 100),
    restaurantId: zId.optional(),
    isActive: zBool,
  })
  .transform((v, ctx) => {
    const n = Number(v.value.replace(/[₦,%\s]/g, ""));
    if (!Number.isFinite(n) || n <= 0) {
      ctx.addIssue({ code: "custom", path: ["value"], message: "Enter a number above 0" });
      return z.NEVER;
    }
    if (v.discountType === "percentage" && n > 100) {
      ctx.addIssue({ code: "custom", path: ["value"], message: "A percentage can't be more than 100" });
      return z.NEVER;
    }
    if (v.startsAt && v.expiresAt && v.expiresAt <= v.startsAt) {
      ctx.addIssue({ code: "custom", path: ["expiresAt"], message: "The end date must be after the start date" });
      return z.NEVER;
    }
    // Both units are ×100: percentage → basis points (10% = 1000), fixed naira → kobo (₦1,000 = 100000).
    return { ...v, value: Math.round(n * 100) };
  });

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

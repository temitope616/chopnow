import { z } from "zod";
import { zBool, zId, zInt, zNairaToKobo, zOptionalText } from "@/features/admin/server/action";

/** "2026-12-31" from a date input → end of that day in Lagos (UTC+1). */
const zDate = (endOfDay: boolean) =>
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .transform((d) => new Date(`${d}T${endOfDay ? "23:59:59" : "00:00:00"}+01:00`))
    .optional();

export const promoSchema = z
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

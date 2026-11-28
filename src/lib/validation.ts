import { z } from "zod";

/**
 * Nigerian mobile numbers: 0803 123 4567, 08031234567, +2348031234567 or
 * 2348031234567. Mobile prefixes start 70x, 80x, 81x, 90x or 91x after the 0.
 * Normalised to E.164 (+234XXXXXXXXXX) for storage.
 */
const NG_MOBILE = /^(?:\+?234|0)([789][01]\d{8})$/;

export function normalizeNigerianPhone(input: string): string | null {
  const compact = input.replace(/[\s\-().]/g, "");
  const match = NG_MOBILE.exec(compact);
  return match ? `+234${match[1]}` : null;
}

export const nigerianPhoneSchema = z
  .string()
  .trim()
  .min(1, "Enter your phone number")
  .transform((value, ctx) => {
    const normalized = normalizeNigerianPhone(value);
    if (!normalized) {
      ctx.addIssue({ code: "custom", message: "Enter a valid Nigerian mobile number, e.g. 0803 123 4567" });
      return z.NEVER;
    }
    return normalized;
  });

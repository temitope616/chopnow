import "server-only";
import { z } from "zod";
import { requireAdmin, type SessionUser } from "@/lib/dal";
import { UploadError } from "@/lib/storage";

export type ActionResult =
  | { ok: true; message?: string; redirectTo?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string[] | undefined> };

/** Thrown inside a handler to show a friendly error instead of a crash. */
export class ActionError extends Error {}

/**
 * Builds a Server Action that:
 *  1. runs `guard` first (an access check that redirects or 404s on failure:
 *     never trust the page that rendered the form),
 *  2. validates the FormData with a Zod schema,
 *  3. turns expected failures into a result the form can display.
 */
export function guardedAction<Ctx>(guard: () => Promise<Ctx>) {
  return <S extends z.ZodType>(schema: S, handler: (input: z.output<S>, ctx: Ctx) => Promise<ActionResult | void>) =>
    runGuarded(guard, schema, handler);
}

/** Every admin action: requires the admin role. */
export function adminAction<S extends z.ZodType>(
  schema: S,
  handler: (input: z.output<S>, admin: SessionUser) => Promise<ActionResult | void>,
) {
  return runGuarded(requireAdmin, schema, handler);
}

function runGuarded<Ctx, S extends z.ZodType>(
  guard: () => Promise<Ctx>,
  schema: S,
  handler: (input: z.output<S>, ctx: Ctx) => Promise<ActionResult | void>,
) {
  return async (_prev: ActionResult | null, formData: FormData): Promise<ActionResult> => {
    const admin = await guard();
    const parsed = schema.safeParse(formDataToObject(formData));
    if (!parsed.success) {
      return {
        ok: false,
        error: "Please fix the highlighted fields.",
        fieldErrors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
      };
    }
    try {
      return (await handler(parsed.data, admin)) ?? { ok: true };
    } catch (err) {
      if (err instanceof ActionError || err instanceof UploadError) return { ok: false, error: err.message };
      if (isUniqueViolation(err)) return { ok: false, error: "That value is already in use. Choose a different one." };
      // Let Next.js control-flow errors (redirect / notFound) through.
      if (err && typeof err === "object" && "digest" in err) throw err;
      console.error(err);
      return { ok: false, error: "Something went wrong. Please try again." };
    }
  };
}

/** Repeated keys (multi-selects, checkbox groups) become arrays; empty strings become undefined. */
function formDataToObject(formData: FormData): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of new Set(formData.keys())) {
    if (key.startsWith("$ACTION")) continue;
    // Drop empty text inputs and empty file inputs (no file chosen).
    const values = formData.getAll(key).filter((v) => (typeof v === "string" ? v.trim() !== "" : v.size > 0));
    if (values.length === 0) continue;
    out[key] = key.endsWith("[]") ? values : values.length > 1 ? values : values[0];
  }
  return out;
}

function isUniqueViolation(err: unknown): boolean {
  const code =
    (err as { code?: string; cause?: { code?: string } })?.code ?? (err as { cause?: { code?: string } })?.cause?.code;
  return code === "23505";
}

/* ---------- Reusable Zod field helpers for FormData ---------- */

export const zText = (max = 200) => z.string().trim().max(max);
export const zOptionalText = (max = 2000) => z.string().trim().max(max).optional();
/** Checkbox / switch: present = true. */
export const zBool = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());
/** Naira input ("4,500" or "4500.50") → integer kobo. */
export const zNairaToKobo = z
  .string()
  .trim()
  .transform((v) => v.replace(/[₦,\s]/g, ""))
  .pipe(z.string().regex(/^\d+(\.\d{1,2})?$/, "Enter an amount in naira, e.g. 4500"))
  .transform((v) => Math.round(Number(v) * 100));
export const zInt = (min = 0, max = 1_000_000) => z.coerce.number().int().min(min).max(max);
export const zId = z.uuid();
export const zImage = z.instanceof(File).optional();
/** Comma-separated text → trimmed, de-duplicated list. */
export const zTagList = z
  .string()
  .optional()
  .transform((v) => [
    ...new Set(
      (v ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ]);

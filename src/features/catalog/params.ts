/** Helpers for reading filter values from the URL safely. */
type SP = Record<string, string | string[] | undefined>;

export function param(sp: SP, key: string, max = 80): string | undefined {
  const raw = sp[key];
  const v = (Array.isArray(raw) ? raw[0] : raw)?.trim();
  return v ? v.slice(0, max) : undefined;
}

/** Naira from the URL → kobo, or undefined if missing/invalid. */
export function nairaParam(sp: SP, key: string): number | undefined {
  const v = param(sp, key, 12)?.replace(/[₦,\s]/g, "");
  if (!v || !/^\d+$/.test(v)) return undefined;
  return Number(v) * 100;
}

export function oneOf<T extends string>(value: string | undefined, allowed: readonly T[]): T | undefined {
  return allowed.includes(value as T) ? (value as T) : undefined;
}

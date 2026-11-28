/**
 * All money in ChopNow is stored and computed as integer kobo (₦1 = 100 kobo).
 * Convert to naira only for display.
 */

const base = { style: "currency", currency: "NGN", currencyDisplay: "narrowSymbol" } as const;
const wholeNaira = new Intl.NumberFormat("en-NG", { ...base, maximumFractionDigits: 0 });
const withKobo = new Intl.NumberFormat("en-NG", { ...base, minimumFractionDigits: 2 });

export function assertKobo(value: number): void {
  if (!Number.isSafeInteger(value)) {
    throw new TypeError(`Expected an integer kobo amount, received ${value}`);
  }
}

/** 150000 → "₦1,500"; 150050 → "₦1,500.50". Kobo shown only when non-zero. */
export function formatNaira(kobo: number): string {
  assertKobo(kobo);
  return (kobo % 100 === 0 ? wholeNaira : withKobo).format(kobo / 100);
}

/** 1500 → 150000. Rounds to the nearest kobo to absorb float noise from inputs. */
export function nairaToKobo(naira: number): number {
  if (!Number.isFinite(naira)) {
    throw new TypeError(`Expected a finite naira amount, received ${naira}`);
  }
  return Math.round(naira * 100);
}

export function koboToNaira(kobo: number): number {
  assertKobo(kobo);
  return kobo / 100;
}

/**
 * Percentage of an amount using basis points (1000 bps = 10%), rounded half-up
 * to whole kobo. Used for commission and percentage discounts.
 */
export function applyBasisPoints(kobo: number, bps: number): number {
  assertKobo(kobo);
  assertKobo(bps);
  return Math.round((kobo * bps) / 10_000);
}

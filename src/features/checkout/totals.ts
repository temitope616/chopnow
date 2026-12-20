/**
 * Order money maths, pure and tested. All amounts are integer kobo.
 *
 * Who pays for a discount:
 *  - platform promo (no restaurant): ChopNow pays. The restaurant still earns
 *    on the full food subtotal.
 *  - restaurant promo: the restaurant pays. Commission and earnings are
 *    worked out on the discounted food subtotal.
 */
export type PromoRule = {
  code: string;
  discountType: "percentage" | "fixed";
  /** Basis points for percentage (1000 = 10%), kobo for fixed. */
  value: number;
  maxDiscountKobo: number | null;
  minOrderKobo: number;
  restaurantId: string | null;
};

export type PromoCheck = { ok: true; discountKobo: number } | { ok: false; reason: string };

export function evaluatePromo(promo: PromoRule, subtotalKobo: number, restaurantId: string): PromoCheck {
  if (promo.restaurantId && promo.restaurantId !== restaurantId) {
    return { ok: false, reason: `${promo.code} can't be used at this restaurant.` };
  }
  if (subtotalKobo < promo.minOrderKobo) {
    return {
      ok: false,
      reason: `${promo.code} needs a food order of at least ₦${(promo.minOrderKobo / 100).toLocaleString("en-NG")}.`,
    };
  }
  let discount = promo.discountType === "percentage" ? Math.round((subtotalKobo * promo.value) / 10_000) : promo.value;
  if (promo.maxDiscountKobo !== null) discount = Math.min(discount, promo.maxDiscountKobo);
  discount = Math.min(discount, subtotalKobo); // never more than the food
  return { ok: true, discountKobo: discount };
}

export type OrderTotals = {
  subtotalKobo: number;
  deliveryFeeKobo: number;
  serviceFeeKobo: number;
  discountKobo: number;
  totalKobo: number;
  commissionRateBps: number;
  commissionKobo: number;
  restaurantEarningKobo: number;
};

export function computeTotals(input: {
  subtotalKobo: number;
  deliveryFeeKobo: number;
  serviceFeeKobo: number;
  commissionRateBps: number;
  discountKobo?: number;
  discountPaidBy?: "platform" | "restaurant";
  /** Extra discount ChopNow pays for (loyalty points). Never reduces the restaurant's earnings. */
  platformDiscountKobo?: number;
}): OrderTotals {
  const promoDiscount = input.discountKobo ?? 0;
  const discount = promoDiscount + (input.platformDiscountKobo ?? 0);
  const commissionBase =
    input.discountPaidBy === "restaurant" ? input.subtotalKobo - promoDiscount : input.subtotalKobo;
  const commission = Math.round((commissionBase * input.commissionRateBps) / 10_000);
  return {
    subtotalKobo: input.subtotalKobo,
    deliveryFeeKobo: input.deliveryFeeKobo,
    serviceFeeKobo: input.serviceFeeKobo,
    discountKobo: discount,
    totalKobo: Math.max(0, input.subtotalKobo + input.deliveryFeeKobo + input.serviceFeeKobo - discount),
    commissionRateBps: input.commissionRateBps,
    commissionKobo: commission,
    restaurantEarningKobo: commissionBase - commission,
  };
}

/** CN-261203-K7Q2: date in Lagos + 4 unambiguous characters. */
export function makeOrderNumber(now: Date, random: () => number = Math.random): string {
  const lagos = new Date(now.getTime() + 3_600_000);
  const ymd = lagos.toISOString().slice(2, 10).replace(/-/g, "");
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const tail = Array.from({ length: 4 }, () => alphabet[Math.floor(random() * alphabet.length)]).join("");
  return `CN-${ymd}-${tail}`;
}

/** Loyalty: 1 point per ₦100 of food on a delivered order; 1 point = ₦1 off. */
export const POINT_VALUE_KOBO = 100;
export const MIN_POINTS_TO_REDEEM = 100;
/** Points can pay for at most this share of the food (after any promo). */
export const MAX_POINTS_SHARE_BPS = 2000;

export function pointsEarned(subtotalKobo: number): number {
  return Math.floor(subtotalKobo / 10_000);
}

/** How many points this order may use, given the balance. */
export function pointsUsable(balance: number, subtotalKobo: number, otherDiscountKobo = 0): number {
  if (balance < MIN_POINTS_TO_REDEEM) return 0;
  const capKobo = Math.floor((Math.max(0, subtotalKobo - otherDiscountKobo) * MAX_POINTS_SHARE_BPS) / 10_000);
  return Math.max(0, Math.min(balance, Math.floor(capKobo / POINT_VALUE_KOBO)));
}

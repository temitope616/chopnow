import { describe, expect, it } from "vitest";
import { computeTotals, evaluatePromo, makeOrderNumber, type PromoRule } from "./totals";

const welcome: PromoRule = {
  code: "WELCOME10",
  discountType: "percentage",
  value: 1000,
  maxDiscountKobo: 150_000,
  minOrderKobo: 300_000,
  restaurantId: null,
};

describe("evaluatePromo", () => {
  it("applies a percentage", () => {
    expect(evaluatePromo(welcome, 800_000, "r1")).toEqual({ ok: true, discountKobo: 80_000 });
  });
  it("caps a percentage at the maximum", () => {
    expect(evaluatePromo(welcome, 5_000_000, "r1")).toEqual({ ok: true, discountKobo: 150_000 });
  });
  it("enforces the minimum order", () => {
    expect(evaluatePromo(welcome, 200_000, "r1").ok).toBe(false);
  });
  it("restricts restaurant promos to their restaurant", () => {
    expect(evaluatePromo({ ...welcome, restaurantId: "r2" }, 800_000, "r1").ok).toBe(false);
    expect(evaluatePromo({ ...welcome, restaurantId: "r1" }, 800_000, "r1").ok).toBe(true);
  });
  it("never discounts more than the food", () => {
    const fixed: PromoRule = {
      ...welcome,
      discountType: "fixed",
      value: 900_000,
      maxDiscountKobo: null,
      minOrderKobo: 0,
    };
    expect(evaluatePromo(fixed, 500_000, "r1")).toEqual({ ok: true, discountKobo: 500_000 });
  });
});

describe("computeTotals", () => {
  const base = { subtotalKobo: 800_000, deliveryFeeKobo: 120_000, serviceFeeKobo: 15_000, commissionRateBps: 1000 };

  it("matches the Phase 1 worked example", () => {
    expect(computeTotals(base)).toMatchObject({
      totalKobo: 935_000,
      commissionKobo: 80_000,
      restaurantEarningKobo: 720_000,
    });
  });
  it("platform promos don't reduce restaurant earnings", () => {
    const t = computeTotals({ ...base, discountKobo: 80_000, discountPaidBy: "platform" });
    expect(t).toMatchObject({ totalKobo: 855_000, commissionKobo: 80_000, restaurantEarningKobo: 720_000 });
  });
  it("restaurant promos reduce the commission base", () => {
    const t = computeTotals({ ...base, discountKobo: 80_000, discountPaidBy: "restaurant" });
    expect(t).toMatchObject({ totalKobo: 855_000, commissionKobo: 72_000, restaurantEarningKobo: 648_000 });
  });
});

describe("makeOrderNumber", () => {
  it("uses the Lagos date and a readable suffix", () => {
    expect(makeOrderNumber(new Date("2026-12-03T23:30:00Z"), () => 0)).toBe("CN-261204-AAAA");
  });
});

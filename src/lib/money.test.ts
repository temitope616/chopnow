import { describe, expect, it } from "vitest";
import { applyBasisPoints, formatNaira, koboToNaira, nairaToKobo } from "./money";

describe("formatNaira", () => {
  it("formats whole naira without decimals", () => {
    expect(formatNaira(150_000)).toBe("₦1,500");
  });

  it("shows kobo when present", () => {
    expect(formatNaira(150_050)).toBe("₦1,500.50");
  });

  it("formats zero", () => {
    expect(formatNaira(0)).toBe("₦0");
  });

  it("rejects non-integer kobo", () => {
    expect(() => formatNaira(10.5)).toThrow(TypeError);
  });
});

describe("conversions", () => {
  it("converts naira to kobo, absorbing float noise", () => {
    expect(nairaToKobo(19.99)).toBe(1999);
    expect(nairaToKobo(0.1 + 0.2)).toBe(30);
  });

  it("round-trips", () => {
    expect(koboToNaira(nairaToKobo(2500))).toBe(2500);
  });
});

describe("applyBasisPoints", () => {
  it("computes 10% commission", () => {
    expect(applyBasisPoints(800_000, 1000)).toBe(80_000);
  });

  it("rounds to whole kobo", () => {
    expect(applyBasisPoints(333, 1000)).toBe(33);
    expect(applyBasisPoints(335, 1000)).toBe(34);
  });
});

import { describe, expect, it } from "vitest";
import { nigerianPhoneSchema, normalizeNigerianPhone } from "./validation";

describe("normalizeNigerianPhone", () => {
  it.each([
    ["08031234567", "+2348031234567"],
    ["0803 123 4567", "+2348031234567"],
    ["+234 803 123 4567", "+2348031234567"],
    ["2349061234567", "+2349061234567"],
    ["0701-234-5678", "+2347012345678"],
    ["0812 345 6789", "+2348123456789"],
  ])("normalises %s", (input, expected) => {
    expect(normalizeNigerianPhone(input)).toBe(expected);
  });

  it.each(["0803123456", "080312345678", "06031234567", "+4478031234567", "abc"])("rejects %s", (input) => {
    expect(normalizeNigerianPhone(input)).toBeNull();
  });
});

describe("nigerianPhoneSchema", () => {
  it("returns E.164 on success", () => {
    expect(nigerianPhoneSchema.parse(" 0803 123 4567 ")).toBe("+2348031234567");
  });

  it("gives a helpful message on failure", () => {
    const result = nigerianPhoneSchema.safeParse("12345");
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toMatch(/valid Nigerian mobile/);
  });
});

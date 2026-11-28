import { describe, expect, it } from "vitest";
import { priceLine, subtotal, type PricedItem } from "./pricing";

const jollof: PricedItem = {
  id: "jollof",
  restaurantId: "r1",
  name: "Jollof Rice",
  priceKobo: 450_000,
  isAvailable: true,
  options: [
    { id: "chicken", groupName: "Protein", name: "Chicken", priceKobo: 0, isRequiredGroup: true, maxSelect: 1 },
    { id: "turkey", groupName: "Protein", name: "Turkey", priceKobo: 150_000, isRequiredGroup: true, maxSelect: 1 },
    { id: "dodo", groupName: "Extras", name: "Dodo", priceKobo: 80_000, isRequiredGroup: false, maxSelect: 3 },
    { id: "slaw", groupName: "Extras", name: "Coleslaw", priceKobo: 50_000, isRequiredGroup: false, maxSelect: 3 },
  ],
};

describe("priceLine", () => {
  it("adds option prices to the base price and multiplies by quantity", () => {
    const r = priceLine({ foodItemId: "jollof", quantity: 2, optionIds: ["turkey", "dodo"] }, jollof);
    expect(r).toMatchObject({ ok: true, unitPriceKobo: 680_000, lineTotalKobo: 1_360_000 });
  });

  it("requires a choice from required groups", () => {
    const r = priceLine({ foodItemId: "jollof", quantity: 1, optionIds: ["dodo"] }, jollof);
    expect(r).toMatchObject({ ok: false, reason: "Choose a protein." });
  });

  it("enforces the maximum per group", () => {
    const r = priceLine({ foodItemId: "jollof", quantity: 1, optionIds: ["chicken", "turkey"] }, jollof);
    expect(r).toMatchObject({ ok: false, reason: "Choose up to 1 protein." });
  });

  it("ignores duplicate option ids instead of charging twice", () => {
    const r = priceLine({ foodItemId: "jollof", quantity: 1, optionIds: ["chicken", "dodo", "dodo"] }, jollof);
    expect(r).toMatchObject({ ok: true, unitPriceKobo: 530_000 });
  });

  it("rejects options that belong to another meal", () => {
    const r = priceLine({ foodItemId: "jollof", quantity: 1, optionIds: ["chicken", "someone-elses-option"] }, jollof);
    expect(r.ok).toBe(false);
  });

  it("rejects sold-out or missing meals and bad quantities", () => {
    expect(priceLine({ foodItemId: "x", quantity: 1, optionIds: [] }, undefined).ok).toBe(false);
    expect(
      priceLine({ foodItemId: "jollof", quantity: 1, optionIds: ["chicken"] }, { ...jollof, isAvailable: false }).ok,
    ).toBe(false);
    expect(priceLine({ foodItemId: "jollof", quantity: 0, optionIds: ["chicken"] }, jollof).ok).toBe(false);
    expect(priceLine({ foodItemId: "jollof", quantity: 21, optionIds: ["chicken"] }, jollof).ok).toBe(false);
  });

  it("subtotals only valid lines", () => {
    const lines = [
      priceLine({ foodItemId: "jollof", quantity: 1, optionIds: ["chicken"] }, jollof),
      priceLine({ foodItemId: "jollof", quantity: 1, optionIds: [] }, jollof),
    ];
    expect(subtotal(lines)).toBe(450_000);
  });
});

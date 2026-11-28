/**
 * Pure cart pricing. The server loads items and options from the database and
 * calls this; the browser never supplies prices. Phase 7 adds delivery and
 * service fees and promo codes on top of the subtotal computed here.
 */
export type PricedOption = {
  id: string;
  groupName: string;
  name: string;
  priceKobo: number;
  isRequiredGroup: boolean;
  maxSelect: number;
};
export type PricedItem = {
  id: string;
  restaurantId: string;
  name: string;
  priceKobo: number;
  isAvailable: boolean;
  options: PricedOption[];
};
export type CartLineInput = { foodItemId: string; quantity: number; optionIds: string[]; note?: string };

export type LineResult =
  | {
      ok: true;
      foodItemId: string;
      name: string;
      unitPriceKobo: number;
      quantity: number;
      lineTotalKobo: number;
      options: PricedOption[];
      note?: string;
    }
  | { ok: false; foodItemId: string; name?: string; reason: string };

export const MAX_QUANTITY = 20;

/** Validates one line's option choices against the item's groups and prices it. */
export function priceLine(line: CartLineInput, item: PricedItem | undefined): LineResult {
  if (!item) return { ok: false, foodItemId: line.foodItemId, reason: "This meal is no longer on the menu." };
  if (!item.isAvailable) return { ok: false, foodItemId: item.id, name: item.name, reason: "Sold out right now." };
  if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > MAX_QUANTITY) {
    return { ok: false, foodItemId: item.id, name: item.name, reason: `Choose between 1 and ${MAX_QUANTITY}.` };
  }
  const chosen = [...new Set(line.optionIds)].map((id) => item.options.find((o) => o.id === id));
  if (chosen.some((o) => !o))
    return { ok: false, foodItemId: item.id, name: item.name, reason: "Some choices are no longer available." };
  const picked = chosen as PricedOption[];

  const groups = new Map<string, PricedOption[]>();
  for (const o of item.options) groups.set(o.groupName, [...(groups.get(o.groupName) ?? []), o]);
  for (const [group, options] of groups) {
    const count = picked.filter((p) => p.groupName === group).length;
    const required = options.some((o) => o.isRequiredGroup);
    const max = Math.max(...options.map((o) => o.maxSelect));
    if (required && count === 0)
      return { ok: false, foodItemId: item.id, name: item.name, reason: `Choose a ${group.toLowerCase()}.` };
    if (count > max)
      return { ok: false, foodItemId: item.id, name: item.name, reason: `Choose up to ${max} ${group.toLowerCase()}.` };
  }

  const unit = item.priceKobo + picked.reduce((sum, o) => sum + o.priceKobo, 0);
  return {
    ok: true,
    foodItemId: item.id,
    name: item.name,
    unitPriceKobo: unit,
    quantity: line.quantity,
    lineTotalKobo: unit * line.quantity,
    options: picked,
    note: line.note?.slice(0, 200),
  };
}

export function subtotal(lines: LineResult[]): number {
  return lines.reduce((sum, l) => sum + (l.ok ? l.lineTotalKobo : 0), 0);
}

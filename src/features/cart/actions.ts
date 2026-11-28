"use server";

import { z } from "zod";
import { getDeliveryQuoter } from "@/features/catalog/delivery";
import { loadItemsForPricing } from "@/features/catalog/queries";
import { db } from "@/db";
import { priceLine, subtotal, type LineResult } from "./pricing";

const linesSchema = z
  .array(
    z.object({
      key: z.string().max(400),
      foodItemId: z.uuid(),
      quantity: z.number().int(),
      optionIds: z.array(z.uuid()).max(20),
      note: z.string().max(200).optional(),
    }),
  )
  .max(50);

export type PricedCart = {
  restaurant: { id: string; name: string; slug: string } | null;
  lines: (LineResult & { key: string; slug?: string; imageUrl?: string | null })[];
  subtotalKobo: number;
  deliveryFeeKobo: number;
  deliveryEstimated: boolean;
  serviceFeeKobo: number;
  area: string | null;
  mixedRestaurants: boolean;
};

/**
 * Prices a guest cart from the database. Read-only and safe to call by anyone:
 * it ignores anything price-like the browser might send and only uses IDs.
 */
export async function priceGuestCart(input: unknown): Promise<PricedCart> {
  const parsed = linesSchema.safeParse(input);
  const lines = parsed.success ? parsed.data : [];
  const items = await loadItemsForPricing([...new Set(lines.map((l) => l.foodItemId))]);
  const byId = new Map(items.map((i) => [i.id, i]));

  const priced = lines.map((l) => {
    const item = byId.get(l.foodItemId);
    return {
      ...priceLine(l, item),
      key: l.key,
      slug: item ? `/restaurants/${item.restaurantSlug}/food/${item.slug}` : undefined,
      imageUrl: item?.imageUrl,
    };
  });

  const restaurantIds = [...new Set(items.map((i) => i.restaurantId))];
  const first = items[0];
  const [quoter, settings, restaurantRow] = await Promise.all([
    getDeliveryQuoter(),
    db.query.platformSettings.findFirst({ columns: { serviceFeeKobo: true } }),
    first
      ? db.query.restaurants.findFirst({
          columns: { zoneId: true },
          where: (r, { eq }) => eq(r.id, first.restaurantId),
        })
      : null,
  ]);
  const delivery = quoter.quote(restaurantRow?.zoneId ?? null);
  const sub = subtotal(priced);

  return {
    restaurant: first ? { id: first.restaurantId, name: first.restaurantName, slug: first.restaurantSlug } : null,
    lines: priced,
    subtotalKobo: sub,
    deliveryFeeKobo: sub > 0 ? delivery.feeKobo : 0,
    deliveryEstimated: delivery.estimated,
    serviceFeeKobo: sub > 0 ? (settings?.serviceFeeKobo ?? 0) : 0,
    area: quoter.area,
    mixedRestaurants: restaurantIds.length > 1,
  };
}

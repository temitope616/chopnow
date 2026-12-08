import "server-only";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { cache } from "react";
import { db, schema } from "@/db";

const AREA_COOKIE = "chopnow_area";

/** The area the visitor picked in the location selector, if any. */
export async function getCustomerArea(): Promise<string | null> {
  const raw = (await cookies()).get(AREA_COOKIE)?.value;
  if (!raw) return null;
  const area = decodeURIComponent(raw).trim();
  return area.length > 0 && area.length <= 60 ? area : null;
}

/** Zones, rates and the fallback fee, loaded once per request. */
const loadPricing = cache(async () => {
  const [zones, rates, settings] = await Promise.all([
    db.select({ id: schema.deliveryZones.id, areas: schema.deliveryZones.areas }).from(schema.deliveryZones),
    db.select().from(schema.deliveryRates),
    db.query.platformSettings.findFirst({ columns: { defaultDeliveryFeeKobo: true } }),
  ]);
  const rateMap = new Map(rates.map((r) => [`${r.fromZoneId}:${r.toZoneId}`, r.feeKobo]));
  return { zones, rateMap, fallback: settings?.defaultDeliveryFeeKobo ?? 150_000 };
});

export type DeliveryQuote = { feeKobo: number; estimated: boolean };

/**
 * Delivery fee from the restaurant's zone to the customer's area.
 * `estimated` is true when the customer hasn't picked an area (or it isn't in
 * any zone), in which case the fallback fee from Settings is shown.
 */
export async function getDeliveryQuoter() {
  return quoterForArea(await getCustomerArea());
}

/** Same as getDeliveryQuoter, for an explicit area (e.g. the delivery address at checkout). */
export async function quoterForArea(area: string | null) {
  const { zones, rateMap, fallback } = await loadPricing();
  const customerZone = area
    ? zones.find((z) => z.areas.some((a) => a.toLowerCase() === area.toLowerCase()))
    : undefined;
  return {
    area,
    quote(restaurantZoneId: string | null): DeliveryQuote {
      if (!customerZone || !restaurantZoneId) return { feeKobo: fallback, estimated: true };
      const fee = rateMap.get(`${restaurantZoneId}:${customerZone.id}`);
      return fee === undefined ? { feeKobo: fallback, estimated: true } : { feeKobo: fee, estimated: false };
    },
  };
}

/** Every area customers can pick, from the delivery zones of live cities (admin-editable). */
export const getDeliveryAreas = cache(async () => {
  const rows = await db
    .select({ city: schema.cities.name, state: schema.cities.state, areas: schema.deliveryZones.areas })
    .from(schema.deliveryZones)
    .innerJoin(schema.cities, eq(schema.cities.id, schema.deliveryZones.cityId))
    .where(eq(schema.cities.isActive, true));
  const out: { city: string; state: string; area: string }[] = [];
  for (const r of rows) for (const area of r.areas) out.push({ city: r.city, state: r.state, area });
  return out.sort((a, b) => a.city.localeCompare(b.city) || a.area.localeCompare(b.area));
});

/**
 * Seeds Lagos, delivery zones and rates, food categories, platform settings
 * and the demo restaurants. Safe to run more than once: existing rows (matched
 * by slug or name) are left alone.
 *   npm run db:seed
 */
import { and, eq } from "drizzle-orm";
import { db, schema } from "../src/db";
import { slugify } from "../src/lib/slug";
import * as data from "./seed-data";

async function main() {
  await db.insert(schema.platformSettings).values({ id: 1 }).onConflictDoNothing();

  const [lagos] = await db
    .insert(schema.cities)
    .values({ name: "Lagos", state: "Lagos", slug: "lagos" })
    .onConflictDoUpdate({ target: schema.cities.slug, set: { isActive: true } })
    .returning();

  const zoneIds: Record<string, string> = {};
  for (const zone of data.zones) {
    const found = await db.query.deliveryZones.findFirst({
      where: and(eq(schema.deliveryZones.cityId, lagos.id), eq(schema.deliveryZones.name, zone.name)),
    });
    const row =
      found ??
      (
        await db
          .insert(schema.deliveryZones)
          .values({ cityId: lagos.id, name: zone.name, areas: [...zone.areas] })
          .returning()
      )[0];
    zoneIds[zone.name] = row.id;
  }

  const zoneNames = data.zones.map((z) => z.name);
  for (const [i, from] of zoneNames.entries()) {
    for (const [j, to] of zoneNames.entries()) {
      await db
        .insert(schema.deliveryRates)
        .values({ fromZoneId: zoneIds[from], toZoneId: zoneIds[to], feeKobo: data.naira(data.rateMatrix[i][j]) })
        .onConflictDoNothing();
    }
  }

  const categoryIds: Record<string, string> = {};
  for (const [i, c] of data.foodCategories.entries()) {
    const [row] = await db
      .insert(schema.foodCategories)
      .values({ name: c.name, slug: c.slug, sortOrder: i })
      .onConflictDoUpdate({ target: schema.foodCategories.slug, set: { name: c.name } })
      .returning();
    categoryIds[c.slug] = row.id;
  }

  for (const promo of data.demoPromos) {
    await db.insert(schema.promoCodes).values(promo).onConflictDoNothing();
  }

  let created = 0;
  for (const r of data.restaurants) {
    const exists = await db.query.restaurants.findFirst({ where: eq(schema.restaurants.slug, r.slug) });
    if (exists) continue;
    await db.transaction(async (tx) => {
      const [restaurant] = await tx
        .insert(schema.restaurants)
        .values({
          slug: r.slug,
          name: r.name,
          description: r.description,
          cityId: lagos.id,
          zoneId: zoneIds[r.zone],
          area: r.area,
          street: r.street,
          status: "approved",
          isDemo: true,
          isFeatured: data.featuredRestaurants.includes(r.slug),
          openingHours: r.hours,
          prepTimeMin: r.prepTimeMin,
          cuisineTags: r.cuisine,
        })
        .returning();

      for (const [si, section] of r.sections.entries()) {
        const [sec] = await tx
          .insert(schema.menuSections)
          .values({ restaurantId: restaurant.id, name: section.name, sortOrder: si })
          .returning();
        for (const [ii, item] of section.items.entries()) {
          const [food] = await tx
            .insert(schema.foodItems)
            .values({
              restaurantId: restaurant.id,
              menuSectionId: sec.id,
              foodCategoryId: categoryIds[item.category],
              name: item.name,
              slug: slugify(item.name),
              description: item.description,
              priceKobo: data.naira(item.price),
              portionLabel: item.portion,
              isFeatured: data.featuredItems.includes(item.name),
              sortOrder: ii,
            })
            .returning();
          if (item.options?.length) {
            await tx.insert(schema.foodItemOptions).values(
              item.options.map((o, oi) => ({
                foodItemId: food.id,
                groupName: o.group,
                name: o.name,
                priceKobo: data.naira(o.price),
                isRequiredGroup: o.required ?? false,
                maxSelect: o.max ?? 1,
                sortOrder: oi,
              })),
            );
          }
        }
      }
    });
    created++;
  }

  console.log(
    `Seed complete: Lagos, ${data.zones.length} zones, ${data.foodCategories.length} categories, ${created} new demo restaurants.`,
  );
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

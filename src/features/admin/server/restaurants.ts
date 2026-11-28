import "server-only";
import { and, asc, count, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import type { RestaurantStatusValue } from "@/db/schema";
import { PAGE_SIZE } from "../components/list-tools";

const { restaurants, restaurantMembers, user, foodItems, menuSections, deliveryZones, cities } = schema;

export async function listRestaurants({ q, status, page }: { q?: string; status?: string; page: number }) {
  const where: SQL[] = [];
  if (q) where.push(or(ilike(restaurants.name, `%${q}%`), ilike(restaurants.area, `%${q}%`))!);
  if (status && restaurants.status.enumValues.includes(status as RestaurantStatusValue)) {
    where.push(eq(restaurants.status, status as RestaurantStatusValue));
  }
  const rows = await db
    .select({
      id: restaurants.id,
      name: restaurants.name,
      slug: restaurants.slug,
      area: restaurants.area,
      status: restaurants.status,
      isOpen: restaurants.isOpen,
      isDemo: restaurants.isDemo,
      isFeatured: restaurants.isFeatured,
      createdAt: restaurants.createdAt,
      items: count(foodItems.id),
    })
    .from(restaurants)
    .leftJoin(foodItems, eq(foodItems.restaurantId, restaurants.id))
    .where(where.length ? and(...where) : undefined)
    .groupBy(restaurants.id)
    .orderBy(desc(restaurants.createdAt))
    .limit(PAGE_SIZE + 1)
    .offset((page - 1) * PAGE_SIZE);
  return { rows: rows.slice(0, PAGE_SIZE), hasNext: rows.length > PAGE_SIZE };
}

export async function getRestaurant(id: string) {
  return db.query.restaurants.findFirst({ where: eq(restaurants.id, id) });
}

export async function getRestaurantMembers(restaurantId: string) {
  return db
    .select({ id: restaurantMembers.id, role: restaurantMembers.memberRole, name: user.name, email: user.email })
    .from(restaurantMembers)
    .innerJoin(user, eq(user.id, restaurantMembers.userId))
    .where(eq(restaurantMembers.restaurantId, restaurantId))
    .orderBy(asc(user.name));
}

export async function getZoneOptions() {
  const rows = await db
    .select({ id: deliveryZones.id, name: deliveryZones.name, city: cities.name, cityId: cities.id })
    .from(deliveryZones)
    .innerJoin(cities, eq(cities.id, deliveryZones.cityId))
    .orderBy(asc(cities.name), asc(deliveryZones.name));
  return rows;
}

export async function getRestaurantMenu(restaurantId: string) {
  const [sections, items] = await Promise.all([
    db
      .select()
      .from(menuSections)
      .where(eq(menuSections.restaurantId, restaurantId))
      .orderBy(asc(menuSections.sortOrder)),
    db
      .select()
      .from(foodItems)
      .where(eq(foodItems.restaurantId, restaurantId))
      .orderBy(asc(foodItems.sortOrder), asc(foodItems.name)),
  ]);
  return { sections, items };
}

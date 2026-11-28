import "server-only";
import { and, asc, desc, eq, ilike, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { PAGE_SIZE } from "../components/list-tools";

const { foodItems, restaurants, foodCategories, foodItemOptions, menuSections } = schema;

export async function getCategoryOptions() {
  const rows = await db
    .select({ id: foodCategories.id, name: foodCategories.name })
    .from(foodCategories)
    .orderBy(asc(foodCategories.sortOrder));
  return rows.map((r) => ({ value: r.id, label: r.name }));
}

export async function getSectionOptions(restaurantId: string) {
  const rows = await db
    .select({ id: menuSections.id, name: menuSections.name })
    .from(menuSections)
    .where(eq(menuSections.restaurantId, restaurantId))
    .orderBy(asc(menuSections.sortOrder));
  return rows.map((r) => ({ value: r.id, label: r.name }));
}

export async function listAllFoodItems({
  q,
  state,
  restaurantId,
  page,
}: {
  q?: string;
  state?: string;
  restaurantId?: string;
  page: number;
}) {
  const where: SQL[] = [];
  if (q) where.push(ilike(foodItems.name, `%${q}%`));
  if (restaurantId) where.push(eq(foodItems.restaurantId, restaurantId));
  if (state === "available") where.push(and(eq(foodItems.isAvailable, true), eq(foodItems.isRemoved, false))!);
  if (state === "unavailable") where.push(eq(foodItems.isAvailable, false));
  if (state === "removed") where.push(eq(foodItems.isRemoved, true));
  const rows = await db
    .select({
      id: foodItems.id,
      name: foodItems.name,
      priceKobo: foodItems.priceKobo,
      isAvailable: foodItems.isAvailable,
      isRemoved: foodItems.isRemoved,
      isFeatured: foodItems.isFeatured,
      restaurantId: restaurants.id,
      restaurantName: restaurants.name,
      category: foodCategories.name,
    })
    .from(foodItems)
    .innerJoin(restaurants, eq(restaurants.id, foodItems.restaurantId))
    .leftJoin(foodCategories, eq(foodCategories.id, foodItems.foodCategoryId))
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(foodItems.updatedAt))
    .limit(PAGE_SIZE + 1)
    .offset((page - 1) * PAGE_SIZE);
  return { rows: rows.slice(0, PAGE_SIZE), hasNext: rows.length > PAGE_SIZE };
}

export async function getFoodItemWithOptions(id: string) {
  const item = await db.query.foodItems.findFirst({
    where: eq(foodItems.id, id),
    with: { restaurant: { columns: { id: true, name: true } } },
  });
  if (!item) return null;
  const options = await db
    .select()
    .from(foodItemOptions)
    .where(eq(foodItemOptions.foodItemId, id))
    .orderBy(asc(foodItemOptions.groupName), asc(foodItemOptions.sortOrder));
  return { item, options };
}

export async function getRestaurantOptions() {
  const rows = await db
    .select({ id: restaurants.id, name: restaurants.name })
    .from(restaurants)
    .orderBy(asc(restaurants.name));
  return rows.map((r) => ({ value: r.id, label: r.name }));
}

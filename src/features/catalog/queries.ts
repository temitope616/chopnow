import "server-only";
import { and, asc, count, desc, eq, gte, ilike, inArray, isNull, lte, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";

const {
  restaurants,
  cities,
  foodItems,
  foodCategories,
  foodItemOptions,
  menuSections,
  orderItems,
  promoCodes,
  reviews,
  user,
} = schema;

/** What every public query requires: an approved restaurant in a live city. */
const publicRestaurant = and(eq(restaurants.status, "approved"), eq(cities.isActive, true));
/** And for meals: not taken down by an admin. */
const publicItem = and(publicRestaurant, eq(foodItems.isRemoved, false));

const restaurantCard = {
  id: restaurants.id,
  slug: restaurants.slug,
  name: restaurants.name,
  description: restaurants.description,
  coverUrl: restaurants.coverUrl,
  logoUrl: restaurants.logoUrl,
  area: restaurants.area,
  zoneId: restaurants.zoneId,
  cuisineTags: restaurants.cuisineTags,
  prepTimeMin: restaurants.prepTimeMin,
  isOpen: restaurants.isOpen,
  isDemo: restaurants.isDemo,
  isFeatured: restaurants.isFeatured,
  openingHours: restaurants.openingHours,
  ratingAvg: restaurants.ratingAvg,
  ratingCount: restaurants.ratingCount,
};

export async function getCategories() {
  return db
    .select({ id: foodCategories.id, name: foodCategories.name, slug: foodCategories.slug })
    .from(foodCategories)
    .where(eq(foodCategories.isActive, true))
    .orderBy(asc(foodCategories.sortOrder));
}

export async function getCuisines(): Promise<string[]> {
  const rows = await db
    .selectDistinct({ tag: sql<string>`unnest(${restaurants.cuisineTags})` })
    .from(restaurants)
    .innerJoin(cities, eq(cities.id, restaurants.cityId))
    .where(publicRestaurant);
  return rows.map((r) => r.tag).sort((a, b) => a.localeCompare(b));
}

export type RestaurantFilters = { q?: string; cuisine?: string; sort?: "recommended" | "fastest" | "rating" };

export async function listPublicRestaurants(f: RestaurantFilters = {}, limit = 60) {
  const where: (SQL | undefined)[] = [publicRestaurant];
  if (f.q)
    where.push(
      or(
        ilike(restaurants.name, `%${f.q}%`),
        ilike(restaurants.area, `%${f.q}%`),
        sql`exists (select 1 from unnest(${restaurants.cuisineTags}) t where t ilike ${`%${f.q}%`})`,
      ),
    );
  if (f.cuisine) where.push(sql`${f.cuisine} = any(${restaurants.cuisineTags})`);
  const order =
    f.sort === "fastest"
      ? [asc(restaurants.prepTimeMin)]
      : f.sort === "rating"
        ? [sql`${restaurants.ratingAvg} desc nulls last`, desc(restaurants.ratingCount)]
        : [desc(restaurants.isFeatured), desc(restaurants.isOpen), asc(restaurants.name)];
  return db
    .select(restaurantCard)
    .from(restaurants)
    .innerJoin(cities, eq(cities.id, restaurants.cityId))
    .where(and(...where))
    .orderBy(...order)
    .limit(limit);
}
export type RestaurantCardData = Awaited<ReturnType<typeof listPublicRestaurants>>[number];

const foodCard = {
  id: foodItems.id,
  slug: foodItems.slug,
  name: foodItems.name,
  description: foodItems.description,
  priceKobo: foodItems.priceKobo,
  compareAtPriceKobo: foodItems.compareAtPriceKobo,
  imageUrl: foodItems.imageUrl,
  isAvailable: foodItems.isAvailable,
  isFeatured: foodItems.isFeatured,
  portionLabel: foodItems.portionLabel,
  categorySlug: foodCategories.slug,
  restaurantSlug: restaurants.slug,
  restaurantName: restaurants.name,
  restaurantIsDemo: restaurants.isDemo,
};

export type FoodFilters = {
  q?: string;
  category?: string;
  minKobo?: number;
  maxKobo?: number;
  sort?: "recommended" | "popular" | "price_asc" | "price_desc";
};

/** Meal search. "Most ordered" uses real order counts, so it means nothing until orders exist. */
export async function searchFood(f: FoodFilters = {}, limit = 60) {
  const orders = db
    .select({ foodItemId: orderItems.foodItemId, n: count().as("n") })
    .from(orderItems)
    .groupBy(orderItems.foodItemId)
    .as("order_counts");

  const where: (SQL | undefined)[] = [publicItem];
  if (f.q)
    where.push(
      or(
        ilike(foodItems.name, `%${f.q}%`),
        ilike(foodItems.description, `%${f.q}%`),
        ilike(restaurants.name, `%${f.q}%`),
      ),
    );
  if (f.category) where.push(eq(foodCategories.slug, f.category));
  if (f.minKobo !== undefined) where.push(gte(foodItems.priceKobo, f.minKobo));
  if (f.maxKobo !== undefined) where.push(lte(foodItems.priceKobo, f.maxKobo));

  const order =
    f.sort === "price_asc"
      ? [asc(foodItems.priceKobo)]
      : f.sort === "price_desc"
        ? [desc(foodItems.priceKobo)]
        : f.sort === "popular"
          ? [sql`coalesce(${orders.n}, 0) desc`, desc(foodItems.isFeatured)]
          : [
              desc(foodItems.isAvailable),
              desc(foodItems.isFeatured),
              desc(restaurants.isFeatured),
              asc(foodItems.name),
            ];

  return db
    .select(foodCard)
    .from(foodItems)
    .innerJoin(restaurants, eq(restaurants.id, foodItems.restaurantId))
    .innerJoin(cities, eq(cities.id, restaurants.cityId))
    .leftJoin(foodCategories, eq(foodCategories.id, foodItems.foodCategoryId))
    .leftJoin(orders, eq(orders.foodItemId, foodItems.id))
    .where(and(...where))
    .orderBy(...order)
    .limit(limit);
}
export type FoodCardData = Awaited<ReturnType<typeof searchFood>>[number];

export async function getRestaurantPage(slug: string) {
  const [restaurant] = await db
    .select({
      ...restaurantCard,
      street: restaurants.street,
      phone: restaurants.phone,
      minOrderKobo: restaurants.minOrderKobo,
      city: cities.name,
    })
    .from(restaurants)
    .innerJoin(cities, eq(cities.id, restaurants.cityId))
    .where(and(publicRestaurant, eq(restaurants.slug, slug)));
  if (!restaurant) return null;

  const [sections, items, recentReviews] = await Promise.all([
    db
      .select()
      .from(menuSections)
      .where(eq(menuSections.restaurantId, restaurant.id))
      .orderBy(asc(menuSections.sortOrder)),
    db
      .select({ ...foodCard, menuSectionId: foodItems.menuSectionId })
      .from(foodItems)
      .innerJoin(restaurants, eq(restaurants.id, foodItems.restaurantId))
      .innerJoin(cities, eq(cities.id, restaurants.cityId))
      .leftJoin(foodCategories, eq(foodCategories.id, foodItems.foodCategoryId))
      .where(and(publicItem, eq(foodItems.restaurantId, restaurant.id)))
      .orderBy(asc(foodItems.sortOrder), asc(foodItems.name)),
    db
      .select({
        id: reviews.id,
        rating: reviews.rating,
        comment: reviews.comment,
        createdAt: reviews.createdAt,
        name: user.name,
      })
      .from(reviews)
      .innerJoin(user, eq(user.id, reviews.customerId))
      .where(and(eq(reviews.restaurantId, restaurant.id), eq(reviews.isHidden, false)))
      .orderBy(desc(reviews.createdAt))
      .limit(10),
  ]);
  return { restaurant, sections, items, reviews: recentReviews };
}

export async function getFoodPage(restaurantSlug: string, foodSlug: string) {
  const [row] = await db
    .select({
      ...foodCard,
      restaurantId: restaurants.id,
      restaurantZoneId: restaurants.zoneId,
      restaurantIsOpen: restaurants.isOpen,
      restaurantHours: restaurants.openingHours,
      restaurantPrepTime: restaurants.prepTimeMin,
      categoryName: foodCategories.name,
    })
    .from(foodItems)
    .innerJoin(restaurants, eq(restaurants.id, foodItems.restaurantId))
    .innerJoin(cities, eq(cities.id, restaurants.cityId))
    .leftJoin(foodCategories, eq(foodCategories.id, foodItems.foodCategoryId))
    .where(and(publicItem, eq(restaurants.slug, restaurantSlug), eq(foodItems.slug, foodSlug)));
  if (!row) return null;
  const options = await db
    .select({
      id: foodItemOptions.id,
      groupName: foodItemOptions.groupName,
      name: foodItemOptions.name,
      priceKobo: foodItemOptions.priceKobo,
      isRequiredGroup: foodItemOptions.isRequiredGroup,
      maxSelect: foodItemOptions.maxSelect,
    })
    .from(foodItemOptions)
    .where(eq(foodItemOptions.foodItemId, row.id))
    .orderBy(asc(foodItemOptions.sortOrder));
  return { food: row, options };
}

/** Live promo codes customers can use. Expired, used-up and paused codes are excluded. */
export async function getActiveOffers(limit = 12) {
  return db
    .select({
      id: promoCodes.id,
      code: promoCodes.code,
      description: promoCodes.description,
      discountType: promoCodes.discountType,
      value: promoCodes.value,
      maxDiscountKobo: promoCodes.maxDiscountKobo,
      minOrderKobo: promoCodes.minOrderKobo,
      expiresAt: promoCodes.expiresAt,
      restaurantName: restaurants.name,
      restaurantSlug: restaurants.slug,
    })
    .from(promoCodes)
    .leftJoin(restaurants, eq(restaurants.id, promoCodes.restaurantId))
    .where(
      and(
        eq(promoCodes.isActive, true),
        or(isNull(promoCodes.startsAt), lte(promoCodes.startsAt, sql`now()`)),
        or(isNull(promoCodes.expiresAt), gte(promoCodes.expiresAt, sql`now()`)),
        or(isNull(promoCodes.usageLimit), sql`${promoCodes.usedCount} < ${promoCodes.usageLimit}`),
        or(isNull(promoCodes.restaurantId), eq(restaurants.status, "approved")),
      ),
    )
    .orderBy(desc(promoCodes.createdAt))
    .limit(limit);
}
export type OfferData = Awaited<ReturnType<typeof getActiveOffers>>[number];

/** Items and options for server-side cart pricing (Phase 6/7 reuse this). */
export async function loadItemsForPricing(ids: string[]) {
  if (ids.length === 0) return [];
  const [items, options] = await Promise.all([
    db
      .select({
        id: foodItems.id,
        restaurantId: foodItems.restaurantId,
        name: foodItems.name,
        priceKobo: foodItems.priceKobo,
        isAvailable: sql<boolean>`${foodItems.isAvailable} and not ${foodItems.isRemoved} and ${restaurants.status} = 'approved'`,
        restaurantName: restaurants.name,
        restaurantSlug: restaurants.slug,
        slug: foodItems.slug,
        imageUrl: foodItems.imageUrl,
      })
      .from(foodItems)
      .innerJoin(restaurants, eq(restaurants.id, foodItems.restaurantId))
      .where(inArray(foodItems.id, ids)),
    db.select().from(foodItemOptions).where(inArray(foodItemOptions.foodItemId, ids)),
  ]);
  return items.map((i) => ({ ...i, options: options.filter((o) => o.foodItemId === i.id) }));
}

/** Type-ahead suggestions: real meal and restaurant names that match what was typed. */
export async function searchSuggestions(q: string) {
  const term = `%${q.replace(/[%_\\]/g, "")}%`;
  const [meals, places] = await Promise.all([
    db
      .selectDistinct({ name: foodItems.name })
      .from(foodItems)
      .innerJoin(restaurants, eq(restaurants.id, foodItems.restaurantId))
      .innerJoin(cities, eq(cities.id, restaurants.cityId))
      .where(and(publicItem, ilike(foodItems.name, term)))
      .limit(5),
    db
      .select({ name: restaurants.name, slug: restaurants.slug })
      .from(restaurants)
      .innerJoin(cities, eq(cities.id, restaurants.cityId))
      .where(and(publicRestaurant, ilike(restaurants.name, term)))
      .limit(3),
  ]);
  return { meals: meals.map((m) => m.name), restaurants: places };
}

import { sql } from "drizzle-orm";
import { boolean, check, index, integer, pgTable, text, unique, uuid } from "drizzle-orm/pg-core";
import { id, timestamps } from "./columns";
import { restaurants } from "./restaurants";

/** Platform-wide categories shown on the homepage (Rice and Pasta, Swallow and Soups…). */
export const foodCategories = pgTable("food_categories", {
  id: id(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  ...timestamps,
});

/** A restaurant's own menu headings. */
export const menuSections = pgTable(
  "menu_sections",
  {
    id: id(),
    restaurantId: uuid("restaurant_id")
      .notNull()
      .references(() => restaurants.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    ...timestamps,
  },
  (t) => [index("menu_sections_restaurant_idx").on(t.restaurantId)],
);

export const foodItems = pgTable(
  "food_items",
  {
    id: id(),
    restaurantId: uuid("restaurant_id")
      .notNull()
      .references(() => restaurants.id, { onDelete: "cascade" }),
    menuSectionId: uuid("menu_section_id").references(() => menuSections.id, { onDelete: "set null" }),
    foodCategoryId: uuid("food_category_id").references(() => foodCategories.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description"),
    priceKobo: integer("price_kobo").notNull(),
    /** Deal: the old price, shown crossed out. Must be higher than priceKobo. */
    compareAtPriceKobo: integer("compare_at_price_kobo"),
    imageUrl: text("image_url"),
    portionLabel: text("portion_label"),
    isAvailable: boolean("is_available").notNull().default(true),
    isFeatured: boolean("is_featured").notNull().default(false),
    /** Set by admins to take down an inappropriate listing without deleting order history. */
    isRemoved: boolean("is_removed").notNull().default(false),
    removedReason: text("removed_reason"),
    sortOrder: integer("sort_order").notNull().default(0),
    ...timestamps,
  },
  (t) => [
    unique("food_items_restaurant_slug").on(t.restaurantId, t.slug),
    index("food_items_restaurant_idx").on(t.restaurantId, t.isAvailable),
    index("food_items_category_idx").on(t.foodCategoryId),
    check("price_positive", sql`${t.priceKobo} > 0`),
  ],
);

/** Choices on a meal, grouped: "Protein" (required, pick 1), "Extras" (optional, pick up to 3). */
export const foodItemOptions = pgTable(
  "food_item_options",
  {
    id: id(),
    foodItemId: uuid("food_item_id")
      .notNull()
      .references(() => foodItems.id, { onDelete: "cascade" }),
    groupName: text("group_name").notNull(),
    name: text("name").notNull(),
    priceKobo: integer("price_kobo").notNull().default(0),
    isRequiredGroup: boolean("is_required_group").notNull().default(false),
    maxSelect: integer("max_select").notNull().default(1),
    sortOrder: integer("sort_order").notNull().default(0),
    ...timestamps,
  },
  (t) => [
    index("food_item_options_item_idx").on(t.foodItemId),
    check("option_price_non_negative", sql`${t.priceKobo} >= 0`),
  ],
);

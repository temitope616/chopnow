import { sql } from "drizzle-orm";
import { boolean, check, index, integer, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { id, timestamps } from "./columns";
import { discountType, ticketStatus } from "./enums";
import { foodItems } from "./menu";
import { restaurants } from "./restaurants";

export const promoCodes = pgTable(
  "promo_codes",
  {
    id: id(),
    /** Stored uppercase. */
    code: text("code").notNull().unique(),
    description: text("description"),
    discountType: discountType("discount_type").notNull(),
    /** Basis points for percentage (1000 = 10%), kobo for fixed. */
    value: integer("value").notNull(),
    maxDiscountKobo: integer("max_discount_kobo"),
    minOrderKobo: integer("min_order_kobo").notNull().default(0),
    startsAt: timestamp("starts_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    usageLimit: integer("usage_limit"),
    perUserLimit: integer("per_user_limit").notNull().default(1),
    usedCount: integer("used_count").notNull().default(0),
    /** Null = platform-wide (funded by ChopNow). */
    restaurantId: uuid("restaurant_id").references(() => restaurants.id, { onDelete: "cascade" }),
    isActive: boolean("is_active").notNull().default(true),
    ...timestamps,
  },
  (t) => [check("promo_value_positive", sql`${t.value} > 0`)],
);

/** Reviews are only created from delivered orders (enforced in Phase 8). Never seeded. */
export const reviews = pgTable(
  "reviews",
  {
    id: id(),
    orderId: uuid("order_id").notNull().unique(),
    customerId: text("customer_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    restaurantId: uuid("restaurant_id")
      .notNull()
      .references(() => restaurants.id, { onDelete: "cascade" }),
    rating: integer("rating").notNull(),
    comment: text("comment"),
    isHidden: boolean("is_hidden").notNull().default(false),
    ...timestamps,
  },
  (t) => [index("reviews_restaurant_idx").on(t.restaurantId), check("rating_range", sql`${t.rating} between 1 and 5`)],
);

export const favourites = pgTable(
  "favourites",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    restaurantId: uuid("restaurant_id").references(() => restaurants.id, { onDelete: "cascade" }),
    foodItemId: uuid("food_item_id").references(() => foodItems.id, { onDelete: "cascade" }),
    ...timestamps,
  },
  (t) => [
    unique("favourite_restaurant_unique").on(t.userId, t.restaurantId),
    unique("favourite_food_unique").on(t.userId, t.foodItemId),
    check("favourite_one_target", sql`(${t.restaurantId} is null) <> (${t.foodItemId} is null)`),
  ],
);

export const notifications = pgTable(
  "notifications",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    title: text("title").notNull(),
    body: text("body"),
    link: text("link"),
    readAt: timestamp("read_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [index("notifications_user_idx").on(t.userId, t.readAt)],
);

export const supportTickets = pgTable(
  "support_tickets",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    orderId: uuid("order_id"),
    subject: text("subject").notNull(),
    message: text("message").notNull(),
    status: ticketStatus("status").notNull().default("open"),
    adminReply: text("admin_reply"),
    assignedTo: text("assigned_to").references(() => user.id, { onDelete: "set null" }),
    ...timestamps,
  },
  (t) => [index("support_tickets_status_idx").on(t.status)],
);

import { boolean, index, integer, pgTable, text, unique, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { check } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { id, timestamps } from "./columns";

export const cities = pgTable("cities", {
  id: id(),
  name: text("name").notNull(),
  state: text("state").notNull(),
  slug: text("slug").notNull().unique(),
  isActive: boolean("is_active").notNull().default(true),
  ...timestamps,
});

/** A group of neighbouring areas priced the same, e.g. "Mainland Central" = Yaba, Surulere. */
export const deliveryZones = pgTable("delivery_zones", {
  id: id(),
  cityId: uuid("city_id")
    .notNull()
    .references(() => cities.id, { onDelete: "restrict" }),
  name: text("name").notNull(),
  areas: text("areas")
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
  ...timestamps,
});

/** Delivery fee from a restaurant's zone to a customer's zone. */
export const deliveryRates = pgTable(
  "delivery_rates",
  {
    id: id(),
    fromZoneId: uuid("from_zone_id")
      .notNull()
      .references(() => deliveryZones.id, { onDelete: "cascade" }),
    toZoneId: uuid("to_zone_id")
      .notNull()
      .references(() => deliveryZones.id, { onDelete: "cascade" }),
    feeKobo: integer("fee_kobo").notNull(),
    ...timestamps,
  },
  (t) => [
    unique("delivery_rates_pair").on(t.fromZoneId, t.toZoneId),
    check("fee_non_negative", sql`${t.feeKobo} >= 0`),
  ],
);

export const addresses = pgTable(
  "addresses",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    label: text("label").notNull().default("Home"),
    fullName: text("full_name").notNull(),
    phone: text("phone").notNull(),
    state: text("state").notNull(),
    city: text("city").notNull(),
    area: text("area").notNull(),
    street: text("street").notNull(),
    directions: text("directions"),
    isDefault: boolean("is_default").notNull().default(false),
    ...timestamps,
  },
  (t) => [index("addresses_user_idx").on(t.userId)],
);

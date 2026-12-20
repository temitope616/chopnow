import { sql } from "drizzle-orm";
import {
  boolean,
  customType,
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import { id, timestamps } from "./columns";
import { kycStatus, memberRole, payoutStatus, restaurantStatus } from "./enums";
import { cities, deliveryZones } from "./locations";

/** Per-weekday opening hours, "HH:MM" 24h. A missing day means closed. */
export type OpeningHours = Partial<
  Record<"mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun", { open: string; close: string }>
>;

export const restaurants = pgTable(
  "restaurants",
  {
    id: id(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    description: text("description"),
    logoUrl: text("logo_url"),
    coverUrl: text("cover_url"),
    cityId: uuid("city_id")
      .notNull()
      .references(() => cities.id, { onDelete: "restrict" }),
    zoneId: uuid("zone_id").references(() => deliveryZones.id, { onDelete: "set null" }),
    area: text("area").notNull(),
    street: text("street").notNull(),
    phone: text("phone"),
    email: text("email"),
    status: restaurantStatus("status").notNull().default("pending_review"),
    statusReason: text("status_reason"),
    isDemo: boolean("is_demo").notNull().default(false),
    isOpen: boolean("is_open").notNull().default(true),
    isFeatured: boolean("is_featured").notNull().default(false),
    openingHours: jsonb("opening_hours").$type<OpeningHours>().notNull().default({}),
    prepTimeMin: integer("prep_time_min").notNull().default(25),
    minOrderKobo: integer("min_order_kobo").notNull().default(0),
    cuisineTags: text("cuisine_tags")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    ratingAvg: numeric("rating_avg", { precision: 2, scale: 1, mode: "number" }),
    ratingCount: integer("rating_count").notNull().default(0),
    /** Owner identity check. Meals can only be added once this is "verified" (or the restaurant is a demo). */
    kycStatus: kycStatus("kyc_status").notNull().default("unverified"),
    /** Paystack Split: when set, Paystack pays the restaurant its share of card payments directly. */
    paystackSubaccountCode: text("paystack_subaccount_code"),
    settlementBankName: text("settlement_bank_name"),
    settlementAccountLast4: text("settlement_account_last4"),
    ...timestamps,
  },
  (t) => [
    index("restaurants_city_status_idx").on(t.cityId, t.status, t.isOpen),
    check("prep_time_positive", sql`${t.prepTimeMin} > 0`),
    check("min_order_non_negative", sql`${t.minOrderKobo} >= 0`),
  ],
);

export const restaurantMembers = pgTable(
  "restaurant_members",
  {
    id: id(),
    restaurantId: uuid("restaurant_id")
      .notNull()
      .references(() => restaurants.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    memberRole: memberRole("member_role").notNull().default("owner"),
    ...timestamps,
  },
  (t) => [
    unique("restaurant_member_unique").on(t.restaurantId, t.userId),
    index("restaurant_members_user_idx").on(t.userId),
  ],
);

export const restaurantPayouts = pgTable("restaurant_payouts", {
  id: id(),
  restaurantId: uuid("restaurant_id")
    .notNull()
    .references(() => restaurants.id, { onDelete: "restrict" }),
  periodStart: timestamp("period_start", { withTimezone: true }).notNull(),
  periodEnd: timestamp("period_end", { withTimezone: true }).notNull(),
  grossKobo: integer("gross_kobo").notNull(),
  commissionKobo: integer("commission_kobo").notNull(),
  netKobo: integer("net_kobo").notNull(),
  status: payoutStatus("status").notNull().default("pending"),
  bankReference: text("bank_reference"),
  paidAt: timestamp("paid_at", { withTimezone: true }),
  paidBy: text("paid_by").references(() => user.id, { onDelete: "set null" }),
  ...timestamps,
});

const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => "bytea" });

/**
 * A restaurant owner's identity check. Photos are stored in the database (not
 * public file storage) and are only served to admins.
 */
export const vendorVerifications = pgTable(
  "vendor_verifications",
  {
    id: id(),
    restaurantId: uuid("restaurant_id")
      .notNull()
      .references(() => restaurants.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    whatsapp: text("whatsapp").notNull(),
    idType: text("id_type").notNull(),
    idNumber: text("id_number").notNull(),
    selfie: bytea("selfie").notNull(),
    selfieType: text("selfie_type").notNull(),
    idImage: bytea("id_image"),
    idImageType: text("id_image_type"),
    status: kycStatus("status").notNull().default("pending"),
    reviewNote: text("review_note"),
    reviewedBy: text("reviewed_by").references(() => user.id, { onDelete: "set null" }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [index("vendor_verifications_restaurant_idx").on(t.restaurantId, t.createdAt)],
);

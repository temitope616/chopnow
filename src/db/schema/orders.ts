import { sql } from "drizzle-orm";
import { boolean, check, index, integer, jsonb, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { id, timestamps } from "./columns";
import { deliveryStatus, orderStatus, paymentMethod, paymentStatus, riderStatus } from "./enums";
import { cities } from "./locations";
import { foodItems } from "./menu";
import { promoCodes } from "./engagement";
import { restaurants } from "./restaurants";

export type AddressSnapshot = {
  fullName: string;
  phone: string;
  state: string;
  city: string;
  area: string;
  street: string;
  directions?: string | null;
};

export type OptionSnapshot = { id: string; groupName: string; name: string; priceKobo: number };

export const carts = pgTable("carts", {
  id: id(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  restaurantId: uuid("restaurant_id").references(() => restaurants.id, { onDelete: "set null" }),
  promoCodeId: uuid("promo_code_id").references(() => promoCodes.id, { onDelete: "set null" }),
  ...timestamps,
});

export const cartItems = pgTable(
  "cart_items",
  {
    id: id(),
    cartId: uuid("cart_id")
      .notNull()
      .references(() => carts.id, { onDelete: "cascade" }),
    foodItemId: uuid("food_item_id")
      .notNull()
      .references(() => foodItems.id, { onDelete: "cascade" }),
    quantity: integer("quantity").notNull().default(1),
    selectedOptionIds: uuid("selected_option_ids")
      .array()
      .notNull()
      .default(sql`'{}'::uuid[]`),
    note: text("note"),
    ...timestamps,
  },
  (t) => [check("cart_qty_range", sql`${t.quantity} between 1 and 20`)],
);

export const orders = pgTable(
  "orders",
  {
    id: id(),
    orderNumber: text("order_number").notNull().unique(),
    customerId: text("customer_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    restaurantId: uuid("restaurant_id")
      .notNull()
      .references(() => restaurants.id, { onDelete: "restrict" }),
    address: jsonb("address").$type<AddressSnapshot>().notNull(),
    status: orderStatus("status").notNull().default("pending_payment"),
    paymentMethod: paymentMethod("payment_method").notNull(),
    isPaid: boolean("is_paid").notNull().default(false),
    subtotalKobo: integer("subtotal_kobo").notNull(),
    deliveryFeeKobo: integer("delivery_fee_kobo").notNull(),
    serviceFeeKobo: integer("service_fee_kobo").notNull(),
    discountKobo: integer("discount_kobo").notNull().default(0),
    totalKobo: integer("total_kobo").notNull(),
    commissionRateBps: integer("commission_rate_bps").notNull(),
    commissionKobo: integer("commission_kobo").notNull(),
    restaurantEarningKobo: integer("restaurant_earning_kobo").notNull(),
    /** Loyalty points spent on this order (1 point = ₦1, paid for by ChopNow). */
    pointsRedeemed: integer("points_redeemed").notNull().default(0),
    /** Paid through Paystack Split: the restaurant was paid by Paystack, so no manual payout. */
    settledBySplit: boolean("settled_by_split").notNull().default(false),
    promoCodeId: uuid("promo_code_id").references(() => promoCodes.id, { onDelete: "set null" }),
    notes: text("notes"),
    cancelReason: text("cancel_reason"),
    cancelledBy: text("cancelled_by").references(() => user.id, { onDelete: "set null" }),
    placedAt: timestamp("placed_at", { withTimezone: true }),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index("orders_customer_idx").on(t.customerId, t.createdAt),
    index("orders_restaurant_status_idx").on(t.restaurantId, t.status),
    index("orders_status_idx").on(t.status),
    check("order_total_non_negative", sql`${t.totalKobo} >= 0`),
  ],
);

export const orderItems = pgTable("order_items", {
  id: id(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  foodItemId: uuid("food_item_id").references(() => foodItems.id, { onDelete: "set null" }),
  nameSnapshot: text("name_snapshot").notNull(),
  unitPriceKobo: integer("unit_price_kobo").notNull(),
  optionsSnapshot: jsonb("options_snapshot").$type<OptionSnapshot[]>().notNull().default([]),
  quantity: integer("quantity").notNull(),
  lineTotalKobo: integer("line_total_kobo").notNull(),
  note: text("note"),
  ...timestamps,
});

export const orderStatusHistory = pgTable(
  "order_status_history",
  {
    id: id(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    fromStatus: orderStatus("from_status"),
    toStatus: orderStatus("to_status").notNull(),
    changedBy: text("changed_by").references(() => user.id, { onDelete: "set null" }),
    reason: text("reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("order_status_history_order_idx").on(t.orderId)],
);

export const payments = pgTable(
  "payments",
  {
    id: id(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "restrict" }),
    reference: text("reference").notNull().unique(),
    provider: text("provider").notNull().default("paystack"),
    amountKobo: integer("amount_kobo").notNull(),
    status: paymentStatus("status").notNull().default("initialized"),
    channel: text("channel"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    rawVerify: jsonb("raw_verify"),
    lastEventId: text("last_event_id").unique(),
    ...timestamps,
  },
  (t) => [index("payments_order_idx").on(t.orderId)],
);

export const deliveryRiders = pgTable("delivery_riders", {
  id: id(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  cityId: uuid("city_id").references(() => cities.id, { onDelete: "set null" }),
  vehicleType: text("vehicle_type").notNull().default("motorcycle"),
  plateNumber: text("plate_number"),
  status: riderStatus("status").notNull().default("pending_review"),
  isAvailable: boolean("is_available").notNull().default(false),
  ...timestamps,
});

export const deliveries = pgTable(
  "deliveries",
  {
    id: id(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    riderId: uuid("rider_id")
      .notNull()
      .references(() => deliveryRiders.id, { onDelete: "restrict" }),
    status: deliveryStatus("status").notNull().default("offered"),
    assignedBy: text("assigned_by").references(() => user.id, { onDelete: "set null" }),
    assignedAt: timestamp("assigned_at", { withTimezone: true }).notNull().defaultNow(),
    pickedUpAt: timestamp("picked_up_at", { withTimezone: true }),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
    riderFeeKobo: integer("rider_fee_kobo").notNull().default(0),
    ...timestamps,
  },
  (t) => [unique("deliveries_order_unique").on(t.orderId), index("deliveries_rider_idx").on(t.riderId, t.status)],
);

/** Loyalty points: earned on delivered orders, spent at checkout. Balance = sum(points). */
export const loyaltyLedger = pgTable(
  "loyalty_ledger",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    orderId: uuid("order_id").references(() => orders.id, { onDelete: "set null" }),
    points: integer("points").notNull(),
    /** earned | redeemed | refunded */
    reason: text("reason").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("loyalty_ledger_user_idx").on(t.userId), unique("loyalty_order_reason").on(t.orderId, t.reason)],
);

import { pgEnum } from "drizzle-orm/pg-core";

/** App roles stored on `user.role` (Better Auth admin plugin). Restaurant access comes from `restaurant_members`, rider access from `delivery_riders`. */
export const APP_ROLES = ["customer", "admin"] as const;
export type AppRole = (typeof APP_ROLES)[number];

export const restaurantStatus = pgEnum("restaurant_status", ["pending_review", "approved", "rejected", "suspended"]);
/** Vendor identity checks (selfie, WhatsApp, ID). Demo restaurants skip it. */
export const kycStatus = pgEnum("kyc_status", ["unverified", "pending", "verified", "rejected"]);
export const memberRole = pgEnum("member_role", ["owner", "staff"]);

export const orderStatus = pgEnum("order_status", [
  "pending_payment",
  "placed",
  "confirmed",
  "preparing",
  "ready_for_pickup",
  "rider_assigned",
  "out_for_delivery",
  "delivered",
  "cancelled",
]);
export const paymentMethod = pgEnum("payment_method", ["paystack", "cash_on_delivery"]);
export const paymentStatus = pgEnum("payment_status", [
  "initialized",
  "success",
  "failed",
  "abandoned",
  "refunded",
  "partially_refunded",
]);

export const riderStatus = pgEnum("rider_status", ["pending_review", "approved", "suspended"]);
export const deliveryStatus = pgEnum("delivery_status", [
  "offered",
  "accepted",
  "declined",
  "picked_up",
  "delivered",
  "failed",
]);

export const payoutStatus = pgEnum("payout_status", ["pending", "processing", "paid", "failed"]);
export const discountType = pgEnum("discount_type", ["percentage", "fixed"]);
export const ticketStatus = pgEnum("ticket_status", ["open", "in_progress", "resolved", "closed"]);

export type OrderStatusValue = (typeof orderStatus.enumValues)[number];
export type RestaurantStatusValue = (typeof restaurantStatus.enumValues)[number];

import { sql } from "drizzle-orm";
import { boolean, check, index, integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { id } from "./columns";

/** Single row (id = 1). Everything the admin can tune without a deploy. */
export const platformSettings = pgTable(
  "platform_settings",
  {
    id: integer("id").primaryKey().default(1),
    businessName: text("business_name").notNull().default("ChopNow"),
    supportEmail: text("support_email"),
    supportPhone: text("support_phone"),
    commissionRateBps: integer("commission_rate_bps").notNull().default(1000),
    serviceFeeKobo: integer("service_fee_kobo").notNull().default(15_000),
    defaultDeliveryFeeKobo: integer("default_delivery_fee_kobo").notNull().default(150_000),
    codEnabled: boolean("cod_enabled").notNull().default(true),
    codMaxOrderKobo: integer("cod_max_order_kobo").notNull().default(2_000_000),
    /** Maintenance switch: when false, customers can browse but not place orders. */
    orderingEnabled: boolean("ordering_enabled").notNull().default(true),
    announcement: text("announcement"),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    updatedBy: text("updated_by").references(() => user.id, { onDelete: "set null" }),
  },
  (t) => [
    check("settings_singleton", sql`${t.id} = 1`),
    check("commission_range", sql`${t.commissionRateBps} between 0 and 5000`),
  ],
);

/** Append-only record of every admin write. */
export const adminAuditLogs = pgTable(
  "admin_audit_logs",
  {
    id: id(),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    actorEmail: text("actor_email"),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    summary: text("summary"),
    before: jsonb("before"),
    after: jsonb("after"),
    ip: text("ip"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_created_idx").on(t.createdAt), index("audit_entity_idx").on(t.entityType, t.entityId)],
);

import "server-only";
import { and, count, desc, eq, sql, sum } from "drizzle-orm";
import { db, schema } from "@/db";

const { orders, restaurants, user, deliveryRiders, adminAuditLogs, supportTickets } = schema;

export async function getOverview() {
  const [[customers], restaurantsByStatus, ordersByStatus, [money], [riders], [openTickets], recentActivity] =
    await Promise.all([
      db.select({ n: count() }).from(user).where(eq(user.role, "customer")),
      db.select({ status: restaurants.status, n: count() }).from(restaurants).groupBy(restaurants.status),
      db.select({ status: orders.status, n: count() }).from(orders).groupBy(orders.status),
      // Delivered orders only: gross order value and what ChopNow keeps.
      db
        .select({
          gross: sum(orders.totalKobo).mapWith(Number),
          commission: sum(orders.commissionKobo).mapWith(Number),
          serviceFees: sum(orders.serviceFeeKobo).mapWith(Number),
          deliveryFees: sum(orders.deliveryFeeKobo).mapWith(Number),
        })
        .from(orders)
        .where(eq(orders.status, "delivered")),
      db
        .select({ n: count() })
        .from(deliveryRiders)
        .where(and(eq(deliveryRiders.status, "approved"), eq(deliveryRiders.isAvailable, true))),
      db
        .select({ n: count() })
        .from(supportTickets)
        .where(sql`${supportTickets.status} in ('open','in_progress')`),
      db.select().from(adminAuditLogs).orderBy(desc(adminAuditLogs.createdAt)).limit(8),
    ]);

  const byStatus = Object.fromEntries(ordersByStatus.map((r) => [r.status, r.n])) as Record<string, number>;
  const totalOrders = ordersByStatus.reduce((s, r) => s + r.n, 0);
  const restaurantCounts = Object.fromEntries(restaurantsByStatus.map((r) => [r.status, r.n])) as Record<
    string,
    number
  >;
  const active = ["placed", "confirmed", "preparing", "ready_for_pickup", "rider_assigned", "out_for_delivery"];

  return {
    customers: customers.n,
    restaurants: {
      total: restaurantsByStatus.reduce((s, r) => s + r.n, 0),
      approved: restaurantCounts.approved ?? 0,
      pending: restaurantCounts.pending_review ?? 0,
    },
    orders: {
      total: totalOrders,
      active: active.reduce((s, k) => s + (byStatus[k] ?? 0), 0),
      awaitingPayment: byStatus.pending_payment ?? 0,
      delivered: byStatus.delivered ?? 0,
      cancelled: byStatus.cancelled ?? 0,
    },
    money: {
      gross: money.gross ?? 0,
      // Platform revenue = commission + service fees. Delivery fees mostly pay riders, shown separately.
      platformRevenue: (money.commission ?? 0) + (money.serviceFees ?? 0),
      deliveryFees: money.deliveryFees ?? 0,
    },
    activeRiders: riders.n,
    openTickets: openTickets.n,
    recentActivity,
  };
}

import "server-only";
import { and, asc, count, desc, eq, gte, inArray, notInArray, sql, sum } from "drizzle-orm";
import { db, schema } from "@/db";
import type { OrderStatusValue } from "@/db/schema";

/*
 * Restaurant-dashboard reads. Every function takes the caller's restaurantId
 * (from getVendorContext) and filters by it, so a restaurant can only ever
 * see its own orders, menu and money.
 */

const { orders, orderItems, user, restaurantPayouts } = schema;

/** Midnight today in Lagos (UTC+1), as a UTC Date. */
function startOfLagosDay(now = new Date()) {
  const lagos = new Date(now.getTime() + 3_600_000);
  return new Date(Date.UTC(lagos.getUTCFullYear(), lagos.getUTCMonth(), lagos.getUTCDate()) - 3_600_000);
}

const ACTIVE: OrderStatusValue[] = [
  "placed",
  "confirmed",
  "preparing",
  "ready_for_pickup",
  "rider_assigned",
  "out_for_delivery",
];
/** Orders that count as sales (not awaiting payment, not cancelled). */
const COUNTED: OrderStatusValue[] = [...ACTIVE, "delivered"];

export async function getVendorOverview(restaurantId: string) {
  const today = startOfLagosDay();
  const [[todayStats], [activeCount], [lifetime]] = await Promise.all([
    db
      .select({ orders: count(), earnings: sum(orders.restaurantEarningKobo).mapWith(Number) })
      .from(orders)
      .where(and(eq(orders.restaurantId, restaurantId), inArray(orders.status, COUNTED), gte(orders.createdAt, today))),
    db
      .select({ n: count() })
      .from(orders)
      .where(and(eq(orders.restaurantId, restaurantId), inArray(orders.status, ACTIVE))),
    db
      .select({ orders: count(), earnings: sum(orders.restaurantEarningKobo).mapWith(Number) })
      .from(orders)
      .where(and(eq(orders.restaurantId, restaurantId), eq(orders.status, "delivered"))),
  ]);
  return {
    todayOrders: todayStats.orders,
    todayEarnings: todayStats.earnings ?? 0,
    active: activeCount.n,
    deliveredOrders: lifetime.orders,
    deliveredEarnings: lifetime.earnings ?? 0,
  };
}

const orderSummary = {
  id: orders.id,
  orderNumber: orders.orderNumber,
  status: orders.status,
  totalKobo: orders.totalKobo,
  subtotalKobo: orders.subtotalKobo,
  restaurantEarningKobo: orders.restaurantEarningKobo,
  paymentMethod: orders.paymentMethod,
  notes: orders.notes,
  createdAt: orders.createdAt,
  customerName: user.name,
};

/** Live board: orders the kitchen still has to act on, oldest first. */
export async function getOrderBoard(restaurantId: string) {
  const rows = await db
    .select(orderSummary)
    .from(orders)
    .innerJoin(user, eq(user.id, orders.customerId))
    .where(
      and(
        eq(orders.restaurantId, restaurantId),
        inArray(orders.status, ["placed", "confirmed", "preparing", "ready_for_pickup", "rider_assigned"]),
      ),
    )
    .orderBy(asc(orders.createdAt));
  const ids = rows.map((r) => r.id);
  const items = ids.length
    ? await db
        .select({
          orderId: orderItems.orderId,
          name: orderItems.nameSnapshot,
          quantity: orderItems.quantity,
          options: orderItems.optionsSnapshot,
          note: orderItems.note,
        })
        .from(orderItems)
        .where(inArray(orderItems.orderId, ids))
    : [];
  return rows.map((r) => ({ ...r, items: items.filter((i) => i.orderId === r.id) }));
}
export type BoardOrder = Awaited<ReturnType<typeof getOrderBoard>>[number];

export async function getOrderHistory(restaurantId: string, page: number, pageSize = 20) {
  const rows = await db
    .select(orderSummary)
    .from(orders)
    .innerJoin(user, eq(user.id, orders.customerId))
    .where(and(eq(orders.restaurantId, restaurantId), notInArray(orders.status, ["pending_payment"])))
    .orderBy(desc(orders.createdAt))
    .limit(pageSize + 1)
    .offset((page - 1) * pageSize);
  return { rows: rows.slice(0, pageSize), hasNext: rows.length > pageSize };
}

/** One order, only if it belongs to this restaurant. Customer contact is limited to what the kitchen needs. */
export async function getVendorOrder(restaurantId: string, orderId: string) {
  return db.query.orders.findFirst({
    where: and(eq(orders.id, orderId), eq(orders.restaurantId, restaurantId)),
    with: {
      customer: { columns: { name: true } },
      items: true,
      history: { orderBy: (h, { asc: a }) => [a(h.createdAt)] },
    },
  });
}

/** Daily sales for the last `days` days and monthly for the last 6 months (Lagos time). */
export async function getVendorAnalytics(restaurantId: string, days = 14) {
  const since = new Date(startOfLagosDay().getTime() - (days - 1) * 86_400_000);
  const lagosDay = sql<string>`to_char(${orders.createdAt} at time zone 'Africa/Lagos', 'YYYY-MM-DD')`;
  const lagosMonth = sql<string>`to_char(${orders.createdAt} at time zone 'Africa/Lagos', 'YYYY-MM')`;
  const counted = and(eq(orders.restaurantId, restaurantId), inArray(orders.status, COUNTED));

  const [daily, monthly, popular, [totals]] = await Promise.all([
    db
      .select({
        day: lagosDay,
        orders: count(),
        sales: sum(orders.subtotalKobo).mapWith(Number),
        earnings: sum(orders.restaurantEarningKobo).mapWith(Number),
      })
      .from(orders)
      .where(and(counted, gte(orders.createdAt, since)))
      .groupBy(lagosDay),
    db
      .select({
        month: lagosMonth,
        orders: count(),
        sales: sum(orders.subtotalKobo).mapWith(Number),
        earnings: sum(orders.restaurantEarningKobo).mapWith(Number),
      })
      .from(orders)
      .where(and(counted, gte(orders.createdAt, new Date(Date.now() - 183 * 86_400_000))))
      .groupBy(lagosMonth)
      .orderBy(desc(lagosMonth)),
    db
      .select({
        name: orderItems.nameSnapshot,
        quantity: sum(orderItems.quantity).mapWith(Number),
        sales: sum(orderItems.lineTotalKobo).mapWith(Number),
      })
      .from(orderItems)
      .innerJoin(orders, eq(orders.id, orderItems.orderId))
      .where(counted)
      .groupBy(orderItems.nameSnapshot)
      .orderBy(desc(sum(orderItems.quantity)))
      .limit(8),
    db
      .select({
        orders: count(),
        sales: sum(orders.subtotalKobo).mapWith(Number),
        earnings: sum(orders.restaurantEarningKobo).mapWith(Number),
      })
      .from(orders)
      .where(counted),
  ]);

  // Fill in days with no orders so the chart shows a continuous timeline.
  const byDay = new Map(daily.map((d) => [d.day, d]));
  const series = Array.from({ length: days }, (_, i) => {
    const day = new Date(since.getTime() + i * 86_400_000 + 3_600_000).toISOString().slice(0, 10);
    const d = byDay.get(day);
    return { day, orders: d?.orders ?? 0, sales: d?.sales ?? 0, earnings: d?.earnings ?? 0 };
  });

  return {
    daily: series,
    monthly,
    popular,
    totals: { orders: totals.orders, sales: totals.sales ?? 0, earnings: totals.earnings ?? 0 },
  };
}

export async function getVendorEarnings(restaurantId: string) {
  const delivered = and(eq(orders.restaurantId, restaurantId), eq(orders.status, "delivered"));
  const [[totals], payouts] = await Promise.all([
    db
      .select({
        gross: sum(orders.subtotalKobo).mapWith(Number),
        commission: sum(orders.commissionKobo).mapWith(Number),
        net: sum(orders.restaurantEarningKobo).mapWith(Number),
        orders: count(),
      })
      .from(orders)
      .where(delivered),
    db
      .select()
      .from(restaurantPayouts)
      .where(eq(restaurantPayouts.restaurantId, restaurantId))
      .orderBy(desc(restaurantPayouts.periodEnd)),
  ]);
  const paid = payouts.filter((p) => p.status === "paid").reduce((s, p) => s + p.netKobo, 0);
  return {
    gross: totals.gross ?? 0,
    commission: totals.commission ?? 0,
    net: totals.net ?? 0,
    orders: totals.orders,
    paidOut: paid,
    unpaid: Math.max(0, (totals.net ?? 0) - paid),
    payouts,
  };
}

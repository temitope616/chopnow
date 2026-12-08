import "server-only";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";

const { orders, restaurants, reviews, orderItems } = schema;

/** One order, only if it belongs to this customer. */
export async function getCustomerOrder(userId: string, orderNumber: string) {
  const order = await db.query.orders.findFirst({
    where: and(eq(orders.orderNumber, orderNumber), eq(orders.customerId, userId)),
    with: {
      restaurant: { columns: { id: true, name: true, slug: true, phone: true } },
      items: true,
      history: { orderBy: (h, { asc }) => [asc(h.createdAt)] },
      delivery: { with: { rider: { with: { user: { columns: { name: true, phone: true } } } } } },
    },
  });
  if (!order) return null;
  const review = await db.query.reviews.findFirst({ where: eq(reviews.orderId, order.id) });
  return { ...order, review: review ?? null };
}

export async function listCustomerOrders(userId: string, limit = 50) {
  const rows = await db
    .select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      status: orders.status,
      totalKobo: orders.totalKobo,
      createdAt: orders.createdAt,
      restaurantName: restaurants.name,
      restaurantSlug: restaurants.slug,
    })
    .from(orders)
    .innerJoin(restaurants, eq(restaurants.id, orders.restaurantId))
    .where(eq(orders.customerId, userId))
    .orderBy(desc(orders.createdAt))
    .limit(limit);
  const ids = rows.map((r) => r.id);
  const items = ids.length
    ? await db
        .select({ orderId: orderItems.orderId, name: orderItems.nameSnapshot, quantity: orderItems.quantity })
        .from(orderItems)
        .where(inArray(orderItems.orderId, ids))
    : [];
  return rows.map((r) => ({ ...r, items: items.filter((i) => i.orderId === r.id) }));
}
export type CustomerOrderRow = Awaited<ReturnType<typeof listCustomerOrders>>[number];

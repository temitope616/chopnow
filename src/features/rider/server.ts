import "server-only";
import { and, desc, eq, inArray } from "drizzle-orm";
import { notFound } from "next/navigation";
import { cache } from "react";
import { db, schema } from "@/db";
import { requireUser, type SessionUser } from "@/lib/dal";

const { deliveryRiders, deliveries, orders, restaurants, user } = schema;

export type RiderContext = { user: SessionUser; rider: typeof deliveryRiders.$inferSelect };

/** The signed-in user's rider record (any status), or null. */
export const getRiderRecord = cache(async (userId: string) =>
  db.query.deliveryRiders.findFirst({ where: eq(deliveryRiders.userId, userId) }),
);

/** Every rider page and action: must be an approved rider. Others get a 404. */
export async function requireRider(): Promise<RiderContext> {
  const u = await requireUser("/rider");
  const rider = await getRiderRecord(u.id);
  if (!rider || rider.status !== "approved") notFound();
  return { user: u, rider };
}

/** Deliveries assigned to this rider, with only what the rider needs to see. */
export async function riderDeliveries(riderId: string, active: boolean) {
  const statuses = active
    ? (["offered", "accepted", "picked_up"] as const)
    : (["delivered", "declined", "failed"] as const);
  return db
    .select({
      id: deliveries.id,
      status: deliveries.status,
      assignedAt: deliveries.assignedAt,
      deliveredAt: deliveries.deliveredAt,
      riderFeeKobo: deliveries.riderFeeKobo,
      orderId: orders.id,
      orderNumber: orders.orderNumber,
      orderStatus: orders.status,
      totalKobo: orders.totalKobo,
      paymentMethod: orders.paymentMethod,
      isPaid: orders.isPaid,
      address: orders.address,
      notes: orders.notes,
      restaurantName: restaurants.name,
      restaurantStreet: restaurants.street,
      restaurantArea: restaurants.area,
      restaurantPhone: restaurants.phone,
      customerName: user.name,
    })
    .from(deliveries)
    .innerJoin(orders, eq(orders.id, deliveries.orderId))
    .innerJoin(restaurants, eq(restaurants.id, orders.restaurantId))
    .innerJoin(user, eq(user.id, orders.customerId))
    .where(and(eq(deliveries.riderId, riderId), inArray(deliveries.status, [...statuses])))
    .orderBy(desc(deliveries.assignedAt))
    .limit(50);
}
export type RiderDelivery = Awaited<ReturnType<typeof riderDeliveries>>[number];

import "server-only";
import { desc, eq, sql, sum } from "drizzle-orm";
import { db, schema } from "@/db";

const { loyaltyLedger, orders } = schema;

/** Current points balance (sum of the ledger). */
export async function getPointsBalance(userId: string): Promise<number> {
  const [row] = await db
    .select({ total: sum(loyaltyLedger.points).mapWith(Number) })
    .from(loyaltyLedger)
    .where(eq(loyaltyLedger.userId, userId));
  return row?.total ?? 0;
}

export async function getPointsHistory(userId: string, limit = 20) {
  return db
    .select({
      id: loyaltyLedger.id,
      points: loyaltyLedger.points,
      reason: loyaltyLedger.reason,
      createdAt: loyaltyLedger.createdAt,
      orderNumber: orders.orderNumber,
    })
    .from(loyaltyLedger)
    .leftJoin(orders, eq(orders.id, loyaltyLedger.orderId))
    .where(eq(loyaltyLedger.userId, userId))
    .orderBy(desc(loyaltyLedger.createdAt))
    .limit(limit);
}

/** Serialises point spending per customer inside a transaction. */
export const lockPointsSql = (userId: string) => sql`select pg_advisory_xact_lock(hashtext(${"points:" + userId}))`;

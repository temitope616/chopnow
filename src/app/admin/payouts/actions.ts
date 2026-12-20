"use server";

import { and, desc, eq, gt, lte, sql, sum } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { audit } from "@/features/admin/server/audit";
import { ActionError, adminAction, zId, zOptionalText } from "@/features/admin/server/action";
import { formatNaira } from "@/lib/money";

const { orders, restaurantPayouts, restaurants } = schema;

/**
 * Records a bank transfer the admin has already sent to a restaurant. It
 * covers every delivered order since the last payout, up to now. ChopNow
 * doesn't move money here: it keeps the books honest.
 */
export const recordPayout = adminAction(
  z.object({ id: zId, reason: zOptionalText(200) }),
  async ({ id: restaurantId, reason: bankReference }, admin) => {
    if (!bankReference) throw new ActionError("Add the bank transfer reference.");
    const restaurant = await db.query.restaurants.findFirst({ where: eq(restaurants.id, restaurantId) });
    if (!restaurant) throw new ActionError("Restaurant not found.");

    const payout = await db.transaction(async (tx) => {
      // Lock this restaurant's payout history so two admins can't pay the same period twice.
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${"payout:" + restaurantId}))`);
      const [last] = await tx
        .select({ periodEnd: restaurantPayouts.periodEnd })
        .from(restaurantPayouts)
        .where(eq(restaurantPayouts.restaurantId, restaurantId))
        .orderBy(desc(restaurantPayouts.periodEnd))
        .limit(1);
      const periodEnd = new Date();
      const [totals] = await tx
        .select({
          gross: sum(sql`${orders.restaurantEarningKobo} + ${orders.commissionKobo}`).mapWith(Number),
          commission: sum(orders.commissionKobo).mapWith(Number),
          net: sum(orders.restaurantEarningKobo).mapWith(Number),
          first: sql<Date | null>`min(${orders.deliveredAt})`.mapWith((v) => (v ? new Date(v) : null)),
        })
        .from(orders)
        .where(
          and(
            eq(orders.restaurantId, restaurantId),
            eq(orders.status, "delivered"),
            eq(orders.settledBySplit, false),
            lte(orders.deliveredAt, periodEnd),
            last ? gt(orders.deliveredAt, last.periodEnd) : undefined,
          ),
        );
      if (!totals.net) throw new ActionError("Nothing is owed to this restaurant right now.");
      const [row] = await tx
        .insert(restaurantPayouts)
        .values({
          restaurantId,
          periodStart: last?.periodEnd ?? totals.first ?? periodEnd,
          periodEnd,
          grossKobo: totals.gross ?? 0,
          commissionKobo: totals.commission ?? 0,
          netKobo: totals.net,
          status: "paid",
          bankReference,
          paidAt: periodEnd,
          paidBy: admin.id,
        })
        .returning();
      return row;
    });

    await audit(admin, {
      action: "payout:record",
      entityType: "restaurant",
      entityId: restaurantId,
      summary: `Recorded payout of ${formatNaira(payout.netKobo)} to ${restaurant.name} (ref ${bankReference})`,
      after: payout,
    });
    revalidatePath("/admin/payouts");
    return { ok: true, message: "Payout recorded" };
  },
);

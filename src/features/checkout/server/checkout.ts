import "server-only";
import { and, count, eq, ne, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { AddressSnapshot } from "@/db/schema";
import { quoterForArea } from "@/features/catalog/delivery";
import { openState } from "@/features/catalog/hours";
import { loadItemsForPricing } from "@/features/catalog/queries";
import { priceLine, subtotal, type CartLineInput, type LineResult } from "@/features/cart/pricing";
import { formatNaira } from "@/lib/money";
import { sendOrderPlacedEmails } from "@/features/orders/server/emails";
import { getPointsBalance, lockPointsSql } from "@/features/loyalty/server";
import {
  computeTotals,
  evaluatePromo,
  makeOrderNumber,
  pointsUsable,
  POINT_VALUE_KOBO,
  type OrderTotals,
} from "../totals";

const {
  promoCodes,
  orders,
  orderItems,
  orderStatusHistory,
  notifications,
  restaurantMembers,
  platformSettings,
  loyaltyLedger,
} = schema;

export type CheckoutQuote = {
  ok: boolean;
  problems: string[];
  restaurant: { id: string; name: string; slug: string } | null;
  lines: LineResult[];
  totals: OrderTotals | null;
  deliveryEstimated: boolean;
  promo: { code: string; discountKobo: number } | { code: string; error: string } | null;
  codAllowed: boolean;
  codLimitKobo: number;
  /** Loyalty points: balance, how many this order may use, and how many are applied. */
  points: { balance: number; usable: number; applied: number };
};

/**
 * Prices a checkout from the database: items, options, delivery fee for the
 * delivery area, service fee, commission and promo code. Used both for the
 * live summary and, again, when the order is placed.
 */
export async function quoteCheckout(input: {
  lines: CartLineInput[];
  area: string | null;
  promoCode?: string | null;
  userId: string;
  usePoints?: boolean;
}): Promise<CheckoutQuote> {
  const problems: string[] = [];
  const items = await loadItemsForPricing([...new Set(input.lines.map((l) => l.foodItemId))]);
  const byId = new Map(items.map((i) => [i.id, i]));
  const lines = input.lines.map((l) => priceLine(l, byId.get(l.foodItemId)));
  const restaurantIds = [...new Set(items.map((i) => i.restaurantId))];
  const settings = await db.query.platformSettings.findFirst({ where: eq(platformSettings.id, 1) });

  const empty = (): CheckoutQuote => ({
    ok: false,
    problems,
    restaurant: null,
    lines,
    totals: null,
    deliveryEstimated: true,
    promo: null,
    codAllowed: false,
    codLimitKobo: 0,
    points: { balance: 0, usable: 0, applied: 0 },
  });

  if (input.lines.length === 0) {
    problems.push("Your cart is empty.");
    return empty();
  }
  if (restaurantIds.length !== 1) {
    problems.push("Each order must come from one restaurant.");
    return empty();
  }
  const restaurant = await db.query.restaurants.findFirst({ where: eq(schema.restaurants.id, restaurantIds[0]) });
  if (!restaurant) {
    problems.push("This restaurant is no longer available.");
    return empty();
  }

  if (settings && !settings.orderingEnabled) problems.push("Ordering is paused right now. Please try again shortly.");
  if (restaurant.status !== "approved") problems.push(`${restaurant.name} isn't taking orders right now.`);
  const open = openState(restaurant.openingHours, restaurant.isOpen, new Date());
  if (!open.open) problems.push(`${restaurant.name} is closed (${open.label.toLowerCase()}).`);
  for (const l of lines) if (!l.ok) problems.push(`${l.name ?? "A meal"}: ${l.reason}`);

  const sub = subtotal(lines);
  if (restaurant.minOrderKobo > 0 && sub < restaurant.minOrderKobo) {
    problems.push(`${restaurant.name} needs a minimum food order of ${formatNaira(restaurant.minOrderKobo)}.`);
  }

  const quoter = await quoterForArea(input.area);
  const delivery = quoter.quote(restaurant.zoneId);

  let promo: CheckoutQuote["promo"] = null;
  let discountKobo = 0;
  let discountPaidBy: "platform" | "restaurant" = "platform";
  if (input.promoCode) {
    const code = input.promoCode.trim().toUpperCase();
    const row = await db.query.promoCodes.findFirst({
      where: and(
        eq(promoCodes.code, code),
        eq(promoCodes.isActive, true),
        sql`(${promoCodes.startsAt} is null or ${promoCodes.startsAt} <= now())`,
        sql`(${promoCodes.expiresAt} is null or ${promoCodes.expiresAt} >= now())`,
        sql`(${promoCodes.usageLimit} is null or ${promoCodes.usedCount} < ${promoCodes.usageLimit})`,
      ),
    });
    if (!row) {
      promo = { code, error: "That code isn't valid or has expired." };
    } else {
      const [{ n: used }] = await db
        .select({ n: count() })
        .from(orders)
        .where(
          and(eq(orders.customerId, input.userId), eq(orders.promoCodeId, row.id), ne(orders.status, "cancelled")),
        );
      if (used >= row.perUserLimit) {
        promo = { code, error: `You've already used ${code}.` };
      } else {
        const check = evaluatePromo(row, sub, restaurant.id);
        if (check.ok) {
          discountKobo = check.discountKobo;
          discountPaidBy = row.restaurantId ? "restaurant" : "platform";
          promo = { code, discountKobo };
        } else {
          promo = { code, error: check.reason };
        }
      }
    }
  }

  const balance = await getPointsBalance(input.userId);
  const usable = pointsUsable(balance, sub, discountKobo);
  const applied = input.usePoints ? usable : 0;

  const totals = computeTotals({
    subtotalKobo: sub,
    deliveryFeeKobo: delivery.feeKobo,
    serviceFeeKobo: settings?.serviceFeeKobo ?? 0,
    commissionRateBps: settings?.commissionRateBps ?? 1000,
    discountKobo,
    discountPaidBy,
    platformDiscountKobo: applied * POINT_VALUE_KOBO,
  });
  const codLimit = settings?.codMaxOrderKobo ?? 0;
  const codAllowed = Boolean(settings?.codEnabled) && totals.totalKobo <= codLimit;

  return {
    ok: problems.length === 0,
    problems,
    restaurant: { id: restaurant.id, name: restaurant.name, slug: restaurant.slug },
    lines,
    totals,
    deliveryEstimated: delivery.estimated,
    promo,
    codAllowed,
    codLimitKobo: codLimit,
    points: { balance, usable, applied },
  };
}

/** Places a cash-on-delivery order. Re-quotes everything; never trusts the browser's numbers. */
export async function placeCodOrder(input: Omit<Parameters<typeof placeOrder>[0], "method">) {
  return placeOrder({ ...input, method: "cash_on_delivery" });
}

/**
 * Places an order. Cash on delivery goes straight to "placed"; Paystack orders
 * start as "pending_payment" and only become "placed" after server-side
 * verification (see features/payments).
 */
export async function placeOrder(input: {
  method?: "cash_on_delivery" | "paystack";
  userId: string;
  lines: CartLineInput[];
  address: AddressSnapshot;
  promoCode?: string | null;
  notes?: string | null;
  usePoints?: boolean;
}): Promise<{ ok: true; orderNumber: string; orderId: string; totalKobo: number } | { ok: false; problems: string[] }> {
  const method = input.method ?? "cash_on_delivery";
  const quote = await quoteCheckout({
    lines: input.lines,
    area: input.address.area,
    promoCode: input.promoCode,
    userId: input.userId,
    usePoints: input.usePoints,
  });
  if (!quote.ok || !quote.totals || !quote.restaurant) return { ok: false, problems: quote.problems };
  if (method === "cash_on_delivery" && !quote.codAllowed) {
    return {
      ok: false,
      problems: [`Cash on delivery is available for orders up to ${formatNaira(quote.codLimitKobo)}.`],
    };
  }
  if (quote.promo && "error" in quote.promo) return { ok: false, problems: [quote.promo.error] };

  const t = quote.totals;
  const restaurant = quote.restaurant;
  const promoRow =
    quote.promo && "discountKobo" in quote.promo
      ? await db.query.promoCodes.findFirst({ where: eq(promoCodes.code, quote.promo.code) })
      : null;
  const now = new Date();

  for (let attempt = 0; attempt < 3; attempt++) {
    const orderNumber = makeOrderNumber(now);
    try {
      const orderId = await db.transaction(async (tx) => {
        const [order] = await tx
          .insert(orders)
          .values({
            orderNumber,
            customerId: input.userId,
            restaurantId: restaurant.id,
            address: input.address,
            status: method === "paystack" ? "pending_payment" : "placed",
            paymentMethod: method,
            isPaid: false,
            ...t,
            promoCodeId: promoRow?.id ?? null,
            notes: input.notes?.trim() || null,
            pointsRedeemed: quote.points.applied,
            placedAt: method === "paystack" ? null : now,
          })
          .returning({ id: orders.id });

        await tx.insert(orderItems).values(
          quote.lines.flatMap((l) =>
            l.ok
              ? [
                  {
                    orderId: order.id,
                    foodItemId: l.foodItemId,
                    nameSnapshot: l.name,
                    unitPriceKobo: l.unitPriceKobo,
                    optionsSnapshot: l.options.map((o) => ({
                      id: o.id,
                      groupName: o.groupName,
                      name: o.name,
                      priceKobo: o.priceKobo,
                    })),
                    quantity: l.quantity,
                    lineTotalKobo: l.lineTotalKobo,
                    note: l.note ?? null,
                  },
                ]
              : [],
          ),
        );
        if (quote.points.applied > 0) {
          // Re-check the balance under a per-customer lock so points can't be spent twice.
          await tx.execute(lockPointsSql(input.userId));
          const [{ total }] = await tx
            .select({ total: sql<number>`coalesce(sum(${loyaltyLedger.points}), 0)`.mapWith(Number) })
            .from(loyaltyLedger)
            .where(eq(loyaltyLedger.userId, input.userId));
          if (total < quote.points.applied) throw new PointsChanged();
          await tx
            .insert(loyaltyLedger)
            .values({ userId: input.userId, orderId: order.id, points: -quote.points.applied, reason: "redeemed" });
        }
        await tx.insert(orderStatusHistory).values({
          orderId: order.id,
          fromStatus: null,
          toStatus: method === "paystack" ? "pending_payment" : "placed",
          changedBy: input.userId,
        });
        if (promoRow) {
          // Guarded increment: fails the order if the last use was just taken.
          const used = await tx
            .update(promoCodes)
            .set({ usedCount: sql`${promoCodes.usedCount} + 1` })
            .where(
              and(
                eq(promoCodes.id, promoRow.id),
                sql`(${promoCodes.usageLimit} is null or ${promoCodes.usedCount} < ${promoCodes.usageLimit})`,
              ),
            )
            .returning({ id: promoCodes.id });
          if (used.length === 0) throw new PromoExhausted();
        }
        const team = await tx
          .select({ userId: restaurantMembers.userId })
          .from(restaurantMembers)
          .where(eq(restaurantMembers.restaurantId, restaurant.id));
        if (method === "paystack") return order.id; // notified once payment is verified
        await tx.insert(notifications).values([
          {
            userId: input.userId,
            type: "order_status",
            title: `Order ${orderNumber} placed`,
            body: `${restaurant.name} will confirm it shortly.`,
            link: `/orders/${orderNumber}`,
          },
          ...team.map((m) => ({
            userId: m.userId,
            type: "new_order",
            title: `New order ${orderNumber}`,
            link: "/vendor/orders",
          })),
        ]);
        return order.id;
      });
      if (method === "cash_on_delivery") void sendOrderPlacedEmails(orderId);
      return { ok: true, orderNumber, orderId, totalKobo: t.totalKobo };
    } catch (err) {
      if (err instanceof PointsChanged)
        return { ok: false, problems: ["Your points balance just changed. Please review your order and try again."] };
      if (err instanceof PromoExhausted)
        return { ok: false, problems: ["That promo code has just run out. Remove it to continue."] };
      const code =
        (err as { code?: string; cause?: { code?: string } }).code ??
        (err as { cause?: { code?: string } }).cause?.code;
      if (code === "23505") continue; // order number clash: try another
      throw err;
    }
  }
  return { ok: false, problems: ["We couldn't place your order. Please try again."] };
}

class PromoExhausted extends Error {}
class PointsChanged extends Error {}

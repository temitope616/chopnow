/**
 * DEVELOPMENT ONLY: creates a test order so the restaurant and admin
 * dashboards can be tried before checkout exists. The order number starts
 * with CN-TEST and the order is marked "Test order". Refuses to run against a
 * Neon (production) database.
 *
 *   npm run test:order -- --restaurant ata-rodo-kitchen [--customer someone@example.com]
 *
 * Prints the order id as JSON on the last line (used by the browser tests).
 */
import { randomUUID } from "node:crypto";
import { parseArgs } from "node:util";
import { asc, eq } from "drizzle-orm";
import { db, isNeon, schema } from "../src/db";

async function main() {
  if (isNeon) throw new Error("Refusing to create test orders in the Neon (production) database.");
  const { values } = parseArgs({ options: { restaurant: { type: "string" }, customer: { type: "string" } } });
  if (!values.restaurant) throw new Error("Usage: npm run test:order -- --restaurant <restaurant-web-address>");

  const restaurant = await db.query.restaurants.findFirst({ where: eq(schema.restaurants.slug, values.restaurant) });
  if (!restaurant) throw new Error(`No restaurant "${values.restaurant}".`);
  const items = await db
    .select()
    .from(schema.foodItems)
    .where(eq(schema.foodItems.restaurantId, restaurant.id))
    .orderBy(asc(schema.foodItems.sortOrder))
    .limit(2);
  if (items.length === 0) throw new Error("That restaurant has no meals.");

  // A test customer account (never used to log in unless you set a password).
  const email = values.customer?.toLowerCase() || "test-customer@chopnow.test";
  let customer = await db.query.user.findFirst({ where: eq(schema.user.email, email) });
  if (!customer) {
    const id = randomUUID();
    await db.insert(schema.user).values({ id, name: "Test Customer", email, emailVerified: true });
    customer = await db.query.user.findFirst({ where: eq(schema.user.id, id) });
  }

  const settings = await db.query.platformSettings.findFirst();
  const lines = items.map((it, i) => ({ item: it, quantity: i + 1 }));
  const subtotal = lines.reduce((s, l) => s + l.item.priceKobo * l.quantity, 0);
  const bps = settings?.commissionRateBps ?? 1000;
  const commission = Math.round((subtotal * bps) / 10_000);
  const delivery = settings?.defaultDeliveryFeeKobo ?? 150_000;
  const service = settings?.serviceFeeKobo ?? 15_000;
  const orderNumber = `CN-TEST-${Date.now().toString(36).toUpperCase()}`;

  const orderId = await db.transaction(async (tx) => {
    const [order] = await tx
      .insert(schema.orders)
      .values({
        orderNumber,
        customerId: customer!.id,
        restaurantId: restaurant.id,
        address: {
          fullName: "Test Customer",
          phone: "+2348000000000",
          state: "Lagos",
          city: "Lagos",
          area: "Yaba",
          street: "1 Test Street",
          directions: "Test order",
        },
        status: "placed",
        paymentMethod: "cash_on_delivery",
        subtotalKobo: subtotal,
        deliveryFeeKobo: delivery,
        serviceFeeKobo: service,
        totalKobo: subtotal + delivery + service,
        commissionRateBps: bps,
        commissionKobo: commission,
        restaurantEarningKobo: subtotal - commission,
        notes: "Test order (created by scripts/create-test-order.ts)",
        placedAt: new Date(),
      })
      .returning({ id: schema.orders.id });
    await tx.insert(schema.orderItems).values(
      lines.map((l) => ({
        orderId: order.id,
        foodItemId: l.item.id,
        nameSnapshot: l.item.name,
        unitPriceKobo: l.item.priceKobo,
        quantity: l.quantity,
        lineTotalKobo: l.item.priceKobo * l.quantity,
      })),
    );
    await tx
      .insert(schema.orderStatusHistory)
      .values({ orderId: order.id, fromStatus: null, toStatus: "placed", reason: "Test order" });
    return order.id;
  });

  console.log(`Test order ${orderNumber} placed at ${restaurant.name}.`);
  console.log(JSON.stringify({ orderId, orderNumber }));
  process.exit(0);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});

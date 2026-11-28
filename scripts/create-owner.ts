/**
 * Creates (or reuses) an account and makes it the owner of a restaurant.
 *
 *   npm run owner:create -- --email owner@example.com --password "a-strong-password" --name "Ada Owner" --restaurant ata-rodo-kitchen
 *
 * Admins can do the same from Admin → Restaurants → Restaurant team.
 */
import { randomUUID } from "node:crypto";
import { parseArgs } from "node:util";
import { hashPassword } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import { db, schema } from "../src/db";

async function main() {
  const { values } = parseArgs({
    options: {
      email: { type: "string" },
      password: { type: "string" },
      name: { type: "string" },
      restaurant: { type: "string" },
      role: { type: "string", default: "owner" },
    },
  });
  const email = values.email?.trim().toLowerCase();
  if (!email || !values.restaurant) {
    throw new Error(
      'Usage: npm run owner:create -- --email … --password "…" --name "…" --restaurant <restaurant-web-address>',
    );
  }
  const restaurant = await db.query.restaurants.findFirst({ where: eq(schema.restaurants.slug, values.restaurant) });
  if (!restaurant) throw new Error(`No restaurant with the web address "${values.restaurant}".`);
  const memberRole = values.role === "staff" ? "staff" : "owner";

  let account = await db.query.user.findFirst({ where: eq(schema.user.email, email) });
  if (!account) {
    if (!values.password || values.password.length < 8)
      throw new Error("New accounts need --password with at least 8 characters.");
    const id = randomUUID();
    await db.transaction(async (tx) => {
      await tx
        .insert(schema.user)
        .values({ id, name: values.name?.trim() || "Restaurant Owner", email, emailVerified: true });
      await tx.insert(schema.account).values({
        id: randomUUID(),
        accountId: id,
        providerId: "credential",
        userId: id,
        password: await hashPassword(values.password!),
      });
    });
    account = await db.query.user.findFirst({ where: eq(schema.user.id, id) });
  }

  await db
    .insert(schema.restaurantMembers)
    .values({ restaurantId: restaurant.id, userId: account!.id, memberRole })
    .onConflictDoUpdate({
      target: [schema.restaurantMembers.restaurantId, schema.restaurantMembers.userId],
      set: { memberRole },
    });
  console.log(`${email} is now ${memberRole} of ${restaurant.name}. Log in, then open /vendor.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});

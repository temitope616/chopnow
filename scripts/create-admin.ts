/**
 * Creates the first admin account, or promotes an existing account to admin.
 *
 *   npm run admin:create -- --email you@example.com --password "a-strong-password" --name "Your Name"
 *   npm run admin:create -- --email existing@example.com          (promote only)
 *
 * The account is marked email-verified so you can log in straight away.
 */
import { randomUUID } from "node:crypto";
import { parseArgs } from "node:util";
import { hashPassword } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import { db, schema } from "../src/db";

async function main() {
  const { values } = parseArgs({
    options: { email: { type: "string" }, password: { type: "string" }, name: { type: "string" } },
  });
  const email = values.email?.trim().toLowerCase();
  if (!email)
    throw new Error(
      'Missing --email. Example: npm run admin:create -- --email you@example.com --password "…" --name "…"',
    );

  const existing = await db.query.user.findFirst({ where: eq(schema.user.email, email) });
  if (existing) {
    await db
      .update(schema.user)
      .set({ role: "admin", emailVerified: true, banned: false })
      .where(eq(schema.user.id, existing.id));
    console.log(`${email} is now an admin.`);
    process.exit(0);
  }

  if (!values.password || values.password.length < 8)
    throw new Error("New admins need --password with at least 8 characters.");
  const userId = randomUUID();
  await db.transaction(async (tx) => {
    await tx.insert(schema.user).values({
      id: userId,
      name: values.name?.trim() || "ChopNow Admin",
      email,
      emailVerified: true,
      role: "admin",
    });
    await tx.insert(schema.account).values({
      id: randomUUID(),
      accountId: userId,
      providerId: "credential",
      userId,
      password: await hashPassword(values.password!),
    });
  });
  console.log(`Admin account created for ${email}. Log in at /login, then open /admin.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});

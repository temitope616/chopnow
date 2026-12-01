/**
 * Applies SQL migrations in ./drizzle to the configured database.
 *   npm run db:migrate
 * Uses Neon when DATABASE_URL points at Neon, otherwise the local database
 * (started automatically by scripts/local-db.mjs).
 *
 * `--on-vercel` (used by `prebuild`) runs only inside a Vercel build, so every
 * deploy brings the Neon database up to date and local builds skip it.
 */
async function main() {
  if (process.argv.includes("--on-vercel") && !process.env.VERCEL) {
    console.log("Not a Vercel build: skipping database migrations.");
    process.exit(0);
  }
  const hasUrl = Boolean(process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.NEON_DATABASE_URL);
  if (process.env.VERCEL && !hasUrl) {
    console.error(
      [
        "",
        "✖ No database is connected to this Vercel project.",
        "  Fix: Vercel → your project → Storage → Create/Connect a Neon database (adds DATABASE_URL), then redeploy.",
        "",
      ].join("\n"),
    );
    process.exit(1);
  }
  const { db, isNeon } = await import("../src/db");
  console.log(`Applying migrations to the ${isNeon ? "Neon" : "local"} database…`);
  if (isNeon) {
    const { migrate } = await import("drizzle-orm/neon-serverless/migrator");
    await migrate(db, { migrationsFolder: "./drizzle" });
  } else {
    const { migrate } = await import("drizzle-orm/node-postgres/migrator");
    await migrate(db as never, { migrationsFolder: "./drizzle" });
  }
  console.log("Migrations applied.");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

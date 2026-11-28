import { defineConfig } from "drizzle-kit";

// `drizzle-kit generate` only reads the schema; it doesn't need a database.
// Migrations are applied by `npm run db:migrate` (scripts/db-migrate.ts).
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  strict: true,
  verbose: true,
});

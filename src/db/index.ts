import { neonConfig, Pool as NeonPool } from "@neondatabase/serverless";
import { drizzle as drizzleNeon, type NeonDatabase } from "drizzle-orm/neon-serverless";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import pg from "pg";
import ws from "ws";
import * as schema from "./schema";

/**
 * One database client for the whole app.
 *
 * - Neon (production, via Vercel): DATABASE_URL points at *.neon.tech, so the
 *   Neon serverless driver is used.
 * - Local development: `npm run dev` starts the built-in database server
 *   (scripts/local-db.mjs) and passes its DATABASE_URL; the standard `pg`
 *   driver connects to it.
 *
 * Not marked `server-only` because the db scripts (migrate, seed) import it
 * from plain Node. Never import it from a client component.
 */
export type Database = NeonDatabase<typeof schema>;

/** Vercel's Neon connection may name the variable differently depending on the prefix chosen. */
const url = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.NEON_DATABASE_URL;
export const isNeon = Boolean(url && /\.neon\.tech/.test(url));
export const isLocalDatabase = !isNeon;

function createDb(): Database {
  if (isNeon) {
    neonConfig.webSocketConstructor = ws;
    return drizzleNeon({ client: new NeonPool({ connectionString: url }), schema });
  }
  if (!url && process.env.VERCEL) {
    console.error("[db] DATABASE_URL is not set. Connect a Neon database in the Vercel project settings.");
  }
  // No connection is opened until the first query, so builds don't need a database.
  const pool = new pg.Pool({
    connectionString: url || "postgresql://postgres:postgres@127.0.0.1:5433/postgres",
    max: isLocalDatabase ? 3 : 5,
  });
  // Same query-builder API; the cast unifies the driver-specific result types.
  return drizzlePg({ client: pool, schema }) as unknown as Database;
}

// Reused across hot reloads in dev so connections aren't leaked.
const globalForDb = globalThis as unknown as { __chopnowDb?: Database };
export const db: Database = (globalForDb.__chopnowDb ??= createDb());

export { schema };

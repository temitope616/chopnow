// Runs a command with a database available.
//
//   node scripts/local-db.mjs next dev
//
// - DATABASE_URL set (in the environment or .env.local): runs the command as is (Neon).
// - Otherwise starts the built-in local database: a single PGlite server process
//   that owns ./.data/pglite and accepts normal Postgres connections on port 5433.
//   If one is already running (e.g. `npm run dev` in another terminal), it's reused.
//
// One process owning the data folder is what keeps it safe: Next.js runs several
// worker processes, and PGlite must never be opened by two of them at once.
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import net from "node:net";

const PORT = 5433;
const LOCAL_URL = `postgresql://postgres:postgres@127.0.0.1:${PORT}/postgres`;
const DATA_DIR = process.env.PGLITE_DIR || "./.data/pglite";

try {
  process.loadEnvFile(".env.local");
} catch {
  // no .env.local: fine
}

const [cmd, ...args] = process.argv.slice(2);
if (!cmd) {
  console.error("Usage: node scripts/local-db.mjs <command> [args…]");
  process.exit(1);
}

// A shell is needed to find `next`, `npm` etc. on Windows; quote arguments so
// values with spaces (e.g. --name "Ada Lovelace") survive intact.
const quote = (a) => (/[\s"&|<>^()]/.test(a) ? `"${a.replace(/"/g, '\\"')}"` : a);
const commandLine = [cmd, ...args].map(quote).join(" ");

function run(env) {
  const child = spawn(commandLine, { stdio: "inherit", shell: true, env: { ...process.env, ...env } });
  return new Promise((resolve) => child.on("exit", (code) => resolve(code ?? 1)));
}

function portInUse(port) {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host: "127.0.0.1" });
    socket.once("connect", () => (socket.end(), resolve(true)));
    socket.once("error", () => resolve(false));
  });
}

if (process.env.DATABASE_URL) {
  process.exit(await run({}));
}

if (await portInUse(PORT)) {
  console.log(`[local-db] Using the local database already running on port ${PORT}.`);
  process.exit(await run({ DATABASE_URL: LOCAL_URL }));
}

const { PGlite } = await import("@electric-sql/pglite");
const { PGLiteSocketServer } = await import("@electric-sql/pglite-socket");

mkdirSync(DATA_DIR, { recursive: true });
const db = new PGlite(DATA_DIR);
await db.waitReady;
const server = new PGLiteSocketServer({ db, port: PORT, host: "127.0.0.1", maxConnections: 10 });
await server.start();
console.log(`[local-db] Local database ready on port ${PORT} (${DATA_DIR}).`);

let stopping = false;
async function stop(code) {
  if (stopping) return;
  stopping = true;
  await server.stop().catch(() => {});
  await db.close().catch(() => {});
  process.exit(code);
}
process.on("SIGINT", () => stop(130));
process.on("SIGTERM", () => stop(143));

await stop(await run({ DATABASE_URL: LOCAL_URL }));

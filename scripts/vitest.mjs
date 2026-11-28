// Runs Vitest with a normalised working directory.
// On Windows, editors can start the terminal with a lowercase drive letter
// (c:\...). Vite then resolves Vitest under two paths and loads it twice,
// failing with "Vitest failed to find the current suite". Upper-casing the
// drive letter before Vitest starts avoids it. No-op on macOS/Linux/CI.
import { spawnSync } from "node:child_process";
import path from "node:path";

const cwd = process.platform === "win32" ? process.cwd().replace(/^[a-z]:/, (d) => d.toUpperCase()) : process.cwd();
const vitestBin = path.join(cwd, "node_modules", "vitest", "vitest.mjs");
const result = spawnSync(process.execPath, [vitestBin, ...process.argv.slice(2)], { cwd, stdio: "inherit" });
process.exit(result.status ?? 1);

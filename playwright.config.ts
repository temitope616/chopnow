import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.E2E_BASE_URL || "http://localhost:3000";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: false, // one local PGlite database: run tests in order
  workers: 1,
  reporter: [["list"]],
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    {
      name: "admin",
      testMatch: /admin\.spec\.ts/,
      dependencies: ["setup"],
      use: { ...devices["Desktop Chrome"], storageState: "tests/e2e/.auth/admin.json" },
    },
    {
      name: "vendor",
      testMatch: /(vendor|checkout)\.spec\.ts/,
      dependencies: ["setup"],
      use: { ...devices["Desktop Chrome"], storageState: "tests/e2e/.auth/owner.json" },
    },
    { name: "public-desktop", testMatch: /public\.spec\.ts/, use: { ...devices["Desktop Chrome"] } },
    { name: "public-mobile", testMatch: /public\.spec\.ts/, use: { ...devices["Pixel 7"] } },
  ],
  // Reuses `npm run dev` if it's already running.
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : { command: "npm run dev", url: baseURL, reuseExistingServer: true, timeout: 180_000 },
});

import { expect, test as setup } from "@playwright/test";

/** Logs in once as admin and saves the session. Login is rate-limited, so tests reuse it. */
export const ADMIN_STATE = "tests/e2e/.auth/admin.json";

setup("log in as admin", async ({ page }) => {
  await page.goto("/login?next=/admin");
  await page.getByLabel("Email").fill(process.env.E2E_ADMIN_EMAIL || "admin@chopnow.test");
  await page.getByLabel("Password").fill(process.env.E2E_ADMIN_PASSWORD || "ChangeMe-2026");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  await page.context().storageState({ path: ADMIN_STATE });
});

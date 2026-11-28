import { expect, test as setup, type Page } from "@playwright/test";

/** Logs in once per role and saves the session. Login is rate-limited, so tests reuse these. */
export const ADMIN_STATE = "tests/e2e/.auth/admin.json";
export const OWNER_STATE = "tests/e2e/.auth/owner.json";

async function login(page: Page, email: string, password: string, next: string) {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
}

setup("log in as admin", async ({ page }) => {
  await login(
    page,
    process.env.E2E_ADMIN_EMAIL || "admin@chopnow.test",
    process.env.E2E_ADMIN_PASSWORD || "ChangeMe-2026",
    "/admin",
  );
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  await page.context().storageState({ path: ADMIN_STATE });
});

/** Needs: npm run owner:create -- --email owner@chopnow.test --password "Owner-2026!" --name "Ada Owner" --restaurant ata-rodo-kitchen */
setup("log in as restaurant owner", async ({ page }) => {
  await login(
    page,
    process.env.E2E_OWNER_EMAIL || "owner@chopnow.test",
    process.env.E2E_OWNER_PASSWORD || "Owner-2026!",
    "/vendor",
  );
  await expect(page.getByRole("heading", { name: /Hello, Ada/ })).toBeVisible();
  await page.context().storageState({ path: OWNER_STATE });
});

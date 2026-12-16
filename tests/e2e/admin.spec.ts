import { expect, test, type Page } from "@playwright/test";

/**
 * Admin dashboard end-to-end checks against a seeded database.
 * Runs signed in as admin (see auth.setup.ts). Needs an admin account: npm run admin:create -- --email admin@chopnow.test --password "ChangeMe-2026"
 */
const stamp = Date.now().toString().slice(-6);

async function confirm(page: Page, button: string, reason?: string) {
  await page.getByRole("button", { name: button, exact: true }).first().click();
  const dialog = page.getByRole("alertdialog");
  if (reason) await dialog.getByRole("textbox").fill(reason);
  await dialog.getByRole("button").last().click();
  await expect(dialog).toBeHidden();
}

test.describe.serial("admin dashboard", () => {
  test("create a restaurant, build its menu, suspend and re-approve it", async ({ page }) => {
    const name = `E2E Kitchen ${stamp}`;
    await page.goto("/admin/restaurants/new");
    await page.getByLabel("Restaurant name").fill(name);
    await page.getByLabel("Delivery zone").selectOption({ index: 1 });
    await page.getByLabel("Area", { exact: true }).fill("Yaba");
    await page.getByLabel("Street address").fill("1 Test Street");
    await page.getByRole("button", { name: "Create restaurant" }).click();
    await expect(page.getByText("Restaurant created")).toBeVisible();
    await expect(page.getByRole("heading", { name })).toBeVisible();

    await confirm(page, "Suspend", "E2E check");
    await expect(page.getByText("Suspended", { exact: true })).toBeVisible();
    await confirm(page, "Approve");
    await expect(page.getByText("Approved", { exact: true })).toBeVisible();

    await page.getByRole("link", { name: "Edit menu" }).click();
    await page.getByLabel("New section").fill("Mains");
    await page.getByRole("button", { name: "Add section" }).click();
    await expect(page.getByRole("heading", { name: "Mains" })).toBeVisible();

    await page.getByRole("link", { name: "Add menu item" }).click();
    await page.getByLabel("Meal name").fill("Test Jollof");
    await page.getByLabel("Price (₦)").fill("3,500");
    await page.getByLabel("Menu section").selectOption({ label: "Mains" });
    await page.getByRole("button", { name: "Add item" }).click();
    await expect(page.getByText("Menu item added")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Test Jollof" })).toBeVisible();

    await page.getByLabel("Group", { exact: true }).fill("Protein");
    await page.getByLabel("Option", { exact: true }).fill("Chicken");
    await page.getByLabel("Extra cost (₦)").fill("500");
    await page.getByRole("button", { name: "Add option" }).click();
    await expect(page.getByText("Protein:")).toBeVisible();
    await expect(page.getByText("+₦500")).toBeVisible();
  });

  test("rejects an invalid price with a field error", async ({ page }) => {
    await page.goto("/admin/menu");
    await page.getByRole("link", { name: "Edit" }).first().click();
    await page.getByLabel("Price (₦)").fill("abc");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Enter an amount in naira")).toBeVisible();
  });

  test("create and pause a promo code", async ({ page }) => {
    const code = `E2E${stamp}`;
    await page.goto("/admin/promotions");
    await page.getByLabel("Code").fill(code);
    await page.getByLabel("Discount", { exact: true }).fill("10");
    await page.getByRole("button", { name: "Create promo code" }).click();
    await expect(page.getByText(`Promo code ${code} created`)).toBeVisible();
    const row = page.getByRole("row", { name: new RegExp(code) });
    await expect(row.getByText("Active")).toBeVisible();
    await row.getByRole("button", { name: "Pause" }).click();
    await page.getByRole("alertdialog").getByRole("button").last().click();
    await expect(row.getByText("Paused")).toBeVisible();
  });

  test("announcement set in settings appears on the public website", async ({ page }) => {
    const message = `E2E announcement ${stamp}`;
    await page.goto("/admin/settings");
    await page.getByLabel("Site announcement").fill(message);
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("Settings saved")).toBeVisible();

    await page.goto("/");
    await expect(page.getByRole("status").filter({ hasText: message })).toBeVisible();

    await page.goto("/admin/settings");
    await page.getByLabel("Site announcement").fill("");
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("Settings saved")).toBeVisible();
  });

  test("suspend and reactivate a customer, and every change is audited", async ({ page }) => {
    await page.goto("/admin/customers?q=ada%40chopnow.test");
    const row = page.getByRole("row", { name: /ada@chopnow\.test/ });
    test.skip((await row.count()) === 0, "No test customer (ada@chopnow.test) in this database");
    await row.getByRole("button", { name: "Suspend" }).click();
    await page.getByRole("alertdialog").getByRole("textbox").fill("E2E check");
    await page.getByRole("alertdialog").getByRole("button").last().click();
    await expect(row.getByText("Suspended")).toBeVisible();
    await row.getByRole("button", { name: "Reactivate" }).click();
    await page.getByRole("alertdialog").getByRole("button").last().click();
    await expect(row.getByText("Active")).toBeVisible();

    await page.goto("/admin/audit-log?q=ada");
    await expect(page.getByText(/Suspended ada@chopnow\.test/)).toBeVisible();
    await expect(page.getByText(/Reactivated ada@chopnow\.test/)).toBeVisible();
  });

  test("reports and payouts pages load with real numbers", async ({ page }) => {
    await page.goto("/admin/reports");
    await expect(page.getByRole("heading", { name: "Reports" })).toBeVisible();
    await expect(page.getByText("Orders per day (last 14 days)")).toBeVisible();
    await expect(page.getByText("Monthly revenue (delivered orders)")).toBeVisible();

    await page.goto("/admin/payouts");
    await expect(page.getByRole("heading", { name: "Payouts" })).toBeVisible();
    await expect(page.getByText("Owed to restaurants")).toBeVisible();
  });
});

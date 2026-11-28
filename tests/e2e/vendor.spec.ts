import { execSync } from "node:child_process";
import { expect, test } from "@playwright/test";

/**
 * Restaurant dashboard, signed in as the owner of Ata Rodo Kitchen.
 * Test orders are created with scripts/create-test-order.ts (local database only).
 */
function createTestOrder(restaurant = "ata-rodo-kitchen"): { orderId: string; orderNumber: string } {
  const out = execSync(`npm run --silent test:order -- --restaurant ${restaurant}`, { encoding: "utf8" });
  return JSON.parse(out.trim().split("\n").at(-1)!);
}

const stamp = Date.now().toString().slice(-5);

test.describe.serial("restaurant dashboard", () => {
  test("owner moves a new order from accepted to ready for pickup", async ({ page }) => {
    const { orderNumber } = createTestOrder();
    await page.goto("/vendor/orders");
    const card = page.getByRole("article").filter({ hasText: orderNumber });
    await expect(card.getByText("Order placed")).toBeVisible();

    await card.getByRole("button", { name: "Accept order" }).click();
    await expect(card.getByText("Confirmed")).toBeVisible();
    await page.screenshot({ path: "test-results/screens/vendor-orders.png", fullPage: true });
    await card.getByRole("button", { name: "Start preparing" }).click();
    await expect(card.getByText("Preparing")).toBeVisible();
    await card.getByRole("button", { name: "Ready for pickup" }).click();
    await expect(card.getByText("Waiting for a rider to be assigned.")).toBeVisible();
  });

  test("owner rejects an order with a reason", async ({ page }) => {
    const { orderId, orderNumber } = createTestOrder();
    await page.goto("/vendor");
    const card = page.getByRole("article").filter({ hasText: orderNumber });
    await card.getByRole("button", { name: "Reject" }).click();
    await page.getByRole("alertdialog").getByRole("textbox").fill("Out of jollof for today");
    await page.getByRole("alertdialog").getByRole("button", { name: "Reject order" }).click();
    await expect(page.getByText("Order rejected")).toBeVisible();
    await page.goto(`/vendor/orders/${orderId}`);
    await expect(page.getByText("Reason: Out of jollof for today")).toBeVisible();
  });

  test("owner adds a meal, marks it sold out, and edits the profile", async ({ page }) => {
    const meal = `Test Moi Moi ${stamp}`;
    await page.goto("/vendor/menu/new");
    await expect(page.getByLabel("Featured meal")).toHaveCount(0); // featuring is admin-only
    await page.getByLabel("Meal name").fill(meal);
    await page.getByLabel("Price (₦)").fill("1500");
    await page.getByRole("button", { name: "Add meal" }).click();
    await expect(page.getByText("Meal added")).toBeVisible();

    await page.goto("/vendor/menu");
    const row = page.getByRole("listitem").filter({ hasText: meal });
    await row.getByRole("button", { name: "Mark sold out" }).click();
    await page.getByRole("alertdialog").getByRole("button").last().click();
    await expect(row.getByText("Sold out")).toBeVisible();

    const description = `Smoky jollof and ofada, updated ${stamp}.`;
    await page.goto("/vendor/profile");
    await page.getByLabel("Description").fill(description);
    await page.getByRole("button", { name: "Save profile" }).click();
    await expect(page.getByText("Profile saved")).toBeVisible();
    await page.goto("/restaurants/ata-rodo-kitchen");
    await expect(page.getByText(description)).toBeVisible();
  });

  test("owner cannot open another restaurant's meal", async ({ page }) => {
    const otherId = execSync(
      `node -e "const {Client}=require('pg');const c=new Client('postgresql://postgres:postgres@127.0.0.1:5433/postgres');c.connect().then(()=>c.query(\\"select f.id from food_items f join restaurants r on r.id=f.restaurant_id where r.slug='ewedu-and-co' limit 1\\")).then(r=>{console.log(r.rows[0].id);c.end()})"`,
      { encoding: "utf8" },
    ).trim();
    await page.goto(`/vendor/menu/${otherId}`);
    await expect(page.getByText("isn't on the menu")).toBeVisible();
    await expect(page.getByLabel("Meal name")).toHaveCount(0);
  });

  test("analytics, earnings and the header account menu", async ({ page }) => {
    await page.goto("/vendor/analytics");
    await expect(page.getByText("Your earnings, last 14 days")).toBeVisible();
    await page.locator("figure li").last().hover(); // show a tooltip in the screenshot
    await page.screenshot({ path: "test-results/screens/vendor-analytics.png", fullPage: true });
    await page.goto("/vendor/earnings");
    await expect(page.getByRole("heading", { name: "Earnings" })).toBeVisible();
    await page.goto("/");
    await page.getByRole("button", { name: /Account menu for Ada Owner/ }).click();
    await expect(page.getByRole("menuitem", { name: "Restaurant dashboard" })).toBeVisible();
  });
});

test.describe("restaurant dashboard access", () => {
  test.use({ storageState: "tests/e2e/.auth/admin.json" });

  test("an account that isn't on a restaurant team can't use it", async ({ page }) => {
    await page.goto("/vendor");
    await expect(page.getByRole("heading", { name: "You don't manage a restaurant yet" })).toBeVisible();
    await page.goto("/vendor/orders");
    await expect(page.getByRole("heading", { name: "You don't manage a restaurant yet" })).toBeVisible();
    await expect(page.getByText("Live orders")).toHaveCount(0); // no order data rendered
  });
});

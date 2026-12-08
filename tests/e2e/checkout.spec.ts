import { expect, test } from "@playwright/test";

/** Full ordering flow, signed in (the owner account can also order as a customer). */
test("customer orders with cash on delivery and tracks it", async ({ page }) => {
  await page.goto("/restaurants/ata-rodo-kitchen/food/fried-rice");
  const add = page.getByRole("button", { name: /Add to cart|Closed/ });
  test.skip((await add.textContent())?.includes("Closed") ?? false, "Restaurant closed at this hour");
  await page.getByLabel("Fried chicken").check();
  await page.getByRole("button", { name: /Add to cart/ }).click();
  await expect(page.getByText("added to your cart")).toBeVisible();

  await page.goto("/checkout");
  await expect(page.getByRole("heading", { name: "Checkout" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Delivery address/ })).toBeVisible(); // checkout loaded
  if ((await page.getByRole("radio", { name: /Herbert Macaulay/ }).count()) === 0) {
    await page.getByLabel("Name for delivery").fill("Ada Test");
    await page.getByLabel("Phone number").fill("0803 123 4567");
    await page.getByLabel("Area").selectOption("Yaba");
    await page.getByLabel("Street address").fill("12 Herbert Macaulay Way");
    await page.getByRole("button", { name: "Save and use this address" }).click();
    await expect(page.getByText("Address saved")).toBeVisible();
  }
  const place = page.getByRole("button", { name: /Place order · ₦/ });
  await expect(place).toBeEnabled();
  await page.screenshot({ path: "test-results/screens/checkout.png", fullPage: true });
  await place.click();

  await expect(page.getByRole("heading", { name: "Thanks! Your order is in." })).toBeVisible();
  await expect(page.getByText("Order placed").first()).toBeVisible();
  await page.screenshot({ path: "test-results/screens/order-tracking.png", fullPage: true });
  const orderNumber = (await page.locator("p.font-mono").first().textContent())!.trim();

  // The restaurant sees and accepts it; the customer's page reflects that.
  await page.goto("/vendor/orders");
  const card = page.getByRole("article").filter({ hasText: orderNumber });
  await card.getByRole("button", { name: "Accept order" }).click();
  await expect(card.getByText("Confirmed")).toBeVisible();
  await page.goto(`/orders/${orderNumber}`);
  await expect(page.getByText("Restaurant confirmed")).toBeVisible();

  await page.goto("/account/orders");
  await expect(
    page.getByText(orderNumber.slice(-4)).or(page.getByRole("link", { name: "Ata Rodo Kitchen" }).first()),
  ).toBeVisible();
});

test("homepage in light and dark mode", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Good food/ })).toBeVisible();
  await page.screenshot({ path: "test-results/screens/home-light.png" });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await page.waitForTimeout(600);
  await page.screenshot({ path: "test-results/screens/home-dark.png", fullPage: true });
});

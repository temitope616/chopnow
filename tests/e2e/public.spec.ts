import { expect, test } from "@playwright/test";

/** Public marketplace checks against the seeded demo data. Screenshots land in test-results/screens. */
const shot = (name: string, project: string) => `test-results/screens/${project}-${name}.png`;

test.describe("public marketplace", () => {
  test("homepage shows live sections from the database", async ({ page }, info) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Good food\. Great taste\./ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Popular restaurants" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Ata Rodo Kitchen", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Popular meals" })).toBeVisible();
    await expect(page.getByText("WELCOME10")).toBeVisible();
    await expect(page.getByText("Demo restaurant").first()).toBeVisible();
    await page.screenshot({ path: shot("home", info.project.name), fullPage: true });
  });

  test("search and category filters narrow the meals", async ({ page }, info) => {
    await page.goto("/explore?q=suya");
    await expect(page.getByRole("link", { name: "Beef Suya" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Jollof Rice" })).toHaveCount(0);

    await page.goto("/explore?category=drinks&sort=price_asc");
    await expect(page.getByText(/meals in Drinks/)).toBeVisible();
    const names = await page.locator("article h3").allTextContents();
    expect(names[0]).toBe("Bottled Water"); // cheapest drink first
    await page.screenshot({ path: shot("explore", info.project.name), fullPage: true });
  });

  test("search suggests real meals while typing and remembers the search", async ({ page }) => {
    await page.goto("/explore");
    const box = page.getByRole("combobox", { name: "Meal or restaurant" });
    await box.fill("suy");
    await page.getByRole("option", { name: "Beef Suya" }).click();
    await expect(page).toHaveURL(/q=Beef\+Suya/);
    await expect(page.getByRole("link", { name: "Beef Suya" })).toBeVisible();
    await page.getByRole("combobox", { name: "Meal or restaurant" }).fill("");
    await expect(page.getByRole("option", { name: "Beef Suya" })).toBeVisible(); // now a recent search
  });

  test("choosing an area shows exact delivery fees", async ({ page }) => {
    await page.goto("/restaurants");
    await expect(page.getByText("Choose your area at the top")).toBeVisible();
    await page.context().addCookies([{ name: "chopnow_area", value: "Yaba", url: page.url() }]);
    await page.goto("/restaurants?q=ewedu");
    // Ewedu & Co. is in Yaba (Mainland Central): same-zone fee from the seed is ₦800.
    await expect(page.getByRole("article").filter({ hasText: "Ewedu & Co." }).getByText("₦800")).toBeVisible();
  });

  test("restaurant page, required options, cart and one-restaurant rule", async ({ page }, info) => {
    await page.goto("/restaurants/ata-rodo-kitchen");
    await expect(page.getByRole("heading", { name: "Ata Rodo Kitchen", level: 1 })).toBeVisible();
    await expect(page.getByText("Opening hours")).toBeVisible();
    await expect(page.getByText("No reviews yet")).toBeVisible();
    await page.screenshot({ path: shot("restaurant", info.project.name), fullPage: true });

    await page.getByRole("link", { name: "Jollof Rice" }).click();
    await expect(page.getByRole("heading", { name: "Jollof Rice", level: 1 })).toBeVisible();
    const addButton = page.getByRole("button", { name: /Add to cart|Closed/ });
    test.skip((await addButton.textContent())?.includes("Closed") ?? false, "Restaurant is closed at this time of day");

    await addButton.click();
    await expect(page.getByText("Choose a protein.")).toBeVisible(); // required group enforced
    await page.getByLabel("Peppered turkey").check();
    await page.getByLabel("Fried plantain (dodo)").check();
    await page.getByRole("button", { name: "Increase quantity" }).click();
    await expect(page.getByRole("button", { name: /Add to cart/ })).toContainText("₦13,600"); // (4,500 + 1,500 + 800) × 2
    await page.screenshot({ path: shot("food", info.project.name), fullPage: true });
    await page.getByRole("button", { name: /Add to cart/ }).click();
    await expect(page.getByText("Jollof Rice added to your cart")).toBeVisible();

    await page.goto("/cart");
    await expect(page.getByText("Peppered turkey, Fried plantain (dodo)")).toBeVisible();
    await expect(page.getByRole("complementary").getByText("₦13,600")).toBeVisible(); // server-priced subtotal
    await page.screenshot({ path: shot("cart", info.project.name), fullPage: true });

    // A meal from a different restaurant asks before replacing the cart.
    await page.goto("/restaurants/zobo-and-chapman-bar/food/zobo");
    const zoboAdd = page.getByRole("button", { name: /Add to cart|Closed/ });
    test.skip((await zoboAdd.textContent())?.includes("Closed") ?? false, "Drinks bar closed at this time of day");
    await zoboAdd.click();
    await expect(page.getByRole("alertdialog").getByText("Start a new cart?")).toBeVisible();
    await page.getByRole("button", { name: "Keep my cart" }).click();
    await page.goto("/cart");
    await expect(page.getByRole("link", { name: "Jollof Rice" })).toBeVisible();
  });

  test("text pages and old category links work", async ({ page }) => {
    for (const path of ["/about", "/contact", "/support", "/partner", "/ride", "/terms", "/privacy", "/offers"]) {
      const res = await page.goto(path);
      expect(res?.status(), path).toBe(200);
    }
    await page.goto("/categories/breakfast");
    await expect(page).toHaveURL(/\/explore\?category=breakfast/);
  });
});

import { expect, test, type Locator, type Page } from "@playwright/test";
import { observe, visit } from "./visit";

test.use({ viewport: { width: 390, height: 750 }, hasTouch: true });

async function skip(page: Page) {
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
}

async function tabThroughPages(page: Page, links: Locator) {
  await expect(links).toHaveCount(8);
  await expect(links.first()).toBeFocused();
  for (let i = 1; i < 8; i++) {
    await page.keyboard.press("Tab");
    await expect(links.nth(i)).toBeFocused();
  }
}

async function read(page: Page) {
  await page.goto("/people");
  await skip(page);
  await expect(page.locator("tbody tr")).toHaveCount(100);
  const footer = page.locator("footer nav a:visible");
  await footer.first().focus();
  await tabThroughPages(page, footer);
  await expect(page.getByRole("button", { name: "Menu" })).toHaveCount(0);
  await page.locator('footer nav a[href="/documents"]').tap();
  await expect(page.locator("main h1")).toHaveText("Documents");
}

test.describe("unenhanced navigation", () => {
  test.use({ javaScriptEnabled: false });
  test("keeps existing navigation and skip links without scripts", async ({ page }) => {
    await read(page);
  });
});

test("keeps the same links when the module fails after the inline gate", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.route("**/*.js", (route) => route.abort());
  await read(page);
  await expect(page.locator("html")).toHaveAttribute("data-arrive", "");
  await expect(page.locator("html")).not.toHaveAttribute("data-enhanced");
});

for (const reducedMotion of ["reduce", "no-preference"] as const) {
  test(`enhances the same links with ${reducedMotion}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    const errors = await observe(page);
    await visit(page, "/people");
    await skip(page);
    await expect(page.locator("footer nav a:visible")).toHaveCount(0);
    await page.getByRole("button", { name: "Explore", exact: true }).click();
    await expect(page.locator("footer nav a:visible")).toHaveCount(8);
    await page.locator(".menu-trigger").click();
    const close = page.locator(".menu-overlay button");
    await expect(close).toBeFocused();
    await page.keyboard.press("Tab");
    await tabThroughPages(page, page.locator(".menu-overlay a"));
    await page.keyboard.press("Tab");
    await expect(close).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(page.locator('.menu-overlay a[href="/simulations"]')).toBeFocused();
    await page.locator('.menu-overlay a[href="/systems"]').tap();
    await expect(page.locator(".menu-trigger")).toBeFocused();
    await expect(page.locator("main h1")).toHaveText("Systems");
    expect(errors).toEqual([]);
  });
}

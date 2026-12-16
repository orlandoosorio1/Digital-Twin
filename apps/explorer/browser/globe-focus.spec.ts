import { expect, test, type Page } from "@playwright/test";
import { observe, visit } from "./visit";

test.use({ viewport: { width: 390, height: 750 }, hasTouch: true, isMobile: true });

async function expand(page: Page) {
  const surface = page.locator(".field-art canvas");
  await surface.tap();
  await expect(page.getByRole("dialog", { name: "Employee globe" })).toBeVisible();
  await expect(surface).toBeFocused();
  return surface;
}

for (const motion of ["reduce", "no-preference"] as const) {
  test.describe(motion, () => {
    test.use({ reducedMotion: motion });
    test("cycles focus in both directions and suspends search while expanded", async ({ page }) => {
      const errors = await observe(page);
      await visit(page, "/");
      await page.locator(".closing-band").evaluate((node) => { node.setAttribute("inert", ""); });
      const surface = await expand(page);
      const scroll = await page.evaluate(() => window.scrollY);
      await expect(page.locator(".masthead")).toHaveJSProperty("inert", true);
      for (const key of ["Tab", "Shift+Tab"]) {
        for (let i = 0; i < 5; i++) {
          await page.keyboard.press(key);
          expect(await page.evaluate(() => !!document.activeElement?.closest(".field-art"))).toBe(true);
        }
        await expect(surface).toBeFocused();
      }
      await page.keyboard.press("/");
      await page.keyboard.press("Control+/");
      await expect(surface).toBeFocused();
      await expect(page.locator(".mast-search")).toHaveCount(0);
      await page.keyboard.press("Escape");
      await expect(page.locator(".globe-close")).toHaveCount(0);
      await expect(surface).toBeFocused();
      await expect(page.locator(".masthead")).toHaveJSProperty("inert", false);
      await expect(page.locator(".closing-band")).toHaveJSProperty("inert", true);
      expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
      expect(errors).toEqual([]);
    });
  });
}

test("Escape closes from each control, including the card, and restores the drawing", async ({ page }) => {
  const errors = await observe(page);
  await visit(page, "/");
  for (const selector of [".globe-close", ...[1, 2, 3].map((i) => `.globe-controls button:nth-child(${i})`), ".globe-card a"]) {
    const surface = await expand(page);
    if (selector.includes("card")) {
      await page.keyboard.press("+");
      await page.keyboard.press("+");
    }
    await page.locator(selector).focus();
    await page.keyboard.press("Escape");
    await expect(page.locator(".globe-close")).toHaveCount(0);
    await expect(surface).toBeFocused();
  }
  expect(errors).toEqual([]);
});

test("removing a card or following its link never leaves the page inert", async ({ page }) => {
  const errors = await observe(page);
  await visit(page, "/");
  const surface = await expand(page);
  await page.keyboard.press("+");
  await page.keyboard.press("+");
  const link = page.locator(".globe-card a");
  await link.focus();
  await page.locator('.globe-controls [aria-label="Zoom out"]').evaluate((button) => (button as HTMLButtonElement).click());
  await expect(link).toHaveCount(0);
  await expect(surface).toBeFocused();
  await page.keyboard.press("+");
  await link.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/people\/EMP-/);
  await expect(page.locator("main")).toBeFocused();
  await expect(page.locator(".masthead")).toHaveJSProperty("inert", false);
  expect(errors).toEqual([]);
});

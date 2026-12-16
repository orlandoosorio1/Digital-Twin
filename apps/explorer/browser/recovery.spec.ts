import { expect, test } from "@playwright/test";
import { observe, visit } from "./visit";

test("a failed render leaves the navigation and the next page usable", async ({ page }) => {
  const errors = await observe(page);
  await visit(page, "/systems");
  await page.evaluate(() => {
    // Inject a failure into the People filter without shipping a broken test route.
    const read = URLSearchParams.prototype.get;
    URLSearchParams.prototype.get = function (key) {
      if (key === "department" && location.pathname === "/people") throw new Error("Private test detail");
      return read.call(this, key);
    };
  });
  await page.locator('.primary-nav a[href="/people"]').click();
  await expect(page.locator("main h1")).toHaveText("Page unavailable");
  await expect(page.locator("main")).toBeFocused();
  await expect(page.locator("body")).not.toContainText("Private test detail");
  await expect(page).toHaveTitle("Page unavailable · Osorio Explorer");
  await page.getByRole("link", { name: "Search the explorer" }).click();
  await expect(page.locator("main h1")).toHaveText("Search");
  await expect(page.locator("main")).toBeFocused();
  await expect(page.locator("main")).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("a late orbit font does not restart a detached drawing", async ({ page }) => {
  const errors = await observe(page);
  await page.addInitScript(() => {
    const state = { resolve: () => {}, pending: false, detached: 0 };
    Object.assign(window, { orbitFont: state });
    const load = document.fonts.load.bind(document.fonts);
    document.fonts.load = (font, text) => {
      if (!font.startsWith("600 13px")) return load(font, text);
      state.pending = true;
      return new Promise((resolve) => {
        state.resolve = () => resolve([]);
      });
    };
    const clear = CanvasRenderingContext2D.prototype.clearRect;
    CanvasRenderingContext2D.prototype.clearRect = function (...args) {
      if (!this.canvas.isConnected && this.canvas.closest(".orbit-art")) state.detached++;
      return clear.apply(this, args);
    };
  });
  type State = { pending: boolean; resolve: () => void; detached: number };
  await visit(page, "/organization");
  await page.locator(".orbit-art canvas").hover();
  await expect.poll(() => page.evaluate(() => (window as Window & { orbitFont?: State }).orbitFont!.pending)).toBe(true);
  await page.locator("a.wordmark").click();
  await expect(page.locator(".orbit-art")).toHaveCount(0);
  const detached = await page.evaluate(async () => {
    const state = (window as Window & { orbitFont?: State }).orbitFont!;
    state.resolve();
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return state.detached;
  });
  expect(detached).toBe(0);
  expect(errors).toEqual([]);
});

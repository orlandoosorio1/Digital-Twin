import { expect, test, type Page } from "@playwright/test";
import { observe, pauseRequests, visit } from "./visit";

async function narrowTable(page: Page) {
  const table = page.locator("main table").first();
  await expect(table).toHaveCSS("display", "block");
  await expect(table.locator("tbody tr").first()).toHaveCSS("display", "grid");
  await expect(table.locator("thead th").nth(1)).toHaveText("Client");
  await expect(table.locator("tbody td").nth(1)).toHaveAttribute("data-label", "Client");
  expect(await table.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
}

test.use({ viewport: { width: 390, height: 750 } });

test.describe("initial HTML", () => {
  test.use({ javaScriptEnabled: false });
  test("shows captions with scripts disabled", async ({ page }) => {
    await page.goto("/documents");
    await narrowTable(page);
  });
});

test("keeps the same table through script arrival and breakpoint changes", async ({ page }) => {
  const errors = await observe(page);
  const scripts = await pauseRequests(page, /\.js$/);
  await page.goto("/documents", { waitUntil: "commit" });
  await narrowTable(page);
  // Firefox and WebKit can postpone fonts.ready until the deferred script
  // runs. Wait for the faces this page uses while keeping that script paused.
  await page.evaluate(async () => {
    await Promise.all([
      document.fonts.load('400 16px "Archivo Variable"'),
      document.fonts.load('400 16px "Source Serif 4 Variable"'),
      document.fonts.load('italic 400 16px "Source Serif 4 Variable"'),
    ]);
  });
  const table = page.locator("main table");
  const original = await table.elementHandle();
  const before = await table.boundingBox();
  expect(scripts.requests.length).toBeGreaterThan(0);
  scripts.release();
  await page.locator(".primary-nav[data-marked]").waitFor({ state: "attached" });
  await page.evaluate(() => document.fonts.ready);
  expect(await table.evaluate((node, first) => node === first, original)).toBe(true);
  await expect.poll(() => table.boundingBox()).toEqual(before);
  for (const width of [1099, 1100, 1440, 390]) {
    await page.setViewportSize({ width, height: 800 });
    if (width < 1100) await narrowTable(page);
    else {
      await expect(table).toHaveCSS("display", "table");
      await expect(table.locator("th").first()).toHaveCSS("position", "sticky");
    }
  }
  expect(errors).toEqual([]);
});

test("adds People without hidden captions and retains Systems captions after filtering", async ({ page }) => {
  const errors = await observe(page);
  await visit(page, "/people");
  await page.getByRole("button", { name: /See more/ }).click();
  await expect(page.locator("tbody tr")).toHaveCount(200);
  await expect(page.locator("tbody tr").nth(100).locator("a").first()).toBeFocused();
  await expect(page.locator("td[data-label]")).toHaveCount(0);
  await visit(page, "/systems");
  await page.locator("main select").first().selectOption({ index: 1 });
  await expect(page.locator("tbody td").nth(1)).toHaveAttribute("data-label", "Capability");
  expect(errors).toEqual([]);
});

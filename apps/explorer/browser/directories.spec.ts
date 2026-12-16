import { expect, test } from "@playwright/test";
import { observe, visit } from "./visit";

test("empty filtered directories recover and keep their cell titles", async ({ page }) => {
  const errors = await observe(page);
  await page.setViewportSize({ width: 390, height: 750 });
  for (const path of ["/people", "/systems"]) {
    await visit(page, path + "?department=unknown", false);
    const table = page.locator(".table-scroll");
    await expect(table.locator("tbody tr")).toHaveCount(0);
    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect(table.locator("tbody tr").first()).toBeVisible();
    await expect(page).toHaveURL(path);
    await expect(page.locator("main select")).toHaveCount(3);
    const labels = await table.locator(".cell-text[title]").evaluateAll((cells) =>
      cells.map((cell) => [cell.textContent, cell.getAttribute("title")]),
    );
    expect(labels.length).toBeGreaterThan(0);
    for (const [label, title] of labels) expect(title).toEqual(label);
  }
  await visit(page, "/search?q=fairmont", false);
  await expect(page.locator("main a").first()).toBeVisible();
  expect(errors).toEqual([]);
});

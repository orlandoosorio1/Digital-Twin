import { expect, test } from "@playwright/test";
import { observe, visit } from "./visit";

for (const [directory, key] of [["people", "office"], ["systems", "tier"]] as const) {
  test(`${directory} edits filters in place and clears the full query`, async ({ page }) => {
    const errors = await observe(page);
    await visit(page, "/");
    await page.locator(`.primary-nav a[href="/${directory}"]`).click();
    const select = page.locator("#filter-" + key);
    await select.focus();
    await page.keyboard.press("ArrowDown");
    await expect(page).toHaveURL(new RegExp("/" + directory + "\\?" + key + "="));
    await page.goBack();
    await expect(page).toHaveURL("/");
    await visit(page, "/" + directory + "?utm_source=x&" + key + "=", false);
    await expect(select).toHaveValue("");
    await expect(page.getByRole("button", { name: "Clear filters" })).toHaveCount(directory === "people" ? 1 : 0);
    const [value] = await select.selectOption({ index: 1 });
    await expect(page).toHaveURL("/" + directory + "?utm_source=x&" + key + "=" + value);
    await expect(select).toHaveValue(value!);
    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect(page).toHaveURL("/" + directory);
    await expect(select).toHaveValue("");
    expect(errors).toEqual([]);
  });
}

test("navigation leaves the first focused filter in control", async ({ page }) => {
  const errors = await observe(page);
  await visit(page, "/");
  // Move to the filter at its first appearance. A round trip to the test
  // runner can otherwise miss a late focus change from the page layout.
  await page.evaluate(() => {
    const observer = new MutationObserver(() => {
      const office = document.getElementById("filter-office");
      if (!office) return;
      observer.disconnect();
      office.focus();
    });
    observer.observe(document.querySelector("main")!, { childList: true, subtree: true });
  });
  await page.locator('.primary-nav a[href="/people"]').click();
  const office = page.locator("#filter-office");
  await expect(office).toBeVisible();
  await page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
  await expect(office).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page).toHaveURL(/\/people\?office=OFF-/);
  expect(errors).toEqual([]);
});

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

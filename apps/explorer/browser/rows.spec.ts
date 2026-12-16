import { expect, test } from "@playwright/test";
import { observe, visit } from "./visit";

test("a changed list settles only new records and resets pagination", async ({ page }) => {
  const errors = await observe(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await visit(page, "/people");
  const rows = page.locator("tbody tr");
  const current = () => rows.evaluateAll((list) => list.map((row) => row.querySelector("a")!.pathname));
  const marked = () => rows.evaluateAll((list) =>
    list.filter((row) => row.hasAttribute("data-settle")).map((row) => row.querySelector("a")!.pathname),
  );
  let previous: string[] = [];
  async function check() {
    const visible = await current();
    expect(await marked()).toEqual(visible.filter((id) => !previous.includes(id)).slice(0, 20));
    previous = visible;
  }
  await check();
  for (const batch of [2, 3]) {
    await page.locator(".more button").click();
    await expect(rows).toHaveCount(batch * 100);
    await expect(rows.nth((batch - 1) * 100).locator("a").first()).toBeFocused();
    await check();
  }
  const filter = page.locator("#filter-department");
  for (const id of ["TECH", "DATA", "TECH", ""]) {
    await filter.selectOption(id);
    await expect(page).toHaveURL(id ? "/people?department=" + id : "/people");
    // The URL can change before React commits the filtered table. A matching
    // first row alone is not enough when that row also led the previous list.
    if (id) {
      await expect(rows.locator(`td:nth-child(3) a:not([href="/departments/${id}"])`)).toHaveCount(0);
      await expect(rows.first()).toBeVisible();
      expect(await rows.count()).toBeLessThanOrEqual(100);
    } else {
      await expect(page.locator(".filters button")).toHaveCount(0);
      await expect(rows).toHaveCount(100);
    }
    await check();
  }
  await page.locator(".primary-nav a[href='/systems']").click();
  await expect(page.locator("main h1")).toHaveText("Systems");
  await page.goBack();
  await expect(rows).toHaveCount(100);
  previous = [];
  await check();
  expect(errors).toEqual([]);
});

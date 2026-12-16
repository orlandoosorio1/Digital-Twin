import { expect, test } from "@playwright/test";
import { observe, visit } from "./visit";

for (const width of [390, 1440]) {
  test(`all department names start with their printed code and count at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 750 });
    const errors = await observe(page);
    await visit(page, "/departments");
    const links = page.locator(".globes a");
    await expect(links).toHaveCount(13);
    for (const link of await links.all()) {
      const [code, count] = await link.locator(".globe-label > *").allTextContents();
      await expect(link.locator(".globe-label")).toHaveText(`${code} ${count}`);
      await expect(link).toHaveAttribute("href", "/departments/" + code);
      await expect(link).toHaveAccessibleName(new RegExp(`^${code} ${count} people in .+\\. [0-9]`));
    }
    expect(errors).toEqual([]);
  });
}

test("phone links have separate targets even when two records share a row", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 750 });
  const errors = await observe(page);
  await visit(page, "/people");
  const missed = await page.locator("tbody tr").evaluateAll(async (rows) => {
    await document.fonts.ready;
    const failures: string[] = [];
    if (rows.length !== 100) throw new Error("Expected the first 100 people");
    for (const row of rows) {
      row.scrollIntoView({ block: "center", behavior: "instant" });
      for (const link of row.querySelectorAll("a")) {
        // The name link also has a ::after target. Check ownership
        // at the center and edges of a square in that link's own column.
        const cell = link.closest("td")!.getBoundingClientRect();
        const rect = link.getBoundingClientRect();
        const name = link.pathname.startsWith("/people/");
        const top = Math.ceil(name ? cell.top : rect.top);
        const size = name ? 44 : 24;
        const samples = [0, size / 2, size - 1];
        const hits = (x: number, y: number) => document.elementFromPoint(x, y)?.closest("a") === link;
        let square = false;
        for (let x = Math.ceil(cell.left) + 1; x + size < cell.right; x += 2) {
          if (samples.every((y) => samples.every((dx) => hits(x + dx, top + y)))) {
            square = true;
            break;
          }
        }
        if (!square || !hits(rect.left + rect.width / 2, rect.top + rect.height / 2)) failures.push(link.pathname);
      }
    }
    return failures;
  });
  expect(missed).toEqual([]);
  await visit(page, "/engagements/ENG-003");
  await page.locator(".contents-toggle").click();
  const client = page.getByRole("button", { name: "Client", exact: true });
  await expect(client).toBeVisible();
  await client.scrollIntoViewIfNeeded();
  const ownsCorners = await client.evaluate((button) => {
    const b = button.getBoundingClientRect();
    const owns = (x: number, y: number) => document.elementFromPoint(b.left + b.width / 2 + x, b.top + 22 + y) === button;
    return [-21, 21].every((x) => [-21, 21].every((y) => owns(x, y)));
  });
  expect(ownsCorners).toBe(true);
  expect(errors).toEqual([]);
});

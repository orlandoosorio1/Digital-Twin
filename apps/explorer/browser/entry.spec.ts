import { expect, test } from "@playwright/test";
import { observe, visit } from "./visit";

test("campaign links retain their HTML, query string and section links", async ({ page }) => {
  const errors = await observe(page);
  const tags = "?utm_source=portfolio&utm_medium=social&utm_campaign=winter&utm_term=team&utm_content=one";
  for (const path of ["/", "/people", "/systems/SYS-002", "/simulations", "/search", "/documents/ENG-003"]) {
    await visit(page, path + tags + "#main");
    await expect(page).toHaveURL(path + tags + "#main");
  }
  await visit(page, "/people#/people?utm_source=portfolio");
  await expect(page).toHaveURL("/people?utm_source=portfolio");
  expect(errors).toEqual([]);
});

test("mixed, stateful and unknown queries get fresh views", async ({ page }) => {
  const errors = await observe(page);
  await visit(page, "/people?utm_source=portfolio&status=left", false);
  await expect(page.locator("tbody tr")).toHaveCount(35);
  await visit(page, "/systems?tier=1&utm_medium=referral", false);
  await expect(page.locator("#filter-tier")).toHaveValue("1");
  await visit(page, "/search?q=fairmont&utm_term=team", false);
  await expect(page.locator('main a[href="/engagements/ENG-003"]').first()).toBeVisible();
  await visit(page, "/simulations?scenario=S7&utm_source=x", false);
  await expect(page.locator("#S7")).toBeVisible();
  await visit(page, "/simulations?utm_source=x&run=S7", false);
  await expect(page.locator("#simulation-title")).toHaveText("Software spending review");
  await visit(page, "/people?unknown=campaign", false);
  await visit(page, "/#/people?utm_source=portfolio", false);
  await expect(page).toHaveURL("/people?utm_source=portfolio");
  expect(errors).toEqual([]);
});

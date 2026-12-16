import { expect, test } from "@playwright/test";
import { observe, visit } from "./visit";

test("adopts the fixed document for each page family", async ({ page }) => {
  const errors = await observe(page);
  for (const path of [
    "/", "/people", "/people/EMP-000006", "/organization", "/departments", "/departments/TECH",
    "/engagements", "/engagements/ENG-003", "/workstreams/WS-003-INT", "/systems", "/systems/SYS-002",
    "/documents", "/documents/ENG-003", "/simulations", "/search",
  ]) {
    await visit(page, path);
  }
  expect(errors).toEqual([]);
});

for (const locale of ["da-DK", "cs-CZ"]) {
  test.describe(locale, () => {
    test.use({ locale });
    test("adopts sorted names and the orbit independently of visitor language", async ({ page }) => {
      const errors = await observe(page);
      for (const path of ["/people", "/systems/SYS-002", "/organization", "/workstreams/WS-003-BAL"]) {
        await visit(page, path);
      }
      expect(errors).toEqual([]);
    });
  });
}

test("focuses the initial guide, completes it and remembers dismissal", async ({ page }) => {
  const errors = await observe(page, false);
  await visit(page, "/");
  const dialog = page.getByRole("dialog");
  for (const step of [1, 2, 3]) {
    await expect(dialog.getByRole("heading")).toBeFocused();
    await expect(dialog.getByRole("heading")).toContainText(`Step ${step} of 3`);
    if (step < 3) await dialog.getByRole("button", { name: "Next" }).click();
  }
  await dialog.getByRole("link", { name: /View simulations/ }).click();
  await expect(page.locator("main")).toBeFocused();
  await visit(page, "/simulations");
  await expect(dialog).toHaveCount(0);
  await page.getByRole("button", { name: "About this project" }).click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("client navigation follows Fairmont's delivery links and moves focus to main", async ({ page }) => {
  const errors = await observe(page);
  await visit(page, "/documents/ENG-003");
  for (const path of ["/engagements/ENG-003", "/workstreams/WS-003-BAL", "/people/EMP-000006", "/systems/SYS-025"]) {
    await page.locator(`main a[href="${path}"]`).first().click();
    await expect(page).toHaveURL(path);
    await expect(page.locator("main")).toBeFocused();
  }
  await expect(page.locator("h1")).toHaveText("Client file transfer");
  expect(errors).toEqual([]);
});

test("renders searches, running simulations and legacy bookmarks at the right address", async ({ page }) => {
  const errors = await observe(page);
  await visit(page, "/search?q=fairmont", false);
  await expect(page.locator('main a[href="/engagements/ENG-003"]').first()).toBeVisible();
  await visit(page, "/simulations?run=S1", false);
  await expect(page.locator("#simulation-title")).toHaveText("Pittsburgh sign-in outage");
  await page.keyboard.press("Escape");
  await expect(page.locator("#S1")).toBeVisible();
  await expect(page.locator("main")).toBeFocused();
  await visit(page, "/#/people/EMP-000006", false);
  await expect(page).toHaveURL("/people/EMP-000006");
  await expect(page.locator("main h1")).toContainText("María Elena García");
  expect(errors).toEqual([]);
});

test.describe("reading without scripts", () => {
  test.use({ javaScriptEnabled: false });
  test("follows the agreement from the static document", async ({ page }) => {
    await page.goto("/documents/ENG-003");
    await page.locator('main a[href="/engagements/ENG-003"]').first().click();
    await expect(page.locator('main a[href="/workstreams/WS-003-BAL"]').first()).toBeVisible();
  });
});

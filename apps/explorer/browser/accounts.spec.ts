import { expect, test } from "@playwright/test";
import { observe, pauseRequests, visit } from "./visit";

const accounts = /\/assets\/system_access[^/]*\.js$/;

test("directories, other records, search and the simulation library skip account data", async ({ page }) => {
  const errors = await observe(page);
  const loads: string[] = [];
  page.on("request", (request) => {
    if (accounts.test(request.url())) loads.push(request.url());
  });
  for (const path of ["/", "/people", "/systems", "/organization", "/workstreams/WS-003-BAL", "/simulations"]) {
    await visit(page, path);
    await expect(page.locator('link[href*="system_access"]')).toHaveCount(0);
  }
  await visit(page, "/search?q=fairmont", false);
  await visit(page, "/simulations?run=unknown", false);
  expect(loads).toEqual([]);
  // Interception gives each cold visit an uncached request.
  await page.route(accounts, (route) => route.continue());
  for (let i = 1; i <= 8; i++) {
    await visit(page, "/simulations?run=S" + i, false);
    await expect(page.locator("#simulation-title")).toBeVisible();
    expect(loads).toHaveLength(i);
  }
  expect(errors).toEqual([]);
});

test("the static account list stays readable until the record is ready and is then adopted", async ({ page }) => {
  const errors = await observe(page);
  const { requests, release } = await pauseRequests(page, accounts);
  await page.goto("/people/EMP-000006", { waitUntil: "commit" });
  const link = page.locator('main a[href="/systems/SYS-025"]').first();
  await expect(link).toBeVisible();
  await expect.poll(() => requests.length).toBe(1);
  await expect(page.locator('link[rel="modulepreload"][href*="system_access"]')).toHaveCount(1);
  await expect(page.locator(".primary-nav[data-marked]")).toHaveCount(0);
  const original = await link.elementHandle();
  release();
  await page.locator(".primary-nav[data-marked]").waitFor({ state: "attached" });
  expect(await original?.evaluate((node) => node.isConnected)).toBe(true);
  await link.click();
  await expect(page).toHaveURL("/systems/SYS-025");
  await expect(page.locator("main")).toBeFocused();
  await page.goBack();
  await expect(link).toBeVisible();
  expect(requests).toHaveLength(1);
  expect(errors).toEqual([]);
});

test("a failed account transfer leaves a direct record and its links intact", async ({ page }) => {
  const errors = await observe(page);
  await page.route(accounts, (route) => route.abort());
  await page.goto("/people/EMP-000006");
  await expect(page.locator("main h1")).toHaveText("María Elena García");
  await expect(page.locator('main a[href="/systems/SYS-025"]').first()).toBeVisible();
  await expect(page.locator(".primary-nav[data-marked]")).toHaveCount(0);
  await page.unroute(accounts);
  await page.reload();
  await page.locator(".primary-nav[data-marked]").waitFor({ state: "attached" });
  expect(errors).toEqual([]);
});

test("a slow first transfer keeps the previous page until the complete record is ready", async ({ page }) => {
  const errors = await observe(page);
  const { release } = await pauseRequests(page, accounts);
  await visit(page, "/workstreams/WS-003-BAL");
  const person = page.locator('main a[href="/people/EMP-000006"]').first();
  const next = page.waitForRequest(accounts);
  await person.click();
  await next;
  await expect(person).toBeVisible();
  release();
  await expect(page.locator("main h1")).toHaveText("María Elena García");
  await expect(page.locator('main a[href="/systems/SYS-025"]').first()).toBeVisible();
  await expect(page.locator("main")).toBeFocused();
  await page.goBack();
  await expect(person).toBeVisible();
  expect(errors).toEqual([]);
});

test("a failed transfer during navigation offers recovery without empty account data", async ({ page }) => {
  const errors = await observe(page);
  await page.route(accounts, (route) => route.abort());
  await visit(page, "/workstreams/WS-003-BAL");
  await page.locator('main a[href="/people/EMP-000006"]').first().click();
  await expect(page.locator("main h1")).toHaveText("Page unavailable");
  await page.goBack();
  await expect(page.locator('main a[href="/people/EMP-000006"]').first()).toBeVisible();
  await page.unroute(accounts);
  await page.goForward();
  await expect(page).toHaveURL("/people/EMP-000006");
  await page.reload();
  await expect(page.locator("main h1")).toHaveText("María Elena García");
  await page.locator(".primary-nav[data-marked]").waitFor({ state: "attached" });
  expect(errors).toEqual([]);
});

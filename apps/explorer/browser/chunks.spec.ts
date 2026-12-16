import { expect, test } from "@playwright/test";
import { observe, pauseRequests, visit } from "./visit";

const people = /\/assets\/People-[^/]+\.js$/;
const orbit = /\/assets\/Organization-[^/]+\.js$/;

test("the parser starts just the matched scripts and the existing page survives a slow module", async ({ page }) => {
  const errors = await observe(page);
  const { requests, release } = await pauseRequests(page, people);
  const scripts: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith(".js")) scripts.push(request.url());
  });
  await page.goto("/people", { waitUntil: "commit" });
  const heading = page.locator("main h1");
  await expect(heading).toHaveText("People");
  const initial = await heading.elementHandle();
  await expect.poll(() => requests.length).toBe(1);
  await expect(page.locator(".primary-nav[data-marked]")).toHaveCount(0);
  release();
  await page.locator(".primary-nav[data-marked]").waitFor({ state: "attached" });
  expect(await initial!.evaluate((node) => node.isConnected)).toBe(true);
  const declared = await page.locator('script[type="module"][src], link[rel="modulepreload"]').evaluateAll((nodes) =>
    nodes.map((node) => node instanceof HTMLLinkElement ? node.href : (node as HTMLScriptElement).src),
  );
  expect(scripts.sort()).toEqual(declared.sort());
  expect(scripts.some((url) => orbit.test(url))).toBe(false);
  expect(errors).toEqual([]);
});

test("a failed direct module leaves real links in place and reload can recover", async ({ page }) => {
  const errors = await observe(page);
  await page.route(people, (route) => route.abort());
  await page.goto("/people");
  await expect(page.locator("main h1")).toHaveText("People");
  await expect(page.locator('main a[href^="/people/"]').first()).toBeVisible();
  await expect(page.locator(".primary-nav[data-marked]")).toHaveCount(0);
  await page.unroute(people);
  await page.reload();
  await page.locator(".primary-nav[data-marked]").waitFor({ state: "attached" });
  expect(errors).toEqual([]);
});

test("a warm transition keeps the old page, then moves focus and reuses the module on Back", async ({ page }) => {
  const errors = await observe(page);
  const { requests, release } = await pauseRequests(page, orbit);
  await visit(page, "/people");
  const link = page.locator('.primary-nav a[href="/organization"]');
  await link.hover();
  await link.focus();
  await expect(link).toBeFocused();
  expect(requests).toHaveLength(0);
  await link.press("Enter");
  await expect.poll(() => requests.length).toBe(1);
  await expect(page.locator("main h1")).toHaveText("People");
  release();
  await expect(page.locator("main h1")).toHaveText("Organization");
  await expect(page.locator("main")).toBeFocused();
  await page.goBack();
  await expect(page.locator("main h1")).toHaveText("People");
  await page.goForward();
  await expect(page.locator("main h1")).toHaveText("Organization");
  expect(requests).toHaveLength(1);
  expect(errors).toEqual([]);
});

test("the route still loads its view and data without the Navigation API", async ({ page }) => {
  const errors = await observe(page);
  await page.addInitScript(() => {
    Object.defineProperty(window, "navigation", { value: undefined });
  });
  await visit(page, "/workstreams/WS-003-BAL");
  await page.locator('main a[href="/people/EMP-000006"]').first().click();
  await expect(page.locator("main h1")).toHaveText("María Elena García");
  await expect(page.locator("main")).toBeFocused();
  await page.goBack();
  await expect(page.locator("main h1")).toHaveText("Loan balance reconciliation");
  expect(errors).toEqual([]);
});

test("a failed warm module offers recovery and does not block another view", async ({ page }) => {
  const errors = await observe(page);
  await page.route(people, (route) => route.abort());
  await visit(page, "/systems");
  await page.locator('.primary-nav a[href="/people"]').click();
  await expect(page.locator("main h1")).toHaveText("Page unavailable");
  await expect(page.locator("main")).toBeFocused();
  await page.getByRole("link", { name: "Search the explorer" }).click();
  await expect(page.locator("main h1")).toHaveText("Search");
  expect(errors).toEqual([]);
});

test("Back can abandon a slow transition without a late view or focus change", async ({ page }) => {
  const errors = await observe(page);
  const { requests, release } = await pauseRequests(page, orbit);
  await visit(page, "/people");
  await page.locator('.primary-nav a[href="/organization"]').click();
  await expect.poll(() => requests.length).toBe(1);
  await page.goBack();
  await expect(page).toHaveURL("/people");
  await page.locator('.primary-nav a[href="/systems"]').click();
  await expect(page.locator("main h1")).toHaveText("Systems");
  const finished = page.waitForResponse(orbit);
  release();
  await (await finished).finished();
  await page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
  await expect(page).toHaveURL("/systems");
  await expect(page.locator("main h1")).toHaveText("Systems");
  await expect(page.locator("main")).toBeFocused();
  expect(errors).toEqual([]);
});

test("the Fairmont walkthrough reuses the delivery and account views", async ({ page }) => {
  const errors = await observe(page);
  const files: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith(".js")) files.push(request.url());
  });
  await visit(page, "/documents/ENG-003");
  async function follow(path: string) {
    const start = files.length;
    await page.locator(`main a[href="${path}"]`).first().click();
    await expect(page).toHaveURL(path);
    await expect(page.locator("main")).toBeFocused();
    return files.slice(start);
  }
  expect(await follow("/engagements/ENG-003")).toEqual([]);
  expect(await follow("/workstreams/WS-003-BAL")).toEqual([]);
  const scripts = await follow("/people/EMP-000006");
  expect(scripts.some((url) => url.includes("/AccountRecords-"))).toBe(true);
  expect(scripts.some((url) => url.includes("/system_access"))).toBe(true);
  expect(await follow("/systems/SYS-025")).toEqual([]);
  expect(errors).toEqual([]);
});

test("a first record requests its view and account data in parallel", async ({ page }) => {
  const errors = await observe(page);
  const module = await pauseRequests(page, /\/assets\/AccountRecords-[^/]+\.js$/);
  const data = await pauseRequests(page, /\/assets\/system_access[^/]*\.js$/);
  await visit(page, "/workstreams/WS-003-BAL");
  await page.locator('main a[href="/people/EMP-000006"]').first().click();
  await expect.poll(() => [module.requests.length, data.requests.length]).toEqual([1, 1]);
  await expect(page.locator("main h1")).toHaveText("Loan balance reconciliation");
  module.release();
  data.release();
  await expect(page.locator("main h1")).toHaveText("María Elena García");
  await expect(page.locator("main")).toBeFocused();
  expect(errors).toEqual([]);
});

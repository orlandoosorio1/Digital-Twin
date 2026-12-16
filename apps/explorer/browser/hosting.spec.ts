import { expect, test } from "@playwright/test";
import hosting from "../vercel.json" with { type: "json" };
import { observe, visit } from "./visit";

test("clean addresses redirect with the full query and retain the correct record", async ({ page, request }) => {
  expect(hosting).toMatchObject({ cleanUrls: true, trailingSlash: false });
  const query = "?source=guide&term=one%20two%3F";
  for (const alias of ["/index", "/index.html"]) {
    const response = await request.get(alias + query, { maxRedirects: 0 });
    expect(response.status()).toBe(308);
    expect(response.headers().location).toBe("/" + query);
  }
  for (const path of ["/people", "/departments/TECH", "/documents/ENG-003"]) {
    for (const suffix of ["/", ".html", "/index", "/index.html/"]) {
      const response = await request.get(path + suffix + query, { maxRedirects: 0 });
      expect(response.status()).toBe(308);
      expect(response.headers().location).toBe(path + query);
    }
  }
  const errors = await observe(page);
  await visit(page, "/departments/TECH/?utm_source=portfolio");
  await expect(page).toHaveURL("/departments/TECH?utm_source=portfolio");
  expect(errors).toEqual([]);
});

test("legacy bookmarks keep the search terms after the hosting redirect", async ({ page }) => {
  const errors = await observe(page);
  await visit(page, "/index.html#/search?q=fairmont", false);
  await expect(page).toHaveURL("/search?q=fairmont");
  await expect(page.getByRole("searchbox", { name: "Search by name or ID" })).toHaveValue("fairmont");
  await expect(page.locator('main a[href="/engagements/ENG-003"]')).toBeVisible();
  expect(errors).toEqual([]);
});

test("an absent record and an unknown address have real 404s with a working way out", async ({ page }) => {
  const errors = await observe(page);
  for (const path of ["/people/EMP-999999", "/audit-missing", "/missing/deep/path", "/app.html"]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await page.locator(".primary-nav[data-marked]").waitFor({ state: "attached" });
    await expect(page.locator("main h1")).toHaveText("Not found");
    await expect(page.getByRole("link", { name: "Search the explorer" })).toHaveAttribute("href", "/search");
    await page.getByRole("link", { name: "Back to the overview" }).click();
    await expect(page).toHaveURL("/");
    await expect(page.locator("main h1")).toHaveText("Osorio Consulting Group");
  }
  expect(errors).toEqual([]);
});

test("a short missing page can open Search and transition to a longer page", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const errors = await observe(page);
  const response = await page.goto("/audit-missing");
  expect(response?.status()).toBe(404);
  await page.locator(".primary-nav[data-marked]").waitFor({ state: "attached" });
  await page.getByRole("link", { name: "Search the explorer" }).click();
  await expect(page.getByRole("searchbox", { name: "Search by name or ID" })).toBeVisible();
  await expect(page).toHaveURL("/search");
  await page.getByRole("navigation", { name: "Company" }).getByRole("link", { name: "People" }).click();
  await expect(page).toHaveURL("/people");
  await expect(page.locator("tbody tr")).toHaveCount(100);
  expect(errors).toEqual([]);
});

test("a missing script never receives a successful HTML fallback", async ({ request }) => {
  for (const path of ["/assets/missing.js", "/avatars/missing.svg", "/missing.js"]) {
    const response = await request.get(path);
    expect(response.status()).toBe(404);
    expect(response.headers()["content-type"]).toContain("text/plain");
    expect(await response.text()).toBe("Not found");
  }
});

test.describe("static navigation", () => {
  test.use({ javaScriptEnabled: false });

  test("a trailing slash keeps its record and a missing page links home", async ({ page }) => {
    for (const path of ["/people", "/departments/TECH"]) {
      const response = await page.goto(path + "/");
      expect(response?.status()).toBe(200);
      await expect(page.locator("#root")).toHaveAttribute("data-route", path);
    }
    await page.goto("/#/people");
    await expect(page.locator("#root")).toHaveAttribute("data-route", "/");
    const response = await page.goto("/people/EMP-999999");
    expect(response?.status()).toBe(404);
    await expect(page.locator("main h1")).toHaveText("Not found");
    await page.getByRole("link", { name: "Back to the overview" }).click();
    await expect(page.locator("#root")).toHaveAttribute("data-route", "/");
  });
});

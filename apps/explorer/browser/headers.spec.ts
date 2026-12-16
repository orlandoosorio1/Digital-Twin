import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { checkArrivalScript } from "../plugins/headers";
import { observe, visit } from "./visit";

const policy = "content-security-policy-report-only";
const fresh = "public, max-age=0, must-revalidate";
const immutable = "public, max-age=31536000, immutable";

test("the gate hash follows parser newlines and fails on unreviewed changes", () => {
  const html = readFileSync("dist/index.html", "utf8");
  checkArrivalScript(html.replace(/\r?\n/g, "\r\n"));
  expect(() => checkArrivalScript(html.replace("<script>", "<script> "))).toThrow(/arrival script/);
  expect(() => checkArrivalScript(html + "<script></script>")).toThrow(/one inline/);
});

test("the same-origin policy and cache lifetimes cover both page and asset responses", async ({ request }) => {
  const home = await (await request.get("/")).text();
  const person = await (await request.get("/people/EMP-000006")).text();
  const script = home.match(/src="(\/assets\/[^"]+\.js)"/)![1]!;
  const portrait = person.match(/(\/avatars\/[^"]+?\.svg)/)![1]!;
  for (const path of [
    "/", "/people", "/people/EMP-000006", "/audit-missing", "/og-image.png",
    "/robots.txt", "/third-party-licenses.txt", "/favicon.svg", script, portrait,
  ]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(path === "/audit-missing" ? 404 : 200);
    const headers = response.headers();
    expect(headers["cache-control"], path).toBe(path === script || path === portrait ? immutable : fresh);
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["permissions-policy"]).toBe("camera=(), microphone=(), geolocation=()");
    const rules = headers[policy]?.split(/;\s*/);
    expect(rules).toContain("frame-ancestors 'none'");
    expect(rules).toContain("img-src 'self' blob:");
    expect(rules).toContain("connect-src 'self'");
    expect(rules).toContain("style-src-attr 'unsafe-inline'");
    expect(rules).toContain("style-src 'self'");
    expect(rules?.find((rule) => rule.startsWith("script-src"))).toMatch(/^script-src 'self' 'sha256-[^']+'$/);
  }
});

test("a benign unlisted inline script triggers the trial policy", async ({ page }) => {
  await page.goto("/people");
  const result = await page.evaluate(async () => {
    const check = new Promise<string>((resolve) => {
      document.addEventListener("securitypolicyviolation", (event) => {
        if (event.blockedURI === "inline" && event.effectiveDirective.startsWith("script-src")) {
          resolve(event.disposition);
        }
      });
    });
    const tag = document.createElement("script");
    tag.textContent = 'document.documentElement.dataset.trial = "ran"';
    document.body.append(tag);
    return { mode: await check, ran: document.documentElement.dataset.trial === "ran" };
  });
  expect(result).toEqual({ mode: "report", ran: true });
});

test("normal navigation, campaign links and the simulation need no policy exceptions", async ({ page }) => {
  const errors = await observe(page);
  for (const path of ["/", "/people?utm_source=portfolio", "/systems/SYS-002", "/organization", "/departments"]) {
    await visit(page, path);
    await page.evaluate(() => document.fonts.ready);
  }
  await visit(page, "/simulations?run=S7", false);
  await page.getByRole("button", { name: "Show all accounts" }).click();
  await page.getByLabel("System to inspect").selectOption("SYS-002");
  await page.keyboard.press("Escape");
  await expect(page.locator("#S7")).toBeVisible();
  expect(errors).toEqual([]);
});

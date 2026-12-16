import { expect, test } from "@playwright/test";
import { observe } from "./visit";

test("the origin check covers navigation and early resources", async ({ page, baseURL }) => {
  // Both responses stay inside Playwright. Simulate expecting a different server.
  const errors = await observe(page, true, "http://127.0.0.1:4173");
  await page.route("**/probe.html", (route) => route.fulfill({
    contentType: "text/html",
    body: '<script src="/probe.js"></script>',
  }));
  await page.route("**/probe.js", (route) => route.fulfill({ contentType: "text/javascript", body: "" }));
  await page.goto("/probe.html");
  expect(errors).toEqual([
    `External request: ${baseURL}/probe.html`,
    `External request: ${baseURL}/probe.js`,
  ]);
});

import { expect, test } from "@playwright/test";
import { readFileSync, readdirSync } from "node:fs";

test("the released notices include bundled JS, font authors, artwork and license texts", async ({ request, page }) => {
  const response = await request.get("/third-party-licenses.txt");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("text/plain");
  const text = await response.text();
  expect(text).toContain(readFileSync("../../LICENSE", "utf8").trim());
  for (const name of ["react", "react-dom", "scheduler", "react-router"]) {
    const pkg = JSON.parse(readFileSync(`node_modules/${name}/package.json`, "utf8"));
    expect(text).toContain(`${name} - ${pkg.version}`);
  }
  for (const file of [
    "react/LICENSE", "react-dom/LICENSE", "scheduler/LICENSE", "react-router/LICENSE.md",
    "@fontsource-variable/archivo/LICENSE", "@fontsource-variable/source-serif-4/LICENSE",
    "@dicebear/avataaars/LICENSE",
  ]) {
    expect(text, file).toContain(readFileSync(`node_modules/${file}`, "utf8").trim());
  }
  expect(text).toContain("Adobe Systems Incorporated");
  expect(text).toContain("Reserved Font Name ‘Source’");
  expect(text).toContain("The Archivo Project Authors");
  expect(text).toContain("Pablo Stanley");

  await page.goto("/third-party-licenses.txt");
  expect(await page.evaluate(() => document.characterSet)).toBe("UTF-8");
  expect((await page.locator("body").textContent())?.trim()).toBe(text.trim().replace(/\r\n?/g, "\n"));
  expect(readFileSync("dist/index.html", "utf8")).toContain('rel="license" type="text/plain" href="/third-party-licenses.txt"');

  const portraits = readdirSync("dist/avatars", { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".svg"));
  expect(portraits).toHaveLength(1035);
  expect(portraits.filter((file) => !readFileSync("dist/avatars/" + file, "utf8").includes("Pablo Stanley"))).toEqual([]);
});

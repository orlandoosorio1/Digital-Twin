import { readdirSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { observe, visit } from "./visit";

const paths = readdirSync("dist", { recursive: true, encoding: "utf8" })
  .filter((name) => name.endsWith(".html") && name !== "app.html" && name !== "404.html")
  .map((name) => (name === "index.html" ? "/" : "/" + name.slice(0, -5).replaceAll("\\", "/")))
  .sort();

for (const locale of ["en-US", "da-DK", "cs-CZ"]) {
  test.describe(`@sweep ${locale}`, () => {
    test.use({ locale });
    test("includes all fixed addresses", () => {
      expect(new Set(paths).size).toBe(1135);
    });
    for (let i = 0; i < paths.length; i += 75) {
      test(`retains main from ${paths[i]} onwards`, async ({ page }) => {
        test.setTimeout(180_000);
        const errors = await observe(page);
        for (const path of paths.slice(i, i + 75)) await visit(page, path);
        expect(errors).toEqual([]);
      });
    }
  });
}

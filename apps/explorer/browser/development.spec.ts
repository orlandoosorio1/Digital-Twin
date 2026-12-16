import { expect, test } from "@playwright/test";
import { createServer } from "vite";
import { observe } from "./visit";

// React's development build checks that a suspended view reads the same
// promise on retry. The static production preview cannot catch this warning.
test("Strict Mode retries route and account loads without React errors", async ({ page }) => {
  test.setTimeout(60_000);
  const server = await createServer({ server: { host: "127.0.0.1", port: 0, hmr: false }, logLevel: "error" });
  try {
    await server.listen();
    const address = server.httpServer?.address();
    if (!address || typeof address === "string") throw new Error("Missing development port.");
    const origin = `http://127.0.0.1:${address.port}`;
    const errors = await observe(page, true, origin);
    page.on("console", (line) => {
      if (line.type() === "error") errors.push(line.text());
    });
    await page.goto(`${origin}/people`);
    const heading = page.locator("main h1");
    await expect(heading).toHaveText("People");
    for (const path of ["organization", "departments", "people", "organization", "simulations"]) {
      await page.locator(`.primary-nav a[href="/${path}"]`).click();
      await expect(heading).toHaveText(new RegExp("^" + path + "$", "i"));
    }
    const run = page.locator("#S1 .scenario-run button");
    await run.click();
    await expect(page.locator("#simulation-title")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(run).toBeFocused();
    await page.goBack();
    await expect(heading).toHaveText("Organization");
    expect(errors).toEqual([]);
  } finally {
    await server.close();
  }
});

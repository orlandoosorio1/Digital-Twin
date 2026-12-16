import { expect, test } from "@playwright/test";
import { observe, visit } from "./visit";

test("a shared run responds to Escape as soon as its heading has focus", async ({ page }) => {
  const errors = await observe(page);
  // Fire at the first opportunity after focus. A round trip to the test runner
  // can hide a gap between the heading appearing and the listener attaching.
  await page.addInitScript(() => {
    document.addEventListener("focusin", (event) => {
      const heading = event.target;
      if (!(heading instanceof HTMLElement) || heading.id !== "simulation-title") return;
      queueMicrotask(() => {
        heading.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
      });
    });
  });
  await page.goto("/simulations?run=S1");
  await expect(page).toHaveURL("/simulations?scenario=S1");
  await expect(page.locator("#S1")).toBeVisible();
  await expect(page.locator("main")).toBeFocused();
  expect(errors).toEqual([]);
});

for (const width of [390, 1440]) {
  for (const motion of ["reduce", "no-preference"] as const) {
    test(`S2 keeps its view and matches names at ${width}px with ${motion}`, async ({ page }) => {
      const errors = await observe(page);
      await page.setViewportSize({ width, height: 750 });
      await page.emulateMedia({ reducedMotion: motion });
      await visit(page, "/simulations?scenario=S2", false);
      const run = page.locator("#S2 button").filter({ hasText: "Run simulation" });
      await run.click();
      await expect(page.locator("#simulation-title")).toBeFocused();
      const out = page.getByRole("button", { name: "Zoom out" });
      await page.getByRole("button", { name: "Zoom in" }).click();
      await expect(out).toBeEnabled();
      await page.getByRole("button", { name: "Restore access" }).click();
      await expect(page.locator(".simulation-toggle")).toHaveText("Disconnect");
      await expect(out).toBeEnabled();
      const open = page.locator(".simulation-open-people");
      await expect(open).toContainText("1,000 people");
      await open.click();
      await expect(page.locator(".simulation-back")).toBeFocused();
      await page.locator(".simulation-more").click();
      await expect(page.locator(".simulation-roster button").nth(40)).toBeFocused();
      await page.locator(".simulation-back").click();
      await expect(open).toBeFocused();
      await open.click();
      const search = page.locator(".simulation-find input");
      const names = page.locator(".simulation-roster strong");
      await search.fill("Garcia");
      await expect(names).toHaveCount(10);
      const matches = await names.allTextContents();
      expect(matches).toContain("María Elena García");
      await search.fill("García");
      await expect(names).toHaveText(matches);
      await search.fill("emp-000006");
      await expect(names).toHaveText(["María Elena García"]);
      await names.first().click();
      const offset = () => page.locator(".simulation-pin").evaluate((pin: HTMLElement) =>
        Math.hypot(parseFloat(pin.style.left) - 50, parseFloat(pin.style.top) - 50),
      );
      await expect.poll(offset).toBeLessThan(0.1);
      await expect(out).toBeEnabled();
      // After the 320 ms turn is complete the user takes over the camera.
      await page.locator(".simulation-globe canvas").press("ArrowRight");
      await expect.poll(offset).toBeGreaterThan(2);
      await search.fill("zzz");
      await expect(names).toHaveCount(0);
      await search.press("Escape");
      await expect(search).toHaveValue("");
      await expect(search).toBeFocused();
      await search.press("Escape");
      await expect(run).toBeFocused();
      expect(errors).toEqual([]);
    });
  }
}

for (const width of [390, 1440]) {
  test(`previewing a team only fits the camera temporarily at ${width}px`, async ({ page }) => {
    const errors = await observe(page);
    await page.setViewportSize({ width, height: 750 });
    await visit(page, "/simulations?run=S2", false);
    const zoomIn = page.getByRole("button", { name: "Zoom in" });
    const zoomOut = page.getByRole("button", { name: "Zoom out" });
    const group = page.locator(".simulation-groups button").first();
    const title = page.locator("#simulation-scope > span").last();
    const name = await group.locator("span").first().innerText();
    await zoomIn.click();
    await zoomIn.click();
    await expect(zoomIn).toBeDisabled();

    // A group can pass under a stationary pointer while the list scrolls.
    await group.hover();
    await expect(title).toHaveText(name);
    await expect(zoomOut).toBeDisabled();
    await page.mouse.move(1, 1);
    await expect(title).toHaveText("Firm-wide");
    await expect(zoomIn).toBeDisabled();

    await page.locator(".simulation-grouping button").last().focus();
    await page.keyboard.press("Tab");
    await expect(group).toBeFocused();
    await expect(title).toHaveText(name);
    await expect(zoomOut).toBeDisabled();
    await page.keyboard.press("Shift+Tab");
    await expect(title).toHaveText("Firm-wide");
    await expect(zoomIn).toBeDisabled();

    await group.click();
    await expect(page.locator(".simulation-back")).toBeFocused();
    await expect(zoomOut).toBeDisabled();
    await page.locator(".simulation-back").click();
    await expect(zoomOut).toBeDisabled();
    expect(errors).toEqual([]);
  });
}

test("S7 resets zoom for a new system, filter, team and explicit reset", async ({ page }) => {
  const errors = await observe(page);
  await visit(page, "/simulations?run=S7", false);
  const out = page.getByRole("button", { name: "Zoom out" });
  const zoom = async () => {
    await page.getByRole("button", { name: "Zoom in" }).click();
    await expect(out).toBeEnabled();
  };
  await zoom();
  await page.getByRole("button", { name: "Show all accounts" }).click();
  await expect(out).toBeDisabled();
  await zoom();
  const system = page.getByLabel("System to inspect");
  await system.selectOption("SYS-002");
  await expect(out).toBeDisabled();
  await zoom();
  await page.locator(".simulation-groups button").first().click();
  await expect(out).toBeDisabled();
  await zoom();
  await page.locator(".simulation-reset").click();
  await expect(out).toBeDisabled();
  await expect(system).toHaveValue("");
  await expect(page.locator(".simulation-toggle")).toHaveText("Show all accounts");
  expect(errors).toEqual([]);
});

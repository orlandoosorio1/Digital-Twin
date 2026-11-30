const { changeNumber, currency, expect, oracle, seats, start, tabTo, test } = require("./browser.cjs");

const supported = oracle.annualComparison.scenarios.find(scenario => scenario.id === "signed-126");
const signedMinimum = oracle.terms.signedMinimum.value;
const compareFloor = page => page.getByRole("checkbox", { name: /hypothetical minimum/i });
const ledger = page => page.getByRole("table", { name: "Renewal comparison" });

test("U06 · mobile decision is actionable before scrolling and skip preserves the saved case", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await start(page);
  await expect(page).toHaveURL(/[?&]signed=[a-f0-9]{64}/);
  const originalId = new URL(page.url()).searchParams.get("signed");
  const summary = page.getByRole("region", { name: "Signed renewal proposal" });
  for (const cents of [supported.expected.proposedCostCents, supported.expected.proposedDeltaCents]) {
    await expect(summary.getByText(currency.format(cents / 100), { exact: true })).toBeInViewport({ ratio: 1 });
  }
  await expect(page.getByRole("button", { name: "Review assignments" })).toBeInViewport({ ratio: 1 });
  const decisionReads = [];
  page.on("request", request => {
    if (request.method() === "GET" && /\/(portfolio|scenarios\/[a-f0-9]{64})$/.test(request.url())) {
      decisionReads.push(new URL(request.url()).pathname);
    }
  });
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to decision" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(seats(page)).toBeFocused();
  expect(decisionReads).toEqual([]);

  // The skip added a history entry. Editing its proposal must still let Back
  // reopen the genuinely different decision in the preceding entry.
  await changeNumber(page, seats(page), signedMinimum);
  await expect.poll(() => new URL(page.url()).searchParams.get("signed")).not.toBe(originalId);
  const restored = page.waitForResponse(response => response.url().endsWith("/scenarios/" + originalId));
  await page.goBack();
  expect((await restored).ok()).toBe(true);
  await expect(seats(page)).toHaveValue(String(supported.input.requestedSeats));
});

for (const resource of ["scenarios", "portfolio"]) {
  test(`U06 · a mismatched initial ${resource} response is rejected and Retry recovers`, async ({ page }) => {
    const path = "**/" + resource;
    await page.route(path, async route => {
      const response = await route.fetch();
      const payload = await response.json();
      await route.fulfill({ response, json: { ...payload, ds: "0".repeat(64) } });
    });
    await page.goto("/scenarios/renewal");
    const alert = page.getByRole("main").getByRole("alert");
    await expect(alert).toContainText(/does not match/i);
    await expect(ledger(page)).toHaveCount(0);
    expect(new URL(page.url()).searchParams.has("signed")).toBe(false);
    await page.unroute(path);
    await alert.getByRole("button", { name: "Retry" }).click();
    await expect(seats(page)).toHaveValue(String(supported.input.requestedSeats));
    await expect(ledger(page)).toBeVisible();
    await expect.poll(() => new URL(page.url()).searchParams.get("ds")).toBe(oracle.source.datasetSha256);
  });
}

test("U06 · a narrow ledger scrolls locally and the visible source name opens its clause", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await start(page);
  await compareFloor(page).check();
  await expect(ledger(page).getByRole("columnheader", { name: "Hypothetical" })).toBeVisible();
  const region = page.getByRole("region", { name: "Annual cost ledger" });
  await tabTo(page, region);
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => region.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  const label = `Signed minimum · ${signedMinimum} seats`;
  const source = page.getByRole("button", { name: label + " source", exact: true });
  await expect(source).toContainText(label);
  await source.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator("mark")).toBeVisible();
  await expect(dialog.getByText("Contract clause", { exact: true })).toBeVisible();
  const bounds = await dialog.boundingBox();
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(320);
  await page.keyboard.press("Escape");
  await expect(source).toBeFocused();
});

test("U06 · toggling a minimum reuses the signed result and refreshes it across engine versions", async ({ page }) => {
  const overrides = [];
  let changeVersion = false;
  await page.route("**/scenarios", async route => {
    const override = route.request().postDataJSON().minimumOverride;
    overrides.push(override);
    if (!changeVersion || override === null) return route.continue();
    const response = await route.fetch();
    const result = await response.json();
    await route.fulfill({ response, json: { ...result, engineVersion: result.engineVersion + "-test" } });
  });
  await start(page);
  await compareFloor(page).check();
  await expect(ledger(page).getByRole("columnheader", { name: "Hypothetical" })).toBeVisible();
  expect(overrides).toEqual([null, signedMinimum]);
  await compareFloor(page).uncheck();
  await expect(ledger(page).getByRole("columnheader", { name: "Hypothetical" })).toHaveCount(0);
  expect(overrides).toEqual([null, signedMinimum]);
  changeVersion = true;
  await compareFloor(page).check();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(/different calculation versions/i);
  expect(overrides).toEqual([null, signedMinimum, signedMinimum, null]);
  await expect(ledger(page).getByRole("columnheader", { name: "Hypothetical" })).toHaveCount(0);
  expect(new URL(page.url()).searchParams.has("hypothetical")).toBe(false);
});

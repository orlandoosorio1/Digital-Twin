const { expect, keyActivate, oracle, start, test } = require("./browser.cjs");

function appButton(page, name) {
  return page.getByRole("button", { name, exact: true });
}

function pathButton(page) {
  return page.getByRole("button", { name: /trace.*training|training.*path|semiannual client training/i });
}

async function traceFromMeet(page) {
  await keyActivate(page, appButton(page, "Meridian Meet"));
  await keyActivate(page, pathButton(page));
  const path = page.getByRole("region", { name: "Training dependency path", exact: true });
  await expect(path).toContainText(/client training[\s\S]*client academy[\s\S]*meridian meet/i);
  await expect(path).toContainText(/named.host/i);
  await expect(path).toContainText(/April[\s\S]*October/i);
  await expect(path).toContainText(oracle.dependency.ownerId);
  await expect(path).toContainText("Client Enablement");
}

test("T18/T20 · the active training path opens S121's filtered owner review", async ({ page }) => {
  await start(page);
  await traceFromMeet(page);
  await keyActivate(page, page.getByRole("button", { name: "Inspect conflicting records for S121" }));
  const detail = page.getByRole("region", { name: "Details for S121", exact: true });
  await expect(detail).toBeVisible();
  await expect(detail).toContainText(oracle.access.reviewOwnerId);
  await expect(detail.getByRole("button", { name: /training roster/i })).toBeVisible();
  await expect(detail.getByRole("button", { name: /release clearance/i })).toBeVisible();
  const review = page.getByRole("region", { name: "Seat assignment review" });
  await expect(review.getByRole("textbox", { name: /seat|assignment/i })).toHaveValue("S121");
  await expect(review.getByRole("status")).toContainText("of 1 assignment");
});

test("T18/T19 · keyboard user can trace the dependency without WebGL and with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, ...rest) {
      return type.includes("webgl") ? null : original.call(this, type, ...rest);
    };
  });
  await start(page);
  await traceFromMeet(page);
  expect(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches)).toBe(true);
  const minimum = page.getByRole("button", { name: /minimum.*source|source.*minimum|minimum.*evidence/i });
  await keyActivate(page, minimum);
  await expect(page.getByRole("dialog").locator("mark")).toContainText("at least 120 named-host seats");
  await page.keyboard.press("Escape");
  await expect(minimum).toBeFocused();
});

test("T19 · picking a real Academy planet updates the portfolio selection and highlights its edge", async ({ page }) => {
  await start(page);
  const canvas = page.locator("canvas").first();
  await expect(canvas).toBeVisible();
  expect(await canvas.evaluate(element => Boolean(element.getContext("webgl2")))).toBe(true);
  const planet = page.locator('[data-planet-id="app:academy"]');
  await expect(planet).toBeAttached();
  await canvas.scrollIntoViewIfNeeded();
  const center = await planet.evaluate(element => {
    const rect = element.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  });
  expect(await page.evaluate(({x,y}) => document.elementFromPoint(x,y)?.tagName, center)).toBe("CANVAS");
  await page.mouse.click(center.x, center.y);
  await expect(appButton(page, "Client Academy")).toHaveAttribute("aria-pressed", "true");
  expect(decodeURIComponent(page.url())).toContain("app:academy");
  await traceFromMeet(page);
  await expect(page.getByText(/requires host access/i).first()).toBeVisible();
});

test("V08 · empty paths from the API produce no active training dependency", async ({ page }) => {
  let pathRequests = 0;
  await page.route("**/requirements/*/paths*", async route => {
    const original = await route.fetch();
    const payload = await original.json();
    pathRequests++;
    await route.fulfill({ response: original, json: { ...payload, paths: [] } });
  });
  await start(page);
  await appButton(page, "Meridian Meet").click();
  await expect.poll(() => pathRequests).toBeGreaterThan(0);
  await expect(page.getByText(/no .*path|no .*dependenc/i).first()).toBeVisible();
  await expect(page.getByText(/requires host access/i)).toHaveCount(0);
});

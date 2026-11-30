const { expect, keyActivate, oracle, seats, start, tabTo, test } = require("./browser.cjs");
const { assertOutcome, checkSource } = require("./decision-checks.cjs");

function appButton(page, name) {
  return page.getByRole("button", { name, exact: true });
}

function pathButton(page) {
  return page.getByRole("button", { name: /trace.*training|training.*path|semiannual client training/i });
}

async function traceFromMeet(page) {
  await keyActivate(page, appButton(page, "Meridian Meet"));
  await inspectTrainingPath(page);
}

async function inspectTrainingPath(page) {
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

async function disableWebGL(page) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, ...rest) {
      return type.includes("webgl") ? null : original.call(this, type, ...rest);
    };
  });
}

test("T18/T19 · keyboard user can trace the dependency without WebGL and with reduced motion", async ({ page }) => {
  await disableWebGL(page);
  await start(page);
  await traceFromMeet(page);
  expect(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches)).toBe(true);
  const minimum = page.getByRole("button", { name: /minimum.*source|source.*minimum|minimum.*evidence/i });
  await keyActivate(page, minimum);
  await expect(page.getByRole("dialog").locator("mark")).toContainText("at least 120 named-host seats");
  await page.keyboard.press("Escape");
  await expect(minimum).toBeFocused();
});

async function pickPlanet(page, appId) {
  const canvas = page.locator("canvas").first();
  await expect(canvas).toBeVisible();
  expect(await canvas.evaluate(element => Boolean(element.getContext("webgl2")))).toBe(true);
  const planet = page.locator(`[data-planet-id="${appId}"]`);
  await expect(planet).toBeAttached();
  await canvas.scrollIntoViewIfNeeded();
  const center = await planet.evaluate(element => {
    const rect = element.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  });
  expect(await page.evaluate(({x,y}) => document.elementFromPoint(x,y)?.tagName, center)).toBe("CANVAS");
  await page.mouse.click(center.x, center.y);
}

test("T19 · picking a real Academy planet updates the portfolio selection and highlights its edge", async ({ page }) => {
  await start(page);
  await pickPlanet(page, "app:academy");
  await expect(appButton(page, "Client Academy")).toHaveAttribute("aria-pressed", "true");
  expect(decodeURIComponent(page.url())).toContain("app:academy");
  await traceFromMeet(page);
  await expect(page.getByText(/requires host access/i).first()).toBeVisible();
});

for (const mode of ["3D", "keyboard"]) {
  test(`P05-01 · complete renewal review and saved-URL reopen by ${mode}`, async ({ page }) => {
    test.setTimeout(90_000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("response", response => {
      const url = new URL(response.url());
      if (url.pathname.startsWith("/api/v1/") && response.status() >= 400) {
        errors.push(`${response.status()} ${url.pathname}`);
      }
    });
    if (mode === "keyboard") await disableWebGL(page);
    await start(page);
    const { scenarios } = oracle.annualComparison;
    const supported = scenarios.find(item => item.id === "signed-126");
    const proposed = scenarios.find(item => item.id === "signed-120");
    await assertOutcome(page, supported);
    const input = seats(page);
    await tabTo(page, input);
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type(String(proposed.input.requestedSeats));
    await page.keyboard.press("Tab");
    await assertOutcome(page, proposed);
    await expect.poll(() => new URL(page.url()).searchParams.get("ds")).toBe(oracle.source.datasetSha256);
    const saved = new URL(page.url());
    const signedId = saved.searchParams.get("signed");
    expect(signedId).toMatch(/^[a-f0-9]{64}$/);
    if (mode === "3D") {
      await pickPlanet(page, "app:academy");
      await expect(appButton(page, "Client Academy")).toHaveAttribute("aria-pressed", "true");
      await pickPlanet(page, oracle.inventory.appId);
    } else {
      await expect(page.getByText(/3D view unavailable/i)).toBeVisible();
      await keyActivate(page, appButton(page, "Client Academy"));
      await expect(appButton(page, "Client Academy")).toHaveAttribute("aria-pressed", "true");
      await keyActivate(page, appButton(page, "Meridian Meet"));
    }
    await expect(appButton(page, "Meridian Meet")).toHaveAttribute("aria-pressed", "true");
    await inspectTrainingPath(page);
    const disputed = oracle.individualEvidence.find(item => item.seatId === "S121");
    await keyActivate(page, page.getByRole("button", {name: `Inspect conflicting records for ${disputed.seatId}`}));
    const detail = page.getByRole("region", {name: `Details for ${disputed.seatId}`, exact: true});
    await expect(detail).toContainText(disputed.ownerId);
    await expect(detail).toContainText("Will S121 host a 2027 client training session, or does the release clearance replace the roster entry?");
    await checkSource(page, detail.getByRole("button", {name: /training roster/i}), "training-roster.csv", "roster:S121", { keyboard: true });
    await checkSource(page, detail.getByRole("button", {name: /release clearance/i}), "release-attestations.csv", "release:S121", { keyboard: true });

    let submissions = 0;
    page.on("request", request => {
      if (request.method() === "POST" && new URL(request.url()).pathname.endsWith("/scenarios")) submissions++;
    });
    const stored = page.waitForResponse(response =>
      response.request().method() === "GET" &&
      new URL(response.url()).pathname === `/api/v1/datasets/${oracle.source.datasetSha256}/scenarios/${signedId}`);
    await page.goto(saved.href);
    expect((await stored).ok()).toBe(true);
    await assertOutcome(page, proposed);
    expect(submissions).toBe(0);
    expect(errors).toEqual([]);
  });
}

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

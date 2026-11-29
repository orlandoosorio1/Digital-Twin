const { createHash } = require("node:crypto");
const { changeNumber, currency, expect, oracle, original, seats, start, test } = require("./browser.cjs");

const cases = oracle.annualComparison.scenarios;

async function setFloor(page, value) {
  const field = page.getByRole("spinbutton", { name: /minimum|floor/i });
  if (!await field.isVisible()) {
    await page.getByRole("checkbox", { name: /hypothetical|assumed|minimum/i }).check();
  }
  await changeNumber(page, field, value);
}

function column(table, rowName, index) {
  return table.getByRole("row").filter({ has: table.page().getByText(rowName, { exact: true }) })
    .getByRole("cell").nth(index);
}

async function assertOutcome(page, scenario) {
  const { expected, input } = scenario;
  const table = page.getByRole("table", { name: /comparison/i });
  const index = input.minimumOverride === null ? 1 : 2;
  const labels = {
    proposedCostCents: "Annual cost", proposedDeltaCents: "Projected savings",
    ceilingCents: "Savings ceiling", releaseGap: "Additional clearances",
  };
  for (const [key, label] of Object.entries(labels)) {
    const value = expected[key];
    const formatted = value === null ? "—" : key.endsWith("Cents") ? currency.format(value / 100) : String(value);
    await expect(column(table, label, index)).toHaveText(formatted);
  }
  const basis = oracle.annualComparison.termsByBasis.find(item => item.minimumOverride === input.minimumOverride);
  await expect(column(table, "Supported savings", index)).toHaveText(currency.format(basis.supportedMaxSavingsCents / 100));
  await expect(column(table, "Annual cost", 0)).toHaveText(currency.format(oracle.annualComparison.baselineCents / 100));
  const decision = { supported: "Supported", needs_review: "Needs owner review",
    below_minimum: input.minimumOverride === null ? "Below signed minimum" : "Below assumed minimum" };
  await expect(column(table, "Decision", index)).toHaveText(decision[expected.status]);
  await expect(seats(page)).toHaveValue(String(input.requestedSeats));
  await expect(page.getByRole("slider", { name: /seats/i })).toHaveValue(String(input.requestedSeats));
}

for (const [name, facts] of [
  ["original", oracle.activity],
  ["variant", { confirmedActivePerAssigned: { numerator: 42, denominator: 150 },
    completeCoverage: { numerator: 135, denominator: 150 } }],
]) {
  test(`M04-D1 · ${name} activity and coverage show numerator, denominator and percentage`, async ({ page }) => {
    if (name === "variant") {
      await page.route("**/scenarios", async route => {
        const response = await route.fetch();
        const result = await response.json();
        for (const key of ["confirmedActivePerAssigned", "completeCoverage"]) {
          result.facts[key].value = facts[key];
        }
        result.facts.confirmedActiveSeats.value = facts.confirmedActivePerAssigned.numerator;
        await route.fulfill({ response, json: result });
      });
    }
    await start(page);
    for (const [label, ratio] of [["Confirmed active", facts.confirmedActivePerAssigned], ["Usage coverage", facts.completeCoverage]]) {
      const metric = page.locator("dt").filter({hasText: label}).locator("..");
      await expect(metric).toContainText(new RegExp(`${ratio.numerator}\\s*/\\s*${ratio.denominator}\\s*\\(?${100 * ratio.numerator / ratio.denominator}%`));
    }
  });
}

test("M04-D2 · a blocked case opens the evidence and candidate clauses before any proposal", async ({ page }) => {
  const ownerId = oracle.edgeCases.missingPrice.ownerId;
  const question = "Which signed clause sets the renewal price?";
  let proposals = 0;
  page.on("request", request => {
    if (request.method() === "POST" && request.url().endsWith("/scenarios")) proposals++;
  });
  await page.route("**/cases/conferencing-renewal*", async route => {
    const response = await route.fetch();
    const renewal = await response.json();
    await route.fulfill({ response, json: { ...renewal, status: "blocked", defaultRequestedSeats: null,
      blockers: [{ key: "renewalPrice", reason: "Price needs owner confirmation", question, ownerId,
        evidenceIds: [oracle.terms.currentQuantity.anchor], candidates: [{...oracle.terms.priceCentsPerSeatMonth,
          document: "doc:agreement", instrumentId: "instrument:agreement", unit: "USD_cents_per_seat_month", signatureAnchor: "ev:agreement:4"}] }] } });
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /evidence needed/i })).toBeVisible();
  await expect(page.getByRole("status").filter({hasText: question})).toContainText(ownerId);
  await expect(seats(page)).toHaveCount(0);
  const section = page.locator("section").filter({has: page.getByRole("heading", {name: /evidence needed/i})});
  const buttons = section.getByRole("button");
  await expect(buttons).toHaveCount(3);
  const manifest = JSON.parse(original("manifest.json"));
  const doc = manifest.documents.find(item => item.relativePath === "agreement.md");
  const expected = doc.sections.filter(section => ["2.1", "2.2", "4"].includes(section.locator));
  const digests = [];
  for (const trigger of await buttons.all()) {
    await trigger.focus();
    await page.keyboard.press("Enter");
    const drawer = page.getByRole("dialog");
    const mark = drawer.locator("mark");
    await expect(mark).toBeVisible();
    digests.push(createHash("sha256").update(await mark.textContent()).digest("hex"));
    const link = drawer.getByRole("link", {name: /original document/i});
    const full = await page.request.get(new URL(await link.getAttribute("href"), page.url()).href);
    expect(full.ok()).toBe(true);
    expect((await full.body()).equals(original("agreement.md"))).toBe(true);
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
  }
  expect(digests.sort()).toEqual(expected.map(section => section.excerptSha256).sort());
  expect(proposals).toBe(0);
});

for (const scenario of cases) {
  test(`T16 · ${scenario.id} matches the frozen renewal comparison`, async ({ page }) => {
    await start(page);
    await changeNumber(page, seats(page), scenario.input.requestedSeats);
    if (scenario.input.minimumOverride !== null) await setFloor(page, scenario.input.minimumOverride);
    await assertOutcome(page, scenario);
  });
}

test("V10 · reopen the committed signed and hypothetical results by URL", async ({ page, context }) => {
  await start(page);
  const assumed = cases.find(item => item.id === "assumed-140-request-140");
  await changeNumber(page, seats(page), assumed.input.requestedSeats);
  await setFloor(page, assumed.input.minimumOverride);
  await assertOutcome(page, assumed);
  const saved = page.url();
  expect(decodeURIComponent(saved)).toContain(oracle.source.datasetSha256);
  expect(decodeURIComponent(saved)).toContain(oracle.inventory.appId);
  const restored = await context.newPage();
  const reads = [];
  restored.on("request", request => {
    if (request.method() === "GET" && /\/scenarios\/[a-f0-9]{64}(?:\?|$)/.test(request.url())) reads.push(request.url());
  });
  await restored.goto(saved);
  await assertOutcome(restored, assumed);
  expect(new Set(reads).size).toBe(2);
  for (const url of reads) expect(saved).toContain(new URL(url).pathname.split("/").pop());
});

test("V10 · a late pair cannot overwrite the newer committed inputs", async ({ page }) => {
  // Delay delivery after the real HTTP response arrives. Even an aborted request can have
  // reached this point just before the user submits the next draft.
  await page.addInitScript(() => {
    const fetchOriginal = window.fetch;
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    window.delayedResponses = { held: 0, delivered: 0, release };
    window.fetch = async function(input, init) {
      const response = await fetchOriginal.call(this, input, init);
      if (init?.method === "POST" && String(input).endsWith("/scenarios") &&
          JSON.parse(init.body).requestedSeats === 135) {
        const bytes = await response.arrayBuffer();
        window.delayedResponses.held++;
        await gate;
        window.delayedResponses.delivered++;
        return new Response(bytes, { status: response.status, headers: response.headers });
      }
      return response;
    };
  });
  await start(page);
  await setFloor(page, 140);
  await changeNumber(page, seats(page), 135);
  await expect.poll(() => page.evaluate(() => window.delayedResponses.held)).toBe(2);
  await changeNumber(page, seats(page), 140);
  const newest = cases.find(item => item.id === "assumed-140-request-140");
  await assertOutcome(page, newest);
  const saved = page.url();
  await page.evaluate(() => window.delayedResponses.release());
  await expect.poll(() => page.evaluate(() => window.delayedResponses.delivered)).toBe(2);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await assertOutcome(page, newest);
  expect(page.url()).toBe(saved);
});

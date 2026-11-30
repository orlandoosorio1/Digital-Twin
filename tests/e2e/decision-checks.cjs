const { createHash } = require("node:crypto");
const { currency, expect, keyActivate, oracle, original, originalRow, seats, tabTo } = require("./browser.cjs");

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

const manifest = JSON.parse(original("manifest.json"));

async function checkSource(page, trigger, file, locator, options = {}) {
  const doc = manifest.documents.find(item => item.relativePath === file);
  await keyActivate(page, trigger);
  const drawer = page.getByRole("dialog");
  const mark = drawer.locator("mark");
  await expect(mark).toBeVisible();
  const excerpt = await mark.textContent();
  if (doc.sections) {
    const expected = doc.sections.find(section => section.locator === locator).excerptSha256;
    expect(createHash("sha256").update(excerpt).digest("hex")).toBe(expected);
  } else {
    expect(excerpt).toBe(originalRow(file, locator));
    for (const column of original(file).toString("utf8").split(/\r?\n/)[0].split(",")) {
      await expect(drawer).toContainText(column);
    }
  }
  await expect(drawer).toContainText(doc.revision);
  const fullSource = drawer.getByRole("link", { name: /full|original/i });
  await expect(fullSource).toBeVisible();
  const url = new URL(await fullSource.getAttribute("href"), page.url());
  const response = await page.request.get(url.href);
  expect(response.ok()).toBe(true);
  expect(Buffer.compare(await response.body(), original(file))).toBe(0);
  if (options.keyboard) await tabTo(page, fullSource);
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await expect(trigger).toBeFocused();
}

module.exports = { assertOutcome, checkSource };

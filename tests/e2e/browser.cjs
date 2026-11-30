const fs = require("node:fs");
const path = require("node:path");
const { createRequire } = require("node:module");
const root = path.resolve(__dirname, "../..");
const web = createRequire(path.join(root, "apps/web/package.json"));
const { expect, test } = web("@playwright/test");
const oracle = JSON.parse(fs.readFileSync(path.join(root, "tests/oracles/renewal-v1.json"), "utf8"));
const fixtures = path.join(root, "fixtures/renewal-v1");

const currency = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", maximumFractionDigits: 0,
});

function original(file) {
  return fs.readFileSync(path.join(fixtures, file));
}

function originalRow(file, id) {
  const row = original(file).toString("utf8").split(/\r?\n/).find(line => line.startsWith(id + ","));
  if (!row) throw Error(`Missing independent fixture row ${file} ${id}`);
  return row;
}

async function tabTo(page, target) {
  await expect(target).toBeVisible();
  for (let i = 0; i < 100; i++) {
    if (await target.evaluate(element => element === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  throw Error(`Keyboard could not reach ${await target.getAttribute("aria-label") || await target.innerText()}`);
}

async function keyActivate(page, target) {
  await tabTo(page, target);
  await page.keyboard.press("Enter");
}

async function changeNumber(page, field, value) {
  await field.fill(String(value));
  await field.press("Tab");
}

function seats(page) {
  return page.getByRole("spinbutton", { name: /requested seats|seats requested/i });
}

async function start(page) {
  await page.goto("/scenarios/renewal");
  await expect(seats(page)).toHaveValue(String(oracle.annualComparison.termsByBasis[0].supportedSeats));
}

module.exports = { changeNumber, currency, expect, keyActivate, oracle, original,
  originalRow, seats, start, tabTo, test };

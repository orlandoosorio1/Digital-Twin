const fs = require("node:fs");
const path = require("node:path");
const { test, expect, keyActivate } = require("./browser.cjs");
const oracle = require("../oracles/consulting-v1.json");
const manifest = require("../../fixtures/consulting-v1/manifest.json");
const fixture = path.resolve(__dirname, "../../fixtures/consulting-v1");
const apiRoot = "/api/v1/datasets/" + manifest.datasetSha256;
const appPath = id => "/firm/applications/" + encodeURIComponent(id);
const money = cents => "$" + (cents / 100).toLocaleString("en-US");

// The frozen registers have one physical line per record, including quoted fields.
function register(file) {
  const [header, ...lines] = fs.readFileSync(path.join(fixture, file), "utf8").trimEnd().split(/\r?\n/);
  const keys = header.split(",");
  return lines.map(line => {
    const fields = Array.from(("," + line).matchAll(/,(?:"((?:[^"]|"")*)"|([^",]*))(?=,|$)/g),
      match => match[1] === undefined ? match[2] : match[1].replaceAll('""', '"'));
    if (fields.length !== keys.length) throw Error("Invalid source row in " + file);
    return { ...Object.fromEntries(keys.map((key, index) => [key, fields[index]])), line };
  });
}

const apps = register("applications.csv");
const people = new Map(register("people.csv").map(row => [row.id, row]));
const dependencies = register("dependencies.csv");
const active = register("grants.csv").filter(row => row.validFrom <= oracle.asOf &&
  (!row.validTo || oracle.asOf < row.validTo));
const seats = register("host-seats.csv");
const billingApps = ["invoices.csv", "time.csv", "projects.csv", "rates.csv", "opportunities.csv"]
  .flatMap(file => register(file).map(row => row.applicationId));

function fact(region, name) {
  return region.getByText(name, { exact: true }).locator("..").locator("dd");
}

function apiReads(page) {
  const calls = [];
  page.on("request", req => {
    const url = new URL(req.url());
    if (url.pathname.startsWith("/api/")) calls.push(req.method() + " " + url.pathname + url.search);
  });
  return calls;
}

async function sourceRow(page, button, file, row, keyboard = false) {
  const evidenceRequest = page.waitForRequest(request =>
    request.method() === "GET" && new URL(request.url()).pathname.startsWith(apiRoot + "/evidence/"));
  if (keyboard) await keyActivate(page, button);
  else await button.click();
  expect(new URL((await evidenceRequest).url()).searchParams.get("factId")).toBe(row.id);
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator("mark")).toHaveText(row.line);
  const doc = manifest.documents.find(item => item.relativePath === file);
  const link = dialog.getByRole("link", { name: /Open original document/ });
  expect(decodeURIComponent(await link.getAttribute("href"))).toBe(apiRoot + "/documents/" + doc.id);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(button).toBeFocused();
}

async function checkDirection(page, app, upstream) {
  const direction = page.getByRole("region", { name: upstream ? "What " + app.name + " uses" : "What relies on " + app.name, exact: true });
  const edges = dependencies.filter(row => (upstream ? row.consumerId : row.providerId) === app.id);
  await expect(direction).toBeVisible();
  await expect(direction.getByRole("link")).toHaveCount(edges.length);
  if (!edges.length) await expect(direction.getByText(/no (recorded reliance|applications are recorded)/i)).toBeVisible();
  for (const edge of edges) {
    const otherId = upstream ? edge.providerId : edge.consumerId;
    const name = oracle.applicationOwners[otherId][0];
    const link = direction.getByRole("link", { name, exact: true });
    await expect(link).toHaveAttribute("href", appPath(otherId));
    const row = direction.getByRole("listitem").filter({ has: page.getByRole("link", { name, exact: true }) });
    await expect(row.getByText(edge.purpose, { exact: true })).toBeVisible();
    await sourceRow(page, row.getByRole("button"), "dependencies.csv", edge);
  }
}

for (const [id, [name, team]] of Object.entries(oracle.applicationOwners)) {
  test(name + " agrees with its inventory, role grants and directional dependencies", async ({ page }) => {
    const calls = apiReads(page);
    const app = apps.find(row => row.id === id);
    const owner = people.get(app.ownerId);
    await page.goto(appPath(id));
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(name);
    await expect(main.getByText(app.purpose, { exact: true })).toBeVisible();
    const ownership = main.getByRole("region", { name: "Accountable owner" });
    await expect(ownership.getByRole("link", { name: owner.displayName })).toHaveAttribute("href", "/firm/people/" + owner.id);
    await expect(ownership.getByText(team, { exact: true })).toBeVisible();
    await expect(fact(main, "Vendor")).toHaveText(app.vendor);
    await expect(fact(main, "Category")).toHaveText(app.kind);
    expect(calls).toEqual(["GET /api/v1/snapshot?alias=consulting-v1", "GET " + apiRoot + appPath(id)]);
    await sourceRow(page, main.getByRole("button", { name: "Application inventory record" }), "applications.csv", app);
    await checkDirection(page, app, true);
    await checkDirection(page, app, false);
    for (const [kind, label, members] of [
      ["onboarding", "Onboard a consultant", oracle.onboarding.requiredApps],
      ["billing", "Trace a disputed invoice", billingApps],
    ]) {
      const link = main.getByRole("link", { name: label });
      if (members.includes(id)) await expect(link).toHaveAttribute("href", "/firm/journeys/" + kind);
      else await expect(link).toHaveCount(0);
    }

    const access = main.getByRole("region", { name: "Who uses it" });
    await expect(access.locator("time")).toHaveAttribute("datetime", oracle.asOf);
    const grants = active.filter(row => row.applicationId === id);
    const distinct = rows => new Set(rows.map(row => row.personId)).size.toLocaleString("en-US");
    await expect(fact(access, "People with access")).toHaveText(distinct(grants));
    await expect(fact(access, "Active role grants")).toHaveText(grants.length.toLocaleString("en-US"));
    const paid = seats.filter(row => row.applicationId === id).length;
    if (paid) await expect(fact(access, "Paid named-host seats")).toHaveText(String(paid));
    else await expect(fact(access, "Paid named-host seats")).toHaveCount(0);
    const roles = new Set(grants.map(row => row.role));
    await expect(access.getByRole("listitem")).toHaveCount(roles.size);
    for (const role of roles) {
      const title = role === "sso-user" ? "Single sign-on user" : role[0].toUpperCase() + role.slice(1).replaceAll("-", " ");
      const heading = page.getByRole("heading", { name: title, exact: true });
      const row = access.getByRole("listitem").filter({ has: heading });
      const members = grants.filter(grant => grant.role === role);
      const count = distinct(members);
      await expect(row.getByText(count + (count === "1" ? " person" : " people"), { exact: true })).toBeVisible();
      const example = row.getByRole("link");
      const href = await example.getAttribute("href");
      const grant = members.find(grant => "/firm/people/" + grant.personId === href);
      expect(grant, "The example employee must hold this role").toBeDefined();
      await expect(example).toHaveText(people.get(grant.personId).displayName);
      await sourceRow(page, row.getByRole("button"), "grants.csv", grant);
    }
    expect(calls.slice(2).every(call => call.startsWith("GET " + apiRoot + "/evidence/"))).toBe(true);
  });
}

test("At 320px Priya can open Meet, visit its owner and follow Academy's dependency by keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto("/firm/people/P091");
  const meet = page.getByRole("region", { name: "Application access" }).getByRole("listitem")
    .filter({ has: page.getByText("Meridian Meet", { exact: true }) });
  await keyActivate(page, meet.locator("summary"));
  await keyActivate(page, meet.getByRole("link", { name: "Open Meridian Meet" }));
  const title = page.getByRole("heading", { level: 1 });
  await expect(title).toHaveText("Meridian Meet");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const ownership = page.getByRole("region", { name: "Accountable owner" });
  await keyActivate(page, ownership.getByRole("link", { name: "Ada Asher" }));
  await expect(title).toHaveText("Ada Asher");
  await page.goBack();
  await expect(title).toHaveText("Meridian Meet");
  const relies = page.getByRole("region", { name: "What relies on Meridian Meet" });
  const academy = relies.getByRole("listitem").filter({ has: page.getByRole("link", { name: "Client Academy" }) });
  const edge = dependencies.find(row => row.id === "dep:academy-meet");
  await sourceRow(page, academy.getByRole("button"), "dependencies.csv", edge, true);
  await keyActivate(page, academy.getByRole("link"));
  await expect(title).toHaveText("Client Academy");
  await page.goBack();
  await expect(title).toHaveText("Meridian Meet");
  await page.goBack();
  await expect(title).toHaveText("Priya Ellis");
});

test("A phone user traces Dunley's invoice to approved time and the signed rate", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto(appPath("app:financials"));
  const deps = page.getByRole("region", { name: "What Dunley Financials uses" });
  for (const edge of dependencies.filter(row => row.consumerId === "app:financials")) {
    const target = oracle.applicationOwners[edge.providerId][0];
    await sourceRow(page, deps.getByRole("button", { name: target + " dependency record" }), "dependencies.csv", edge, true);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await keyActivate(page, page.getByRole("link", { name: "Trace a disputed invoice" }));
  const totals = page.getByRole("region", { name: "Invoice reconciliation" });
  const bill = oracle.billing;
  await expect(fact(totals, "Posted charge")).toHaveText(money(bill.postedCents));
  await expect(fact(totals, "Supported charge")).toHaveText(money(bill.supportedCents));
  await expect(fact(totals, "Overcharge")).toHaveText(money(bill.overchargeCents));
  await expect(totals).toContainText("Approved " + bill.approvedMinutes / 60 + " hours at the signed rate of " + money(bill.rateCentsPerHour) + "/hour");
  const time = register("time.csv").find(row => row.id === "time:approved");
  await sourceRow(page, page.locator('[id="time:approved"]').getByRole("button", { name: "Source record" }), "time.csv", time, true);
  const clause = page.locator('[id="rate:standard"]').getByRole("button", { name: "Signed statement of work" });
  await keyActivate(page, clause);
  const dialog = page.getByRole("dialog");
  const excerpt = dialog.locator("mark");
  await expect(excerpt).toContainText("rateCents: " + bill.rateCentsPerHour);
  expect(fs.readFileSync(path.join(fixture, "sow.md"), "utf8")).toContain(await excerpt.textContent());
  expect(decodeURIComponent(await dialog.getByRole("link", { name: /Open original document/ }).getAttribute("href")))
    .toBe(apiRoot + "/documents/" + bill.sowDocument);
  await page.keyboard.press("Escape");
  await expect(clause).toBeFocused();
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Dunley Financials");
});

test("A delayed application read shows loading, rejects the failed read and retries the same record", async ({ page }) => {
  const detail = appPath("app:engagements");
  const calls = apiReads(page);
  let release;
  const held = new Promise(resolve => { release = resolve; });
  await page.route(url => url.pathname === apiRoot + detail, async route => {
    await held;
    await route.fulfill({ status: 503, json: { detail: "Application temporarily unavailable." } });
  }, { times: 1 });
  await page.goto(detail);
  try {
    await expect(page.getByRole("status")).toContainText("Loading portfolio records");
    await expect(page.getByRole("region", { name: "Who uses it" })).toHaveCount(0);
  } finally {
    release();
  }
  const error = page.getByRole("alert").filter({ hasText: "Application temporarily unavailable." });
  await keyActivate(page, error.getByRole("button", { name: "Try again" }));
  const title = page.getByRole("heading", { level: 1 });
  await expect(title).toHaveText("Cairn Engagements");
  await expect(title).toBeFocused();
  const read = "GET " + apiRoot + detail;
  expect(calls.filter(call => call !== "GET /api/v1/snapshot?alias=consulting-v1")).toEqual([read, read]);
});

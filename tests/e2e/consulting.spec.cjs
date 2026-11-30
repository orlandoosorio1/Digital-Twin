const fs = require("node:fs");
const path = require("node:path");
const { test, expect, keyActivate } = require("./browser.cjs");
const answers = require("../oracles/consulting-v1.json");
const fixture = path.resolve(__dirname, "../../fixtures/consulting-v1");
const manifest = require("../../fixtures/consulting-v1/manifest.json");

function fact(scope, label) {
  return scope.getByText(label, { exact: true }).locator("..").locator("dd");
}

async function checkOriginal(page, trigger, file, expectedExcerpt) {
  await trigger.click();
  const dialog = page.getByRole("dialog");
  const excerpt = dialog.locator("mark");
  await expect(excerpt).toContainText(expectedExcerpt);
  const doc = manifest.documents.find(item => item.relativePath === file);
  const url = await dialog.getByRole("link", { name: /Open original document/ }).getAttribute("href");
  expect(decodeURIComponent(url)).toBe(`/api/v1/datasets/${manifest.datasetSha256}/documents/${doc.id}`);
  const response = await page.request.get(url);
  expect(response.ok()).toBe(true);
  const original = fs.readFileSync(path.join(fixture, file));
  expect((await response.body()).equals(original)).toBe(true);
  expect(original.toString("utf8")).toContain(await excerpt.textContent());
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
}

test("Consulting catalog distinguishes employee access, paid host seats and the historical snapshot", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const directoryReads = [];
  page.on("request", request => {
    const route = new URL(request.url()).pathname;
    if (/^\/api\/v1\/datasets\/[^/]+\/(firm\/)?people$/.test(route)) directoryReads.push(route);
  });
  await page.goto("/");
  const main = page.getByRole("main");
  await expect(fact(main, "Employees")).toHaveText(answers.people.toLocaleString("en-US"));
  const catalog = page.getByRole("region", { name: "Applications", exact: true });
  for (const [name] of Object.values(answers.applicationOwners)) {
    await expect(catalog.getByRole("link", { name, exact: true })).toBeVisible();
  }
  await catalog.getByRole("searchbox").fill("Meet");
  await keyActivate(page, catalog.getByRole("link", { name: "Meridian Meet" }));
  const users = page.getByRole("region", { name: "Who uses it" });
  await expect(fact(users, "Paid named-host seats")).toHaveText(String(answers.paidMeetHosts));
  await expect(fact(users, "People with access")).toHaveText("1,000");
  await expect(users.getByRole("heading", { name: "Attendee" }).locator("..")).toContainText("1,000 people");
  const dependencies = page.getByRole("region", { name: "Operational dependencies" });
  await dependencies.getByRole("link", { name: "Client Academy" }).click();
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("Client Academy");
  expect(directoryReads).toEqual([]);
  await page.getByRole("link", { name: "Historical portfolio", exact: true }).click();
  await expect(main.getByText("150", { exact: true })).toBeVisible();
  await expect(main.getByRole("link", { name: "Alden People" })).toHaveCount(0);
});

test("Consulting workforce preserves a filtered second page and keyboard focus after a manager lookup", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto("/firm/people");
  const main = page.getByRole("main");
  const status = main.getByRole("status");
  await expect(status).toHaveText("Showing 1–20 of 1,000 people");
  await main.getByRole("combobox", { name: "Department", exact: true }).selectOption({ label: "Technology Delivery" });
  await expect(status).toContainText("285 people");
  await keyActivate(page, main.getByRole("button", { name: "Next page" }));
  await expect(status).toHaveText("Showing 21–40 of 285 people");
  const selected = main.getByRole("table").getByRole("link").first();
  const name = await selected.innerText();
  await keyActivate(page, selected);
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(name);
  const manager = fact(main, "Reports to").getByRole("link");
  const managerName = await manager.innerText();
  await manager.click();
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(managerName);
  await page.goBack();
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(name);
  await page.goBack();
  await expect(status).toHaveText("Showing 21–40 of 285 people");
  await expect(selected).toBeFocused();
  await main.getByRole("combobox", { name: "Office", exact: true }).selectOption({ label: "Philadelphia HQ" });
  await main.getByRole("combobox", { name: "Job family", exact: true }).selectOption({ label: "Implementation consulting" });
  await main.getByRole("searchbox").fill("P1000");
  await expect(status).toHaveText("1 person");
  await keyActivate(page, main.getByRole("link", { name: "Mara Chen" }));
  const access = page.getByRole("region", { name: "Application access" });
  const grant = access.getByRole("listitem").filter({ hasText: "Tern Delivery" });
  await keyActivate(page, grant.locator("summary"));
  await checkOriginal(page, grant.getByRole("button", { name: "Access record" }), "grants.csv", "grant:P1000:delivery:contributor");
  await expect(main.getByRole("heading", { name: "Paid Meet host seat" })).toHaveCount(0);
});

test("Consulting onboarding connects provisioning, learning and actual attendance to a distinct paid host", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /^Onboard a consultant/ }).click();
  const records = page.getByRole("region", { name: "Onboarding records" });
  for (const id of answers.onboarding.requiredApps) {
    await expect(records.getByRole("link", { name: answers.applicationOwners[id][0], exact: true }).first()).toBeVisible();
  }
  const provision = records.locator('[id="access:delivery"]');
  await provision.locator("summary").click();
  await checkOriginal(page, provision.getByRole("button", { name: "Access record" }), "grants.csv", "grant:P1000:delivery:contributor");
  await expect(records.locator('[id="learning:completed"]')).toContainText("Completed");
  await checkOriginal(page, records.locator('[id="attendance:induction"]').getByRole("button", { name: "Source record" }),
    "sessions.csv", "attended,P1000,app:meet");
  const session = records.locator('[id="session:induction"]');
  await expect(session.getByRole("link", { name: "Priya Ellis" })).toHaveAttribute("href", "/firm/people/P091");
  await session.locator("summary").click();
  await checkOriginal(page, session.getByRole("button", { name: "Seat record" }), "host-seats.csv", "host:S091,P091,app:meet,S091,P091");
});

test("Consulting disputed invoice traces the posted excess to approved time and its signed rate", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto("/");
  await page.getByRole("link", { name: /^Trace a disputed invoice/ }).click();
  const totals = page.getByRole("region", { name: "Invoice reconciliation" });
  for (const [label, cents] of [["Posted charge", answers.billing.postedCents],
                                ["Supported charge", answers.billing.supportedCents],
                                ["Overcharge", answers.billing.overchargeCents]]) {
    await expect(fact(totals, label)).toHaveText("$" + (cents / 100).toLocaleString("en-US"));
  }
  const records = page.getByRole("region", { name: "Trace the charge" });
  await expect(records).not.toContainText("Additional handover notes");
  await expect(records).not.toContainText("Separate Northmill advisory rate");
  const invoice = records.locator('[id="invoice:disputed"]');
  await invoice.locator("summary").press("Enter");
  const timeLink = invoice.locator("li").filter({ hasText: "Approved time entry" });
  await checkOriginal(page, timeLink.getByRole("button", { name: "Link evidence" }), "record-links.csv", "invoice:disputed,time:approved,BILLS_TIME");
  await timeLink.getByRole("link").press("Enter");
  const time = records.locator('[id="time:approved"]');
  await expect(time).toBeFocused();
  await checkOriginal(page, time.getByRole("button", { name: "Source record" }), "time.csv", "approved,P1000,app:engagements,ENG-042");
  const rate = records.locator('[id="rate:standard"]');
  await checkOriginal(page, rate.getByRole("button", { name: "Signed statement of work" }), "sow.md", "rateCents: 18000");
  await expect(records.locator('[id="opportunity:won"]')).toContainText("Westhaven CRM");
});

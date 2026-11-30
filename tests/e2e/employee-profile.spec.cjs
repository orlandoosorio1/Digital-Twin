const fs = require("node:fs");
const path = require("node:path");
const { expect, keyActivate, test } = require("./browser.cjs");
const manifest = require("../../fixtures/consulting-v1/manifest.json");
const sourceDirectory = path.resolve(__dirname, "../../fixtures/consulting-v1");

// Transcribed from the accepted people, applications and grants registers.
// Each value lists the roles that must be visible before opening that application.
const common = {
  "Alden People": ["Self service"],
  "Client Academy": ["Learner"],
  "Fieldstone Service Desk": ["Requester"],
  "Meridian Meet": ["Attendee"],
  "Meridian Workspace": ["Employee"],
  "Northgate Identity": ["Single sign-on user"],
};
const clientWork = { "Cairn Engagements": ["Time reporter"], FolioBridge: ["Contributor"] };
const employees = [
  {
    id: "P1000", name: "Mara Chen", title: "Implementation Consultant", department: "Technology Delivery",
    manager: ["Kai Cruz", "P041"], owned: {},
    work: "Configure the Northmill intake workflow and verify client acceptance on ENG-042.",
    access: { ...common, ...clientWork, "Tern Delivery": ["Contributor"] },
  },
  {
    id: "P091", name: "Priya Ellis", title: "Director of Client Learning", department: "Client Training & Enablement",
    manager: ["Luca Barker", "P152"], owned: { "Client Academy": "academy" },
    work: "Owns Client Academy and identifies Meet hosts for instructor-led programs.",
    access: { ...common, ...clientWork, "Client Academy": ["Learner", "Trainer"],
      "Meridian Meet": ["Attendee", "Named host", "Paid seat S091"] },
  },
  {
    id: "P001", name: "Ada Asher", title: "Director of Internal IT", department: "Internal IT & Security",
    manager: ["Kenji Desai", "P154"],
    owned: { "Fieldstone Service Desk": "service-desk", "Meridian Meet": "meet",
      "Meridian Workspace": "workspace", "Northgate Identity": "identity" },
    work: "Owns internal identity, workplace collaboration and employee service management.",
    access: { ...common, "Fieldstone Service Desk": ["Requester", "Service agent"],
      "Meridian Meet": ["Attendee", "Named host", "Paid seat S001"],
      "Meridian Workspace": ["Employee", "Service administrator"],
      "Northgate Identity": ["Single sign-on user", "Identity administrator"] },
  },
  {
    id: "P151", name: "Amara Abbott", title: "Chief Executive Officer", department: "Executive Office",
    manager: null, owned: {}, work: "Reports to the board and directs the firm's strategy and operating plan.",
    access: common,
  },
];

for (const employee of employees) {
  test(`${employee.name}'s profile shows their work, reporting line, ownership and grouped access`, async ({ page }) => {
    await page.goto("/firm/people/" + employee.id);
    const profile = page.getByRole("article");
    await expect(profile.getByRole("heading", { level: 1 })).toHaveText(employee.name);
    await expect(profile.getByText(employee.work, { exact: true })).toBeVisible();
    for (const value of [employee.id, employee.title, employee.department, "Philadelphia HQ"]) {
      await expect(profile).toContainText(value);
    }
    const reportsTo = profile.getByText("Reports to", { exact: true }).locator("..").locator("dd");
    if (employee.manager) {
      const [name, id] = employee.manager;
      const manager = reportsTo.getByRole("link", { name, exact: true });
      const target = new URL(await manager.getAttribute("href"), page.url());
      expect(target.pathname).toBe("/firm/people/" + id);
    } else {
      await expect(reportsTo).toHaveText("Board of directors");
      await expect(reportsTo.getByRole("link")).toHaveCount(0);
    }

    const ownership = profile.getByRole("region", { name: "Systems owned" });
    const owned = Object.entries(employee.owned);
    await expect(ownership).toHaveCount(owned.length ? 1 : 0);
    await expect(ownership.getByRole("link")).toHaveCount(owned.length);
    for (const [name, id] of owned) {
      await expect(ownership.getByRole("link", { name, exact: true }))
        .toHaveAttribute("href", "/firm/applications/app%3A" + id);
    }

    const access = profile.getByRole("region", { name: "Application access" });
    const rows = access.getByRole("listitem");
    const apps = Object.keys(employee.access).sort();
    await expect(rows).toHaveCount(apps.length);
    await expect(access).toContainText(`${apps.length} applications`);
    for (const [index, name] of apps.entries()) {
      const summary = rows.nth(index).locator("summary");
      await expect(summary.getByText(name, { exact: true })).toBeVisible();
      for (const role of employee.access[name]) await expect(summary).toContainText(role);
      // An attendee without a host grant must have neither a host label nor a seat.
      if (name === "Meridian Meet" && employee.access[name].length === 1) {
        await expect(summary).not.toContainText(/host|seat/i);
      }
    }
    await expect(access.getByRole("button", { name: "Access record" })).toHaveCount(0);
  });
}

async function checkKeyboardSource(page, trigger, file, recordId) {
  const original = fs.readFileSync(path.join(sourceDirectory, file), "utf8");
  const expectedRow = original.split(/\r?\n/).find(row => row.startsWith(recordId + ","));
  expect(expectedRow).toBeDefined();
  await keyActivate(page, trigger);
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator("mark")).toHaveText(expectedRow);
  const document = manifest.documents.find(item => item.relativePath === file);
  const href = await dialog.getByRole("link", { name: /Open original document/ }).getAttribute("href");
  expect(decodeURIComponent(href)).toBe(`/api/v1/datasets/${manifest.datasetSha256}/documents/${document.id}`);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
}

test("On a phone Priya can inspect each Meet grant and her paid seat using the keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto("/firm/people/P091");
  const profile = page.getByRole("article");
  await checkKeyboardSource(page, profile.getByRole("button", { name: "Employee directory record" }), "people.csv", "P091");
  const access = profile.getByRole("region", { name: "Application access" });
  const meet = access.getByRole("listitem").filter({ has: page.getByText("Meridian Meet", { exact: true }) });
  const toggle = meet.locator("summary");
  await keyActivate(page, toggle);
  const attendee = meet.getByRole("heading", { name: "Attendee", exact: true }).locator("..");
  await expect(attendee.getByText("Join a meeting when invited by its host.", { exact: true })).toBeVisible();
  await checkKeyboardSource(page, attendee.getByRole("button", { name: "Access record" }), "grants.csv", "grant:P091:meet:attendee");
  const host = meet.getByRole("heading", { name: "Named host", exact: true }).locator("..");
  await expect(host.getByText("Lead scheduled sessions under an individually mapped Meridian Meet host seat.", { exact: true })).toBeVisible();
  await checkKeyboardSource(page, host.getByRole("button", { name: "Access record" }), "grants.csv", "grant:P091:meet:named-host");
  await checkKeyboardSource(page, host.getByRole("button", { name: "Host seat mapping" }), "host-seats.csv", "host:S091");
  await expect(host.getByRole("link", { name: "Historical employee record" })).toHaveAttribute("href", "/workforce/P091");
  await expect(meet.getByRole("link", { name: "Open Meridian Meet" })).toHaveAttribute("href", "/firm/applications/app%3Ameet");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await keyActivate(page, toggle);
  await expect(toggle).toBeFocused();
  await expect(meet.getByRole("button")).toHaveCount(0);
});

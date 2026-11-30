const { expect, keyActivate, oracle, seats, test } = require("./browser.cjs");
const { checkSource } = require("./decision-checks.cjs");

function recordRenewalRequests(page) {
  const calls = [];
  page.on("request", request => {
    const path = new URL(request.url()).pathname;
    if (path === "/api/v1/cases/conferencing-renewal" ||
        (request.method() === "POST" && /^\/api\/v1\/datasets\/[^/]+\/scenarios$/.test(path))) {
      calls.push(request.method() + " " + path);
    }
  });
  return calls;
}

test("Portal · follow an application and a filtered workforce profile back to the same person", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const renewalCalls = recordRenewalRequests(page);
  await page.goto("/historical");
  await expect(page.getByRole("heading", { name: "Portfolio", level: 1 })).toBeVisible();
  await keyActivate(page, page.getByRole("link", { name: "Client Academy", exact: true }));
  const owner = page.getByRole("region", { name: "Inventory owner" });
  await expect(owner.getByRole("link", { name: "Priya Ellis" })).toHaveAttribute("href", "/workforce/P091");
  await expect(page.getByRole("region", { name: "Operational dependencies" })).toContainText("Meridian Meet");

  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Workforce" }).click();
  const search = page.getByRole("searchbox", { name: "Search people" });
  const department = page.getByRole("combobox", { name: "Department" });
  await department.selectOption({ label: "Client Enablement" });
  await expect(page.getByRole("main").getByRole("status")).toContainText("of 60 people");
  await search.pressSequentially("P091");
  await expect(page.getByRole("main").getByRole("status")).toHaveText("1 person");
  const person = page.getByRole("link", { name: "Priya Ellis", exact: true });
  await keyActivate(page, person);
  await expect(page.getByRole("heading", { name: "Priya Ellis", level: 1 })).toBeVisible();
  await expect(page.getByRole("region", { name: "Application access" })).toContainText("S091");
  const responsibilities = page.getByRole("region", { name: "Responsibilities" });
  await expect(responsibilities).toContainText("Semiannual client training");
  await checkSource(page, responsibilities.getByRole("button", { name: "Training runbook", exact: true }),
    "training-runbook.md", "2");

  await page.goBack();
  await expect(search).toHaveValue("P091");
  await expect(department).toHaveValue("dept:enablement");
  await expect(person).toBeFocused();
  expect(renewalCalls).toEqual([]);
});

test("Portal · trace the April outage to both disputed originals and test the dependency's exclusive end", async ({ page }) => {
  const renewalCalls = recordRenewalRequests(page);
  await page.goto("/historical");
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Scenarios" }).click();
  await expect(page.getByRole("heading", { name: "Scenarios", level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "How many Meet seats should we renew?" })).toHaveAttribute("href", "/scenarios/renewal");
  await page.getByRole("link", { name: "What if Meridian Meet goes offline?" }).click();
  await expect(page.getByLabel("Exercise date")).toHaveValue("2027-04-01");
  await expect(page.getByRole("heading", { name: "6 confirmed hosts" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "1 disputed host" })).toBeVisible();
  const activities = page.getByRole("region", { name: "Business activities at risk" });
  await expect(activities).toContainText("Client Academy");
  await expect(activities.getByRole("link", { name: "Priya Ellis" })).toHaveAttribute("href", "/workforce/P091");
  const hosts = page.getByRole("region", { name: "Who would need to act?" });
  await expect(hosts.getByRole("link", { name: "Ada Imani" })).toHaveAttribute("href", "/workforce/P121");
  await checkSource(page, hosts.getByRole("button", { name: "Roster entry · S121" }), "training-roster.csv", "roster:S121");
  await checkSource(page, hosts.getByRole("button", { name: "Release clearance · S121" }), "release-attestations.csv", "release:S121");
  const exposure = page.getByRole("region", { name: "Wider exposure" });
  await expect(exposure).toContainText("150 people hold named-host access");
  await expect(exposure).toContainText(/attendance.*unknown/i);
  await page.getByLabel("Exercise date").fill("2028-01-01");
  await page.getByRole("button", { name: "View impact" }).click();
  await expect(activities).toContainText(/no documented workflow/i);
  await expect(hosts.getByRole("heading", { name: "0 confirmed hosts" })).toBeVisible();
  await expect(exposure).toContainText("150 people hold named-host access");
  expect(renewalCalls).toEqual([]);
});

test("Portal · a fresh mobile tab opens a historical root bookmark using its original signed result", async ({ page, request }) => {
  const ds = oracle.source.datasetSha256;
  const signed = "b8a718cb3089b7502317a4c77c26d6cbcc87de13b624b7173b5c41b573d9a3e0";
  // A clean checkout has the source snapshot but no saved decisions yet.
  const seed = await request.post(`/api/v1/datasets/${ds}/scenarios`, { data: {
    contractId: oracle.inventory.contractId, windowId: oracle.inventory.windowId, requestedSeats: 120, minimumOverride: null,
  } });
  expect(seed.ok()).toBe(true);
  expect((await seed.json()).scenarioId).toBe(signed);
  await page.setViewportSize({ width: 360, height: 740 });
  const renewalCalls = recordRenewalRequests(page);
  const read = page.waitForResponse(response => new URL(response.url()).pathname.endsWith("/scenarios/" + signed));
  await page.goto(`/?ds=${ds}&app=app%3Aacademy&signed=${signed}#portfolio`);
  expect((await read).ok()).toBe(true);
  await expect(page.getByRole("region", { name: "Application dependencies", exact: true })).toBeFocused();
  await expect(page.getByRole("heading", { name: "Portfolio map" })).toBeInViewport();
  await expect(page.getByRole("button", { name: "Client Academy" })).toHaveAttribute("aria-pressed", "true");
  await expect(seats(page)).toHaveValue("120");
  const address = new URL(page.url());
  expect(address.pathname).toBe("/scenarios/renewal");
  expect(address.searchParams.get("signed")).toBe(signed);
  expect(address.hash).toBe("#portfolio");
  expect(renewalCalls).toEqual([]);
});

test("Portal · retry a failed directory read and recover from an empty filter", async ({ page }) => {
  const query = "**/api/v1/datasets/*/people";
  await page.route(query, route => route.fulfill({ status: 503, json: { detail: "People lookup unavailable" } }), { times: 1 });
  await page.goto("/workforce");
  const error = page.getByRole("main").getByRole("alert");
  await expect(error).toContainText("People lookup unavailable");
  await keyActivate(page, error.getByRole("button", { name: "Try again" }));
  const search = page.getByRole("searchbox", { name: "Search people" });
  await search.fill("no-person-has-this-name");
  await expect(page.getByText("No people match these filters.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(search).toBeFocused();
  await expect(page.getByRole("table", { name: "People in the workforce" })).toBeVisible();
  await expect(page.getByText("Showing 1–20 of 150 people", { exact: true })).toBeVisible();
});

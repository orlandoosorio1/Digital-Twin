const { expect, keyActivate, test } = require("./browser.cjs");

// Independently counted from consulting-v1/people.csv. Sorting the 64-person
// cohort by displayName then employee ID puts Helena Zhou (P378) at row 21.
const directory = "/firm/people";
const cohort = "?department=dept%3Atechnology&office=Boston";

test("Workforce dashboard loads a bounded employee page and keeps firm totals stable through a drill-down", async ({ page }) => {
  const reads = [];
  page.on("request", request => {
    const url = new URL(request.url());
    if (url.pathname.startsWith("/api/")) reads.push(url);
  });
  const firstPage = page.waitForResponse(response => {
    const path = new URL(response.url()).pathname;
    return path.startsWith("/api/") && path.endsWith("/firm/people");
  });
  await page.goto(directory);
  const initial = await (await firstPage).json();
  expect(initial.total).toBe(1000);
  expect(initial.people).toHaveLength(20);
  const main = page.getByRole("main");
  const status = main.getByRole("status");
  await expect(status).toHaveText("Showing 1–20 of 1,000 people");
  expect(reads.filter(url => url.pathname.endsWith("/firm/people"))).toHaveLength(1);
  expect(reads.some(url => /\/firm\/people\//.test(url.pathname))).toBe(false);
  const departments = main.getByRole("region", { name: "By department" });
  const offices = main.getByRole("region", { name: "By office" });
  const tech = departments.getByRole("button", { name: "Technology Delivery, 285 employees" });
  await keyActivate(page, tech);
  await expect(status).toContainText("285 people");
  await expect(tech).toBeFocused();
  await keyActivate(page, offices.getByRole("button", { name: "Boston, 64 employees" }));
  await expect(status).toContainText("64 people");
  await expect(departments.getByRole("button", { name: "Business Consulting, 65 employees" })).toBeVisible();
  await expect(offices.getByRole("button", { name: "Philadelphia HQ, 65 employees" })).toBeVisible();
  await expect(departments.getByRole("button", { name: "Technology Delivery, 64 employees" })).toHaveAttribute("aria-pressed", "true");
  await expect(main.getByLabel("Firm totals").locator("dd")).toHaveText(["1,000", "9", "5", "31"]);
  await keyActivate(page, main.getByRole("button", { name: "Remove department filter Technology Delivery" }));
  await expect(status).toContainText("214 people");
  await expect(main.getByRole("combobox", { name: "Department", exact: true })).toBeFocused();
  await expect(main.getByRole("combobox", { name: "Office", exact: true })).toHaveValue("Boston");
});

test("A phone user returns from the manager profile to the originating page-two employee", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto(directory + cohort);
  const main = page.getByRole("main");
  const status = main.getByRole("status");
  await expect(status).toHaveText("Showing 1–20 of 64 people");
  await keyActivate(page, main.getByRole("link", { name: "Jump to people" }));
  await expect(status).toBeFocused();
  await keyActivate(page, main.getByRole("button", { name: "Next page" }));
  await expect(status).toHaveText("Showing 21–40 of 64 people");
  const person = main.getByRole("table").getByRole("link").first();
  await expect(person).toHaveText("Helena Zhou");
  await keyActivate(page, person);
  await keyActivate(page, main.getByRole("link", { name: "Gabe Dale" }));
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("Gabe Dale");
  await keyActivate(page, main.getByRole("link", { name: /Workforce/ }));
  await expect(status).toHaveText("Showing 21–40 of 64 people");
  await expect(person).toBeFocused();
  await expect(person).toHaveText("Helena Zhou");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("Empty chart buckets retain their labels and clearing the search restores all employees", async ({ page }) => {
  await page.goto(directory);
  const main = page.getByRole("main");
  const search = main.getByRole("searchbox");
  const status = main.getByRole("status");
  await search.fill("no-such-person-in-firm");
  await search.press("Enter");
  await expect(status).toBeFocused();
  await expect(status).toHaveText("No people match these filters.");
  await expect(main.getByRole("region", { name: "By department" }).getByRole("button", { name: /, 0 employees$/ })).toHaveCount(9);
  await expect(main.getByRole("region", { name: "By office" }).getByRole("button", { name: /, 0 employees$/ })).toHaveCount(5);
  await keyActivate(page, main.getByRole("button", { name: "Clear filters" }));
  await expect(search).toBeFocused();
  await expect(status).toHaveText("Showing 1–20 of 1,000 people");
  await expect(search).toHaveValue("");
});

test("A pending department change cannot label old office counts as the new cohort", async ({ page }) => {
  await page.goto(directory);
  const offices = page.getByRole("region", { name: "By office" });
  await expect(offices.getByRole("button", { name: "Boston, 214 employees" })).toBeVisible();

  let release;
  const hold = new Promise(resolve => { release = resolve; });
  await page.route(url => url.pathname.startsWith("/api/") && url.pathname.endsWith("/firm/people")
    && url.searchParams.get("department") === "dept:technology", async route => {
    await hold;
    await route.continue();
  });

  try {
    await page.getByRole("button", { name: "Technology Delivery, 285 employees" }).press("Enter");
    await expect(offices.getByText("Updating…", { exact: true })).toBeVisible();
    const pendingBoston = offices.getByRole("button", { name: "Boston", exact: true });
    await expect(pendingBoston).toBeVisible();
    await expect(pendingBoston).not.toContainText("214");
    await expect(offices.getByRole("button", { name: /Boston, 214/ })).toHaveCount(0);
  } finally {
    release();
  }
  await expect(offices.getByRole("button", { name: "Boston, 64 employees" })).toBeVisible();
});

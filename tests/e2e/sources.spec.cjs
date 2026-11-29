const { createHash } = require("node:crypto");
const { changeNumber, expect, keyActivate, oracle, original, originalRow, seats, start,
  tabTo, test } = require("./browser.cjs");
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

function priceSource(page) {
  return page.getByRole("button", { name: /price.*source|source.*price|price.*evidence/i });
}

function minimumSource(page) {
  return page.getByRole("button", { name: /minimum.*source|source.*minimum|minimum.*evidence/i });
}

test("T17 · keyboard drill-down checks both signed clauses against their original digests", async ({ page }) => {
  await start(page);
  await checkSource(page, minimumSource(page), "amendment-01.md", "1", { keyboard: true });
  await checkSource(page, priceSource(page), "agreement.md", "2.2", { keyboard: true });
});

test("V10 · a late clause cannot replace the current source", async ({ page }) => {
  await page.addInitScript(() => {
    const fetchOriginal = window.fetch;
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    window.delayedClause = { held: false, delivered: false, release };
    window.fetch = async function(input, init) {
      const response = await fetchOriginal.call(this, input, init);
      if (decodeURIComponent(String(input)).includes("/evidence/ev:agreement:2.2")) {
        const data = await response.arrayBuffer();
        window.delayedClause.held = true;
        await gate;
        window.delayedClause.delivered = true;
        return new Response(data, { status: response.status, headers: response.headers });
      }
      return response;
    };
  });
  await start(page);
  await priceSource(page).click();
  await expect.poll(() => page.evaluate(() => window.delayedClause.held)).toBe(true);
  await page.keyboard.press("Escape");
  await changeNumber(page, seats(page), 120);
  await minimumSource(page).click();
  const mark = page.getByRole("dialog").locator("mark");
  await expect(mark).toContainText("at least 120 named-host seats");
  await page.evaluate(() => window.delayedClause.release());
  await expect.poll(() => page.evaluate(() => window.delayedClause.delivered)).toBe(true);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await expect(mark).toContainText("at least 120 named-host seats");
  await expect(mark).not.toContainText("USD 12.00");
});

test("T20 · review the conflicting host and missing telemetry from the signed release gap", async ({ page }) => {
  await start(page);
  await changeNumber(page, seats(page), 120);
  await keyActivate(page, page.getByRole("button", { name: /review.*seats|review.*assignments|open.*worklist/i }));
  const worklist = page.getByRole("region", { name: "Seat assignment review", exact: true });
  const search = worklist.getByRole("textbox", { name: /seat|assignment/i });
  await tabTo(page, search);
  await page.keyboard.type("S121");
  await keyActivate(page, worklist.getByRole("button", { name: /S121/i }));
  await expect(page.getByText(/will S121 host.*training.*clearance/i)).toBeVisible();
  await expect(worklist.getByRole("region", { name: "Details for S121" })).toContainText(oracle.access.reviewOwnerId);
  await checkSource(page, page.getByRole("button", { name: /roster/i }), "training-roster.csv", "roster:S121");
  await checkSource(page, page.getByRole("button", { name: /attestation|release clearance/i }), "release-attestations.csv", "release:S121");
  await search.fill("S148");
  await keyActivate(page, worklist.getByRole("button", { name: /S148/i }));
  await expect(page.getByText(/unknown/i).first()).toBeVisible();
  await checkSource(page, page.getByRole("button", { name: /coverage exception/i }), "coverage-exceptions.csv", "exception:S148");
});

test("T20 · the paged worklist preserves every pending seat and excludes protected seats from release", async ({ page }) => {
  await start(page);
  await changeNumber(page, seats(page), 120);
  await page.getByRole("button", { name: /review.*seats|review.*assignments|open.*worklist/i }).click();
  const worklist = page.getByRole("region", { name: "Seat assignment review", exact: true });
  const group = worklist.getByRole("combobox", { name: /group|disposition|status/i });
  const buttons = worklist.getByRole("button", { name: /\bS\d{3}\b/ });
  async function collect(expectedIds) {
    const actual = [];
    do {
      await expect(buttons.first()).toBeVisible();
      const current = await buttons.allTextContents();
      const ids = current.map(text => text.match(/\bS\d{3}\b/)[0]);
      actual.push(...ids);
      const next = page.getByRole("button", { name: /next/i });
      if (!await next.isVisible() || await next.isDisabled()) break;
      await next.click();
      await expect(buttons.first()).not.toContainText(ids[0]);
    } while (actual.length <= expectedIds.length);
    expect(actual).toEqual(expectedIds);
  }
  await collect(oracle.access.pendingIds);
  await group.selectOption("cleared");
  await expect(buttons.first()).toContainText(oracle.access.clearedIds[0]);
  await collect(oracle.access.clearedIds);
});

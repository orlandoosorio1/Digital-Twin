const { changeNumber, expect, keyActivate, oracle, seats, start, test } = require("./browser.cjs");
const { assertOutcome } = require("./decision-checks.cjs");

const { scenarios } = oracle.annualComparison;
const minimum = scenarios.find(item => item.id === "signed-120");
const recommendation = scenarios.find(item => item.id === "signed-126");
const floorShortcut = page => page.getByRole("button", { name: /^Try signed minimum/ });
const worklist = page => page.getByRole("region", { name: "Seat assignment review" });

test("U06 · find a disputed seat from the clearance shortfall and recover an empty worklist", async ({ page }) => {
  await start(page);
  await keyActivate(page, floorShortcut(page));
  const openReview = page.getByRole("button", { name: "Review assignments", exact: true });
  await openReview.click();
  const review = worklist(page);
  await expect(review).toContainText(`Signed proposal · ${minimum.input.requestedSeats} seats requested`);
  await expect(review).toContainText(`${minimum.expected.releaseGap} additional owner clearances`);
  await expect(review).toContainText(`${oracle.access.pendingCount} assignments await owner review`);

  await keyActivate(page, review.getByRole("button", { name: "Show conflicting records" }));
  await expect(review.getByRole("combobox", { name: "Reason" })).toBeFocused();
  const disputedSeat = review.getByRole("button", { name: /conflicting records.*owner/i });
  await keyActivate(page, disputedSeat);
  const conflictingId = oracle.access.reasonGroups.conflictingAssertions[0];
  const detail = review.getByRole("region", { name: `Details for ${conflictingId}` });
  const primaryRecords = detail.getByRole("heading", { name: "Conflicting source records" }).locator("..");
  await expect(primaryRecords.getByRole("button")).toHaveCount(2);
  for (const [name, row] of [["Training roster", "roster"], ["Release clearance", "release"]]) {
    const trigger = primaryRecords.getByRole("button", { name });
    await trigger.click();
    await expect(page.getByRole("dialog").locator("mark")).toContainText(`${row}:${conflictingId}`);
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
  }
  const seatFilter = review.getByRole("textbox", { name: "Seat ID" });
  await seatFilter.fill(oracle.access.protectedIds[0]);
  await expect(review.getByRole("status")).toContainText(/no assignments/i);
  await keyActivate(page, review.getByRole("button", { name: "Reset filters" }));
  await expect(review.getByRole("combobox", { name: "Disposition" })).toBeFocused();
  await expect(seatFilter).toHaveValue("");
  await expect(review.getByRole("status")).toContainText(`of ${oracle.access.pendingCount} assignments`);
  await review.getByRole("button", { name: "Close worklist" }).click();
  await expect(openReview).toBeFocused();
});

test("U06 · signed shortcuts restore the recommendation after reviewing a hypothetical minimum", async ({ page }) => {
  const assumption = scenarios.find(item => item.id === "assumed-140-request-120");
  await start(page);
  await floorShortcut(page).click();
  const compareFloor = page.getByRole("checkbox", { name: /hypothetical minimum/i });
  await compareFloor.check();
  await changeNumber(page, page.getByRole("spinbutton", { name: "Assumed minimum" }), assumption.input.minimumOverride);
  await assertOutcome(page, assumption);
  await page.getByRole("button", { name: "Review hypothetical assignments" }).click();
  const review = worklist(page);
  await expect(review).toContainText(`Hypothetical proposal · ${assumption.input.requestedSeats} seats requested`);
  await expect(review).toContainText(`assumed minimum of ${assumption.input.minimumOverride}`);
  await expect(review).toContainText(/below the assumed minimum/i);
  await review.getByRole("button", { name: "Close worklist" }).click();
  await page.getByRole("button", { name: /^Use recommendation/ }).click();
  await expect(compareFloor).not.toBeChecked();
  await assertOutcome(page, recommendation);
  await expect(page.getByRole("columnheader", { name: "Hypothetical" })).toHaveCount(0);
  await expect.poll(() => new URL(page.url()).searchParams.has("hypothetical")).toBe(false);
});

test("U06 · a mobile reviewer can edit the renewal while exploring Academy and return to the seat control", async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await start(page);
  await page.getByRole("link", { name: "Explore application dependencies" }).click();
  const apps = page.getByRole("region", { name: "Applications", exact: true });
  const academy = apps.getByRole("button", { name: "Client Academy" });
  await academy.click();
  const selected = apps.getByRole("region", { name: "Application details" });
  await expect(selected.getByRole("heading", { name: "Client Academy" })).toBeVisible();
  await floorShortcut(page).click();
  await assertOutcome(page, minimum);
  const saved = new URL(page.url());
  expect(saved.searchParams.get("app")).toBe(oracle.dependency.orderedNodeIds[1]);
  expect(saved.hash).toBe("#portfolio");
  const signedId = saved.searchParams.get("signed");
  // A new tab has no previous scroll position to restore.
  const reopened = await context.newPage();
  await reopened.setViewportSize({ width: 390, height: 844 });
  const stored = reopened.waitForResponse(response => new URL(response.url()).pathname.endsWith("/scenarios/" + signedId));
  await reopened.goto(saved.href);
  expect((await stored).ok()).toBe(true);
  await expect(reopened.getByRole("region", { name: "Application dependencies", exact: true })).toBeFocused();
  await expect(reopened.getByRole("heading", { name: "Portfolio map" })).toBeInViewport();
  const catalog = reopened.getByRole("region", { name: "Applications", exact: true });
  const selectedAcademy = catalog.getByRole("button", { name: "Client Academy" });
  await expect(selectedAcademy).toHaveAttribute("aria-pressed", "true");
  await expect(selectedAcademy.getByText("learning management")).toBeVisible();
  await expect(selectedAcademy).toHaveAccessibleDescription("Ledger Learning learning management");
  await assertOutcome(reopened, minimum);
  await catalog.getByRole("button", { name: "Return to renewal" }).click();
  await expect(reopened.getByRole("region", { name: "Conferencing renewal decision" })).toBeFocused();
  await reopened.keyboard.press("Tab");
  await expect(seats(reopened)).toBeFocused();
  await expect(seats(reopened)).toBeInViewport();
  await expect(catalog.getByRole("button", { name: "Meridian Meet" })).toHaveAttribute("aria-pressed", "true");
  expect(new URL(reopened.url()).searchParams.get("signed")).toBe(signedId);
  expect(new URL(reopened.url()).hash).toBe("");
});

import { expect, test, type Page } from "@playwright/test";
import { observe, visit } from "./visit";

type Counts = { frames: number; dots: number; detached: number };

const counts = (page: Page) => page.evaluate(() => (window as Window & { shelf?: Counts }).shelf!);

async function expectStill(page: Page) {
  // Sample a complete interval after any pending observer update or deceleration.
  await expect.poll(async () => {
    const before = await counts(page);
    await page.waitForTimeout(220);
    return (await counts(page)).frames - before.frames;
  }).toBe(0);
}

async function expectTurning(page: Page) {
  const before = await counts(page);
  await expect.poll(async () => (await counts(page)).frames).toBeGreaterThan(before.frames + 5);
  expect((await counts(page)).dots).toBe(1000);
}

test("shelves wake from rest without repeating arrival or animating offscreen", async ({ page }) => {
  const errors = await observe(page);
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.addInitScript(() => {
    const shelf: Counts = { frames: 0, dots: 0, detached: 0 };
    Object.assign(window, { shelf });
    const { clearRect, arc } = CanvasRenderingContext2D.prototype;
    const drawings = new WeakSet<HTMLCanvasElement>();
    CanvasRenderingContext2D.prototype.clearRect = function (...args) {
      if (this.canvas.closest(".department-globes")) drawings.add(this.canvas);
      if (drawings.has(this.canvas)) {
        shelf.frames++;
        shelf.dots = 0;
        if (!this.canvas.isConnected) shelf.detached++;
      }
      return clearRect.apply(this, args);
    };
    CanvasRenderingContext2D.prototype.arc = function (...args) {
      if (drawings.has(this.canvas)) shelf.dots++;
      return arc.apply(this, args);
    };
  });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await visit(page, "/departments");
  const plate = page.locator(".department-globes");
  await plate.scrollIntoViewIfNeeded();
  await expect.poll(async () => (await counts(page)).dots).toBe(1000);
  await expectTurning(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expectStill(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expectTurning(page);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(plate).not.toBeInViewport();
  await expectStill(page);
  await plate.scrollIntoViewIfNeeded();
  await expectTurning(page);
  await page.locator("a.wordmark").focus();
  await page.keyboard.press("Enter");
  await expect(plate).toHaveCount(0);
  await expectStill(page);
  expect((await counts(page)).detached).toBe(0);
  expect(errors).toEqual([]);
});

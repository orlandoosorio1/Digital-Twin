import { expect, test } from "@playwright/test";
import { observe, visit } from "./visit";

test("page changes honor the current motion preference without remounting the page", async ({ page }) => {
  const errors = await observe(page);
  await visit(page, "/documents/ENG-003");
  const events = await page.evaluateHandle(() => {
    const log: string[] = [];
    // CSS alone can hide an animation after the browser has already captured both pages.
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        const target = record.target as HTMLElement;
        if (target.matches(".page") && (target.style.viewTransitionName || record.oldValue?.includes("view-transition-name"))) {
          log.push("capture");
        }
      }
    });
    observer.observe(document, { attributes: true, attributeFilter: ["style"], attributeOldValue: true, subtree: true });
    document.addEventListener("animationstart", (event) => {
      if (event.animationName === "page-in" || event.animationName === "page-out") log.push(event.animationName);
    });
    return log;
  });
  const read = () => events.evaluate((log) => [...new Set(log)]);
  async function follow(path: string) {
    await page.locator(`main a[href="${path}"]`).first().click();
    await expect(page).toHaveURL(path);
    await expect(page.locator("main")).toBeFocused();
  }

  await follow("/engagements/ENG-003");
  expect(await read()).toEqual([]);
  const first = await page.locator(".page").elementHandle();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
  expect(await first!.evaluate((node) => node.isConnected)).toBe(true);
  await follow("/workstreams/WS-003-BAL");
  await expect.poll(read).toEqual(expect.arrayContaining(["capture", "page-in", "page-out"]));
  expect(errors).toEqual([]);
});

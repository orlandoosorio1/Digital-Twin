import { expect, test } from "@playwright/test";
import { observe, visit } from "./visit";

for (const width of [390, 1440]) {
  for (const motion of ["reduce", "no-preference"] as const) {
    test(`contents never borrow the simulation headings at ${width}px with ${motion}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 750 });
      await page.emulateMedia({ reducedMotion: motion });
      const errors = await observe(page);
      await visit(page, "/simulations");
      await page.evaluate(() => {
        const states: string[][] = [];
        Object.assign(window, { sectionStates: states });
        new MutationObserver(() => {
          const labels = Array.from(document.querySelectorAll(".contents-links button"), (el) => el.textContent ?? "");
          if (labels.length) states.push(labels);
        }).observe(document.querySelector("main")!, { childList: true, subtree: true });
      });
      await page.locator('main a[href="/systems/SYS-002"]:visible').first().click();
      await expect(page.locator(".contents-links button").first()).toHaveText("Owner");
      const states = await page.evaluate(() => (window as Window & { sectionStates?: string[][] }).sectionStates);
      const headings = await page.locator("main h2").allTextContents();
      expect(states?.length).toBeGreaterThan(0);
      for (const labels of states!) expect(labels).toEqual(headings);
      await visit(page, "/systems/SYS-002");
      expect(await page.locator(".contents-links button").allTextContents()).toEqual(headings);
      if (width < 1100) await page.locator(".contents-toggle").click();
      await page.locator(".contents-links button").first().click();
      await expect(page.locator("main h2").first()).toBeFocused();
      expect(errors).toEqual([]);
    });
  }
}

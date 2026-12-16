import { expect, test } from "@playwright/test";
import { observe, visit } from "./visit";

for (const [path, selector] of [
  ["/", ".field-art canvas"],
  ["/organization", ".orbit-art canvas"],
  ["/departments", ".department-globes canvas"],
] as const) {
  test(`a settled drawing follows density and size changes on ${path}`, async ({ page }) => {
    const errors = await observe(page);
    const cdp = await page.context().newCDPSession(page);
    await visit(page, path);
    const drawing = page.locator(selector);
    await drawing.scrollIntoViewIfNeeded();
    await page.evaluate(() => document.fonts.ready);
    const dimensions = () => drawing.evaluate((node) => {
      const box = node.getBoundingClientRect();
      return [box.width, box.height];
    });
    const initial = await dimensions();
    for (const [width, height, deviceScaleFactor] of [
      [1440, 800, 1], [1440, 800, 2], [1440, 800, 1.5], [1440, 800, 1], [1024, 770, 2], [1440, 800, 1],
    ] as const) {
      await cdp.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor, mobile: false });
      // CDP changes devicePixelRatio silently at a fixed viewport. Reapply
      // the same media settings so Chromium delivers real resolution events.
      await page.emulateMedia({ reducedMotion: "reduce" });
      await expect.poll(() => drawing.evaluate((node: HTMLCanvasElement, ratio) => {
        const box = node.getBoundingClientRect();
        return node.width > 0 && node.height > 0 &&
          Math.abs(node.width - box.width * ratio) <= 1 && Math.abs(node.height - box.height * ratio) <= 1;
      }, deviceScaleFactor)).toBe(true);
      if (width === 1440) expect(await dimensions()).toEqual(initial);
    }
    await cdp.send("Emulation.clearDeviceMetricsOverride");
    expect(errors).toEqual([]);
  });
}

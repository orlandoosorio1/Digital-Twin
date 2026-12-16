import { expect, test } from "@playwright/test";
import { observe, visit } from "./visit";

for (const [path, selector] of [
  ["/", ".field-art"],
  ["/organization", ".orbit-art"],
  ["/departments", ".department-globes"],
] as const) {
  test(`a settled drawing follows density and size changes on ${path}`, async ({ page }) => {
    const errors = await observe(page);
    const cdp = await page.context().newCDPSession(page);
    await visit(page, path);
    const art = page.locator(selector);
    const drawing = art.locator("canvas");
    await drawing.scrollIntoViewIfNeeded();
    await page.evaluate(() => document.fonts.ready);
    const dimensions = () => drawing.evaluate((node) => {
      const box = node.getBoundingClientRect();
      return [box.width, box.height];
    });
    const initial = await dimensions();
    await expect(art).toHaveAttribute("data-live", "");
    // Once the canvas has replaced its still, repaints should leave that switch alone.
    const writes = await art.evaluateHandle((node) => {
      const count = { changes: 0 };
      new MutationObserver((records) => { count.changes += records.length; })
        .observe(node, { attributeFilter: ["data-live"] });
      return count;
    });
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
    expect(await writes.jsonValue()).toEqual({ changes: 0 });
    await cdp.send("Emulation.clearDeviceMetricsOverride");
    expect(errors).toEqual([]);
  });
}

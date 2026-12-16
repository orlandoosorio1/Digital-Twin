import { expect, test } from "@playwright/test";
import { observe, visit } from "./visit";

const cases = [
  ["/", "normal", ".cover-total span", ".department-register", 980, 720],
  ["/", "normal", ".cover-total span", ".department-register", 1440, 800],
  ["/", "normal", ".cover-total span", ".department-register", 2133, 1012],
  ["/people/EMP-000006", "italic", ".lines figcaption", ".lines-drawing", 1440, 800],
] as const;

for (const [path, face, label, below, width, height] of cases) {
  test(`late ${face} serif leaves the caption and drawing stable on ${path} at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const errors = await observe(page);
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    let arrivals = 0;
    await page.route(`**/*-latin-opsz-${face}-*.woff2`, async (route) => {
      arrivals++;
      await gate;
      await route.continue();
    });
    const geometry = () => page.evaluate(([text, drawing]) => ({
      height: document.querySelector(text)!.getBoundingClientRect().height,
      top: document.querySelector(drawing)!.getBoundingClientRect().top,
    }), [label, below] as const);
    await visit(page, path);
    await expect.poll(() => arrivals).toBe(1);
    // Wait for the other faces so this isolates the requested fallback.
    await page.evaluate(async (style) => {
      await Promise.all([
        document.fonts.load('400 16px "Archivo Variable"'),
        document.fonts.load((style === "italic" ? "normal" : "italic") + ' 15px "Source Serif 4 Variable"'),
      ]);
    }, face);
    const before = await geometry();
    release();
    await page.evaluate(() => document.fonts.ready);
    const loaded = await geometry();
    expect(Math.abs(before.height - loaded.height)).toBeLessThan(1);
    expect(Math.abs(before.top - loaded.top)).toBeLessThan(2);
    expect(arrivals).toBe(1);
    expect(errors).toEqual([]);
  });
}

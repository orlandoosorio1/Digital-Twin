import { expect, test } from "@playwright/test";
import { observe, visit } from "./visit";

for (const deviceScaleFactor of [1, 2, 3]) {
  test.describe(`portraits at ${deviceScaleFactor}×`, () => {
    test.use({ deviceScaleFactor, viewport: { width: 2133, height: 1012 } });

    test("each loaded face is drawn at most once per tile size across all zoom stops", async ({ page }) => {
      const errors = await observe(page);
      const requests: string[] = [];
      page.on("request", (request) => {
        const id = request.url().match(/\/(EMP-\d+)\.svg$/)?.[1];
        if (id && request.resourceType() === "fetch") requests.push(id);
      });
      await page.addInitScript(() => {
        const sizes = new WeakMap<HTMLImageElement, Set<number>>();
        const stats = { built: 0, repeats: 0, upgrades: 0, largest: 0, displayed: 0 };
        Object.assign(window, { tiles: stats });
        const { drawImage } = CanvasRenderingContext2D.prototype;
        CanvasRenderingContext2D.prototype.drawImage = function (this: CanvasRenderingContext2D, ...args: Parameters<typeof drawImage>) {
          const image = args[0];
          if (image instanceof HTMLImageElement && !this.canvas.isConnected) {
            const drawn = sizes.get(image) ?? new Set<number>();
            stats.built++;
            if (drawn.has(this.canvas.width)) stats.repeats++;
            else if (drawn.size) stats.upgrades++;
            drawn.add(this.canvas.width);
            sizes.set(image, drawn);
            stats.largest = Math.max(stats.largest, this.canvas.width);
          }
          if (image instanceof HTMLCanvasElement && this.canvas.matches(".field-art canvas")) stats.displayed++;
          return drawImage.apply(this, args);
        } as typeof drawImage;
      });
      type Tiles = { built: number; largest: number; repeats: number; upgrades: number; displayed: number };
      const stats = () => page.evaluate(() => (window as Window & { tiles?: Tiles }).tiles!);
      await visit(page, "/");
      await page.locator(".field-art canvas").focus();
      expect((await stats()).displayed).toBe(0);
      for (let i = 0; i < 4; i++) {
        const previous = (await stats()).displayed;
        await page.keyboard.press("+");
        await expect.poll(async () => (await stats()).displayed).toBeGreaterThan(previous);
        // Let the centre faces arrive at the first resolution before zooming
        // further. A single early portrait may be at the edge and leave view.
        if (i === 0) await expect.poll(async () => (await stats()).built).toBeGreaterThanOrEqual(40);
      }
      await expect(page.getByRole("button", { name: "Zoom in" })).toHaveAttribute("aria-disabled", "true");
      // With the camera at rest, the first fetched face should be the
      // person closest to us, who gets the card on the last zoom stop.
      await expect(page.locator(".globe-card a")).toHaveAttribute("href", "/people/" + requests[0]);
      const before = (await stats()).displayed;
      await page.setViewportSize({ width: 1440, height: 800 });
      await expect.poll(async () => (await stats()).displayed).toBeGreaterThan(before);
      await page.keyboard.press("ArrowLeft");
      await page.keyboard.press("-");
      await expect(page.getByRole("button", { name: "Zoom in" })).toHaveAttribute("aria-disabled", "false");
      await page.keyboard.press("Escape");
      await expect(page.getByRole("button", { name: "Zoom out" })).toHaveAttribute("aria-disabled", "true");
      const result = await stats();
      expect(result.repeats).toBe(0);
      expect(result.largest).toBeLessThanOrEqual(256);
      if (deviceScaleFactor === 1) expect(result.upgrades).toBeGreaterThan(0);
      if (deviceScaleFactor > 1) expect(result.largest).toBe(256);
      expect(errors).toEqual([]);
    });
  });
}

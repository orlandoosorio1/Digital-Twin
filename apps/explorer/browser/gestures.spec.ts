import { expect, test } from "@playwright/test";
import { observe, visit } from "./visit";

test.use({ viewport: { width: 390, height: 750 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });

type Point = { id: number; x: number; y: number };
type Drawing = { arcs: number[]; held: number[] };

for (const [path, selector] of [["/", ".field-art"], ["/organization", ".orbit-art"]] as const) {
  test(`a pinch continues as a drag on ${path}`, async ({ page }) => {
    const errors = await observe(page);
    await page.addInitScript(() => {
      const state: Drawing = { arcs: [], held: [] };
      Object.assign(window, { drawing: state });
      // Track actual screen coordinates. Both controllers can repaint without moving.
      const { clearRect, arc } = CanvasRenderingContext2D.prototype;
      CanvasRenderingContext2D.prototype.clearRect = function (...args) {
        if (this.canvas.isConnected) state.arcs = [];
        return clearRect.apply(this, args);
      };
      CanvasRenderingContext2D.prototype.arc = function (...args) {
        if (this.canvas.isConnected && state.arcs.length < 24) {
          const point = this.getTransform().transformPoint({ x: args[0], y: args[1] });
          state.arcs.push(Math.round(point.x), Math.round(point.y));
        }
        return arc.apply(this, args);
      };
      addEventListener("gotpointercapture", (event) => state.held.push(event.pointerId));
      addEventListener("lostpointercapture", (event) => {
        state.held = state.held.filter((id) => id !== event.pointerId);
      });
    });
    const state = () => page.evaluate(() => (window as Window & { drawing?: Drawing }).drawing!);
    const session = await page.context().newCDPSession(page);
    const touch = (type: "touchStart" | "touchMove" | "touchEnd" | "touchCancel", ...touchPoints: Point[]) =>
      session.send("Input.dispatchTouchEvent", { type, touchPoints });
    await visit(page, path);
    const surface = page.locator(selector + " canvas");
    await surface.tap();
    await expect(page.locator(selector)).toHaveAttribute("data-zoomed");
    const { x, y } = await surface.evaluate((canvas) => {
      const box = canvas.getBoundingClientRect();
      return { x: Math.round(box.left + box.width / 2), y: Math.round(box.top + box.height / 2) };
    });
    const left = (d = 32) => ({ id: 1, x: x - d, y });
    const right = (d = 32) => ({ id: 2, x: x + d, y });
    const initial = (await state()).arcs;
    expect(initial.length).toBeGreaterThan(0);
    await touch("touchStart", left());
    await touch("touchStart", left(), right());
    await touch("touchMove", left(68), right(68));
    await expect.poll(async () => (await state()).arcs).not.toEqual(initial);
    await expect.poll(async () => (await state()).held.length).toBe(2);
    await touch("touchEnd", right(68));
    await expect.poll(async () => (await state()).held.length).toBe(1);
    const pinched = (await state()).arcs;
    for (let i = 1; i <= 7; i++) await touch("touchMove", left(68 - i * 9));
    await expect.poll(async () => (await state()).arcs).not.toEqual(pinched);
    const settled = async () => {
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      return (await state()).arcs;
    };
    const dragged = await settled();
    await touch("touchEnd");
    expect(await settled()).toEqual(dragged);
    await expect.poll(async () => (await state()).held.length).toBe(0);
    await expect(page).toHaveURL(path);
    await expect(page.locator(".orbit-clear")).toHaveCount(0);

    // A cancelled pinch leaves neither stale capture nor a pending tap.
    await touch("touchStart", left(), right());
    await touch("touchMove", left(35), right(35));
    await touch("touchCancel");
    await expect.poll(async () => (await state()).held.length).toBe(0);
    // Losing capture unexpectedly also invalidates the other contact. It must
    // not move the drawing or select somebody when the gesture ends.
    await touch("touchStart", left(), right());
    await touch("touchMove", left(34), right(34));
    await expect.poll(async () => (await state()).held.length).toBe(2);
    const id = (await state()).held[0]!;
    await surface.evaluate((canvas, pointer) => canvas.releasePointerCapture(pointer), id);
    await touch("touchMove", left(35), right(35));
    await expect.poll(async () => (await state()).held.length).toBe(1);
    const lost = await settled();
    await touch("touchMove", left(60), right(60));
    await touch("touchEnd");
    expect(await settled()).toEqual(lost);

    const cancelled = await settled();
    await touch("touchStart", left());
    await touch("touchMove", left(60));
    await touch("touchEnd");
    await expect.poll(async () => (await state()).arcs).not.toEqual(cancelled);
    await expect(page).toHaveURL(path);
    await expect(page.locator(".orbit-clear")).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

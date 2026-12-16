import { expect, it, vi } from "vitest";
import { canvasPoint, listenToDrawing, pinchPair, wheelPixels } from "../components/contacts";

it("normalizes wheel units without changing direction", () => {
  expect([0, 1, 2].map((deltaMode) => wheelPixels({ deltaMode, deltaY: -2 }))).toEqual([-2, -32, -800]);
});

it("undoes CSS scaling and skips a canvas with zero area", () => {
  const rect = { left: 20, top: 50, width: 200, height: 300 };
  const surface = { clientWidth: 100, clientHeight: 100, getBoundingClientRect: () => rect } as HTMLCanvasElement;
  const event = { clientX: 70, clientY: 200 };
  expect(canvasPoint(surface, event)).toEqual({ x: 25, y: 50 });
  rect.width = 0;
  expect(canvasPoint(surface, event)).toBeNull();
});

it("uses the first two contacts and keeps the true distance when they meet", () => {
  const pair = new Map([[2, { x: 1, y: 2 }], [6, { x: 4, y: 6 }], [1, { x: 30, y: 0 }]]);
  expect(pinchPair(pair)).toEqual({ middle: { x: 2.5, y: 4 }, distance: 5 });
  pair.set(6, { x: 1, y: 2 });
  expect(pinchPair(pair).distance).toBe(0);
});

it("removes every input listener on disposal without disturbing another drawing", () => {
  const art = new EventTarget() as HTMLElement;
  const surface = new EventTarget() as HTMLCanvasElement;
  const input = () => ({
    wheel: vi.fn((event: WheelEvent) => event.preventDefault()),
    down: vi.fn(), move: vi.fn(), release: vi.fn(), leave: vi.fn(), key: vi.fn(),
  });
  const old = input();
  const live = input();
  const stopOld = listenToDrawing(art, surface, old);
  const stopLive = listenToDrawing(art, surface, live);
  stopOld();
  try {
    for (const type of ["pointerdown", "pointermove", "pointerup", "pointercancel", "lostpointercapture", "pointerleave"]) {
      art.dispatchEvent(new Event(type));
    }
    surface.dispatchEvent(new Event("keydown"));
    expect(art.dispatchEvent(new Event("wheel", { cancelable: true }))).toBe(false);
    for (const listener of Object.values(old)) expect(listener).not.toHaveBeenCalled();
    expect(live.release).toHaveBeenCalledTimes(3);
    for (const listener of [live.wheel, live.down, live.move, live.leave, live.key]) expect(listener).toHaveBeenCalledOnce();
  } finally {
    stopLive();
  }
  expect(art.dispatchEvent(new Event("wheel", { cancelable: true }))).toBe(true);
});

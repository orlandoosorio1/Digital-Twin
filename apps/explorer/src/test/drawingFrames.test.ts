import { afterEach, expect, it, vi } from "vitest";
import { drawingFrames, type FrameResult } from "../components/canvas/drawingFrames";

afterEach(() => {
  vi.unstubAllGlobals();
});

function clock() {
  const queued = new Map<number, FrameRequestCallback>();
  let next = 0;
  vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) => {
    queued.set(next, fn);
    return next++;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => queued.delete(id));
  const media = { matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() };
  vi.stubGlobal("window", { matchMedia: () => media });
  const observe = vi.fn();
  const disconnect = vi.fn();
  const observers: IntersectionObserverCallback[] = [];
  vi.stubGlobal("IntersectionObserver", class {
    observe = observe;
    disconnect = disconnect;
    constructor(listener: IntersectionObserverCallback) {
      observers.push(listener);
    }
  });
  return {
    queued, media, observe, disconnect,
    visible(...states: boolean[]) {
      const entries = states.map((isIntersecting) => ({ isIntersecting }) as IntersectionObserverEntry);
      observers[0]!(entries, {} as IntersectionObserver);
    },
    tick(now: number) {
      expect(queued.size).toBe(1);
      const [id, fn] = queued.entries().next().value!;
      queued.delete(id);
      fn(now);
    },
  };
}

it("coalesces wakeups, skips without advancing and resets the clock at rest", () => {
  const { queued, tick } = clock();
  const paint = vi.fn<(time: number, last: number) => FrameResult>()
    .mockReturnValueOnce(true)
    .mockReturnValueOnce("skip")
    .mockReturnValueOnce(false);
  const loop = drawingFrames({} as Element, paint, vi.fn());
  loop.wake();
  loop.wake();
  tick(10);
  loop.wake();
  tick(26);
  tick(43);
  expect(queued.size).toBe(0);
  loop.wake();
  loop.drawNow(80);
  expect(paint.mock.calls).toEqual([[10, 0], [26, 10], [43, 10], [80, 0]]);
  expect(queued.size).toBe(0);
  loop.dispose();
});

it("suspends offscreen, resumes at zero elapsed time and ignores late callbacks after disposal", () => {
  const { queued, tick, visible, observe, disconnect, media } = clock();
  const surface = {} as Element;
  const paint = vi.fn(() => true);
  const motion = vi.fn();
  const loop = drawingFrames(surface, paint, motion);
  expect(observe).toHaveBeenCalledWith(surface);
  expect(loop.reduced).toBe(false);
  const change = media.addEventListener.mock.calls[0]![1];
  loop.wake();
  tick(10);
  visible(true, false);
  loop.wake();
  expect(queued.size).toBe(0);
  media.matches = true;
  change();
  expect(motion).toHaveBeenCalledWith(true);
  expect(queued.size).toBe(0);
  visible(false, true);
  tick(5000);
  expect(paint).toHaveBeenLastCalledWith(5000, 0);
  const lateFrame = queued.values().next().value!;
  loop.dispose();
  expect(disconnect).toHaveBeenCalledOnce();
  expect(media.removeEventListener).toHaveBeenCalledWith("change", change);
  lateFrame(5100);
  visible(true);
  change();
  loop.wake();
  loop.drawNow(5200);
  expect(queued.size).toBe(0);
  expect(motion).toHaveBeenCalledOnce();
  expect(paint).toHaveBeenCalledTimes(2);
});

it("keeps requests independent between scenes, including without optional observers", () => {
  const { queued, tick } = clock();
  vi.stubGlobal("window", {});
  vi.stubGlobal("IntersectionObserver", undefined);
  const first = drawingFrames({} as Element, vi.fn(), vi.fn());
  const paint = vi.fn();
  const second = drawingFrames({} as Element, paint, vi.fn());
  first.wake();
  second.wake();
  expect(queued.size).toBe(2);
  first.dispose();
  tick(100);
  expect(paint).toHaveBeenCalledWith(100, 0);
  second.dispose();
});

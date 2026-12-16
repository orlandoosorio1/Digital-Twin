import { afterEach, expect, it, vi } from "vitest";
import { createFaceTiles, tileResolution } from "../components/canvas/faceTiles";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("rounds up to a reusable bitmap size without exceeding the cap", () => {
  expect([0, 1, 32, 32.1, 64, 65, 129, 256, 257, 800].map(tileResolution)).toEqual([
    32, 32, 32, 64, 64, 128, 256, 256, 256, 256,
  ]);
});

it("shares in-flight faces across a remount and only wakes the live drawing", async () => {
  const request = vi.fn(async () => new Response('<svg viewBox="0 0 280 280"></svg>'));
  vi.stubGlobal("fetch", request);
  const loaded: Array<() => void> = [];
  vi.stubGlobal("Image", class {
    onload = () => {};
    set src(_source: string) {
      loaded.push(this.onload);
    }
  });

  const old = vi.fn();
  const first = createFaceTiles(old);
  first.tileFor("outer-test", "#fff", 64);
  first.tileFor("centre-test", "#fff", 64);
  first.requestFaces();
  first.dispose();
  const active = vi.fn();
  const next = createFaceTiles(active);
  try {
    next.tileFor("centre-test", "#fff", 64);
    next.requestFaces();
    expect(request).toHaveBeenCalledTimes(2);
    expect(request).toHaveBeenNthCalledWith(1, expect.stringMatching(/centre-test\.svg$/));
    await vi.waitFor(() => expect(loaded).toHaveLength(2));
    loaded[0]!();
    expect(active).toHaveBeenCalledOnce();
    next.dispose();
    loaded[1]!();
    expect(old).not.toHaveBeenCalled();
    expect(active).toHaveBeenCalledOnce();
  } finally {
    next.dispose();
  }
});

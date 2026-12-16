import { describe, expect, it } from "vitest";
import {
  ARRIVAL,
  arrivalSeconds,
  arrivalShown,
  GLOBES,
  latitude,
  layOutGlobe,
  shelfUnits,
  shelve,
  turnGlobe,
} from "../geometry/departmentGlobe";

describe("department globes", () => {
  const counts = [1, 3, 0, 12, 30, 60, 40, 0];
  const globe = layOutGlobe(counts);
  const total = counts.reduce((sum, count) => sum + count, 0);

  it("draws one dot per person, on the unit sphere, from the north pole down", () => {
    expect(globe.dots).toHaveLength(total);
    for (const dot of globe.dots) expect(Math.hypot(dot.x, dot.y, dot.z)).toBeCloseTo(1, 3);
    for (let index = 1; index < globe.dots.length; index++) {
      expect(globe.dots[index]!.y).toBeLessThan(globe.dots[index - 1]!.y);
    }
  });

  it("sizes each globe by its headcount, so the dots on every globe lie equally far apart", () => {
    expect(globe.radius).toBeCloseTo(Math.sqrt(total), 6);
    const small = layOutGlobe([2, 7]);
    // Equal areas per dot: radius² over headcount is the same on both.
    expect(small.radius ** 2 / 9).toBeCloseTo(globe.radius ** 2 / total, 6);
  });

  it("marks a line between each level and the next, skipping levels with no one", () => {
    expect(globe.seams).toHaveLength(counts.filter((count) => count > 0).length - 1);
    // Each line lies between the last dot of one level and the first of the next.
    let before = 0;
    counts
      .filter((count) => count > 0)
      .slice(0, -1)
      .forEach((count, index) => {
        before += count;
        expect(globe.seams[index]).toBeLessThan(globe.dots[before - 1]!.y);
        expect(globe.seams[index]).toBeGreaterThan(globe.dots[before]!.y);
      });
  });

  it("tips the north pole toward the viewer, and shows the near half of a line of latitude", () => {
    const pole = turnGlobe([{ x: 0, y: 1, z: 0 }], 0.4, GLOBES.tilt)[0]!;
    expect(pole.y).toBeLessThan(0);
    expect(pole.depth).toBeCloseTo(Math.sin(GLOBES.tilt), 6);
    const equator = latitude(0, GLOBES.tilt);
    expect(equator.near!.from).toBeCloseTo(0, 6);
    expect(equator.near!.to).toBeCloseTo(Math.PI, 6);
    expect(equator.across).toBeCloseTo(1, 6);
    expect(equator.down).toBeCloseTo(Math.sin(GLOBES.tilt), 6);
    // A line near the north pole, which leans toward the viewer, is wholly in front; one near the south wholly behind.
    expect(latitude(0.99, GLOBES.tilt).near).toEqual({ from: 0, to: 2 * Math.PI });
    expect(latitude(-0.99, GLOBES.tilt).near).toBeNull();
  });

  it("reuses the output and preserves every coordinate as the shelves turn and tip", () => {
    const output = turnGlobe(globe.dots, 0, 0).reverse();
    const first = output[0];
    for (const yaw of [0, 0.4, -Math.PI / 2, 3.6]) {
      for (const pitch of [GLOBES.tilt, 0.64, GLOBES.tipped]) {
        expect(turnGlobe(globe.dots, yaw, pitch, output)).toBe(output);
        expect(output[0]).toBe(first);
        for (const [i, point] of output.entries()) {
          const index = globe.dots.length - 1 - i;
          const dot = globe.dots[index]!;
          const z = -dot.x * Math.sin(yaw) + dot.z * Math.cos(yaw);
          expect(point).toEqual({
            index,
            x: dot.x * Math.cos(yaw) + dot.z * Math.sin(yaw),
            y: z * Math.sin(pitch) - dot.y * Math.cos(pitch),
            depth: dot.y * Math.sin(pitch) + z * Math.cos(pitch),
          });
        }
      }
    }
  });

  it("shelves client practices before internal departments, each largest first, ties in their own order", () => {
    const departments = [
      { id: "A", kind: "internal", size: 15 },
      { id: "B", kind: "practice", size: 245 },
      { id: "C", kind: "internal", size: 60 },
      { id: "D", kind: "practice", size: 70 },
      { id: "E", kind: "practice", size: 155 },
      { id: "F", kind: "internal", size: 60 },
    ] as const;
    const shelves = shelve(departments, (d) => d.size);
    expect(shelves.map((shelf) => shelf.label)).toEqual(["Client practices", "Internal departments"]);
    expect(shelves.map((shelf) => shelf.departments.map((d) => d.id))).toEqual([
      ["B", "E", "D"],
      ["C", "F", "A"],
    ]);
    // A shelf's length: each globe across and a gap between each pair.
    expect(shelfUnits([2, 3])).toBe(2 * 2 + 2 * 3 + GLOBES.gap);
    expect(shelfUnits([])).toBe(0);
  });

  it("knits each globe from its pole down, one globe a beat after the one before", () => {
    expect(arrivalShown(0, 0, 100, 0)).toBe(0);
    expect(arrivalShown(0, 0, 100, ARRIVAL.dot)).toBeCloseTo(1, 6);
    expect(arrivalShown(0, 99, 100, ARRIVAL.knit / 2)).toBe(0);
    expect(arrivalShown(1, 0, 100, ARRIVAL.stagger)).toBe(0);
    expect(arrivalShown(1, 0, 100, ARRIVAL.stagger + ARRIVAL.dot)).toBeCloseTo(1, 6);
    const end = arrivalSeconds(13);
    for (let globeIndex = 0; globeIndex < 13; globeIndex++) expect(arrivalShown(globeIndex, 99, 100, end)).toBeCloseTo(1, 6);
  });
});

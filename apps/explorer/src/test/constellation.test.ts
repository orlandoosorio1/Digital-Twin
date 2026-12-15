import { describe, expect, it } from "vitest";
import {
  DOT_RADIUS,
  discBox,
  discRadius,
  dotsPath,
  bloomOffset,
  GROW,
  growDelay,
  growSeconds,
  wedges,
} from "../components/constellation";

const turn = ({ x, y }: { x: number; y: number }) => (Math.atan2(x, -y) + 2 * Math.PI) % (2 * Math.PI);

describe("engagement constellations", () => {
  const mix = [
    ["TECH", 95],
    ["FINADV", 55],
    ["OPS", 30],
    ["CHANGE", 27],
    ["DATA", 23],
  ] as const;
  const drawn = wedges(mix);
  const dots = drawn.flatMap((wedge) => wedge.dots);

  it("gives each practice one wedge holding exactly its people, in the order given", () => {
    expect(drawn.map((wedge) => [wedge.departmentId, wedge.dots.length])).toEqual(mix);
    expect(
      wedges([
        ["LEGAL", 24],
        ["TECH", 0],
      ]).map((wedge) => wedge.departmentId),
    ).toEqual(["LEGAL"]);
  });

  it("shares the disc out clockwise from twelve o'clock, one practice after another", () => {
    for (let index = 1; index < drawn.length; index++) {
      const before = Math.max(...drawn[index - 1]!.dots.map(turn));
      const after = Math.min(...drawn[index]!.dots.map(turn));
      expect(before).toBeLessThanOrEqual(after + 0.02);
    }
  });

  it("packs the team into its disc without any two dots touching", () => {
    const radius = discRadius(dots.length);
    for (const dot of dots) expect(Math.hypot(dot.x, dot.y)).toBeLessThanOrEqual(radius + 0.1);
    expect(discBox(dots.length)).toBeGreaterThan(2 * (radius + DOT_RADIUS));
    let closest = Infinity;
    for (let a = 0; a < dots.length; a++) {
      for (let b = a + 1; b < dots.length; b++) {
        closest = Math.min(closest, Math.hypot(dots[a]!.x - dots[b]!.x, dots[a]!.y - dots[b]!.y));
      }
    }
    expect(closest).toBeGreaterThan(2 * DOT_RADIUS + 1.2);
  });

  it("draws one circle in the path for each person", () => {
    const path = dotsPath(drawn[0]!.dots, 100, 100);
    expect(path.match(/M/g)).toHaveLength(95);
    expect(path.match(/a/g)).toHaveLength(190);
  });

  it("numbers every dot by its place in the spiral, nearer the centre first", () => {
    expect(dots.map((dot) => dot.order).sort((a, b) => a - b)).toEqual(dots.map((_, index) => index));
    const byOrder = [...dots].sort((a, b) => a.order - b.order);
    for (let index = 1; index < byOrder.length; index++) {
      const inner = Math.hypot(byOrder[index - 1]!.x, byOrder[index - 1]!.y);
      expect(Math.hypot(byOrder[index]!.x, byOrder[index]!.y)).toBeGreaterThanOrEqual(inner - 0.1);
    }
  });
});

describe("engagement constellations' arrival", () => {
  const largest = 230;

  it("grows each team from its centre out", () => {
    const team = wedges([["TECH", 120]]).flatMap((wedge) => wedge.dots);
    const delays = [...team].sort((a, b) => a.order - b.order).map((dot) => growDelay(dot.order, 0, largest));
    for (let index = 1; index < delays.length; index++) expect(delays[index]).toBeGreaterThanOrEqual(delays[index - 1]!);
    expect(delays[0]).toBe(0);
  });

  it("starts the teams in turn, a beat apart", () => {
    for (let team = 1; team < 7; team++) {
      expect(growDelay(0, team, largest) - growDelay(0, team - 1, largest)).toBeCloseTo(GROW.stagger, 3);
    }
  });

  it("moves every disc's edge outward at the same pace, so a smaller team is whole sooner", () => {
    expect(growDelay(largest - 1, 0, largest)).toBeCloseTo(GROW.spread, 3);
    expect(growDelay(39, 0, largest)).toBeLessThan(growDelay(largest - 1, 0, largest));
  });

  it("has every dot of every team whole by the end, in about two seconds", () => {
    const end = growSeconds(7);
    for (let team = 0; team < 7; team++) expect(growDelay(largest - 1, team, largest) + GROW.dot).toBeLessThanOrEqual(end + 1e-9);
    expect(end).toBeGreaterThan(1.5);
    expect(end).toBeLessThan(2.2);
  });

  it("sets each dot out near its disc's centre, so the spiral unfurls", () => {
    for (const [x, y] of [[40, 0], [0, -25], [-12, 30]] as const) {
      const { dx, dy } = bloomOffset(x, y);
      expect(Math.hypot(x + dx, y + dy)).toBeCloseTo(GROW.from * Math.hypot(x, y), 2);
    }
    expect(bloomOffset(0, 0)).toEqual({ dx: 0, dy: 0 });
  });
});

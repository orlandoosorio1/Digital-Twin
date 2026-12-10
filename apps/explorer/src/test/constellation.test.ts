import { describe, expect, it } from "vitest";
import { DOT_RADIUS, discBox, discRadius, dotsPath, wedges } from "../components/constellation";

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
});

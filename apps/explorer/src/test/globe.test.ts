import { describe, expect, it } from "vitest";
import { dotOpacity, dotRadius, GLOBE, placeOnGlobe, projectGlobe, type DrawnPoint } from "../components/globe";
import { company } from "../data/snapshot";

const groups = company.departments.map((department) =>
  (company.employeesByDepartment.get(department.departmentId) ?? []).filter(company.isEmployed),
);
const points = placeOnGlobe(groups);

describe("employee globe", () => {
  it("places every current employee exactly once, on the sphere", () => {
    expect(points.map((point) => point.employeeId).sort()).toEqual(
      company.employed.map((employee) => employee.employeeId).sort(),
    );
    for (const point of points) expect(Math.hypot(point.x, point.y, point.z)).toBeCloseTo(1, 9);
  });

  it("gives each department one band from the top down, as tall as its share of everyone", () => {
    let top = 1;
    groups.forEach((members, group) => {
      const heights = points.filter((point) => point.group === group).map((point) => point.y);
      const bottom = top - (2 * members.length) / points.length;
      expect(heights).toHaveLength(members.length);
      for (const y of heights) {
        expect(y).toBeLessThan(top);
        expect(y).toBeGreaterThan(bottom);
      }
      top = bottom;
    });
    expect(top).toBeCloseTo(-1, 9);
  });

  it("draws the globe inside its box at any turn, back to front, with nearer dots larger and stronger", () => {
    const reused: DrawnPoint[] = [];
    for (const yaw of [0, 1, 2.5, 4]) {
      const drawn = projectGlobe(points, yaw, GLOBE.tilt, reused);
      expect(drawn).toBe(reused);
      expect(drawn).toHaveLength(points.length);
      for (let k = 1; k < drawn.length; k++) expect(drawn[k]!.depth).toBeGreaterThanOrEqual(drawn[k - 1]!.depth);
      for (const dot of drawn) {
        const r = dotRadius(dot.depth);
        expect(dot.x - r).toBeGreaterThan(0);
        expect(dot.x + r).toBeLessThan(GLOBE.width);
        expect(dot.y - r).toBeGreaterThan(0);
        expect(dot.y + r).toBeLessThan(GLOBE.height);
      }
      const back = drawn[0]!.depth;
      const front = drawn.at(-1)!.depth;
      expect(dotRadius(front)).toBeGreaterThan(dotRadius(back));
      expect(dotOpacity(front)).toBeGreaterThan(dotOpacity(back));
    }
  });
});

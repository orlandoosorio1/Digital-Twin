import { describe, expect, it } from "vitest";
import {
  closestZoom,
  fitOrbit,
  keepInView,
  layOutOrbit,
  linkCurve,
  ORBIT,
  ORBIT_EXTENT,
  peopleFinder,
  toDrawing,
  toScreen,
  zoomAbout,
  zoomStops,
  type OrbitNode,
} from "../components/orbit";
import type { Employee } from "../data/model";
import { company } from "../data/snapshot";

const layout = layOutOrbit(
  company.employed,
  company.departments.map((department) => department.departmentId),
);

/** The angles a person's whole team spans, themselves included. */
function span(node: OrbitNode): [number, number] {
  let low = node.angle;
  let high = node.angle;
  for (const child of node.children) {
    const [a, b] = span(child);
    low = Math.min(low, a);
    high = Math.max(high, b);
  }
  return [low, high];
}

describe("reporting orbit", () => {
  it("places every current employee once, the managing partner at the centre and each report one ring out", () => {
    expect(layout.nodes.map((node) => node.person.employeeId).sort()).toEqual(
      company.employed.map((person) => person.employeeId).sort(),
    );
    expect(layout.root.person.managerId).toBeNull();
    expect(Math.hypot(layout.root.x, layout.root.y)).toBe(0);
    for (const node of layout.nodes) {
      expect(Math.hypot(node.x, node.y)).toBeCloseTo(layout.rings[node.depth]!, 6);
      if (node.parent) {
        expect(node.parent.person.employeeId).toBe(node.person.managerId);
        expect(node.depth).toBe(node.parent.depth + 1);
      }
    }
    expect(layout.rings.at(-1)).toBe(ORBIT.radius);
  });

  it("keeps each team within its manager's slice, in order, so no reporting lines cross", () => {
    for (const node of layout.nodes) {
      const spans = node.children.map(span);
      for (let i = 1; i < spans.length; i++) expect(spans[i]![0]).toBeGreaterThan(spans[i - 1]![1]);
      if (spans.length) {
        expect(node.angle).toBeGreaterThanOrEqual(spans[0]![0]);
        expect(node.angle).toBeLessThanOrEqual(spans.at(-1)![1]);
      }
    }
    const [low, high] = span(layout.root);
    expect(low).toBeGreaterThan(0);
    expect(high).toBeLessThan(2 * Math.PI);
  });

  it("keeps every dot clear of its neighbours on its ring", () => {
    for (let depth = 1; depth < layout.rings.length; depth++) {
      const ring = layout.nodes.filter((node) => node.depth === depth).sort((a, b) => a.angle - b.angle);
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i]!;
        const b = ring[(i + 1) % ring.length]!;
        if (a === b) continue;
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.size + b.size);
      }
    }
  });

  it("joins each manager to each report by a curve that starts and ends on them", () => {
    for (const node of layout.nodes) {
      if (!node.parent) continue;
      const [x0, y0, , , , , x3, y3] = linkCurve(node.parent, node);
      expect([x0, y0, x3, y3]).toEqual([node.parent.x, node.parent.y, node.x, node.y]);
    }
  });

  it("zooms about the spot under the cursor and keeps the view on the drawing", () => {
    const fit = fitOrbit(1000, 700);
    expect(2 * ORBIT_EXTENT * fit.scale).toBeCloseTo(700);
    const camera = { x: 30, y: -40, zoom: 3 };
    const spot = { x: 640, y: 210 };
    const held = toDrawing(spot.x, spot.y, camera, fit);
    const closer = zoomAbout(camera, fit, spot.x, spot.y, 7.5);
    const again = toScreen(held.x, held.y, closer, fit);
    expect(again.x).toBeCloseTo(spot.x, 9);
    expect(again.y).toBeCloseTo(spot.y, 9);
    // Whole, the view is centred; closer in, its middle stays within the drawing's reach.
    expect(keepInView({ x: 50, y: 80, zoom: 1 })).toEqual({ x: 0, y: 0, zoom: 1 });
    const far = keepInView({ x: 900, y: -900, zoom: 4 });
    expect(Math.hypot(far.x, far.y)).toBeCloseTo(ORBIT_EXTENT * (1 - 1 / 4), 9);
  });

  it("comes close enough that neighbours at the rim stand well apart, in evenly spaced stops", () => {
    for (const [width, height] of [
      [1040, 740],
      [358, 358],
    ] as const) {
      const fit = fitOrbit(width, height);
      const closest = closestZoom(layout.spacing, fit);
      expect(layout.spacing * fit.scale * closest).toBeGreaterThanOrEqual(24);
      const stops = zoomStops(closest);
      expect(stops[0]).toBe(1);
      expect(stops.at(-1)).toBeCloseTo(closest, 9);
      for (let i = 1; i < stops.length; i++) expect(stops[i]! / stops[i - 1]!).toBeCloseTo(closest ** 0.25, 9);
    }
  });
});

describe("finding people in the orbit", () => {
  const someone = (displayName: string, jobTitle: string) => ({ displayName, jobTitle }) as Employee;
  const people = [
    someone("Joanne Smith", "Data Engineer"),
    someone("José García", "Senior Analyst"),
    someone("Anna Bell", "Data Analyst"),
    someone("Annette Ruiz", "Engagement Manager"),
    someone("Marco Ann", "Data Engineer"),
  ];
  const find = peopleFinder(people);
  const names = (query: string) => find(query).map((person) => person.displayName);

  it("finds nobody for an empty search", () => {
    expect(names("")).toEqual([]);
    expect(names("   ")).toEqual([]);
  });

  it("puts names that start with the search first, each group in name order", () => {
    expect(names("ann")).toEqual(["Anna Bell", "Annette Ruiz", "Joanne Smith", "Marco Ann"]);
  });

  it("ignores case and accents, both ways", () => {
    expect(names("JOSE GARCIA")).toEqual(["José García"]);
    expect(names("garcía")).toEqual(["José García"]);
  });

  it("matches every word, in names or titles", () => {
    expect(names("data engineer")).toEqual(["Joanne Smith", "Marco Ann"]);
    expect(names("ann analyst")).toEqual(["Anna Bell"]);
  });

  it("lists at most eight", () => {
    const many = peopleFinder(company.employed);
    expect(many("a")).toHaveLength(8);
    expect(peopleFinder(people, 2)("ann")).toEqual(find("ann").slice(0, 2));
  });
});

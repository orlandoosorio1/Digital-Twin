import { describe, expect, it } from "vitest";
import {
  arrivalPoint,
  arrivalPose,
  closestZoom,
  DIM_SECONDS,
  fades,
  fitOrbit,
  keepInView,
  layOutOrbit,
  linkCurve,
  ORBIT,
  ORBIT_EXTENT,
  peopleFinder,
  splitCurve,
  toDrawing,
  toScreen,
  TRACE,
  traceCut,
  traceLine,
  traceShare,
  traceTime,
  zoomAbout,
  zoomStops,
  type Curve,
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

describe("the orbit's arrival", () => {
  const levels = layout.rings.length - 1;
  const steps = Array.from({ length: 51 }, (_, i) => i / 50);

  it("ends on the flat drawing exactly, at its own size", () => {
    const pose = arrivalPose(1, levels);
    for (const node of layout.nodes) {
      const at = arrivalPoint(node.x, node.y, node.depth, pose);
      expect([at.x, at.y, at.scale]).toEqual([node.x, node.y, 1]);
    }
    // Just short of the end, it is already all but there, so handing over to the resting orbit shows no jump.
    const almost = arrivalPose(0.995, levels);
    for (const node of layout.nodes) {
      const at = arrivalPoint(node.x, node.y, node.depth, almost);
      expect(Math.hypot(at.x - node.x, at.y - node.y)).toBeLessThan(0.05);
    }
  });

  it("opens as a cone: the managing partner on top and each deeper level lower", () => {
    const pose = arrivalPose(0, levels);
    const ys = layout.rings.map((_, depth) => {
      const level = layout.nodes.filter((node) => node.depth === depth);
      return level.reduce((sum, node) => sum + arrivalPoint(node.x, node.y, node.depth, pose).y, 0) / level.length;
    });
    for (let depth = 1; depth < ys.length; depth++) expect(ys[depth]!).toBeGreaterThan(ys[depth - 1]! + 20);
    const top = arrivalPoint(layout.root.x, layout.root.y, 0, pose).y;
    for (const node of layout.nodes) {
      if (node !== layout.root) expect(arrivalPoint(node.x, node.y, node.depth, pose).y).toBeGreaterThan(top);
    }
  });

  it("swings up and settles without overshooting", () => {
    const poses = steps.map((t) => arrivalPose(t, levels));
    for (let i = 1; i < poses.length; i++) {
      expect(poses[i]!.sinPitch).toBeGreaterThanOrEqual(poses[i - 1]!.sinPitch);
      expect(poses[i]!.sinYaw).toBeLessThanOrEqual(poses[i - 1]!.sinYaw);
      expect(poses[i]!.sinYaw).toBeGreaterThanOrEqual(0);
      expect(poses[i]!.lift).toBeLessThanOrEqual(poses[i - 1]!.lift);
    }
  });

  it("keeps every dot and ring inside the drawing's frame throughout", () => {
    for (const t of steps) {
      const pose = arrivalPose(t, levels);
      for (const node of layout.nodes) {
        const at = arrivalPoint(node.x, node.y, node.depth, pose);
        const r = node.size * 1.13 * at.scale;
        expect(Math.abs(at.x) + r).toBeLessThanOrEqual(ORBIT_EXTENT);
        expect(Math.abs(at.y) + r).toBeLessThanOrEqual(ORBIT_EXTENT);
      }
      for (let depth = 1; depth <= levels; depth++) {
        for (let a = 0; a < 2 * Math.PI; a += Math.PI / 24) {
          const radius = layout.rings[depth]!;
          const at = arrivalPoint(radius * Math.cos(a), radius * Math.sin(a), depth, pose);
          expect(Math.max(Math.abs(at.x), Math.abs(at.y))).toBeLessThanOrEqual(ORBIT_EXTENT);
        }
      }
    }
  });
});

/** A curve's length, measured finely. */
function lengthOf(curve: Curve) {
  const [x0, y0, x1, y1, x2, y2, x3, y3] = curve;
  let length = 0;
  let x = x0;
  let y = y0;
  for (let i = 1; i <= 2000; i++) {
    const u = i / 2000;
    const v = 1 - u;
    const nx = v * v * v * x0 + 3 * v * v * u * x1 + 3 * v * u * u * x2 + u * u * u * x3;
    const ny = v * v * v * y0 + 3 * v * v * u * y1 + 3 * v * u * u * y2 + u * u * u * y3;
    length += Math.hypot(nx - x, ny - y);
    x = nx;
    y = ny;
  }
  return length;
}

describe("drawing a chosen person's line", () => {
  const deepest = layout.nodes.reduce((a, b) => (b.depth > a.depth ? b : a));
  const trace = traceLine(deepest);

  it("runs from the managing partner out to the person, one curve per manager", () => {
    expect(trace.nodes[0]).toBe(layout.root);
    expect(trace.nodes.at(-1)).toBe(deepest);
    expect(trace.curves).toHaveLength(deepest.depth);
    trace.nodes.forEach((node, i) => i && expect(node.parent).toBe(trace.nodes[i - 1]));
    expect(trace.reached[0]).toBe(0);
    expect(trace.total).toBeCloseTo(
      trace.curves.reduce((sum, curve) => sum + lengthOf(curve), 0),
      0,
    );
  });

  it("splits a curve into a first part that starts where it does and ends on it", () => {
    const curve = trace.curves[1]!;
    expect(splitCurve(curve, 1)).toEqual(curve.map((n) => expect.closeTo(n, 9)));
    const [x0, y0, x1, y1, x2, y2, x3, y3] = curve;
    for (const u of [0.25, 0.5, 0.9]) {
      const part = splitCurve(curve, u);
      const v = 1 - u;
      expect(part.slice(0, 2)).toEqual([x0, y0]);
      expect(part[6]).toBeCloseTo(v * v * v * x0 + 3 * v * v * u * x1 + 3 * v * u * u * x2 + u * u * u * x3, 9);
      expect(part[7]).toBeCloseTo(v * v * v * y0 + 3 * v * v * u * y1 + 3 * v * u * u * y2 + u * u * u * y3, 9);
      expect(lengthOf(part)).toBeLessThan(lengthOf(curve));
    }
  });

  it("draws at an even pace along the line, edge by edge", () => {
    for (const share of [0.1, 0.35, 0.5, 0.8]) {
      const distance = share * trace.total;
      const { whole, part } = traceCut(trace, distance);
      const drawn = trace.curves.slice(0, whole).reduce((sum, curve) => sum + lengthOf(curve), 0);
      expect(drawn + (part ? lengthOf(part) : 0)).toBeCloseTo(distance, 0);
    }
    expect(traceCut(trace, 0)).toEqual({ whole: 0, part: null });
    expect(traceCut(trace, trace.total)).toEqual({ whole: trace.curves.length, part: null });
  });

  it("sets off briskly, slows into the person and lands on time", () => {
    const { seconds } = trace;
    expect(traceShare(0, seconds)).toBe(0);
    expect(traceShare(seconds, seconds)).toBe(1);
    expect(traceShare(seconds / 4, seconds)).toBeGreaterThan(0.25);
    let before = 0;
    for (let t = 0.02; t <= seconds; t += 0.02) {
      const share = traceShare(t, seconds);
      expect(share).toBeGreaterThanOrEqual(before);
      before = share;
      expect(traceTime(share, seconds)).toBeCloseTo(t, 6);
    }
  });

  it("takes about half a second to the outer ring, less for a shorter line and none for the centre", () => {
    expect(trace.seconds).toBeGreaterThan(0.4);
    expect(trace.seconds).toBeLessThan(0.7);
    const near = traceLine(layout.root.children[0]!);
    expect(near.seconds).toBeLessThan(trace.seconds);
    expect(near.seconds).toBeGreaterThanOrEqual(TRACE.seconds * TRACE.shortest);
    expect(traceLine(layout.root)).toMatchObject({ curves: [], total: 0, seconds: 0 });
  });
});

describe("dimming in the orbit", () => {
  it("eases each person to their target over the fade, and holds them there", () => {
    const strength = fades(3);
    strength.aim(0, 0);
    expect(strength.advance(DIM_SECONDS / 2)).toBe(true);
    expect(strength.shown[0]).toBeCloseTo(0.5, 5);
    expect(strength.shown[1]).toBe(1);
    expect(strength.advance(DIM_SECONDS)).toBe(false);
    expect(strength.shown[0]).toBe(0);
    expect(strength.advance(1)).toBe(false);
  });

  it("turns back from where a person is, rather than jumping to full first", () => {
    const strength = fades(1);
    strength.aim(0, 0);
    strength.advance(DIM_SECONDS * 0.75);
    const partway = strength.shown[0]!;
    strength.aim(0, 1);
    strength.advance(0.001);
    expect(strength.shown[0]).toBeCloseTo(partway, 3);
    strength.advance(DIM_SECONDS);
    expect(strength.shown[0]).toBe(1);
  });

  it("takes a person to their target at once when asked", () => {
    const strength = fades(1);
    strength.aim(0, 0, true);
    expect(strength.shown[0]).toBe(0);
    expect(strength.advance(0.016)).toBe(false);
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

import { describe, expect, it } from "vitest";
import {
  bandPitches,
  DETAIL,
  detailShown,
  dotOpacity,
  dotRadius,
  EXPLORE_MARGIN,
  fitGlobe,
  GLOBE,
  KNIT,
  knitShown,
  layCircle,
  PITCH_LIMIT,
  placeOnGlobe,
  pointerReach,
  projectGlobe,
  springStep,
  TIP_RATE,
  toGlobe,
  turnToward,
  viewDirection,
  ZOOM,
  type Camera,
  type DrawnPoint,
  type Vector,
} from "../geometry/globe";
import { company } from "../data/snapshot";
import { departmentColor } from "../data/departmentColors";
import { globeGroups, globePlacement } from "../components/globeInputs";

const groups = company.departments.map((department) =>
  (company.employeesByDepartment.get(department.departmentId) ?? []).filter(company.isEmployed),
);
const points = placeOnGlobe(groups);

/** Where the globe's point `w` is drawn with this camera. */
function drawAt(w: Vector, yaw: number, pitch: number, zoom: number) {
  const [dot] = projectGlobe([{ employeeId: "", group: 0, x: w[0], y: w[1], z: w[2] }], { yaw, pitch, zoom });
  return dot!;
}

describe("employee globe", () => {
  it("keeps all positions, bands and colours across independent views", () => {
    const { points: globePoints, pointFor } = globePlacement();
    expect(globePoints).toHaveLength(1000);
    expect(globePoints.map(({ employeeId }) => pointFor(employeeId))).toEqual(points);
    expect(globePoints).toEqual(points);
    expect(globeGroups.map((group) => group.members)).toEqual(groups);
    expect(globeGroups.map((group) => group.color)).toEqual(
      company.departments.map((department) => departmentColor(department.departmentId)),
    );
    const first = projectGlobe(globePoints, { yaw: 0, pitch: GLOBE.tilt, zoom: 1 });
    const second = projectGlobe(globePoints, { yaw: 0.5, pitch: -0.2, zoom: 2 });
    expect(first[0]).not.toBe(second[0]);
    expect(first).toEqual(projectGlobe(points, { yaw: 0, pitch: GLOBE.tilt, zoom: 1 }));
    expect(globePoints).toEqual(points);
  });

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
      const drawn = projectGlobe(points, { yaw, pitch: GLOBE.tilt, zoom: 1 }, reused);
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

  it("finds the person drawn at any spot on the front of the globe, at any turn and zoom", () => {
    for (const camera of [
      { yaw: 0, pitch: GLOBE.tilt, zoom: 1 },
      { yaw: 2.1, pitch: -0.7, zoom: 3 },
      { yaw: -4, pitch: 1.2, zoom: 11 },
    ]) {
      for (const dot of projectGlobe(points, camera)) {
        if (dot.depth < 0.05) continue;
        const found = toGlobe(viewDirection(dot.x, dot.y, camera.zoom), camera.yaw, camera.pitch);
        expect(found[0]).toBeCloseTo(dot.point.x, 9);
        expect(found[1]).toBeCloseTo(dot.point.y, 9);
        expect(found[2]).toBeCloseTo(dot.point.z, 9);
      }
    }
  });

  it("keeps the spot under the cursor in place while zooming toward it", () => {
    const cursors = [
      [280, 260],
      [180, 200],
      [390, 330],
      [300, 120],
      [150, 380],
    ];
    for (const [x, y] of cursors) {
      let camera: Camera = { yaw: 0.8, pitch: GLOBE.tilt, zoom: 1 };
      const held = toGlobe(viewDirection(x!, y!, camera.zoom), camera.yaw, camera.pitch);
      for (const zoom of [1.4, 2.7, 4.7, 8.3, 12]) {
        camera = { ...turnToward(held, viewDirection(x!, y!, zoom), camera.pitch), zoom };
        const drawn = drawAt(held, camera.yaw, camera.pitch, zoom);
        expect(drawn.x).toBeCloseTo(x!, 6);
        expect(drawn.y).toBeCloseTo(y!, 6);
        expect(drawn.depth).toBeGreaterThan(0);
      }
    }
  });

  it("carries the grabbed spot with the pointer while dragging, at any zoom", () => {
    for (const zoom of [1, 2.7, 8.3]) {
      let camera: Camera = { yaw: -1.3, pitch: GLOBE.tilt, zoom };
      const grabbed = toGlobe(viewDirection(250, 240, zoom), camera.yaw, camera.pitch);
      for (const [x, y] of [
        [270, 240],
        [320, 255],
        [330, 300],
        [260, 210],
      ]) {
        camera = { ...turnToward(grabbed, viewDirection(x!, y!, zoom), camera.pitch), zoom };
        const drawn = drawAt(grabbed, camera.yaw, camera.pitch, zoom);
        expect(drawn.x).toBeCloseTo(x!, 6);
        expect(drawn.y).toBeCloseTo(y!, 6);
      }
    }
  });

  it("fits the drawing whole in the page, and the globe to the screen when explored", () => {
    // In the page, the whole drawing fits and is centred.
    const page = fitGlobe(853, 792, false);
    expect(GLOBE.width * page.scale).toBeLessThanOrEqual(853 + 1e-9);
    expect(GLOBE.height * page.scale).toBeLessThanOrEqual(792 + 1e-9);
    expect(page.left * 2 + GLOBE.width * page.scale).toBeCloseTo(853);
    expect(page.top * 2 + GLOBE.height * page.scale).toBeCloseTo(792);
    // Explored, the globe meets the shorter sides at the margin, centred on the screen, upright or on its side.
    for (const [width, height] of [
      [390, 844],
      [844, 390],
    ] as const) {
      const fit = fitGlobe(width, height, true);
      const cx = fit.left + GLOBE.cx * fit.scale;
      const cy = fit.top + GLOBE.cy * fit.scale;
      const radius = GLOBE.radius * fit.scale;
      expect(cx).toBeCloseTo(width / 2);
      expect(cy).toBeCloseTo(height / 2);
      expect(Math.min(cx, cy) - radius).toBeCloseTo(EXPLORE_MARGIN);
    }
  });

  it("settles each zoom stop on one level of detail: dots, faces, names, then the card", () => {
    const levels = [DETAIL.face, DETAIL.name, DETAIL.card];
    ZOOM.stops.forEach((stop, index) => {
      // The first stop is the whole globe; each later one has every level up to its own fully shown, and none beyond.
      levels.forEach((level, k) => expect(detailShown(level, stop)).toBe(k < index ? 1 : 0));
    });
    expect(ZOOM.stops.at(-1)).toBe(ZOOM.max);
  });

  it("knits the globe together from the north pole down, whole at the end of its arrival", () => {
    const count = points.length;
    const times = Array.from({ length: 61 }, (_, k) => (k / 60) * KNIT.seconds);
    // Nothing shows before the arrival starts, and everyone shows, exactly, once it ends.
    for (let index = 0; index < count; index++) {
      expect(knitShown(index, count, 0)).toBe(0);
      expect(knitShown(index, count, KNIT.seconds)).toBe(1);
      expect(knitShown(index, count, KNIT.seconds + 5)).toBe(1);
    }
    for (const elapsed of times) {
      for (let index = 1; index < count; index++) {
        const shown = knitShown(index, count, elapsed);
        expect(shown).toBeGreaterThanOrEqual(0);
        expect(shown).toBeLessThanOrEqual(1);
        // A dot placed earlier, which lies farther north, has come at least as far as any placed after it.
        expect(points[index - 1]!.y).toBeGreaterThan(points[index]!.y);
        expect(knitShown(index - 1, count, elapsed)).toBeGreaterThanOrEqual(shown);
      }
    }
    // Each dot only ever grows in, and takes KNIT.dot to do so: never a pop.
    for (const index of [0, 1, Math.floor(count / 2), count - 1]) {
      let previous = 0;
      let first = Infinity;
      let whole = Infinity;
      for (let elapsed = 0; elapsed <= KNIT.seconds; elapsed += 0.005) {
        const shown = knitShown(index, count, elapsed);
        expect(shown).toBeGreaterThanOrEqual(previous);
        if (shown > 0 && first === Infinity) first = elapsed;
        if (shown === 1 && whole === Infinity) whole = elapsed;
        previous = shown;
      }
      expect(whole - first).toBeGreaterThan(KNIT.dot - 0.011);
    }
    // Halfway through, the north is in and the south still to come; each department's band arrives in turn.
    expect(knitShown(0, count, KNIT.seconds / 2)).toBe(1);
    expect(knitShown(count - 1, count, KNIT.seconds / 2)).toBe(0);
  });

  it("puts a dot within the pointer's reach from every spot on the front of the resting globe", () => {
    const reach = pointerReach(points.length);
    // Front dots in square cells as wide as the reach, so each spot needs only its own cell and the eight around it.
    const cells = new Map<string, DrawnPoint[]>();
    const cell = (x: number, y: number) => Math.floor(x / reach) + "," + Math.floor(y / reach);
    for (const dot of projectGlobe(points, { yaw: 0, pitch: GLOBE.tilt, zoom: 1 })) {
      if (dot.depth > 0) cells.set(cell(dot.x, dot.y), [...(cells.get(cell(dot.x, dot.y)) ?? []), dot]);
    }
    let farthest = 0;
    for (let x = GLOBE.cx - GLOBE.radius; x <= GLOBE.cx + GLOBE.radius; x++) {
      for (let y = GLOBE.cy - GLOBE.radius; y <= GLOBE.cy + GLOBE.radius; y++) {
        if (Math.hypot(x - GLOBE.cx, y - GLOBE.cy) > 0.95 * GLOBE.radius) continue;
        let nearest = Infinity;
        for (const dx of [-reach, 0, reach]) {
          for (const dy of [-reach, 0, reach]) {
            for (const dot of cells.get(cell(x + dx, y + dy)) ?? []) {
              nearest = Math.min(nearest, Math.hypot(dot.x - x, dot.y - y));
            }
          }
        }
        farthest = Math.max(farthest, nearest);
      }
    }
    // A spot between the samples lies at most half a unit square's diagonal from one, so it is no farther from a dot.
    expect(farthest + Math.SQRT1_2).toBeLessThan(reach);
  });

  it("tips each department's band to face the viewer, northern bands one way and southern the other", () => {
    const counts = groups.map((members) => members.length);
    const pitches = bandPitches(counts);
    expect(pitches).toHaveLength(counts.length);
    for (const pitch of pitches) expect(Math.abs(pitch)).toBeLessThanOrEqual(PITCH_LIMIT);
    // From the north pole down: the first band tips the globe toward the viewer, the last away.
    expect(pitches[0]!).toBeGreaterThan(0);
    expect(pitches.at(-1)!).toBeLessThan(0);
    for (let i = 1; i < pitches.length; i++) expect(pitches[i]!).toBeLessThanOrEqual(pitches[i - 1]!);
    // Tipped by its pitch, the middle of each band (short of a pole) is drawn at the middle of the view, facing out.
    let before = 0;
    counts.forEach((count, group) => {
      const y = 1 - (2 * (before + count / 2)) / points.length;
      before += count;
      if (Math.abs(Math.asin(y)) >= PITCH_LIMIT) return;
      const dot = drawAt([0, y, Math.sqrt(1 - y * y)], 0, pitches[group]!, 1);
      expect(dot.x).toBeCloseTo(GLOBE.cx, 6);
      expect(dot.y).toBeCloseTo(GLOBE.cy, 6);
      expect(dot.depth).toBeCloseTo(1, 6);
    });
    // Equal bands lie evenly about the equator.
    const even = bandPitches([10, 10, 10]);
    expect(even[1]).toBeCloseTo(0, 9);
    expect(even[0]).toBeCloseTo(-even[2]!, 9);
  });

  it("tips the globe as a spring that settles in about 0.6 s, without overshooting, and bends to a new aim", () => {
    expect(TIP_RATE).toBeGreaterThan(0);
    let value = 0;
    let speed = 0;
    let elapsed = 0;
    let previous = value;
    while (elapsed < 0.6 - 1e-9) {
      ({ value, speed } = springStep(value, speed, 1, 1 / 60));
      elapsed += 1 / 60;
      expect(value).toBeGreaterThanOrEqual(previous);
      expect(value).toBeLessThanOrEqual(1);
      previous = value;
    }
    expect(value).toBeGreaterThan(0.95);
    // The step is exact: one long frame lands where many short ones do.
    const long = springStep(0, 0, 1, 0.6);
    expect(long.value).toBeCloseTo(value, 6);
    // A new aim keeps the motion going rather than restarting it: position and speed carry over unchanged.
    const midway = springStep(0, 0, 1, 0.2);
    const turned = springStep(midway.value, midway.speed, -1, 0);
    expect(turned.value).toBeCloseTo(midway.value, 12);
    expect(turned.speed).toBeCloseTo(midway.speed, 12);
    // At rest on its aim, it stays there.
    expect(springStep(0.36, 0, 0.36, 0.1)).toEqual({ value: 0.36, speed: 0 });
  });

  it("lays one circle over another with a scale and a shift from the corner", () => {
    const from = { x: 195, y: 422, r: 180 };
    const onto = { x: 210, y: 640, r: 150 };
    const { scale, x, y } = layCircle(from, onto);
    const lay = (px: number, py: number) => [x + px * scale, y + py * scale];
    expect(lay(from.x, from.y)[0]).toBeCloseTo(onto.x, 9);
    expect(lay(from.x, from.y)[1]).toBeCloseTo(onto.y, 9);
    const rim = lay(from.x + from.r, from.y);
    expect(rim[0]! - onto.x).toBeCloseTo(onto.r, 9);
    expect(layCircle(from, from)).toEqual({ scale: 1, x: 0, y: 0 });
  });
});

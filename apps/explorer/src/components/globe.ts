/**
 * Geometry of the overview's employee globe. Pure functions only: the server draws the globe at rest from them, and
 * the browser draws every frame of its spin from the same numbers, so the two pictures match exactly.
 */

/** The drawing box in SVG units, the globe's centre and radius, and how far it tips toward the viewer at rest. */
export const GLOBE = { width: 560, height: 520, cx: 280, cy: 260, radius: 228, tilt: 0.36 } as const;

/** Seconds for one full turn of the idle spin. */
export const SPIN_SECONDS = 90;

/** A person's place on the unit sphere, with y pointing to the north pole. */
export interface GlobePoint {
  employeeId: string;
  /** Index of the person's group, which here is their department. */
  group: number;
  x: number;
  y: number;
  z: number;
}

/** A point as drawn: its position in the drawing box and how near it is to the viewer, from -1 (back) to 1 (front). */
export interface DrawnPoint {
  point: GlobePoint;
  x: number;
  y: number;
  depth: number;
}

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/**
 * Spreads people evenly over a sphere from the north pole down, in the order given, each a golden-angle turn from the
 * last. Equal heights on a sphere enclose equal areas, so each group's run of people forms a band whose height
 * matches the group's share of everyone.
 */
export function placeOnGlobe(groups: readonly (readonly { employeeId: string }[])[]): GlobePoint[] {
  const total = groups.reduce((sum, members) => sum + members.length, 0);
  const points: GlobePoint[] = [];
  groups.forEach((members, group) => {
    for (const { employeeId } of members) {
      const k = points.length;
      const y = 1 - (2 * (k + 0.5)) / total;
      const ring = Math.sqrt(1 - y * y);
      points.push({ employeeId, group, y, x: ring * Math.cos(k * GOLDEN_ANGLE), z: ring * Math.sin(k * GOLDEN_ANGLE) });
    }
  });
  return points;
}

/**
 * Draws the globe turned by `yaw` about its poles and tipped toward the viewer by `pitch`, back to front so that
 * nearer dots paint over farther ones. Pass `into` to reuse its objects from frame to frame.
 */
export function projectGlobe(points: readonly GlobePoint[], yaw: number, pitch: number, into: DrawnPoint[] = []) {
  const ca = Math.cos(yaw);
  const sa = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  points.forEach((point, index) => {
    const x = point.x * ca + point.z * sa;
    const z = -point.x * sa + point.z * ca;
    const drawn = (into[index] ??= { point, x: 0, y: 0, depth: 0 });
    drawn.point = point;
    drawn.x = GLOBE.cx + GLOBE.radius * x;
    drawn.y = GLOBE.cy - GLOBE.radius * (point.y * cp - z * sp);
    drawn.depth = point.y * sp + z * cp;
  });
  into.length = points.length;
  return into.sort((a, b) => a.depth - b.depth);
}

/** Dots on the far side are smaller and fainter, so the globe reads as glass. */
export const dotRadius = (depth: number) => 1.8 + 0.6 * (depth + 1);
/** Opacity comes in twentieths, so the canvas can paint each department's dots of one shade in a single pass. */
export const OPACITY_STEPS = 20;
export const dotOpacity = (depth: number) => Math.round((0.3 + 0.35 * (depth + 1)) * OPACITY_STEPS) / OPACITY_STEPS;

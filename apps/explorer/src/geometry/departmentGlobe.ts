/**
 * Layout for the Departments page's globes: each department drawn as a small globe of its people, one dot per person,
 * banded by job level from the most senior at the north pole to the most junior at the south.
 *
 * Lengths are in units. A globe of n people has a radius of √n units, so the dots on every globe lie equally far apart
 * and a globe's area is in proportion to its headcount: the sizes compare honestly.
 */

/** How the globes are drawn and move. */
export const GLOBES = {
  /** How far each globe tips its north pole toward the viewer at rest, and when pointed at, in radians. */
  tilt: 0.36,
  tipped: 0.95,
  /** Seconds for one full turn. */
  spin: 60,
  /** The space between neighbouring globes, in units. */
  gap: 3,
} as const;

/** The two shelves the globes stand on, left to right, or top to bottom where there is room for only one across. */
const SHELVES = [
  { kind: "practice", label: "Client practices" },
  { kind: "internal", label: "Internal departments" },
] as const;

/**
 * Sets departments on their shelves, client practices and then internal departments, each running from the largest
 * down, so the globes step down evenly along each shelf. Departments of the same size keep the order they came in.
 */
export function shelve<T extends { kind: "practice" | "internal" }>(departments: readonly T[], size: (department: T) => number) {
  return SHELVES.map((shelf) => ({
    ...shelf,
    departments: departments.filter((department) => department.kind === shelf.kind).sort((a, b) => size(b) - size(a)),
  }));
}

/** A shelf's length in units: each globe across, and the gaps between them. */
export const shelfUnits = (radii: readonly number[]) =>
  radii.reduce((sum, radius) => sum + 2 * radius, 0) + GLOBES.gap * Math.max(0, radii.length - 1);

/** The arrival: each globe knits from its pole down, one a beat after the one before, all in seconds. */
export const ARRIVAL = { stagger: 0.07, knit: 1, dot: 0.24 } as const;

interface GlobeDot {
  /** On the unit sphere, with y toward the north pole. */
  x: number;
  y: number;
  z: number;
}

export interface DepartmentGlobe {
  /** In units: √ of the headcount. */
  radius: number;
  /** In placement order, from the north pole down. */
  dots: GlobeDot[];
  /** The height on the unit sphere of each line between one level's band and the next, from the north down. */
  seams: number[];
}

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/**
 * Spreads a department's people evenly over a sphere from the north pole down, given its levels from the most senior
 * down as counts. Equal heights on a sphere enclose equal areas, so each level forms a band as tall as its share.
 */
export function layOutGlobe(counts: readonly number[]): DepartmentGlobe {
  const total = counts.reduce((sum, count) => sum + count, 0);
  const dots: GlobeDot[] = [];
  for (let k = 0; k < total; k++) {
    const y = 1 - (2 * (k + 0.5)) / total;
    const ring = Math.sqrt(1 - y * y);
    dots.push({ x: round(ring * Math.cos(k * GOLDEN_ANGLE)), y: round(y), z: round(ring * Math.sin(k * GOLDEN_ANGLE)) });
  }
  const seams: number[] = [];
  let before = 0;
  const present = counts.filter((count) => count > 0);
  present.slice(0, -1).forEach((count) => {
    before += count;
    seams.push(round(1 - (2 * before) / total));
  });
  return { radius: Math.sqrt(total), dots, seams };
}

/** A dot's radius in units, larger at the front, from depth -1 (the back) to 1 (the front). */
export const dotRadius = (depth: number) => 0.3 + 0.1 * (depth + 1);

interface TurnedDot {
  index: number;
  x: number;
  y: number;
  depth: number;
}

/**
 * Rotate all dots by the same angles. The north pole tips toward the viewer.
 * Screen y runs down the page, depth from -1 at the back to 1 at the front.
 * Each result remembers its source even after a depth sort between frames.
 */
export function turnGlobe(
  dots: readonly GlobeDot[],
  yaw: number,
  pitch: number,
  into: TurnedDot[] = dots.map((_, index) => ({ x: 0, y: 0, depth: 0, index })),
) {
  const sinYaw = Math.sin(yaw);
  const cosYaw = Math.cos(yaw);
  const sinPitch = Math.sin(pitch);
  const cosPitch = Math.cos(pitch);
  for (const point of into) {
    const dot = dots[point.index]!;
    const z = -dot.x * sinYaw + dot.z * cosYaw;
    point.x = dot.x * cosYaw + dot.z * sinYaw;
    point.y = z * sinPitch - dot.y * cosPitch;
    point.depth = dot.y * sinPitch + z * cosPitch;
  }
  return into;
}

/**
 * A line of latitude at height `y` on the unit sphere, as drawn when the globe is tipped by `pitch`: an ellipse centred
 * at (0, cy) with half-widths `across` and `down`, the y axis pointing down the page. Its near half, the part drawn
 * strongly, runs from `from` to `to` in the angles of the canvas's ellipse(), or is null if the whole line is behind.
 */
export function latitude(y: number, pitch: number) {
  const ring = Math.sqrt(Math.max(0, 1 - y * y));
  const across = ring;
  const down = ring * Math.sin(pitch);
  // A point at angle t sits at depth y·sin(pitch) + ring·sin(t)·cos(pitch): in front while sin(t) exceeds `edge`.
  const edge = ring > 0 ? (-y * Math.sin(pitch)) / (ring * Math.cos(pitch)) : 2;
  const near = edge >= 1 ? null : edge <= -1 ? { from: 0, to: 2 * Math.PI } : { from: Math.asin(edge), to: Math.PI - Math.asin(edge) };
  return { cy: -y * Math.cos(pitch), across, down, near };
}

/**
 * How fully the `index`th of `count` dots of the `globe`th globe shows `elapsed` seconds into the arrival, from 0 to 1.
 * Each globe knits from its pole down, a little slower at the poles than across the middle, starting ARRIVAL.stagger
 * after the globe before it; each dot rises quickly and settles gently.
 */
export function arrivalShown(globe: number, index: number, count: number, elapsed: number) {
  const place = count > 1 ? index / (count - 1) : 0;
  const start =
    globe * ARRIVAL.stagger + (ARRIVAL.knit - ARRIVAL.dot) * (0.55 * place + 0.45 * place * place * (3 - 2 * place));
  const t = Math.min(1, Math.max(0, (elapsed - start) / ARRIVAL.dot));
  return 1 - (1 - t) ** 3;
}

/** Seconds until every dot of `globes` globes has arrived. */
export const arrivalSeconds = (globes: number) => Math.max(0, globes - 1) * ARRIVAL.stagger + ARRIVAL.knit;

const round = (value: number) => Math.round(value * 10000) / 10000;

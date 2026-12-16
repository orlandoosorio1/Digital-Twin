/**
 * Geometry of the overview's employee globe. Pure functions only: the server draws the globe at rest from them, and
 * the browser draws every frame of its spin from the same numbers, so the two pictures match exactly.
 */

/** The drawing box in SVG units, the globe's centre and radius, and how far it tips toward the viewer at rest. */
export const GLOBE = { width: 560, height: 520, cx: 280, cy: 260, radius: 228, tilt: 0.36 } as const;

/** Seconds for one full turn of the idle spin. */
export const SPIN_SECONDS = 90;

/** How close the view can come, and the stops that the buttons, keys and clicks move between. */
export const ZOOM = { max: 12, stops: [1, 2.7, 4.7, 8.3, 12] } as const;

/**
 * The closer the view, the more it shows of each person: their face, then their name, then a card about them. Each
 * level fades in over `fade` either side of the zoom it is `at`, and each zoom stop past 1× settles on one level.
 */
export const DETAIL = {
  face: { at: 2.2, fade: 0.35 },
  name: { at: 4.2, fade: 0.5 },
  card: { at: 7.5, fade: 0.6 },
} as const;

/** Rises smoothly from 0 at `from` to 1 at `to`. */
export function smoothstep(from: number, to: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/** How fully a detail level shows at this zoom, from 0 to 1. */
export const detailShown = (level: { at: number; fade: number }, zoom: number) =>
  smoothstep(level.at - level.fade, level.at + level.fade, zoom);

/**
 * The globe's arrival: its dots appear in the order they were placed, from the north pole down, so each department's
 * band fills in turn. The whole knit takes `seconds`, and each dot takes `dot` of them to ease in.
 */
export const KNIT = { seconds: 1.5, dot: 0.24 } as const;

/**
 * How fully the `index`th of `count` dots, in placement order, shows `elapsed` seconds into the arrival, from 0 to 1.
 * The dots start in turn, a little slower at the poles than across the middle, and the last one is whole at exactly
 * KNIT.seconds. Each rises quickly and settles gently, so the edge that sweeps down the globe stays soft.
 */
export function knitShown(index: number, count: number, elapsed: number) {
  const place = count > 1 ? index / (count - 1) : 0;
  const start = (KNIT.seconds - KNIT.dot) * (0.55 * place + 0.45 * place * place * (3 - 2 * place));
  const t = Math.min(1, Math.max(0, (elapsed - start) / KNIT.dot));
  return 1 - (1 - t) ** 3;
}

/** The furthest the globe tips toward or away from the viewer, short of looking straight down a pole. */
export const PITCH_LIMIT = 1.35;

/** Explored full screen, the CSS pixels between the globe and the screen's shorter sides. */
export const EXPLORE_MARGIN = 12;

/**
 * Where the drawing sits in a canvas `width` by `height` CSS pixels: whole and centred, as the SVG fits it. Explored,
 * the screen is the globe's alone, and it fills the shorter side but for a small margin.
 */
export function fitGlobe(
  width: number,
  height: number,
  explored: boolean,
  frame: { width: number; height: number } = GLOBE,
) {
  if (explored) {
    const scale = Math.max(1, Math.min(width, height) - 2 * EXPLORE_MARGIN) / (2 * GLOBE.radius);
    return { scale, left: width / 2 - GLOBE.cx * scale, top: height / 2 - GLOBE.cy * scale };
  }
  const scale = Math.min(width / frame.width, height / frame.height);
  return { scale, left: (width - GLOBE.width * scale) / 2, top: (height - GLOBE.height * scale) / 2 };
}

/** Which way the globe is turned and tipped, and how far the view has zoomed in toward its centre. */
export interface Camera {
  yaw: number;
  pitch: number;
  zoom: number;
}

export type Vector = [number, number, number];

/** A person's place on the unit sphere, with y pointing to the north pole. */
interface GlobePoint {
  readonly employeeId: string;
  /** Index of the person's group, which here is their department. */
  readonly group: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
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
export function placeOnGlobe(groups: readonly (readonly { employeeId: string }[])[]): readonly GlobePoint[] {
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
 * Draws the globe turned by the camera's yaw about its poles, tipped toward the viewer by its pitch and magnified
 * about its centre by its zoom, back to front so that nearer dots paint over farther ones. Pass `into` to reuse its
 * objects from frame to frame.
 */
export function projectGlobe(points: readonly GlobePoint[], camera: Camera, into: DrawnPoint[] = []) {
  const ca = Math.cos(camera.yaw);
  const sa = Math.sin(camera.yaw);
  const cp = Math.cos(camera.pitch);
  const sp = Math.sin(camera.pitch);
  const scale = GLOBE.radius * camera.zoom;
  points.forEach((point, index) => {
    const x = point.x * ca + point.z * sa;
    const z = -point.x * sa + point.z * ca;
    const drawn = (into[index] ??= { point, x: 0, y: 0, depth: 0 });
    drawn.point = point;
    drawn.x = GLOBE.cx + scale * x;
    drawn.y = GLOBE.cy - scale * (point.y * cp - z * sp);
    drawn.depth = point.y * sp + z * cp;
  });
  into.length = points.length;
  return into.sort((a, b) => a.depth - b.depth);
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
/** An angle brought within half a turn of zero. */
const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

/**
 * The tilt that turns each group's band to face the viewer, for groups of `counts` people laid out as placeOnGlobe
 * lays them, from the north pole down. A band's middle lies at the latitude where half its people are placed, and
 * tipping the globe by that latitude brings it to the middle of the view. Bands near a pole stop at PITCH_LIMIT.
 */
export function bandPitches(counts: readonly number[]): number[] {
  const total = counts.reduce((sum, count) => sum + count, 0);
  let before = 0;
  return counts.map((count) => {
    const y = total ? 1 - (2 * (before + count / 2)) / total : 0;
    before += count;
    return clamp(Math.asin(clamp(y, -1, 1)), -PITCH_LIMIT, PITCH_LIMIT);
  });
}

/** How briskly the globe tips toward a new tilt: the rate of a critically damped spring that settles in about 0.6 s. */
export const TIP_RATE = 8;

/**
 * One step of `dt` seconds for a critically damped spring at `value`, moving at `speed` a second, pulled toward `aim`.
 * It starts gently, never overshoots from rest, and keeps its speed when the aim changes, so a new aim bends the
 * motion rather than restarting it. The step is exact, so a long frame lands where many short ones would.
 */
export function springStep(value: number, speed: number, aim: number, dt: number, rate: number = TIP_RATE) {
  const away = value - aim;
  const pull = speed + rate * away;
  const decay = Math.exp(-rate * dt);
  return { value: aim + (away + pull * dt) * decay, speed: (speed - rate * pull * dt) * decay };
}

/** A circle on the screen: its centre and radius, in CSS pixels. */
export interface Circle {
  x: number;
  y: number;
  r: number;
}

/**
 * The scale and then shift, about an element's top left corner, that lay circle `from` over circle `onto`, both
 * measured from that corner as the element stands untransformed. The explored globe grows from, and shrinks back to,
 * its circle in the page this way, without resizing its canvas.
 */
export function layCircle(from: Circle, onto: Circle) {
  const scale = onto.r / from.r;
  return { scale, x: onto.x - from.x * scale, y: onto.y - from.y * scale };
}

/**
 * The direction from the globe's centre toward the surface point drawn at (x, y) at this zoom, in the viewer's frame:
 * x to the right, y up, z toward the viewer. A spot beyond the rim is taken as the rim.
 */
export function viewDirection(x: number, y: number, zoom: number): Vector {
  let right = (x - GLOBE.cx) / (GLOBE.radius * zoom);
  let up = -(y - GLOBE.cy) / (GLOBE.radius * zoom);
  const reach = right * right + up * up;
  if (reach > 0.998) {
    const k = Math.sqrt(0.998 / reach);
    right *= k;
    up *= k;
  }
  return [right, up, Math.sqrt(Math.max(0, 1 - right * right - up * up))];
}

/** Undoes the camera's turn and tilt: the point of the globe that lies in view direction `v`. */
export function toGlobe(v: Vector, yaw: number, pitch: number): Vector {
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const ca = Math.cos(yaw);
  const sa = Math.sin(yaw);
  const y = v[1] * cp + v[2] * sp;
  const z = -v[1] * sp + v[2] * cp;
  return [v[0] * ca - z * sa, y, v[0] * sa + z * ca];
}

/**
 * The turn and tilt that bring the globe's point `w` into view direction `b` while its poles stay upright. Of the two
 * tilts that do, it takes the one nearer `pitch`, within PITCH_LIMIT; past that limit the point falls a little short.
 */
export function turnToward(w: Vector, b: Vector, pitch: number): { yaw: number; pitch: number } {
  const across = Math.hypot(b[1], b[2]) || 1e-9;
  const heading = Math.atan2(b[2], b[1]);
  const spread = Math.acos(clamp(w[1] / across, -1, 1));
  const gap = (angle: number) => Math.abs(wrap(angle - pitch));
  const nearer = gap(heading + spread) < gap(heading - spread) ? heading + spread : heading - spread;
  const next = clamp(pitch + wrap(nearer - pitch), -PITCH_LIMIT, PITCH_LIMIT);
  const z = -b[1] * Math.sin(next) + b[2] * Math.cos(next);
  return { yaw: Math.atan2(w[2], w[0]) - Math.atan2(z, b[0]), pitch: next };
}

/** The distance between neighbouring dots at the front of the globe at 1×, for `count` evenly spread dots. */
export const dotSpacing = (count: number) => GLOBE.radius * Math.sqrt((8 * Math.PI) / (Math.sqrt(3) * count));
/**
 * How far from a dot the pointer still finds it at 1×: a little over the farthest any spot on the front lies from its
 * nearest dot (about 0.61 of the spacing for the overview's thousand), so the pointer always rests on someone and a
 * highlight holds steady as it moves across a band.
 */
export const pointerReach = (count: number) => 0.65 * dotSpacing(count);

/** Dots on the far side are smaller and fainter, so the globe reads as glass. */
export const dotRadius = (depth: number) => 1.8 + 0.6 * (depth + 1);
/** Opacity comes in twentieths, so the canvas can paint each department's dots of one shade in a single pass. */
export const OPACITY_STEPS = 20;
export const dotOpacity = (depth: number) => Math.round((0.3 + 0.35 * (depth + 1)) * OPACITY_STEPS) / OPACITY_STEPS;

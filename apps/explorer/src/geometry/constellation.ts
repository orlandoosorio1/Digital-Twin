/**
 * Layout for the home page's engagement constellations: each engagement drawn as its team, one dot per person.
 *
 * Dots sit on a sunflower spiral, so any team packs into an even disc whose area grows with its size, and every dot
 * keeps the same spacing from its neighbours. Read clockwise from twelve o'clock, the disc is then shared out among
 * the team's practices in the order given, so each practice is one wedge, like a slice of a pie made of people.
 */

/** Distance between neighbouring dots, and each dot's radius, in drawing units. */
export const DOT_SPACING = 6.5;
export const DOT_RADIUS = 2.6;
/** Room around the outermost dots for their radius and stroke. */
const PAD = DOT_RADIUS + 1.4;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

export interface Wedge {
  departmentId: string;
  /** Dot centres, relative to the disc's centre, each with its place in the spiral: 0 at the centre, rising outward. */
  dots: { x: number; y: number; order: number }[];
}

/** The disc's radius, to the centres of its outermost dots. */
export function discRadius(size: number): number {
  return size > 0 ? DOT_SPACING * Math.sqrt(size - 0.5) : 0;
}

/** The square a disc of this many people is drawn in, padded for the dots' own size. */
export function discBox(size: number): number {
  return 2 * (discRadius(size) + PAD);
}

/**
 * One wedge per practice, in the order given, holding exactly that practice's number of dots. Practices with nobody
 * on the team are left out.
 */
export function wedges(mix: readonly (readonly [string, number])[]): Wedge[] {
  const size = mix.reduce((sum, [, count]) => sum + count, 0);
  const points = Array.from({ length: size }, (_, index) => {
    const radius = DOT_SPACING * Math.sqrt(index + 0.5);
    const angle = index * GOLDEN_ANGLE;
    const x = radius * Math.cos(angle);
    const y = radius * Math.sin(angle);
    // Clockwise from twelve o'clock, with y pointing down the page.
    const turn = (Math.atan2(x, -y) + 2 * Math.PI) % (2 * Math.PI);
    return { x: round(x), y: round(y), order: index, turn };
  }).sort((a, b) => a.turn - b.turn);

  let next = 0;
  return mix
    .filter(([, count]) => count > 0)
    .map(([departmentId, count]) => {
      const dots = points.slice(next, next + count).map(({ x, y, order }) => ({ x, y, order }));
      next += count;
      return { departmentId, dots };
    });
}

/**
 * The teams' arrival on the overview: each disc blooms from its centre out, its dots appearing in the order the spiral
 * placed them, one team a beat after the one before it. `stagger` separates the teams' starts, `spread` carries the
 * largest team's growing edge from its centre to its rim, and each dot takes `dot` to arrive, all in seconds. Each
 * dot sets out from `from` of the way to its place, turned back by `twist` radians, so the spiral unfurls as it grows.
 */
export const GROW = { stagger: 0.1, spread: 0.85, dot: 0.5, from: 0.3, twist: -0.35 } as const;

/**
 * Seconds into the arrival at which the dot placed `order`th from the centre of the `team`th team starts to show, when
 * the largest team has `largest` people. The edge moves outward at the same pace in every disc, so a small team is
 * whole sooner than a large one, and the largest team's last dot starts `spread` after its first.
 */
export function growDelay(order: number, team: number, largest: number) {
  const reach = Math.sqrt(Math.min(1, order / Math.max(1, largest - 1)));
  return round3(team * GROW.stagger + GROW.spread * reach);
}

/** Where a dot at (x, y) from its disc's centre sets out from, as an offset from its place. */
export function bloomOffset(x: number, y: number): { dx: number; dy: number } {
  const cos = Math.cos(GROW.twist);
  const sin = Math.sin(GROW.twist);
  const startX = GROW.from * (x * cos - y * sin);
  const startY = GROW.from * (x * sin + y * cos);
  return { dx: round3(startX - x), dy: round3(startY - y) };
}

/** Seconds until every dot of `teams` teams has fully arrived. */
export const growSeconds = (teams: number) => Math.max(0, teams - 1) * GROW.stagger + GROW.spread + GROW.dot;

const round3 = (value: number) => Math.round(value * 1000) / 1000;

/** Every dot of a wedge as one path of circles, centred on (cx, cy): far fewer elements than a circle each. */
export function dotsPath(dots: readonly { x: number; y: number }[], cx: number, cy: number): string {
  const r = DOT_RADIUS;
  return dots
    .map(({ x, y }) => `M${round(cx + x - r)} ${round(cy + y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`)
    .join("");
}

const round = (value: number) => Math.round(value * 10) / 10;

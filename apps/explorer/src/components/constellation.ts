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
  /** Dot centres, relative to the disc's centre. */
  dots: { x: number; y: number }[];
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
    return { x: round(x), y: round(y), turn };
  }).sort((a, b) => a.turn - b.turn);

  let next = 0;
  return mix
    .filter(([, count]) => count > 0)
    .map(([departmentId, count]) => {
      const dots = points.slice(next, next + count).map(({ x, y }) => ({ x, y }));
      next += count;
      return { departmentId, dots };
    });
}

/** Every dot of a wedge as one path of circles, centred on (cx, cy): far fewer elements than a circle each. */
export function dotsPath(dots: readonly { x: number; y: number }[], cx: number, cy: number): string {
  const r = DOT_RADIUS;
  return dots
    .map(({ x, y }) => `M${round(cx + x - r)} ${round(cy + y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`)
    .join("");
}

const round = (value: number) => Math.round(value * 10) / 10;

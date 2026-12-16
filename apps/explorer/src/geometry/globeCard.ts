import { clamp } from "./drawing";
import type { Circle } from "./globe";

type Size = { width: number; height: number };
type Box = { left: number; top: number; right: number; bottom: number };

/** Try right, left, below and above. Take the first clear position, or
 * the least overlap with the face and controls when the screen is tight. */
export function cardPosition(frame: Size, card: Size, face: Circle, controls: readonly Box[]) {
  const { width: w, height: h } = card;
  const { x: x0, y: y0, r } = face;
  const blocked = [...controls, { left: x0 - r, top: y0 - r, right: x0 + r, bottom: y0 + r }];
  const places: [number, number][] = [
    [x0 + r + 14, y0 - h / 2],
    [x0 - r - 14 - w, y0 - h / 2],
    [x0 - w / 2, y0 + r + 10],
    [x0 - w / 2, y0 - r - 10 - h],
  ];
  let best = places[0]!;
  let least = Infinity;
  for (const [px, py] of places) {
    const x = clamp(px, 4, frame.width - w - 4);
    const y = clamp(py, 4, frame.height - h - 4);
    let covered = 0;
    for (const b of blocked) {
      covered +=
        Math.max(0, Math.min(x + w, b.right) - Math.max(x, b.left)) *
        Math.max(0, Math.min(y + h, b.bottom) - Math.max(y, b.top));
    }
    if (covered < least) {
      least = covered;
      best = [x, y];
      if (!covered) break;
    }
  }
  return best;
}

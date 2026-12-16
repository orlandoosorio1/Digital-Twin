import { expect, it } from "vitest";
import { cardPosition } from "../geometry/globeCard";

const frame = { width: 600, height: 400 };
const card = { width: 160, height: 80 };
const face = { x: 300, y: 200, r: 20 };
const right = { left: 405, right: 490, top: 165, bottom: 210 };
const left = { left: 115, right: 160, top: 165, bottom: 210 };
const below = { left: 250, right: 315, top: 240, bottom: 300 };

it("keeps the chosen face clear and prefers the first space free of controls", () => {
  expect(cardPosition(frame, card, face, [])).toEqual([334, 160]);
  expect(cardPosition(frame, card, face, [right])).toEqual([106, 160]);
  expect(cardPosition(frame, card, face, [right, left])).toEqual([220, 230]);
  expect(cardPosition(frame, card, face, [right, left, below])).toEqual([220, 90]);
});

it("respects the inset and minimizes overlap where no position is free", () => {
  expect(cardPosition(frame, card, { ...face, x: 570, y: 20 }, [])).toEqual([376, 4]);
  const above = { left: 270, right: 280, top: 100, bottom: 105 };
  expect(cardPosition(frame, card, face, [above, below, left, right])).toEqual([220, 90]);
  expect(cardPosition({ width: 200, height: 400 }, card, { ...face, x: 100 }, [])).toEqual([20, 230]);
});

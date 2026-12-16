import { expect, it } from "vitest";
import { releaseContact } from "../components/contacts";

it("continues with the remaining point no matter which finger lifted", () => {
  for (const first of [1, 2]) {
    const points = new Map([[1, "left"], [2, "right"]]);
    const other = 3 - first;
    const resume = points.get(other);
    expect(releaseContact(points, { pointerId: first, type: "pointerup" })).toEqual({ remaining: 1, resume });
    expect(releaseContact(points, { pointerId: first, type: "lostpointercapture" })).toBeNull();
    expect(points.get(other)).toBe(resume);
    expect(releaseContact(points, { pointerId: other, type: "pointerup" })?.remaining).toBe(0);
  }
});

it.each(["pointercancel", "lostpointercapture"])("cancels the entire gesture on %s", (type) => {
  const points = new Map([[1, "left"], [2, "right"]]);
  expect(releaseContact(points, { pointerId: 1, type })).toEqual({ remaining: 0, resume: undefined });
  expect(releaseContact(points, { pointerId: 2, type: "pointerup" })).toBeNull();
});

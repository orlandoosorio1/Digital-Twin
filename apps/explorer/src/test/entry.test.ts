import { expect, it } from "vitest";
import { canAdopt } from "../entry";

it("adopts only matching addresses with known inert campaign parameters", () => {
  expect(canAdopt("/", "/", "")).toBe(true);
  expect(canAdopt("/people", "/people", "?utm_source=x&utm_source=y&utm_campaign=test")).toBe(true);
  expect(canAdopt(undefined, "/", "")).toBe(false);
  expect(canAdopt("/people", "/systems", "?utm_source=x")).toBe(false);
  const state = ["department", "office", "status", "capability", "tier", "q", "run", "scenario", "other", "utm_unknown"];
  for (const key of state) {
    expect(canAdopt("/", "/", `?utm_source=x&${key}=`)).toBe(false);
    expect(canAdopt("/", "/", `?${key}=1&utm_medium=social`)).toBe(false);
  }
});

import { describe, expect, it } from "vitest";
import { checkInputs, checkScript } from "../../plugins/blindBoundary";

describe("blind exercise boundary", () => {
  it.each([
    "scenarios/definitions.json",
    "tests/scenario_answers.py",
    "apps/explorer/src/test/pages.test.tsx",
    "docs/audit-report.md",
    "docs/briefs/explorer/codex-audit-prompt.md",
    "apps/design-studies/src/index.ts",
  ])("rejects resolved input %s", (path) => {
    expect(() => checkInputs([path])).toThrow(/Excluded module/);
  });

  it.each(["names.csv", "2026-12-31/employees.csv", "2026-12-31-r2/rate_card.csv", "2026-12-31-r2/sows/extra.md"])(
    "limits data imports to the selected R2 files, rejecting %s",
    (path) => expect(() => checkInputs(["data/" + path])).toThrow(/Unexpected release/),
  );

  it("detects incomplete graphs and checks output independently of import paths", () => {
    expect(() => checkInputs([])).toThrow(/Missing release input/);
    expect(() => checkScript("({clientHoursLost:0})", "lazy.js")).toThrow(/lazy\.js/);
    expect(() => checkScript("simulation preview", "library.js")).not.toThrow();
  });
});

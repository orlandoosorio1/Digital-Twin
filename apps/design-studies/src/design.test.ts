import { expect, it } from "vitest";
import { distances } from "../palette.mjs";
import { designs, paint, pairs, type Direction } from "./design";
import { practices, groups } from "./content";
for (const k of Object.keys(designs) as Direction[])
  it(k + " contrast and practice palette", () => {
    const ratios = pairs(k);
    const simulated = distances(practices.map((g) => paint(k, g.departmentId)));
    if (process.env.REPORT)
      console.log(
        k,
        ratios.map((p) => p.ratio.toFixed(2)),
        simulated.map((p) => p.min.toFixed(3)),
      );
    expect(ratios.every((p) => p.ratio >= 4.5)).toBe(true);
    expect(designs[k].palette).toHaveLength(groups.length);
    // A regression floor for these particular six colours, not a WCAG criterion.
    expect(simulated.every((p) => p.min > 0.06)).toBe(true);
  });

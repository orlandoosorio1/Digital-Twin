import { describe, expect, it } from "vitest";
import { parseCsv } from "../data/csv";
import { coversDate, duration, lastDay } from "../data/dates";
import { parseBlocks } from "../data/sow";

describe("parseCsv", () => {
  it("reads quoted fields with commas, doubled quotes and line breaks", () => {
    const rows = parseCsv('id,name,note\r\n1,"Sales, Marketing","He said ""yes""\nthen left"\r\n2,Plain,\r\n');
    expect(rows).toEqual([
      { id: "1", name: "Sales, Marketing", note: 'He said "yes"\nthen left' },
      { id: "2", name: "Plain", note: "" },
    ]);
  });

  it("rejects a row with the wrong number of fields", () => {
    expect(() => parseCsv("a,b\n1,2,3\n")).toThrow(/row 2/);
  });

  it("rejects an unterminated quote", () => {
    expect(() => parseCsv('a\n"open\n')).toThrow(/quoted/);
  });
});

describe("date rules", () => {
  it("includes the start date and excludes the end date", () => {
    expect(coversDate("2026-10-01", "2026-12-31", "2026-10-01")).toBe(true);
    expect(coversDate("2026-10-01", "2026-12-31", "2026-12-31")).toBe(false);
    expect(coversDate("2026-10-01", null, "2030-01-01")).toBe(true);
  });

  it("prints the last day of a period, across a month end", () => {
    expect(lastDay("2026-10-01")).toBe("2026-09-30");
    expect(lastDay("2027-03-01")).toBe("2027-02-28");
  });

  it("states tenure in whole years and months", () => {
    expect(duration("2019-06-27", "2026-12-31")).toBe("7 years 6 months");
    expect(duration("2026-12-01", "2026-12-31")).toBe("0 months");
    expect(duration("2025-12-31", "2026-12-31")).toBe("1 year");
  });
});

describe("parseBlocks", () => {
  it("reads headings, hard line breaks, lists and aligned tables", () => {
    const blocks = parseBlocks(
      "# Title\n\nLine one  \nLine two\n\n## Terms\n\n- First\n- Second\n\n| Item | Amount |\n|---|---:|\n| Fee | $1 |\n- After\n",
    );
    expect(blocks).toEqual([
      { kind: "heading", level: 1, text: "Title" },
      { kind: "paragraph", lines: ["Line one", "Line two"] },
      { kind: "heading", level: 2, text: "Terms" },
      { kind: "list", items: ["First", "Second"] },
      { kind: "table", header: ["Item", "Amount"], align: ["left", "right"], rows: [["Fee", "$1"]] },
      { kind: "list", items: ["After"] },
    ]);
  });
});

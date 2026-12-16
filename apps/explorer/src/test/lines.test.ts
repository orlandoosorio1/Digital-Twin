import { describe, expect, it } from "vitest";
import { deliveryLine, reportingLine } from "../data/peopleLines";
import { layOutLines, type LineKind, type LinesLayout, type Point } from "../geometry/lines";
import { company } from "../data/snapshot";

const name = (id: string) => company.employeeById.get(id)?.displayName;
const key = (p: Point) => `${p.column}:${p.offset}:${p.row}:${p.at}`;
/** Down the drawing: the gap above a row, then a card's top, then its bottom. */
const depth = (p: Point) => p.row * 3 + { gap: 0, top: 1, bottom: 2 }[p.at];

function layoutFor(employeeId: string): LinesLayout {
  return layOutLines(reportingLine(employeeId), deliveryLine(employeeId)?.people ?? null);
}

/** True when one line runs, segment by segment, from the bottom of one person's card to the top of the next's. */
function joined(layout: LinesLayout, kind: LineKind, upper: string, lower: string): boolean {
  const nodeOf = (id: string) => layout.nodes.find((n) => n.employeeId === id);
  const a = nodeOf(upper);
  const b = nodeOf(lower);
  if (!a || !b) return false;
  const next = new Map<string, Point[]>();
  const link = (p: Point, q: Point) => next.set(key(p), [...(next.get(key(p)) ?? []), q]);
  for (const s of layout.segments.filter((segment) => segment.kind === kind)) {
    link(s.from, s.to);
    link(s.to, s.from);
  }
  const starts = [...next.keys()].filter((k) => k.endsWith(`:${a.row}:bottom`) && k.startsWith(`${a.column}:`));
  const seen = new Set(starts);
  const queue = starts.map((k) => next.get(k) ?? []).flat();
  while (queue.length) {
    const p = queue.shift() as Point;
    if (seen.has(key(p))) continue;
    seen.add(key(p));
    if (p.column === b.column && p.row === b.row && p.at === "top") return true;
    if (p.at === "top" || p.at === "bottom") continue; // A line ends at a card's edge; it never passes through one.
    queue.push(...(next.get(key(p)) ?? []));
  }
  return false;
}

describe("a person's lines", () => {
  it("follow line management from the head of the firm down to the person", () => {
    expect(reportingLine("EMP-000006").map(name)).toEqual([
      "Brett McDaniel",
      "Amir Mansour",
      "Sarah Jane Blackwell",
      "Kelly Scott",
      "Naomi Ferguson",
      "María Elena García",
    ]);
    expect(reportingLine("EMP-000055").map(name)).toEqual(["Brett McDaniel"]);
  });

  it("follow client work from the accountable partner down to the person, naming each role", () => {
    const line = deliveryLine("EMP-000006");
    expect(line?.people.map(name)).toEqual([
      "Sarah Jane Blackwell",
      "Kelly Scott",
      "Anna Duffy",
      "Emily Wu",
      "María Elena García",
    ]);
    expect(line?.roles.get("EMP-000860")).toEqual(["Accountable partner"]);
    expect(line?.roles.get("EMP-000146")).toEqual(["Delivery manager"]);
  });

  it("have no delivery line for people off client work, or for the partner leading it", () => {
    const off = company.employed.find((e) => !company.currentAssignmentByEmployee.has(e.employeeId));
    expect(off && deliveryLine(off.employeeId)).toBeNull();
    for (const engagement of company.engagements) {
      if (company.currentAssignmentByEmployee.get(engagement.partnerEmployeeId)?.engagementId === engagement.engagementId) {
        expect(deliveryLine(engagement.partnerEmployeeId)).toBeNull();
      }
    }
  });

  it("retain former employees in reporting history without assigning them current delivery work", () => {
    expect(company.leavers).toHaveLength(35);
    for (const { employeeId, managerId } of company.leavers) {
      const chain = reportingLine(employeeId);
      expect(chain.at(-1)).toBe(employeeId);
      expect(chain.at(-2) ?? null).toBe(managerId);
      expect(deliveryLine(employeeId)).toBeNull();
    }
    expect(reportingLine("unknown")).toEqual([]);
    expect(deliveryLine("unknown")).toBeNull();
  });

  it("list each person once, with all their roles, even when they hold several", () => {
    let combined = 0;
    for (const employee of company.employed) {
      const line = deliveryLine(employee.employeeId);
      if (!line) continue;
      expect(new Set(line.people).size, employee.employeeId).toBe(line.people.length);
      expect(line.people.at(-1)).toBe(employee.employeeId);
      if ([...line.roles.values()].some((roles) => roles.length > 1)) combined++;
    }
    expect(combined).toBeGreaterThan(0);
  });
});

describe("the lines' layout", () => {
  it("draws María Elena García's lines through the two people they share, then apart, then together", () => {
    const layout = layoutFor("EMP-000006");
    expect(layout.shared.map(name)).toEqual(["Sarah Jane Blackwell", "Kelly Scott", "María Elena García"]);
    expect(layout.nodes.map((n) => [name(n.employeeId), n.row, n.column])).toEqual([
      ["Brett McDaniel", 0, 0],
      ["Amir Mansour", 1, 0],
      ["Sarah Jane Blackwell", 2, 0],
      ["Kelly Scott", 3, 0],
      ["Naomi Ferguson", 4, -1],
      ["Anna Duffy", 4, 1],
      ["Emily Wu", 5, 1],
      ["María Elena García", 6, 0],
    ]);
    expect(layout.rows).toBe(7);
  });

  it("draws a line alone down the centre when there is no client work", () => {
    const layout = layOutLines(["A", "B", "C"], null);
    expect(layout.nodes.map((n) => [n.employeeId, n.row, n.column])).toEqual([
      ["A", 0, 0],
      ["B", 1, 0],
      ["C", 2, 0],
    ]);
    expect(layout.segments).toHaveLength(2);
    expect(layout.segments.every((s) => s.kind === "reporting" && s.from.column === 0 && s.to.column === 0)).toBe(true);
  });

  it("starts two lines at their own tops when they share no one but the person", () => {
    const layout = layOutLines(["A", "B", "C", "X"], ["P", "Q", "X"]);
    expect(layout.nodes.map((n) => [n.employeeId, n.row, n.column])).toEqual([
      ["A", 0, -1],
      ["B", 1, -1],
      ["C", 2, -1],
      ["P", 0, 1],
      ["Q", 1, 1],
      ["X", 3, 0],
    ]);
    expect(joined(layout, "reporting", "C", "X")).toBe(true);
    expect(joined(layout, "delivery", "Q", "X")).toBe(true);
  });

  it("keeps one line straight down the centre while the other steps out", () => {
    const layout = layOutLines(["A", "B", "X"], ["A", "P", "Q", "B", "X"]);
    expect(layout.nodes.map((n) => [n.employeeId, n.row, n.column])).toEqual([
      ["A", 0, 0],
      ["P", 1, 1],
      ["Q", 2, 1],
      ["B", 3, 0],
      ["X", 4, 0],
    ]);
    const straight = layout.segments.filter((s) => s.kind === "reporting");
    expect(straight).toEqual([
      { kind: "reporting", from: { column: 0, offset: -5, row: 0, at: "bottom" }, to: { column: 0, offset: -5, row: 3, at: "top" } },
      { kind: "reporting", from: { column: 0, offset: -5, row: 3, at: "bottom" }, to: { column: 0, offset: -5, row: 4, at: "top" } },
    ]);
  });

  it("notices a line with a piece missing, so the check below can fail", () => {
    const layout = layoutFor("EMP-000006");
    expect(joined(layout, "delivery", "EMP-000781", "EMP-000146")).toBe(true);
    const broken = { ...layout, segments: layout.segments.filter((s) => !(s.kind === "delivery" && s.from.row === 4)) };
    expect(joined(broken, "delivery", "EMP-000781", "EMP-000146")).toBe(false);
  });

  // Every person in the snapshot, the 35 who left included.
  it("holds for everyone: each person drawn once, cards apart, lines joined and clear of cards", () => {
    let both = 0;
    for (const employee of company.employees) {
      const id = employee.employeeId;
      const reporting = reportingLine(id);
      const delivery = deliveryLine(id)?.people ?? null;
      const layout = layOutLines(reporting, delivery);
      const people = new Set([...reporting, ...(delivery ?? [])]);

      // Each person on either line is drawn exactly once, and the person's own card is last, in the centre.
      expect(layout.nodes.length, id).toBe(people.size);
      expect(new Set(layout.nodes.map((n) => n.employeeId)).size, id).toBe(people.size);
      const last = layout.nodes.find((n) => n.employeeId === id);
      expect(last, id).toMatchObject({ row: layout.rows - 1, column: 0 });

      // Cards never overlap: a centre card shares its row with no other card, and side cards keep to their column.
      const byRow = new Map<number, number[]>();
      for (const n of layout.nodes) byRow.set(n.row, [...(byRow.get(n.row) ?? []), n.column]);
      for (const [row, columns] of byRow) {
        expect(new Set(columns).size, `${id} row ${row}`).toBe(columns.length);
        if (columns.includes(0)) expect(columns, `${id} row ${row}`).toEqual([0]);
      }

      // Every segment is straight, turns only in the gaps between rows, and never runs through a card.
      for (const s of layout.segments) {
        const vertical = s.from.column === s.to.column && s.from.offset === s.to.offset;
        const horizontal = s.from.row === s.to.row && s.from.at === s.to.at;
        expect(vertical || horizontal, `${id} ${JSON.stringify(s)}`).toBe(true);
        if (horizontal && !vertical) expect(s.from.at, id).toBe("gap");
        if (vertical) {
          const top = Math.min(depth(s.from), depth(s.to));
          const bottom = Math.max(depth(s.from), depth(s.to));
          for (const n of layout.nodes.filter((node) => node.column === s.from.column)) {
            const inside = n.row * 3 + 1 < bottom && n.row * 3 + 2 > top;
            expect(inside, `${id}: ${JSON.stringify(s)} crosses ${n.employeeId}`).toBe(false);
          }
        }
      }

      // Each line joins every person on it to the next.
      reporting.slice(1).forEach((lower, k) => {
        expect(joined(layout, "reporting", reporting[k] ?? "", lower), `${id} reporting ${k}`).toBe(true);
      });
      if (delivery) {
        both++;
        delivery.slice(1).forEach((lower, k) => {
          expect(joined(layout, "delivery", delivery[k] ?? "", lower), `${id} delivery ${k}`).toBe(true);
        });
      }
    }
    expect(both).toBe(643);
  });
});

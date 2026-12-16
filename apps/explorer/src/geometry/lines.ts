/**
 * Layout for a person page's two lines: the reporting line up to the managing partner, and, for someone on client
 * work, the delivery line from the engagement's accountable partner down to them.
 *
 * The lines are drawn as one picture. People on both lines sit once, in the centre column, and the two lines run
 * side by side through them. Where the lines part, line management takes the left column and client work the right,
 * and they come back together at the next person they share. Both always end at the person whose page it is.
 *
 * Positions are abstract, rows and columns, and every segment is horizontal or vertical, so the picture can be
 * drawn with CSS at any width and in the server-rendered HTML.
 */

export type LineKind = "reporting" | "delivery";
/** Left (line management only), centre (shared, or a stretch with one line), right (client work only). */
type Column = -1 | 0 | 1;

interface LineNode {
  employeeId: string;
  row: number;
  column: Column;
}

/**
 * A point on the drawing: a column's centre moved sideways by `offset` pixels, at a card's top or bottom edge on a
 * row, or in the middle of the gap above that row, where lines turn.
 */
export interface Point {
  column: Column;
  offset: number;
  row: number;
  at: "top" | "bottom" | "gap";
}

/** A straight piece of one line: its two points share either a column and offset, or a row and anchor. */
export interface Segment {
  kind: LineKind;
  from: Point;
  to: Point;
}

export interface LinesLayout {
  rows: number;
  nodes: LineNode[];
  segments: Segment[];
  /** People on both lines, top to bottom, ending with the person whose page it is. */
  shared: string[];
}

/** How far each line sits from the centre where the two run together, in pixels. */
const LINE_OFFSET = 5;

/** The longest run of people both lines contain in the same order. */
function sharedPeople(a: string[], b: string[]): string[] {
  // longest[i * width + j]: the length of the longest common run of a from i and b from j.
  const width = b.length + 1;
  const longest = new Array<number>((a.length + 1) * width).fill(0);
  const at = (i: number, j: number) => longest[i * width + j] ?? 0;
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      longest[i * width + j] = a[i] === b[j] ? at(i + 1, j + 1) + 1 : Math.max(at(i + 1, j), at(i, j + 1));
    }
  }
  const shared: string[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    const id = a[i];
    if (id !== undefined && id === b[j]) {
      shared.push(id);
      i++;
      j++;
    } else if (at(i + 1, j) >= at(i, j + 1)) i++;
    else j++;
  }
  return shared;
}

const point = (column: Column, offset: number, row: number, at: Point["at"]): Point => ({ column, offset, row, at });

/**
 * Lays out both lines. `reporting` and `delivery` run from the top down and both end with the same person; with no
 * delivery line, the reporting line is drawn alone, down the centre.
 */
export function layOutLines(reporting: string[], delivery: string[] | null): LinesLayout {
  const nodes: LineNode[] = [];
  const segments: Segment[] = [];
  const add = (kind: LineKind, ...points: Point[]) => {
    points.slice(1).forEach((to, k) => segments.push({ kind, from: points[k] as Point, to }));
  };
  /** A column of people, one a row from `row` down, joined by its line. */
  const stack = (kind: LineKind, people: string[], column: Column, row: number, offset = 0) => {
    people.forEach((employeeId, k) => {
      nodes.push({ employeeId, row: row + k, column });
      if (k > 0) add(kind, point(column, offset, row + k - 1, "bottom"), point(column, offset, row + k, "top"));
    });
  };

  if (!delivery || delivery.length < 2) {
    stack("reporting", reporting, 0, 0);
    return { rows: reporting.length, nodes, segments, shared: [] };
  }

  const shared = sharedPeople(reporting, delivery);
  let row = 0;
  let previous: number | null = null; // Row of the last shared person drawn.
  let r = 0;
  let d = 0;
  for (const id of shared) {
    const left = reporting.slice(r, reporting.indexOf(id, r));
    const right = delivery.slice(d, delivery.indexOf(id, d));
    r += left.length + 1;
    d += right.length + 1;
    const parts: { people: string[]; kind: LineKind; column: Column; offset: number }[] = [
      { people: left, kind: "reporting", column: -1, offset: -LINE_OFFSET },
      { people: right, kind: "delivery", column: 1, offset: LINE_OFFSET },
    ];

    if (previous === null) {
      const drawn = parts.filter(({ people }) => people.length > 0);
      const [only] = drawn;
      if (drawn.length === 1 && only) {
        // Only one line reaches above the first shared person: it runs down the centre to them.
        const { people, kind } = only;
        stack(kind, people, 0, 0);
        row = people.length;
        add(kind, point(0, 0, row - 1, "bottom"), point(0, 0, row, "top"));
      } else if (drawn.length === 2) {
        // Each line starts at its own top, in its own column, and they meet at the first shared person.
        row = Math.max(left.length, right.length);
        for (const { people, kind, column, offset } of parts) {
          stack(kind, people, column, 0);
          add(
            kind,
            point(column, 0, people.length - 1, "bottom"),
            point(column, 0, row, "gap"),
            point(0, offset, row, "gap"),
            point(0, offset, row, "top"),
          );
        }
      }
    } else {
      // Between two shared people each line either runs straight down the centre or steps out through its column.
      const from = previous;
      row = from + 1 + Math.max(left.length, right.length);
      for (const { people, kind, column, offset } of parts) {
        if (people.length === 0) {
          add(kind, point(0, offset, from, "bottom"), point(0, offset, row, "top"));
          continue;
        }
        add(
          kind,
          point(0, offset, from, "bottom"),
          point(0, offset, from + 1, "gap"),
          point(column, 0, from + 1, "gap"),
          point(column, 0, from + 1, "top"),
        );
        stack(kind, people, column, from + 1);
        add(
          kind,
          point(column, 0, from + people.length, "bottom"),
          point(column, 0, row, "gap"),
          point(0, offset, row, "gap"),
          point(0, offset, row, "top"),
        );
      }
    }
    nodes.push({ employeeId: id, row, column: 0 });
    previous = row;
  }
  return { rows: (previous ?? -1) + 1, nodes, segments, shared };
}

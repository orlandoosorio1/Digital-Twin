/**
 * Reads the generated statements of work. They use a small, fixed subset of Markdown:
 * headings, paragraphs with hard line breaks (two trailing spaces), "- " lists and pipe tables.
 * Parsing into blocks lets React render them as elements, with no raw HTML injection.
 */

export type Block =
  | { kind: "heading"; level: 1 | 2; text: string }
  | { kind: "paragraph"; lines: string[] }
  | { kind: "list"; items: string[] }
  | { kind: "table"; header: string[]; align: ("left" | "right")[]; rows: string[][] };

export interface StatementOfWork {
  title: string;
  agreementDate: string;
  deliveryStart: string;
  /** The last delivery day, printed inclusively in the document. */
  deliveryLastDay: string;
  blocks: Block[];
}

const cells = (line: string): string[] =>
  line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());

export function parseBlocks(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i] ?? "";
    if (line.trim() === "") {
      i++;
    } else if (line.startsWith("## ")) {
      blocks.push({ kind: "heading", level: 2, text: line.slice(3).trim() });
      i++;
    } else if (line.startsWith("# ")) {
      blocks.push({ kind: "heading", level: 1, text: line.slice(2).trim() });
      i++;
    } else if (line.startsWith("- ")) {
      const items: string[] = [];
      while (i < lines.length && (lines[i] ?? "").startsWith("- ")) items.push((lines[i++] ?? "").slice(2).trim());
      blocks.push({ kind: "list", items });
    } else if (line.startsWith("|")) {
      const tableLines: string[] = [];
      while (i < lines.length && (lines[i] ?? "").startsWith("|")) tableLines.push(lines[i++] ?? "");
      const [headerLine = "", separatorLine = "", ...bodyLines] = tableLines;
      blocks.push({
        kind: "table",
        header: cells(headerLine),
        align: cells(separatorLine).map((cell) => (cell.endsWith(":") ? "right" : "left")),
        rows: bodyLines.map(cells),
      });
    } else {
      const paragraph: string[] = [];
      while (i < lines.length) {
        const next = lines[i] ?? "";
        if (next.trim() === "" || /^(#|- |\|)/.test(next)) break;
        paragraph.push(next.trimEnd());
        i++;
      }
      blocks.push({ kind: "paragraph", lines: paragraph });
    }
  }
  return blocks;
}

export function parseStatementOfWork(markdown: string): StatementOfWork {
  const blocks = parseBlocks(markdown);
  const title = blocks.find((b) => b.kind === "heading" && b.level === 1);
  const agreement = /^Agreement date (\d{4}-\d{2}-\d{2})\s*$/m.exec(markdown);
  const delivery = /^Delivery period (\d{4}-\d{2}-\d{2}) through (\d{4}-\d{2}-\d{2})\s*$/m.exec(markdown);
  if (title?.kind !== "heading" || !agreement?.[1] || !delivery?.[1] || !delivery[2]) {
    throw new Error("Statement of work is missing its title, agreement date or delivery period.");
  }
  return {
    title: title.text,
    agreementDate: agreement[1],
    deliveryStart: delivery[1],
    deliveryLastDay: delivery[2],
    blocks,
  };
}

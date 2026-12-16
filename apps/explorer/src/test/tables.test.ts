import { expect, it } from "vitest";
import { render } from "../prerender";

it("ships column counts and visible narrow captions with the original table headings", () => {
  const paths = [
    "/people", "/systems", "/engagements", "/documents", "/departments", "/departments/TECH",
    "/engagements/ENG-003", "/engagements/ENG-004", "/people/EMP-000006", "/systems/SYS-002", "/workstreams/WS-003-INT",
  ];
  for (const path of paths) {
    const tables = [...render(path).html.matchAll(/<table([^>]*)>([\s\S]*?)<\/table>/g)];
    expect(tables.length, path).toBeGreaterThan(0);
    for (const [, attrs, table] of tables) {
      const headers = Array.from(table!.matchAll(/<th scope="col"[^>]*>([^<]+)<\/th>/g), (m) => m[1]);
      if (headers.length <= 3) {
        expect(table).not.toContain("data-label=");
        continue;
      }
      expect(attrs, path).toContain(`data-columns="${headers.length}"`);
      const cells = [...table!.matchAll(/<td\b([^>]*)>/g)];
      expect(cells.length % headers.length).toBe(0);
      for (const [i, cell] of cells.entries()) {
        const column = i % headers.length;
        const caption = /data-label="([^"]+)"/.exec(cell[1]!)?.[1];
        expect(caption, path).toBe(column && path !== "/people" ? headers[column] : undefined);
      }
    }
  }
});

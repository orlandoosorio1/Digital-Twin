import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { contract, portrait } from "./contract";
import { directions, routes } from "./pages";
import { pages, p, titles } from "./content";
const all = routes();
const decode = (s: string) => s.replaceAll("&amp;", "&").replaceAll("&#x27;", "'").replaceAll("&quot;", '"');
for (const k of directions)
  for (const page of pages)
    it(k + " / " + page, () => {
      const html = decode(renderToStaticMarkup(all[k + "-" + page]!.body));
      expect(html).toContain("<h1>" + titles[page] + "</h1>");
      if (page === "person") expect(html).toContain(portrait(p.employeeId));
      const text = html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");
      expect(contract(page).filter((x) => !text.includes(x))).toEqual([]);
    });

import {
  directory,
  roster,
  assignment,
  accounts,
  personNeeds,
  streams,
  staff,
  milestones,
  invoices,
  workNeeds,
  teams,
  groups,
} from "./content";
for (const k of directions.filter((k) => k !== "inventory")) {
  it(k + " preserves complete rows, in order", () => {
    for (const [key, expected] of Object.entries({
      people: [directory(roster.slice(0, 25))],
      person: [assignment, accounts, personNeeds],
      engagement: [streams, staff, milestones, invoices, workNeeds],
    })) {
      const html = decode(renderToStaticMarkup(all[k + "-" + key]!.body));
      const rows = Array.from(html.matchAll(/<tbody>([\s\S]*?)<\/tbody>/g), (m) => m[1]!).flatMap((body) =>
        body
          .split("</tr>")
          .filter(Boolean)
          .map((row) =>
            Array.from(row.matchAll(/<td[^>]*>(.*?)<\/td>/g), (cell) =>
              cell[1]!.replace(/<span class="cellLabel".*?<\/span>/, "").replace(/<[^>]*>/g, ""),
            ),
          ),
      );
      expect(rows).toEqual(expected.flatMap((g) => g.rows));
    }
  });
  it(k + " keys every practice and department count", () => {
    const home = decode(renderToStaticMarkup(all[k + "-home"]!.body));
    const text = home.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");
    for (const g of groups) expect(text).toContain(g.name + " " + g.members.length);
    const discs = [...home.matchAll(/<svg class="disc".*?<\/svg>/g)];
    expect(discs.map((m) => (m[0].match(/M-?\d/g) ?? []).length)).toEqual(teams.map((t) => t.size));
  });
}

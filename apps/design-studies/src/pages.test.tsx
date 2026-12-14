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
  c,
  id,
  orbit,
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

it("Register headlines agree with the people behind each drawing", () => {
  const text = (page: string) =>
    decode(renderToStaticMarkup(all["register-" + page]!.body))
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ");
  const assignments = c.activeAssignments;
  const onTeams = (ids: string[]) =>
    new Set(assignments.filter((a) => ids.includes(a.engagementId)).map((a) => a.employeeId)).size;
  const home = text("home");
  expect(home).toContain(
    onTeams(teams.slice(0, 3).map((t) => t.engagementId)) +
      " of " +
      new Set(assignments.map((a) => a.employeeId)).size +
      " people on client work",
  );
  expect(home).toContain(
    "remaining " +
      (teams.length - 3) +
      " teams account for " +
      onTeams(teams.slice(3).map((t) => t.engagementId)) +
      " people",
  );
  const counts = new Map<number, number>();
  for (const { depth } of orbit.nodes) counts.set(depth, (counts.get(depth) ?? 0) + 1);
  const [depth, members] = [...counts].sort((a, b) => b[1] - a[1])[0]!;
  expect(text("organization")).toContain(members + " people sit on ring " + depth);
  const crew = assignments.filter((a) => a.engagementId === id);
  expect(text("engagement")).toContain(
    onTeams([id]) +
      " people from " +
      new Set(crew.map((a) => c.employeeById.get(a.employeeId)!.departmentId)).size +
      " practices",
  );
});

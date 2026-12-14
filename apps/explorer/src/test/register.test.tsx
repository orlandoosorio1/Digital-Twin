import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { expect, it } from "vitest";
import { App } from "../App";
import { company } from "../data/snapshot";
import { activeTeam, practiceMix, statementOfWork } from "../data/queries";
import { formatCount } from "../data/labels";

function render(url: string) {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[url]}>
      <App />
    </MemoryRouter>,
  );
}

const text = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");

it("reports the workforce and the share of client staff in the three largest teams", () => {
  const home = text(render("/"));
  const sizes = company.engagements.map((e) => activeTeam(e.engagementId).length).sort((a, b) => b - a);
  const sum = (values: number[]) => values.reduce((total, size) => total + size, 0);
  expect(home).toContain(
    formatCount(company.employed.length) + " people across " + company.departments.length + " departments",
  );
  expect(home).toContain(sum(sizes.slice(0, 3)) + " of " + sum(sizes) + " people on client work");
});

it("counts reporting rings from the managing partner", () => {
  const counts = new Map<number, number>();
  for (const person of company.employed) {
    let manager = person.managerId;
    let depth = 0;
    while (manager && depth < company.employed.length) {
      depth++;
      manager = company.employeeById.get(manager)!.managerId;
    }
    counts.set(depth, (counts.get(depth) ?? 0) + 1);
  }
  const [ring, size] = [...counts].sort((a, b) => b[1] - a[1])[0]!;
  expect(text(render("/organization"))).toContain(size + " people sit on ring " + ring);
});

it("carries each team into its engagement and keeps agreement fields beside their values", () => {
  for (const { engagementId: id } of company.engagements) {
    const html = render("/engagements/" + id);
    const plate = html.match(/<figure class="team-plate">[\s\S]*?<\/figure>/)?.[0] ?? "";
    expect(plate.match(/M-?\d/g), id).toHaveLength(activeTeam(id).length);
    expect(plate.match(/data-practice=/g), id).toHaveLength(practiceMix(id).size);
    const sow = statementOfWork(id);
    if (sow) expect(render("/documents/" + id)).toContain("<dt>Agreement date</dt><dd>" + sow.agreementDate + "</dd>");
  }
});

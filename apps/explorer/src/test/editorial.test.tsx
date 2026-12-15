import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { App } from "../App";
import { activeTeam, practiceMix } from "../data/queries";
import { company } from "../data/snapshot";

function render(path: string) {
  return renderToString(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  ).replaceAll("<!-- -->", "");
}

describe("editorial content in server HTML", () => {
  it("draws one employee dot per current employee and labels every department", () => {
    const html = render("/");
    const field = html.slice(html.indexOf('class="field-art"'), html.indexOf("</figure>"));
    expect(field.match(/<circle /g)).toHaveLength(company.employed.length);
    for (const department of company.departments) {
      expect(field).toContain('href="/departments/' + department.departmentId + '"');
    }
    expect(html).toContain("As of December 31, 2026");
  });

  it("pre-renders a selectable orbit dot for each current employee and names it before hydration", () => {
    const html = render("/organization");
    const ids = Array.from(html.matchAll(/<circle data-person="([^"]+)"/g), (match) => match[1]);
    expect(ids.sort()).toEqual(company.employed.map((person) => person.employeeId).sort());
    const root = company.employed.find((person) => person.managerId === null)!;
    expect(html).toContain(`<title>${root.displayName}, ${root.jobTitle}</title>`);
  });

  it("draws every engagement as its team, one dot per person in a wedge for each practice", () => {
    const teams = render("/").match(/<li class="constellation"[\s\S]*?<\/li>/g) ?? [];
    expect(teams).toHaveLength(company.engagements.length);
    company.engagements.forEach((engagement, index) => {
      const team = teams[index]!;
      expect(team).toContain('href="/engagements/' + engagement.engagementId + '"');
      expect(team).toContain("<strong>" + activeTeam(engagement.engagementId).length + " people</strong>");
      for (const [department, count] of practiceMix(engagement.engagementId)) {
        const wedge = new RegExp('<path d="([^"]+)"[^>]*data-practice="' + department + '"').exec(team);
        expect(wedge?.[1]?.match(/M/g), department).toHaveLength(count);
        const name = company.departmentById.get(department)!.name.replaceAll("&", "&amp;");
        expect(team).toContain(count + " " + name);
      }
    });
  });

  it("serves one batch of People rows, and all rows when a filter returns fewer", () => {
    for (const [url, size] of [
      ["/people", 100],
      ["/people?status=left", 35],
    ] as const) {
      const html = render(url);
      const body = html.slice(html.indexOf("<tbody>"), html.indexOf("</tbody>"));
      // The first rows carry the attributes that let them settle in, so match the tag rather than its exact text.
      expect(body.match(/<tr[\s>]/g)).toHaveLength(size);
      expect(html.includes("See more ↓")).toBe(size === 100);
    }
  });

  it("draws a person's two lines as linked cards, and the reporting line alone off client work", () => {
    const html = render("/people/EMP-000006");
    const start = html.indexOf('<figure class="lines"');
    const figure = html.slice(start, html.indexOf("</figure>", start));
    expect(Array.from(figure.matchAll(/<span class="line-card-name">([^<]*)<\/span>/g), (m) => m[1])).toEqual([
      "Brett McDaniel",
      "Amir Mansour",
      "Sarah Jane Blackwell",
      "Kelly Scott",
      "Naomi Ferguson",
      "Anna Duffy",
      "Emily Wu",
      "María Elena García",
    ]);
    expect(figure).toContain("Both run through Sarah Jane Blackwell and Kelly Scott.");
    expect(figure).toContain('<span class="line-card-role">Line manager</span>');
    expect(figure).toContain('<span class="line-card-role">Delivery manager</span>');
    expect(figure).toContain('href="/people/EMP-000940"');
    expect(figure).not.toContain('href="/people/EMP-000006"');
    expect(figure).toContain('class="line-segment is-delivery"');

    const off = company.employed.find((e) => e.managerId && !company.currentAssignmentByEmployee.has(e.employeeId))!;
    const alone = render("/people/" + off.employeeId);
    expect(alone).toContain('<figure class="lines"');
    expect(alone).not.toContain("is-delivery");

    const head = company.employees.find((e) => e.managerId === null)!;
    expect(render("/people/" + head.employeeId)).not.toContain('class="lines"');
  });

  it("marks the parent engagement destination when reading a workstream", () => {
    expect(render("/workstreams/" + company.workstreams[0]!.workstreamId)).toMatch(
      /<a(?=[^>]*href="\/engagements")(?=[^>]*aria-current="page")[^>]*>Engagements<\/a>/,
    );
  });
});

describe("text alternatives", () => {
  it("separates a search result's name from its detail for screen readers and copying", () => {
    expect(render("/search?q=smith")).toMatch(/<\/a><span><span class="visually-hidden">: <\/span>/);
  });

  it("gives links no tooltip repeating their text, and keeps one only for text that may be cut short", () => {
    const html = render("/people");
    expect(html).not.toMatch(/<a [^>]*title=/);
    const cells = Array.from(html.matchAll(/<span class="cell-text[^"]*"(?: title="([^"]*)")?>([^<]*)<\/span>/g));
    expect(cells.length).toBeGreaterThan(100);
    for (const [, title, text] of cells) {
      if (text!.replaceAll("&amp;", "&").length <= 18) expect(title, text).toBeUndefined();
      else expect(title, text).toBe(text);
    }
  });
});

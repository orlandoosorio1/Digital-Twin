import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { App } from "../App";
import { company } from "../data/snapshot";
import { render, routes, sectionTitles } from "../prerender";

function serverHtml(url: string) {
  return renderToString(
    <MemoryRouter initialEntries={[url]}>
      <App />
    </MemoryRouter>,
  ).replaceAll("<!-- -->", "");
}

describe("pre-rendered pages", () => {
  it("lists every page with a fixed address once", () => {
    const list = routes();
    expect(new Set(list).size).toBe(list.length);
    expect(list).toContain("/");
    expect(list).toContain("/search");
    const count = (prefix: string) => list.filter((route) => route.startsWith(prefix)).length;
    expect(count("/people/")).toBe(company.employees.length);
    expect(count("/departments/")).toBe(company.departments.length);
    expect(count("/workstreams/")).toBe(company.workstreams.length);
    expect(count("/systems/")).toBe(company.systems.length);
    expect(count("/engagements/")).toBe(company.engagements.length);
  });

  it("gives each page its tab title", () => {
    expect(render("/").title).toBe("Overview · Osorio Explorer");
    expect(render("/people").title).toBe("People · Osorio Explorer");
    const person = company.employees[0]!;
    expect(render(`/people/${person.employeeId}`).title).toBe(`${person.displayName} · Osorio Explorer`);
  });

  it("includes the contents list of a page with three or more sections, in heading order", () => {
    const engagement = company.engagements[0]!;
    const { html } = render(`/engagements/${engagement.engagementId}`);
    const sections = sectionTitles(html);
    expect(sections.length).toBeGreaterThanOrEqual(3);
    const start = html.indexOf('aria-label="On this page"');
    expect(start).toBeGreaterThan(-1);
    const contents = html.slice(start, html.indexOf("</nav>", start));
    const labels = Array.from(
      contents.matchAll(/<button type="button"(?: aria-current="location")?>([^<]*)<\/button>/g),
    );
    expect(labels.map((match) => match[1]!.replaceAll("&amp;", "&"))).toEqual(sections);
    // Without the pre-renderer's list, a server render has no page to read headings from, and shows none.
    expect(serverHtml(`/engagements/${engagement.engagementId}`)).not.toContain('aria-label="On this page"');
  });

  it("reads section titles as the browser would", () => {
    expect(
      sectionTitles('<main><h2 class="x">Finance &amp; Legal</h2><h2>People<!-- --> (3)</h2></main><h2>No</h2>'),
    ).toEqual(["Finance & Legal", "People (3)"]);
  });
});

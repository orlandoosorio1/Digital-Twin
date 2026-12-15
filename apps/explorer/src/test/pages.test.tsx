import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { App } from "../App";
import { company } from "../data/snapshot";

function render(url: string): string {
  return renderToString(
    <MemoryRouter initialEntries={[url]}>
      <App />
    </MemoryRouter>,
  );
}

const unescape = (html: string) =>
  html
    .replace(/<!-- -->/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"');

/** Each listed URL must render without error and show its title as the page heading. */
function expectHeading(url: string, heading: string) {
  const html = unescape(render(url));
  expect(html, url).toContain(`<h1>${heading}</h1>`);
  expect(html, url).not.toContain("<h1>Not found</h1>");
}

// Rendering all ~1,100 detail pages (system pages list up to 1,040 account holders) takes several seconds.
describe("every page renders", { timeout: 60_000 }, () => {
  it("renders the list pages", () => {
    expectHeading("/", company.manifest.companyName);
    for (const [url, heading] of [
      ["/people", "People"],
      ["/people?status=left", "People"],
      ["/organization", "Organization"],
      ["/departments", "Departments"],
      ["/engagements", "Engagements"],
      ["/systems", "Systems"],
      ["/systems?tier=1", "Systems"],
      ["/documents", "Documents"],
      ["/search?q=pittsburgh", "Search"],
    ] as const) {
      expectHeading(url, heading);
    }
  });

  it("renders a page for every person", () => {
    for (const e of company.employees) expectHeading(`/people/${e.employeeId}`, e.displayName);
  });

  it("renders a page for every department, engagement, workstream, system and document", () => {
    for (const d of company.departments) expectHeading(`/departments/${d.departmentId}`, d.name);
    for (const e of company.engagements) expectHeading(`/engagements/${e.engagementId}`, e.name);
    for (const w of company.workstreams) expectHeading(`/workstreams/${w.workstreamId}`, w.name);
    for (const s of company.systems) expectHeading(`/systems/${s.systemId}`, s.name);
    for (const e of company.engagements) {
      expectHeading(`/documents/${e.engagementId}`, `${company.clientById.get(e.clientId)?.name} — ${e.name}`);
    }
  });

  it("shows Not found for unknown IDs and paths", () => {
    for (const url of ["/people/EMP-999999", "/engagements/ENG-999", "/systems/nope", "/no-such-page"]) {
      expect(render(url), url).toContain("<h1>Not found</h1>");
    }
  });

  it("filters the people directory from the URL", () => {
    // The count rolls over when a filter changes it, so its number sits in spans: read the text without them.
    const text = (url: string) => unescape(render(url)).replace(/<\/?span[^>]*>/g, "");
    expect(text("/people?status=left")).toContain("<p>35 people</p>");
    expect(text("/people")).toContain("<p>1,000 people</p>");
  });
});

import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { App } from "./App";
import { MIN_SECTIONS, ServerSections } from "./components/OnThisPage";
import { documentTitle, takeServerTitle } from "./components/Page";
import { statementOfWork } from "./data/queries";
import { company } from "./data/snapshot";

export { matchedPage } from "./App";
export { metadata } from "./metadata";

/**
 * Server rendering for the build (plugins/prerender.ts), which writes each page with a fixed address as its own HTML
 * file. Filtered lists and search results depend on the query string, so the browser draws those.
 */
export function routes(): string[] {
  return [
    "/",
    "/people",
    "/organization",
    "/departments",
    "/engagements",
    "/systems",
    "/documents",
    "/simulations",
    "/search",
    ...company.employees.map((e) => `/people/${e.employeeId}`),
    ...company.departments.map((d) => `/departments/${d.departmentId}`),
    ...company.engagements.map((e) => `/engagements/${e.engagementId}`),
    ...company.workstreams.map((w) => `/workstreams/${w.workstreamId}`),
    ...company.systems.map((s) => `/systems/${s.systemId}`),
    ...company.engagements.filter((e) => statementOfWork(e.engagementId)).map((e) => `/documents/${e.engagementId}`),
  ];
}

function renderApp(url: string, sections: string[] | null) {
  return renderToString(
    <ServerSections value={sections}>
      <MemoryRouter initialEntries={[url]}>
        <App />
      </MemoryRouter>
    </ServerSections>,
  );
}

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#x27;": "'" };

/** The text of each section heading (h2) in the main landmark, as the browser's textContent would give it. */
export function sectionTitles(html: string): string[] {
  const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
  return Array.from(main.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g), (match) =>
    match[1]!.replace(/<[^>]*>/g, "").replace(/&(amp|lt|gt|quot|#x27);/g, (entity) => ENTITIES[entity]!),
  );
}

/** One page's HTML and tab title. Pages with a contents list are rendered twice: once to find their sections. */
export function render(url: string): { html: string; title: string } {
  let html = renderApp(url, null);
  const sections = sectionTitles(html);
  if (sections.length >= MIN_SECTIONS) html = renderApp(url, sections);
  return { html, title: documentTitle(takeServerTitle()) };
}

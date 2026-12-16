import { describe, expect, it } from "vitest";
import { render, routes, sectionTitles } from "../prerender";
import { accountIndex, company } from "../data/snapshot";
import { buildPreview, staffGroups } from "../data/simulationPreview";
import { recentSince } from "../data/queries";

describe("Simulations and the first-visit guide", () => {
  it("offers the guide and library from existing pages without putting a modal over pre-rendered content", () => {
    const { html } = render("/people");
    expect(html).toContain("About this project");
    expect(html).not.toContain("welcome-title");
    // Full navigation, mobile menu and footer.
    expect(html.match(/href="\/simulations"/g)).toHaveLength(3);
  });

  it("pre-renders the eight scenario briefs under the three categories", () => {
    expect(routes()).toContain("/simulations");
    const { html, title } = render("/simulations");
    expect(title).toBe("Simulations · Osorio Explorer");
    expect(html).toContain("<h1>Simulations</h1>");
    const categories = ["System outages", "Billing delays", "Software costs"];
    expect(sectionTitles(html).slice(0, 3)).toEqual(categories);
    expect(Array.from(html.matchAll(/<optgroup label="([^"]+)"/g), ([, label]) => label)).toEqual(categories);
    const ids = Array.from(html.matchAll(/class="scenario-id">(S\d+)</g), ([, id]) => id);
    expect(Array.from(html.matchAll(/<input type="radio"[^>]*value="(S\d+)"/g), ([, id]) => id)).toEqual(ids);
    expect(Array.from(html.matchAll(/<option value="(S\d+)"/g), ([, id]) => id)).toEqual(ids);
    expect(ids.sort()).toEqual(["S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8"]);
  });

  it("asks about equivalent access and replacement seats without scoring the proposals", () => {
    const { html } = render("/simulations?scenario=S7");
    const review = html.match(/<article id="S7"[\s\S]*?<\/article>/)?.[0];
    expect(review).toContain("every current holder keeps equivalent access");
    expect(review).toContain("extra seats");
    expect(review).not.toMatch(/\$|\bUSD\b|annualSavingUsd|savingKeepingAccessUsd/);
  });

  it("selects the same single brief in the list and mobile picker for each shared link", () => {
    for (let index = 1; index <= 8; index++) {
      const id = "S" + index;
      const { html } = render("/simulations?scenario=" + id);
      expect(html.match(/data-selected="true"/g)).toHaveLength(1);
      expect(html).toContain(`<article id="${id}" class="scenario-brief on-field" data-selected="true"`);
      expect(html).toContain(`name="scenario" checked="" value="${id}"`);
      expect(html).toContain(`<option value="${id}" selected=""`);
    }
  });

  it("gives each brief a preview action and links to published records", () => {
    const { html } = render("/simulations");
    const briefs = html.match(/<article [^>]*>[\s\S]*?<\/article>/g) ?? [];
    expect(briefs).toHaveLength(8);
    const destinations = new Set(routes());
    for (const brief of briefs) {
      expect(brief).toMatch(/<button (?![^>]*disabled)[^>]*>Run simulation /);
      expect(brief).toContain("Preview only");
      const links = Array.from(brief.matchAll(/href="([^"]+)"/g), ([, href]) => new URL(href!, "https://example.com"));
      expect(links.length).toBeGreaterThan(0);
      for (const { pathname, searchParams } of links) {
        expect(destinations.has(pathname), pathname).toBe(true);
        const office = searchParams.get("office");
        if (office) expect(company.officeById.has(office)).toBe(true);
      }
    }
  });

  it("replaces the library with the selected scene while keeping the navigation and footer", () => {
    const { html: library } = render("/simulations");
    const briefs = library.matchAll(/<option value="(S\d+)"[^>]*>([^<]+)<\/option>/g);
    const seen: string[] = [];
    for (const [, id, name] of briefs) {
      seen.push(id!);
      const { html, title } = render("/simulations?run=" + id);
      expect(title).toBe(name + " · Osorio Explorer");
      expect(html).toContain('class="masthead"');
      expect(html).toContain('class="site-footer"');
      expect(html).toContain('aria-keyshortcuts="Escape">Exit Simulation');
      expect(html).toContain(`id="simulation-title" tabindex="-1">${name}</h1>`);
      expect(html).toContain('aria-label="Employee globe"');
      expect(html).toContain('aria-label="Group employees by"');
      expect(html).toContain('aria-label="Zoom in"');
      expect(html).toContain(id === "S7" ? "Show all accounts" : "Restore access");
      expect(html).toContain('class="simulation-open-people"');
      expect(html).not.toMatch(/Preview timeline|Playback speed|Event log|type="range"/);
      expect(html).not.toContain('class="simulation-library"');
      expect(html).not.toContain('aria-label="On this page"');
      expect(html).not.toContain("Run simulation");
    }
    expect(seen).toHaveLength(8);
  });

  it("starts with the brief's account holders and only offers system selection for multi-system scenarios", () => {
    const { html } = render("/simulations?run=S1");
    expect(html).toContain('data-broken="true"');
    expect(html).toContain("Identity and access");
    expect(html).toContain("View all 179 people");
    expect(html).not.toContain("System to inspect");
    expect(render("/simulations?run=S8").html).toContain("All 3 systems");
    const review = render("/simulations?run=S7").html;
    expect(review).toContain("All 30 systems");
    expect(review).not.toContain("Disconnected");
    expect(render("/simulations?run=S4").html).toContain("No client assignments");
  });

  it("keeps the library usable for a missing or unknown scenario", () => {
    for (const path of ["/simulations", "/simulations?run=unknown", "/simulations?scenario=nope"]) {
      const { html } = render(path);
      expect(html).toContain('class="simulation-library"');
      expect(html).toContain('<option value="S1" selected="">Pittsburgh sign-in outage</option>');
      expect(html).not.toContain("Exit Simulation");
    }
  });
});

describe("Interactive simulation scope", () => {
  const officeId = "OFF-PIT";
  const preview = buildPreview({ officeId, systemIds: ["SYS-002"] });

  it("limits the globe to the office's account holders and accounts for every project member", () => {
    const local = company.employed.filter((p) => p.officeId === officeId);
    expect(preview.staff).toEqual(local);
    const projects = new Set(
      company.activeAssignments
        .filter((a) => local.some((p) => p.employeeId === a.employeeId))
        .map((a) => a.engagementId),
    );
    expect(preview.projects.map((p) => p.id).sort()).toEqual([...projects].sort());
    for (const { id, total, members } of preview.projects) {
      const team = new Set(company.activeAssignments.filter((a) => a.engagementId === id).map((a) => a.employeeId));
      expect(total).toBe(team.size);
      expect(members).toEqual(local.filter((p) => team.has(p.employeeId)));
    }
    expect(preview.unassigned.members).toHaveLength(39);
  });

  it("keeps the same people when exploring by project, department or location", () => {
    for (const group of [preview, buildPreview({}), buildPreview({ systemIds: ["SYS-008"] }), buildPreview({}, true)]) {
      for (const key of ["projects", "departments", "locations"] as const) {
        const groups = staffGroups(group, key);
        expect(new Set(groups.flatMap((item) => item.members))).toEqual(new Set(group.staff));
        expect(groups.every((item) => item.members.length > 0 && item.total >= item.members.length)).toBe(true);
      }
    }
  });

  it("counts current employees once across services and excludes former employees", () => {
    for (const systemIds of [["SYS-003", "SYS-015", "SYS-016"], ["SYS-008"]]) {
      const group = buildPreview({ systemIds });
      const accounts = new Set(accountIndex().accounts.filter((a) => systemIds.includes(a.systemId)).map((a) => a.employeeId));
      expect(group.staff).toEqual(company.employed.filter((p) => accounts.has(p.employeeId)));
      expect(group.systems.map((s) => s.systemId)).toEqual(systemIds);
    }
  });

  it("limits the review to inactive accounts in each selected system, including an empty result", () => {
    for (const { systemId } of company.systems) {
      const inactive = buildPreview({ systemIds: [systemId] }, true);
      const matches = new Set(
        accountIndex().accounts
          .filter((a) => a.systemId === systemId && (!a.lastActiveDate || a.lastActiveDate < recentSince))
          .map((a) => a.employeeId),
      );
      expect(inactive.staff).toEqual(company.employed.filter((p) => matches.has(p.employeeId)));
    }
    expect(buildPreview({}).systems).toEqual(company.systems);
    expect(buildPreview({}).staff).toEqual(company.employed);
    expect(staffGroups(buildPreview({ systemIds: [] }), "projects")).toEqual([]);
  });
});

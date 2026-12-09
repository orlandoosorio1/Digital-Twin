import type { Company } from "./model";

export interface SearchHit {
  to: string;
  label: string;
  detail: string;
}

export interface SearchGroup {
  title: string;
  hits: SearchHit[];
}

/** Lower case without accents, so "Garcia" finds "García". */
export const normalize = (value: string) => value.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Case- and accent-insensitive matching of every word in the query against names and IDs. */
export function search(company: Company, query: string): SearchGroup[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const matches = (...fields: (string | null | undefined)[]) => {
    const haystack = normalize(fields.filter(Boolean).join(" "));
    return words.every((word) => haystack.includes(word));
  };

  const groups: SearchGroup[] = [
    {
      title: "People",
      hits: company.employees
        .filter((e) => matches(e.displayName, e.employeeId))
        .sort((a, b) => a.displayName.localeCompare(b.displayName))
        .map((e) => ({
          to: `/people/${e.employeeId}`,
          label: e.displayName,
          detail: `${e.jobTitle}, ${company.departmentById.get(e.departmentId)?.name ?? e.departmentId}`,
        })),
    },
    {
      title: "Engagements and clients",
      hits: company.engagements
        .filter((e) => {
          const client = company.clientById.get(e.clientId);
          const sponsor = company.sponsorById.get(e.sponsorId);
          return matches(e.name, e.engagementId, e.engagementCode, client?.name, client?.clientId, sponsor?.displayName);
        })
        .map((e) => ({
          to: `/engagements/${e.engagementId}`,
          label: e.name,
          detail: `${company.clientById.get(e.clientId)?.name ?? e.clientId} · ${e.engagementCode}`,
        })),
    },
    {
      title: "Workstreams",
      hits: company.workstreams
        .filter((w) => matches(w.name, w.workstreamId))
        .map((w) => ({
          to: `/workstreams/${w.workstreamId}`,
          label: w.name,
          detail: company.engagementById.get(w.engagementId)?.name ?? w.engagementId,
        })),
    },
    {
      title: "Systems",
      hits: company.systems
        .filter((s) => matches(s.name, s.systemId, s.vendor, s.capability))
        .map((s) => ({ to: `/systems/${s.systemId}`, label: s.name, detail: `${s.capability} · ${s.vendor}` })),
    },
    {
      title: "Departments",
      hits: company.departments
        .filter((d) => matches(d.name, d.departmentId))
        .map((d) => ({
          to: `/departments/${d.departmentId}`,
          label: d.name,
          detail: d.kind === "practice" ? "Client practice" : "Internal department",
        })),
    },
  ];
  return groups.filter((group) => group.hits.length > 0);
}

import * as d from "./content";
import { people } from "@explorer/data/labels";
import { avatarBase } from "virtual:avatars";
export const portrait = (id: string) => "." + avatarBase + id + ".svg";
const cells = (g: d.Grid) => [...g.heads, ...g.rows.flat()];
const key = d.groups.flatMap((g) => [g.name, String(g.members.length)]);
const facts: Record<d.Page, string[]> = {
  home: [
    ...key,
    ...d.figures.flat(),
    ...d.practices.flatMap((g) => [g.name, String(g.total)]),
    ...d.teams.flatMap((t) => [
      t.name,
      t.client,
      t.engagementCode,
      people(t.size),
      t.standing,
      ...t.order.map(([code, n]) => code + " " + n),
    ]),
    "People",
    "Engagements",
    "Systems",
    "Documents",
  ],
  people: [...d.filters.flat(), people(d.roster.length), ...cells(d.directory(d.roster.slice(0, 25))), "See more"],
  person: [
    ...d.profile,
    ...d.bio.flat(),
    "Reporting",
    ...d.roles.flatMap((n) => [n.name, n.role]),
    ...d.management.flat(),
    d.reports,
    ...d.deliveryStaff,
    ...cells(d.assignment),
    "Systems",
    d.owned,
    ...cells(d.accounts),
    ...cells(d.personNeeds),
  ],
  engagement: [
    ...d.meta,
    ...d.sections,
    ...d.client.flat(),
    ...d.leadership.flat(),
    d.e.scope,
    ...d.status.flat(),
    ...cells(d.streams),
    d.staffCount,
    ...cells(d.staff),
    ...d.terms.flat(),
    "Milestones",
    ...(d.milestones.rows.length ? cells(d.milestones) : ["No billing milestones"]),
    "Invoices",
    ...cells(d.invoices),
    ...cells(d.workNeeds),
  ],
  statement: [
    ...d.sow.blocks.flatMap((b) =>
      b.kind === "heading"
        ? [b.text]
        : b.kind === "list"
          ? b.items
          : b.kind === "paragraph"
            ? b.lines
            : [...b.header, ...b.rows.flat()],
    ),
    ...d.related.flat(),
  ],
  organization: [
    d.orgIntro,
    d.root.person.displayName,
    d.root.person.jobTitle,
    d.dept(d.root.person.departmentId),
    d.direct,
    d.below,
    ...key,
  ],
};
export const contract = (page: d.Page) => [d.titles[page], d.asOf, ...facts[page]];
export function Inventory({ page }: { page: d.Page }) {
  const [title, ...rows] = contract(page);
  return (
    <main>
      <h1>{title}</h1>
      {page === "person" && <img width="100" alt="" src={portrait(d.p.employeeId)} />}
      <ol>
        {rows.map((v, i) => (
          <li key={i}>{v}</li>
        ))}
      </ol>
    </main>
  );
}

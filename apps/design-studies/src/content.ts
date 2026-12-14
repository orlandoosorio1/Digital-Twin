import { company as c, SNAPSHOT_FOLDER } from "@explorer/data/snapshot";
import type { Employee, EngagementSystem } from "@explorer/data/model";
import {
  formatCount,
  formatUsd,
  formatUsdCents,
  formatPercent,
  people,
  JOB_LEVEL,
  EFFECT,
  BILLING_TYPE,
  WORK_ENVIRONMENT,
  INVOICE_STATUS,
  MILESTONE_STATUS,
  STAFFING_STATUS,
} from "@explorer/data/labels";
import {
  statusLabel,
  sortByName,
  deliveryPeriod,
  activeTeam,
  practiceMix,
  progress,
  statementOfWork,
  deliveryReports,
} from "@explorer/data/queries";
import {
  formatLongDate,
  formatDate as date,
  lastDay,
  daysBetween,
  duration,
  formatMonth,
} from "@explorer/data/dates";
import { layOutOrbit } from "@explorer/components/orbit";
import { reportingLine, deliveryLine, layOutLines } from "@explorer/components/lines";
export { c };
export const firm = c.manifest.companyName,
  asOf = formatLongDate(c.snapshotDate);
export const p = c.employeeById.get("EMP-000006")!,
  e = c.engagementById.get("ENG-003")!,
  id = e.engagementId;
export const sow = statementOfWork(id)!;
export const titles = {
  home: firm,
  people: "People",
  person: p.displayName,
  engagement: e.name,
  statement: sow.title,
  organization: "Organization",
};
export type Page = keyof typeof titles;
export const pages = Object.keys(titles) as Page[];
export const dept = (key: string) => c.departmentById.get(key)!.name;
const name = (key: string | null) => (key ? c.employeeById.get(key)!.displayName : "—");
const job = (key: string) => c.engagementById.get(key)!.name;
const stream = (key: string | null) => (key ? c.workstreamById.get(key)!.name : "Whole engagement");
const system = (key: string) => c.systemById.get(key)!.name;
export const groups = c.departments.map((d) => ({
  ...d,
  members: (c.employeesByDepartment.get(d.departmentId) ?? []).filter(c.isEmployed),
}));
export const teams = c.engagements
  .map((x) => {
    const mix = practiceMix(x.engagementId);
    const order = [...mix].sort(([a, n], [b, m]) =>
      a === x.leadDepartmentId ? -1 : b === x.leadDepartmentId ? 1 : m - n,
    );
    return {
      ...x,
      order,
      client: c.clientById.get(x.clientId)!.name,
      size: activeTeam(x.engagementId).length,
      standing: progress(x) ?? x.decemberPosition.split(/(?<=\.)\s/)[0]!.replace(/\.$/, ""),
    };
  })
  .sort((a, b) => b.size - a.size);
export const practices = groups
  .filter((d) => d.kind === "practice")
  .map((d) => ({
    ...d,
    total: teams.reduce((sum, t) => sum + (t.order.find(([k]) => k === d.departmentId)?.[1] ?? 0), 0),
  }));
export const working = new Set(c.activeAssignments.map((a) => a.employeeId)).size;
export const headcount = formatCount(c.employed.length);
export const figures = [
  [
    "Employees",
    headcount,
    working + " on client work",
    c.offices.filter((o) => o.kind !== "remote").length + " offices and remote staff",
    c.leavers.length + " left this quarter",
  ],
  [
    "Departments",
    String(groups.length),
    practices.length + " client practices",
    groups.length - practices.length + " internal departments",
  ],
  [
    "Client engagements",
    String(teams.length),
    formatUsd(teams.reduce((a, t) => a + t.contractValueUsd, 0)) + " in contract value",
  ],
  [
    "Systems",
    String(c.systems.length),
    formatUsd(c.systems.reduce((a, t) => a + t.annualCostUsd, 0)) + " in annual software costs",
  ],
] as const;
export const orbit = layOutOrbit(
    c.employed,
    groups.map((d) => d.departmentId),
  ),
  root = orbit.root;
export const direct = root.children.length + " direct reports",
  below = formatCount(root.descendants) + " in the reporting line";
export const ringCounts = orbit.rings.map((_, i) => orbit.nodes.filter((n) => n.depth === i).length);
export const orgIntro =
  "Line reporting from the managing partner at the centre, one ring for each level below. Delivery reporting on client work is shown on each engagement and person page.";
export const filters = [
  ["All departments", ...groups.map((d) => d.name)],
  ["All offices", ...c.offices.map((o) => o.name)],
  ["Everyone employed", ...Object.values(STAFFING_STATUS), "Left this quarter"],
];
export const roster = sortByName(c.employed);
export type Grid = { heads: string[]; rows: string[][]; numeric: number[] };
export function table(heads: string, rows: string[][], numeric: number[] = []): Grid {
  return { heads: heads.split("|"), rows, numeric };
}
export function directory(rows: Employee[]) {
  return table(
    "Name|Job title|Department|Level|Office|Status|Engagement",
    rows.map((r) => {
      const a = c.currentAssignmentByEmployee.get(r.employeeId);
      return [
        r.displayName,
        r.jobTitle,
        dept(r.departmentId),
        JOB_LEVEL[r.jobLevel],
        c.officeById.get(r.officeId)!.name,
        statusLabel(r),
        a ? job(a.engagementId) : "—",
      ];
    }),
  );
}
export type Facts = [string, string][];
const pid = p.employeeId;
export const profile = [p.jobTitle, pid, statusLabel(p)];
export const bio: Facts = [
  ["Department", dept(p.departmentId)],
  ["Level", JOB_LEVEL[p.jobLevel]],
  ["Specialty", p.specialty],
  ["Office", c.officeById.get(p.officeId)!.name],
  ["Started", date(p.employmentStart) + " (" + duration(p.employmentStart, c.snapshotDate) + ")"],
];
export const management: Facts = [
  ["Manager", name(p.managerId)],
  ["Manager’s manager", name(c.employeeById.get(p.managerId!)!.managerId)],
];
export const reporting = reportingLine(pid),
  delivery = deliveryLine(pid)!,
  lines = layOutLines(reporting, delivery.people);
export const roles = lines.nodes.map((n) => ({
  ...n,
  name: name(n.employeeId),
  role:
    n.employeeId === p.managerId
      ? "Line manager"
      : (delivery.roles.get(n.employeeId)?.join(" · ") ?? c.employeeById.get(n.employeeId)!.jobTitle),
}));
export const shared = lines.shared
  .filter((k) => k !== pid)
  .map(name)
  .join(" and ");
const current = c.currentAssignmentByEmployee.get(pid)!;
export const assignment = table(
  "Engagement|Workstream|Role|Delivery manager|Started|Ends",
  c.assignmentsByEmployee
    .get(pid)!
    .map((a) => [
      job(a.engagementId),
      stream(a.workstreamId),
      a.projectRole,
      name(a.deliveryManagerId),
      date(a.startDate),
      a.endDate ? "Last day " + date(lastDay(a.endDate)) : "Open-ended",
    ]),
);
export const reports = c.reportsByManager.get(pid)?.length
  ? c.reportsByManager
      .get(pid)!
      .map((r) => r.displayName)
      .join(", ")
  : "No direct reports.";
export const deliveryStaff = deliveryReports(pid).map((a) => name(a.employeeId));
export const owned =
  c.systemsByOwner
    .get(pid)
    ?.map((s) => s.name)
    .join(", ") || "Owns no systems.";
export const accounts = table(
  "System|Last used",
  c.accountsByEmployee
    .get(pid)!
    .map((a) => [system(a.systemId), a.lastActiveDate ? date(a.lastActiveDate) : "Never"])
    .sort((a, b) => a[0]!.localeCompare(b[0]!)),
);
function needs(rows: EngagementSystem[], whole: string) {
  return table(
    "System|Needed by|If it is down|Why",
    rows.map((r) => [
      system(r.systemId),
      r.workstreamId ? stream(r.workstreamId) : whole,
      EFFECT[r.effect],
      r.reason,
    ]),
  );
}
export const personNeeds = needs(
  c.needsByEngagement
    .get(current.engagementId)!
    .filter((n) => !n.workstreamId || n.workstreamId === current.workstreamId),
  "Whole engagement",
);
export const workNeeds = needs(c.needsByEngagement.get(id)!, "Whole team");
export const meta = [id, e.engagementCode, deliveryPeriod(e)];
const clientName = c.clientById.get(e.clientId)!,
  sponsor = c.sponsorById.get(e.sponsorId)!,
  contact = sponsor.displayName + ", " + sponsor.jobTitle;
export const client: Facts = [
  ["Client", clientName.name],
  ["Industry", clientName.industry],
  ["Sponsor", contact],
  ["Working environment", WORK_ENVIRONMENT[e.workEnvironment]],
];
export const leadership: Facts = [
  ["Accountable partner", name(e.partnerEmployeeId)],
  ["Delivery lead", name(e.deliveryLeadEmployeeId)],
  ["Lead practice", dept(e.leadDepartmentId)],
];
export const status: Facts = [
  ["Position at " + date(e.statusDate), e.decemberPosition],
  ["Next milestone", e.nextMilestone + " (" + date(e.nextMilestoneDate) + ")"],
  [
    "Schedule elapsed",
    formatPercent(daysBetween(e.startDate, c.snapshotDate) / daysBetween(e.startDate, e.endDate)),
  ],
];
if (progress(e)) status.splice(1, 0, ["Progress", progress(e)!]);
export const streams = table(
  "Workstream|Practice|Lead|Team",
  c.workstreamsByEngagement
    .get(id)!
    .map((w) => [
      w.name,
      dept(w.departmentId),
      name(w.leadEmployeeId),
      String(activeTeam(id, w.workstreamId).length),
    ]),
  [3],
);
const mix = practiceMix(id);
export const staffCount = people(activeTeam(id).length);
export const staff = table(
  "Practice|Planned|On the team",
  c.plannedByEngagement
    .get(id)!
    .filter((r) => r.plannedCount || mix.has(r.departmentId))
    .map((r) => [dept(r.departmentId), String(r.plannedCount), String(mix.get(r.departmentId) ?? 0)]),
  [1, 2],
);
export const bills = c.invoicesByEngagement.get(id)!,
  issued = bills.filter((b) => b.status !== "scheduled");
export const terms: Facts = [
  ["Billing", BILLING_TYPE[e.billingType]],
  ["Not-to-exceed value", formatUsd(e.contractValueUsd)],
  ["Rate discount", e.rateDiscountPct + "% off the standard rate card"],
  ["Payment terms", "Net " + e.paymentTermsDays + " days"],
  [
    "Invoiced in " + c.snapshotDate.slice(0, 4),
    formatUsdCents(issued.reduce((a, b) => a + b.amountUsd, 0)) + " across " + issued.length + " invoices",
  ],
];
export const milestones = table(
  "Milestone|Planned|Amount|Status|Accepted",
  (c.milestonesByEngagement.get(id) ?? []).map((m) => [
    m.name,
    date(m.plannedDate),
    formatUsd(m.amountUsd),
    MILESTONE_STATUS[m.status],
    date(m.achievedDate),
  ]),
  [2],
);
export const invoices = table(
  "Invoice|For|Hours|Amount|Issued|Due|Paid|Status",
  bills.map((b) => [
    b.invoiceId,
    "Time in " + formatMonth(b.periodStart!),
    b.billedHours?.toLocaleString("en-US") ?? "—",
    formatUsdCents(b.amountUsd),
    date(b.issueDate),
    date(b.dueDate),
    date(b.paidDate),
    INVOICE_STATUS[b.status],
  ]),
  [2, 3],
);
export const related: Facts = [
  ["Engagement", e.name],
  ["Client", clientName.name],
  ["Client sponsor", contact],
  leadership[0]!,
  leadership[1]!,
  ["Source file", SNAPSHOT_FOLDER + "/" + e.sowPath],
];
export const sections = [
  "Client",
  "Leadership",
  "Scope",
  "Status",
  "Workstreams",
  "Staffing",
  "Commercial terms",
  "Systems the work needs",
];

import { parseCsv } from "./csv";
import { coversDate } from "./dates";

/** Calendar date as written in the exports: YYYY-MM-DD, local to America/New_York. */
export type IsoDate = string;

export type JobLevel =
  | "executive"
  | "partner"
  | "director"
  | "manager"
  | "senior"
  | "consultant"
  | "associate"
  | "professional";

export type StaffingStatus =
  | "client_assigned"
  | "presales"
  | "between_assignments"
  | "training_or_leave"
  | "internal_operations";

export type Effect = "stops" | "slows";

export interface Employee {
  employeeId: string;
  displayName: string;
  departmentId: string;
  managerId: string | null;
  jobTitle: string;
  jobLevel: JobLevel;
  specialty: string;
  employmentStart: IsoDate;
  employmentEnd: IsoDate | null;
  /** Blank for people who left during the quarter. */
  staffingStatus: StaffingStatus | null;
  officeId: string;
}

export interface Department {
  departmentId: string;
  name: string;
  kind: "practice" | "internal";
  headEmployeeId: string;
}

export interface Office {
  officeId: string;
  name: string;
  kind: "headquarters" | "office" | "remote";
  city: string | null;
}

export interface Client {
  clientId: string;
  name: string;
  industry: string;
}

export interface Sponsor {
  sponsorId: string;
  clientId: string;
  displayName: string;
  jobTitle: string;
}

export interface Engagement {
  engagementId: string;
  engagementCode: string;
  name: string;
  clientId: string;
  sponsorId: string;
  leadDepartmentId: string;
  startDate: IsoDate;
  endDate: IsoDate;
  sowPath: string;
  scope: string;
  statusDate: IsoDate;
  decemberPosition: string;
  unitsComplete: number | null;
  unitsInScope: number | null;
  progressUnit: string | null;
  nextMilestone: string;
  nextMilestoneDate: IsoDate;
  partnerEmployeeId: string;
  deliveryLeadEmployeeId: string;
  billingType: "time_and_materials" | "fixed_fee";
  contractValueUsd: number;
  /** Applies to time and materials only. */
  rateDiscountPct: number | null;
  paymentTermsDays: number;
  workEnvironment: "firm" | "client";
}

export interface Workstream {
  workstreamId: string;
  engagementId: string;
  name: string;
  departmentId: string;
  purpose: string;
  leadEmployeeId: string;
  eligibleSpecialties: string[];
  contributorRole: string;
}

export interface Assignment {
  assignmentId: string;
  employeeId: string;
  engagementId: string;
  /** Blank for the partner and delivery lead, who sit across the whole engagement. */
  workstreamId: string | null;
  projectRole: string;
  deliveryManagerId: string | null;
  startDate: IsoDate;
  endDate: IsoDate | null;
  isPrimary: boolean;
}

export interface PlannedStaffing {
  engagementId: string;
  departmentId: string;
  plannedCount: number;
}

export interface Milestone {
  milestoneId: string;
  engagementId: string;
  name: string;
  plannedDate: IsoDate;
  amountUsd: number;
  status: "achieved" | "pending";
  achievedDate: IsoDate | null;
}

export interface Invoice {
  invoiceId: string;
  engagementId: string;
  basis: "time" | "milestone";
  milestoneId: string | null;
  periodStart: IsoDate | null;
  /** Excluded from the period, like every end date in the data. */
  periodEnd: IsoDate | null;
  billedHours: number | null;
  issueDate: IsoDate;
  dueDate: IsoDate;
  amountUsd: number;
  status: "paid" | "open" | "overdue" | "scheduled";
  paidDate: IsoDate | null;
}

export interface System {
  systemId: string;
  name: string;
  ownerDepartmentId: string;
  ownerEmployeeId: string;
  purpose: string;
  vendor: string;
  capability: string;
  /** 1 critical, 2 important, 3 standard. */
  tier: 1 | 2 | 3;
  pricingModel: "per_user" | "per_device" | "flat";
  annualCostUsd: number;
  seatsPurchased: number | null;
  /** Null for systems built in-house, which have no vendor contract to renew. */
  renewalDate: IsoDate | null;
  noticeDays: number | null;
  cancelByDate: IsoDate | null;
}

export interface Dependency {
  systemId: string;
  dependsOnSystemId: string;
  effect: Effect;
  note: string;
}

interface Account {
  employeeId: string;
  systemId: string;
  /** Null when the account has never been used. */
  lastActiveDate: IsoDate | null;
}

export interface EngagementSystem {
  engagementId: string;
  /** Null when the whole engagement team needs the system. */
  workstreamId: string | null;
  systemId: string;
  effect: Effect;
  reason: string;
}

export interface Manifest {
  companyName: string;
  snapshotDate: IsoDate;
  quarterStart: IsoDate;
  timeZone: string;
  currency: string;
}

/** Raw text of each export, keyed by file name, plus the statements of work keyed by `sows/ENG-xxx.md`. */
export interface SnapshotFiles {
  manifest: Manifest;
  csv: Record<string, string>;
  sows: Record<string, string>;
}

const text = (value: string | undefined): string => value ?? "";
const optional = (value: string | undefined): string | null => (value ? value : null);
const number = (value: string | undefined): number => {
  const parsed = Number(value);
  if (value === undefined || value === "" || Number.isNaN(parsed)) throw new Error(`Expected a number, got "${value}".`);
  return parsed;
};
const optionalNumber = (value: string | undefined): number | null => (value ? number(value) : null);

function rows(files: SnapshotFiles, name: string): Record<string, string>[] {
  const source = files.csv[name];
  if (source === undefined) throw new Error(`Missing export ${name}.`);
  return parseCsv(source);
}

function groupBy<T>(items: readonly T[], key: (item: T) => string | null): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const value = key(item);
    if (value === null) continue;
    const group = groups.get(value);
    if (group) group.push(item);
    else groups.set(value, [item]);
  }
  return groups;
}

function indexBy<T>(items: readonly T[], key: (item: T) => string): Map<string, T> {
  return new Map(items.map((item) => [key(item), item]));
}

/** Build both access lookups together, only for views that show accounts. */
export function buildAccountIndex(source: string) {
  const accounts: Account[] = parseCsv(source).map((r) => ({
    employeeId: text(r.employeeId),
    systemId: text(r.systemId),
    lastActiveDate: optional(r.lastActiveDate),
  }));
  return {
    accounts,
    accountsByEmployee: groupBy(accounts, (a) => a.employeeId),
    accountsBySystem: groupBy(accounts, (a) => a.systemId),
  };
}

export type AccountIndex = ReturnType<typeof buildAccountIndex>;

export type Company = ReturnType<typeof buildCompany>;

export function buildCompany(files: SnapshotFiles) {
  const { snapshotDate } = files.manifest;

  const employees: Employee[] = rows(files, "employees.csv").map((r) => ({
    employeeId: text(r.employeeId),
    displayName: text(r.displayName),
    departmentId: text(r.departmentId),
    managerId: optional(r.managerId),
    jobTitle: text(r.jobTitle),
    jobLevel: text(r.jobLevel) as JobLevel,
    specialty: text(r.specialty),
    employmentStart: text(r.employmentStart),
    employmentEnd: optional(r.employmentEnd),
    staffingStatus: optional(r.staffingStatus) as StaffingStatus | null,
    officeId: text(r.officeId),
  }));

  const departments: Department[] = rows(files, "departments.csv").map((r) => ({
    departmentId: text(r.departmentId),
    name: text(r.name),
    kind: text(r.kind) as Department["kind"],
    headEmployeeId: text(r.headEmployeeId),
  }));

  const offices: Office[] = rows(files, "offices.csv").map((r) => ({
    officeId: text(r.officeId),
    name: text(r.name),
    kind: text(r.kind) as Office["kind"],
    city: optional(r.city),
  }));

  const clients: Client[] = rows(files, "clients.csv").map((r) => ({
    clientId: text(r.clientId),
    name: text(r.name),
    industry: text(r.industry),
  }));

  const sponsors: Sponsor[] = rows(files, "sponsors.csv").map((r) => ({
    sponsorId: text(r.sponsorId),
    clientId: text(r.clientId),
    displayName: text(r.displayName),
    jobTitle: text(r.jobTitle),
  }));

  const engagements: Engagement[] = rows(files, "engagements.csv").map((r) => ({
    engagementId: text(r.engagementId),
    engagementCode: text(r.engagementCode),
    name: text(r.name),
    clientId: text(r.clientId),
    sponsorId: text(r.sponsorId),
    leadDepartmentId: text(r.leadDepartmentId),
    startDate: text(r.startDate),
    endDate: text(r.endDate),
    sowPath: text(r.sowPath),
    scope: text(r.scope),
    statusDate: text(r.statusDate),
    decemberPosition: text(r.decemberPosition),
    unitsComplete: optionalNumber(r.unitsComplete),
    unitsInScope: optionalNumber(r.unitsInScope),
    progressUnit: optional(r.progressUnit),
    nextMilestone: text(r.nextMilestone),
    nextMilestoneDate: text(r.nextMilestoneDate),
    partnerEmployeeId: text(r.partnerEmployeeId),
    deliveryLeadEmployeeId: text(r.deliveryLeadEmployeeId),
    billingType: text(r.billingType) as Engagement["billingType"],
    contractValueUsd: number(r.contractValueUsd),
    rateDiscountPct: optionalNumber(r.rateDiscountPct),
    paymentTermsDays: number(r.paymentTermsDays),
    workEnvironment: text(r.workEnvironment) as Engagement["workEnvironment"],
  }));

  const workstreams: Workstream[] = rows(files, "workstreams.csv").map((r) => ({
    workstreamId: text(r.workstreamId),
    engagementId: text(r.engagementId),
    name: text(r.name),
    departmentId: text(r.departmentId),
    purpose: text(r.purpose),
    leadEmployeeId: text(r.leadEmployeeId),
    eligibleSpecialties: text(r.eligibleSpecialties).split("|").filter(Boolean),
    contributorRole: text(r.contributorRole),
  }));

  const assignments: Assignment[] = rows(files, "assignments.csv").map((r) => ({
    assignmentId: text(r.assignmentId),
    employeeId: text(r.employeeId),
    engagementId: text(r.engagementId),
    workstreamId: optional(r.workstreamId),
    projectRole: text(r.projectRole),
    deliveryManagerId: optional(r.deliveryManagerId),
    startDate: text(r.startDate),
    endDate: optional(r.endDate),
    isPrimary: r.isPrimary === "true",
  }));

  const staffingPlan: PlannedStaffing[] = rows(files, "staffing_plan.csv").map((r) => ({
    engagementId: text(r.engagementId),
    departmentId: text(r.departmentId),
    plannedCount: number(r.plannedCount),
  }));

  const milestones: Milestone[] = rows(files, "billing_milestones.csv").map((r) => ({
    milestoneId: text(r.milestoneId),
    engagementId: text(r.engagementId),
    name: text(r.name),
    plannedDate: text(r.plannedDate),
    amountUsd: number(r.amountUsd),
    status: text(r.status) as Milestone["status"],
    achievedDate: optional(r.achievedDate),
  }));

  const invoices: Invoice[] = rows(files, "invoices.csv").map((r) => ({
    invoiceId: text(r.invoiceId),
    engagementId: text(r.engagementId),
    basis: text(r.basis) as Invoice["basis"],
    milestoneId: optional(r.milestoneId),
    periodStart: optional(r.periodStart),
    periodEnd: optional(r.periodEnd),
    billedHours: optionalNumber(r.billedHours),
    issueDate: text(r.issueDate),
    dueDate: text(r.dueDate),
    amountUsd: number(r.amountUsd),
    status: text(r.status) as Invoice["status"],
    paidDate: optional(r.paidDate),
  }));

  const systems: System[] = rows(files, "systems.csv").map((r) => ({
    systemId: text(r.systemId),
    name: text(r.name),
    ownerDepartmentId: text(r.ownerDepartmentId),
    ownerEmployeeId: text(r.ownerEmployeeId),
    purpose: text(r.purpose),
    vendor: text(r.vendor),
    capability: text(r.capability),
    tier: number(r.tier) as System["tier"],
    pricingModel: text(r.pricingModel) as System["pricingModel"],
    annualCostUsd: number(r.annualCostUsd),
    seatsPurchased: optionalNumber(r.seatsPurchased),
    renewalDate: optional(r.renewalDate),
    noticeDays: optionalNumber(r.noticeDays),
    cancelByDate: optional(r.cancelByDate),
  }));

  const dependencies: Dependency[] = rows(files, "system_dependencies.csv").map((r) => ({
    systemId: text(r.systemId),
    dependsOnSystemId: text(r.dependsOnSystemId),
    effect: text(r.effect) as Effect,
    note: text(r.note),
  }));

  const engagementSystems: EngagementSystem[] = rows(files, "engagement_systems.csv").map((r) => ({
    engagementId: text(r.engagementId),
    workstreamId: optional(r.workstreamId),
    systemId: text(r.systemId),
    effect: text(r.effect) as Effect,
    reason: text(r.reason),
  }));

  const employeeById = indexBy(employees, (e) => e.employeeId);
  const engagementById = indexBy(engagements, (e) => e.engagementId);

  const isEmployed = (employee: Employee): boolean =>
    coversDate(employee.employmentStart, employee.employmentEnd, snapshotDate);

  /** Active on the snapshot date: the assignment, the employment and the engagement all cover it. */
  const isActive = (assignment: Assignment): boolean => {
    const employee = employeeById.get(assignment.employeeId);
    const engagement = engagementById.get(assignment.engagementId);
    return (
      employee !== undefined &&
      engagement !== undefined &&
      coversDate(assignment.startDate, assignment.endDate, snapshotDate) &&
      isEmployed(employee) &&
      coversDate(engagement.startDate, engagement.endDate, snapshotDate)
    );
  };

  const employed = employees.filter(isEmployed);
  const leavers = employees.filter((e) => e.employmentEnd !== null && e.employmentEnd <= snapshotDate);
  const activeAssignments = assignments.filter(isActive);
  const currentAssignmentByEmployee = indexBy(
    activeAssignments.filter((a) => a.isPrimary),
    (a) => a.employeeId,
  );

  // Statements of work are keyed by the engagement's sowPath, e.g. "sows/ENG-003.md".
  const sowByEngagement = new Map<string, string>();
  for (const engagement of engagements) {
    const sow = files.sows[engagement.sowPath];
    if (sow !== undefined) sowByEngagement.set(engagement.engagementId, sow);
  }

  return {
    manifest: files.manifest,
    snapshotDate,

    employees,
    departments,
    offices,
    clients,
    sponsors,
    engagements,
    workstreams,
    assignments,
    staffingPlan,
    milestones,
    invoices,
    systems,
    dependencies,
    engagementSystems,

    employed,
    leavers,
    activeAssignments,
    isEmployed,
    isActive,

    employeeById,
    departmentById: indexBy(departments, (d) => d.departmentId),
    officeById: indexBy(offices, (o) => o.officeId),
    clientById: indexBy(clients, (c) => c.clientId),
    sponsorById: indexBy(sponsors, (s) => s.sponsorId),
    engagementById,
    workstreamById: indexBy(workstreams, (w) => w.workstreamId),
    systemById: indexBy(systems, (s) => s.systemId),
    milestoneById: indexBy(milestones, (m) => m.milestoneId),
    sowByEngagement,

    /** Current line reports of each manager; leavers are left out. */
    reportsByManager: groupBy(employed, (e) => e.managerId),
    employeesByDepartment: groupBy(employees, (e) => e.departmentId),
    currentAssignmentByEmployee,
    assignmentsByEmployee: groupBy(assignments, (a) => a.employeeId),
    assignmentsByEngagement: groupBy(assignments, (a) => a.engagementId),
    assignmentsByWorkstream: groupBy(assignments, (a) => a.workstreamId),
    workstreamsByEngagement: groupBy(workstreams, (w) => w.engagementId),
    plannedByEngagement: groupBy(staffingPlan, (p) => p.engagementId),
    milestonesByEngagement: groupBy(milestones, (m) => m.engagementId),
    invoicesByEngagement: groupBy(invoices, (i) => i.engagementId),
    systemsByOwner: groupBy(systems, (s) => s.ownerEmployeeId),
    systemsByDepartment: groupBy(systems, (s) => s.ownerDepartmentId),
    dependenciesOf: groupBy(dependencies, (d) => d.systemId),
    dependentsOf: groupBy(dependencies, (d) => d.dependsOnSystemId),
    needsByEngagement: groupBy(engagementSystems, (n) => n.engagementId),
    needsBySystem: groupBy(engagementSystems, (n) => n.systemId),
  };
}

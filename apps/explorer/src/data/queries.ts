import { addDays, formatDate, lastDay } from "./dates";
import { STAFFING_STATUS } from "./labels";
import type { Assignment, Employee, Engagement } from "./model";
import { byEmployee } from "./order";
import { company } from "./snapshot";
import { parseStatementOfWork, type StatementOfWork } from "./sow";

/** The live description shared by the employee globe and reporting orbit. */
export function describeEmployee(id: string) {
  const person = company.employeeById.get(id);
  if (!person) return "";
  return [person.displayName, person.jobTitle, company.departmentById.get(person.departmentId)?.name]
    .filter(Boolean)
    .join(", ");
}

export function sortByName(employees: Employee[]): Employee[] {
  return [...employees].sort(byEmployee);
}

/** Active assignments on an engagement, optionally narrowed to one workstream. */
export function activeTeam(engagementId: string, workstreamId?: string): Assignment[] {
  const assignments = workstreamId
    ? (company.assignmentsByWorkstream.get(workstreamId) ?? [])
    : (company.assignmentsByEngagement.get(engagementId) ?? []);
  return assignments.filter(company.isActive);
}

/** People on the engagement on the snapshot date, counted by home department. */
export function practiceMix(engagementId: string): Map<string, number> {
  const counts = new Map<string, number>();
  for (const assignment of activeTeam(engagementId)) {
    const department = company.employeeById.get(assignment.employeeId)?.departmentId;
    if (department) counts.set(department, (counts.get(department) ?? 0) + 1);
  }
  return counts;
}

export function hasLeft(employee: Employee): boolean {
  return employee.employmentEnd !== null && employee.employmentEnd <= company.snapshotDate;
}

/** "On client work", or "Left: last day Nov 13, 2026" for leavers. */
export function statusLabel(employee: Employee): string {
  if (hasLeft(employee) && employee.employmentEnd) return `Left: last day ${formatDate(lastDay(employee.employmentEnd))}`;
  return employee.staffingStatus ? STAFFING_STATUS[employee.staffingStatus] : "—";
}

/** "Mar 2, 2026 – Oct 31, 2027", printing the last day rather than the excluded end date. */
export function deliveryPeriod(engagement: Engagement): string {
  return `${formatDate(engagement.startDate)} – ${formatDate(lastDay(engagement.endDate))}`;
}

/** "18 of 80 branches live", or null for narrative-only progress. */
export function progress(engagement: Engagement): string | null {
  const { unitsComplete, unitsInScope, progressUnit } = engagement;
  if (unitsComplete === null || unitsInScope === null || progressUnit === null) return null;
  return `${unitsComplete} of ${unitsInScope} ${progressUnit}`;
}

/** First day of the 90-day look-back used for "recently used" counts: October 2, 2026. */
export const recentSince = addDays(company.snapshotDate, -90);

const statements = new Map<string, StatementOfWork>();

export function statementOfWork(engagementId: string): StatementOfWork | null {
  const cached = statements.get(engagementId);
  if (cached) return cached;
  const text = company.sowByEngagement.get(engagementId);
  if (text === undefined) return null;
  const parsed = parseStatementOfWork(text);
  statements.set(engagementId, parsed);
  return parsed;
}

/** Delivery reports: people whose active assignment names this person as delivery manager. */
export function deliveryReports(employeeId: string): Assignment[] {
  return company.activeAssignments.filter((a) => a.deliveryManagerId === employeeId);
}

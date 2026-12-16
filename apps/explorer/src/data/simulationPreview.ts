import type { Employee } from "./model";
import { recentSince } from "./queries";
import { accountIndex, company } from "./snapshot";

/** The public brief defines which accounts to inspect. No scenario results are loaded. */
export type PreviewScope = {
  systemIds?: readonly string[];
  officeId?: string;
};

export type GroupBy = "projects" | "departments" | "locations";

export type StaffGroup = {
  id: string;
  name: string;
  members: Employee[];
  total: number;
  departmentId?: string;
};

/** An employee with more than one matching account is still a single dot. */
export function buildPreview({ systemIds, officeId }: PreviewScope, inactiveOnly = false) {
  const systems = company.systems.filter(({ systemId }) => !systemIds || systemIds.includes(systemId));
  const office = officeId ? company.officeById.get(officeId) : undefined;
  const { accountsBySystem } = accountIndex();
  const accounts = new Set(
    systems.flatMap(({ systemId }) =>
      (accountsBySystem.get(systemId) ?? [])
        .filter((a) => !inactiveOnly || a.lastActiveDate === null || a.lastActiveDate < recentSince)
        .map((a) => a.employeeId),
    ),
  );
  const staff = company.employed.filter(
    (person) => (!officeId || person.officeId === officeId) && accounts.has(person.employeeId),
  );
  const assigned = new Set(company.activeAssignments.map((a) => a.employeeId));
  const projects: StaffGroup[] = company.engagements
    .map(({ engagementId, name, leadDepartmentId }) => {
      const team = new Set(
        (company.assignmentsByEngagement.get(engagementId) ?? []).filter(company.isActive).map((a) => a.employeeId),
      );
      return {
        id: engagementId,
        name,
        departmentId: leadDepartmentId,
        total: team.size,
        members: staff.filter((person) => team.has(person.employeeId)),
      };
    })
    .filter((group) => group.members.length > 0);
  const unassigned: StaffGroup = {
    id: "unassigned",
    name: "No client project",
    members: staff.filter((person) => !assigned.has(person.employeeId)),
    total: company.employed.filter((person) => !assigned.has(person.employeeId)).length,
  };

  return { systems, office, staff, projects, unassigned };
}

export type Preview = ReturnType<typeof buildPreview>;

/** Denominators describe the whole team, including people outside the highlighted set. */
export function staffGroups(preview: Preview, by: GroupBy): StaffGroup[] {
  if (by === "projects") {
    return preview.unassigned.members.length ? [...preview.projects, preview.unassigned] : preview.projects;
  }
  const groups =
    by === "locations"
      ? company.offices.map(({ officeId, name }) => ({ id: officeId, name }))
      : company.departments.map(({ departmentId, name }) => ({ id: departmentId, name, departmentId }));
  const key = by === "locations" ? "officeId" : "departmentId";
  return groups
    .map((group) => ({
      ...group,
      total: company.employed.filter((person) => person[key] === group.id).length,
      members: preview.staff.filter((person) => person[key] === group.id),
    }))
    .filter((group) => group.members.length > 0);
}

import { company } from "./snapshot";

/** The person's line managers from the top of the firm down, ending with the person. */
export function reportingLine(employeeId: string): string[] {
  const line: string[] = [];
  const seen = new Set<string>();
  let id: string | null = employeeId;
  while (id !== null && !seen.has(id)) {
    const employee = company.employeeById.get(id);
    if (!employee) break;
    seen.add(id);
    line.push(id);
    id = employee.managerId;
  }
  return line.reverse();
}

type DeliveryRole = "Accountable partner" | "Delivery lead" | "Workstream lead" | "Delivery manager";

interface DeliveryLine {
  engagementId: string;
  workstreamId: string | null;
  /** From the accountable partner down, ending with the person. */
  people: string[];
  /** Each person's roles on this work, apart from the person themselves. One person can hold several. */
  roles: Map<string, DeliveryRole[]>;
}

/**
 * Who directs the person's current client work: the engagement's accountable partner, its delivery lead, the lead
 * of their workstream and their delivery manager, in that order, each once. The line stops where it reaches the
 * person, so a workstream lead's line ends at them. Null when they are not on client work, or lead it themselves.
 */
export function deliveryLine(employeeId: string): DeliveryLine | null {
  const assignment = company.currentAssignmentByEmployee.get(employeeId);
  if (!assignment) return null;
  const engagement = company.engagementById.get(assignment.engagementId);
  if (!engagement) return null;
  const workstream = assignment.workstreamId ? company.workstreamById.get(assignment.workstreamId) : undefined;
  const chain: [string | null | undefined, DeliveryRole][] = [
    [engagement.partnerEmployeeId, "Accountable partner"],
    [engagement.deliveryLeadEmployeeId, "Delivery lead"],
    [workstream?.leadEmployeeId, "Workstream lead"],
    [assignment.deliveryManagerId, "Delivery manager"],
  ];
  const people: string[] = [];
  const roles = new Map<string, DeliveryRole[]>();
  for (const [id, role] of chain) {
    if (!id || !company.employeeById.has(id)) continue;
    if (id === employeeId) break;
    if (!roles.has(id)) {
      people.push(id);
      roles.set(id, []);
    }
    roles.get(id)?.push(role);
  }
  if (people.length === 0) return null;
  return {
    engagementId: engagement.engagementId,
    workstreamId: assignment.workstreamId,
    people: [...people, employeeId],
    roles,
  };
}

import { describe, expect, it } from "vitest";
import { lastDay } from "../data/dates";
import { activeTeam, describeEmployee, practiceMix, statementOfWork } from "../data/queries";
import { search } from "../data/search";
import { accountIndex, company } from "../data/snapshot";

/** The figures the README and data dictionary publish; the explorer must reproduce them from the CSVs. */
describe("published figures", () => {
  it("counts the firm as the README does", () => {
    expect(company.employed).toHaveLength(1000);
    expect(company.leavers).toHaveLength(35);
    expect(company.departments).toHaveLength(13);
    expect(company.departments.filter((d) => d.kind === "practice")).toHaveLength(6);
    expect(company.engagements).toHaveLength(7);
    expect(company.workstreams).toHaveLength(34);
    expect(company.systems).toHaveLength(30);
    expect(accountIndex().accounts).toHaveLength(12_483);
    expect(company.invoices).toHaveLength(32);
    expect(company.engagements.reduce((sum, e) => sum + e.contractValueUsd, 0)).toBe(354_890_000);
    expect(company.systems.reduce((sum, s) => sum + s.annualCostUsd, 0)).toBe(3_393_840);
  });

  it("finds 650 people on client work, one primary assignment each, matching their staffing status", () => {
    const onClientWork = company.activeAssignments.map((a) => a.employeeId);
    expect(onClientWork).toHaveLength(650);
    expect(new Set(onClientWork).size).toBe(650);
    const assigned = company.employed.filter((e) => e.staffingStatus === "client_assigned").map((e) => e.employeeId);
    expect(new Set(onClientWork)).toEqual(new Set(assigned));
  });

  it("gives every engagement a team equal to the sum of its practice mix", () => {
    for (const engagement of company.engagements) {
      const mix = [...practiceMix(engagement.engagementId).values()].reduce((a, b) => a + b, 0);
      expect(mix).toBe(activeTeam(engagement.engagementId).length);
    }
  });
});

describe("references resolve", () => {
  const employee = (id: string | null) => id === null || company.employeeById.has(id);

  it("announces a full name, role and home department for every person in both drawings", () => {
    expect(describeEmployee("unknown")).toBe("");
    for (const person of company.employed) {
      const department = company.departments.find((row) => row.departmentId === person.departmentId)!;
      expect(describeEmployee(person.employeeId)).toBe(`${person.displayName}, ${person.jobTitle}, ${department.name}`);
    }
  });

  it("links people to managers, departments and offices", () => {
    for (const e of company.employees) {
      expect(employee(e.managerId), e.employeeId).toBe(true);
      expect(company.departmentById.has(e.departmentId), e.employeeId).toBe(true);
      expect(company.officeById.has(e.officeId), e.employeeId).toBe(true);
    }
    for (const d of company.departments) expect(employee(d.headEmployeeId)).toBe(true);
  });

  it("reaches every employed person from the managing partner", () => {
    const roots = company.employed.filter((e) => e.managerId === null);
    expect(roots).toHaveLength(1);
    const seen = new Set<string>();
    const visit = (id: string) => {
      expect(seen.has(id), `cycle at ${id}`).toBe(false);
      seen.add(id);
      for (const report of company.reportsByManager.get(id) ?? []) visit(report.employeeId);
    };
    visit(roots[0]!.employeeId);
    expect(seen.size).toBe(company.employed.length);
  });

  it("links engagements, workstreams, assignments, money and systems", () => {
    for (const e of company.engagements) {
      expect(company.clientById.has(e.clientId)).toBe(true);
      expect(company.sponsorById.has(e.sponsorId)).toBe(true);
      expect(employee(e.partnerEmployeeId) && employee(e.deliveryLeadEmployeeId)).toBe(true);
    }
    for (const w of company.workstreams) {
      expect(company.engagementById.has(w.engagementId)).toBe(true);
      expect(employee(w.leadEmployeeId)).toBe(true);
    }
    for (const a of company.assignments) {
      expect(employee(a.employeeId) && employee(a.deliveryManagerId), a.assignmentId).toBe(true);
      expect(a.workstreamId === null || company.workstreamById.has(a.workstreamId), a.assignmentId).toBe(true);
    }
    for (const i of company.invoices) {
      expect(company.engagementById.has(i.engagementId)).toBe(true);
      expect(i.milestoneId === null || company.milestoneById.has(i.milestoneId)).toBe(true);
    }
    for (const s of company.systems) expect(employee(s.ownerEmployeeId)).toBe(true);
    for (const d of company.dependencies) {
      expect(company.systemById.has(d.systemId) && company.systemById.has(d.dependsOnSystemId)).toBe(true);
    }
    for (const a of accountIndex().accounts) {
      expect(employee(a.employeeId) && company.systemById.has(a.systemId)).toBe(true);
    }
    for (const n of company.engagementSystems) {
      expect(company.engagementById.has(n.engagementId) && company.systemById.has(n.systemId)).toBe(true);
      expect(n.workstreamId === null || company.workstreamById.has(n.workstreamId)).toBe(true);
    }
  });
});

describe("statements of work", () => {
  it("agree with the engagement records they belong to", () => {
    for (const engagement of company.engagements) {
      const sow = statementOfWork(engagement.engagementId);
      expect(sow, engagement.engagementId).not.toBeNull();
      expect(sow!.title).toBe(`${company.clientById.get(engagement.clientId)!.name} — ${engagement.name}`);
      expect(sow!.deliveryStart).toBe(engagement.startDate);
      // The document prints the last delivery day; the record stores the excluded end date.
      expect(sow!.deliveryLastDay).toBe(lastDay(engagement.endDate));
      expect(sow!.agreementDate < sow!.deliveryStart).toBe(true);
    }
  });
});

describe("search", () => {
  it("matches names and IDs regardless of case, grouped by type", () => {
    const byId = search(company, "eng-003");
    expect(byId[0]?.title).toBe("Engagements and clients");
    expect(byId[0]?.hits[0]?.to).toBe("/engagements/ENG-003");

    const client = search(company, "fairmont");
    expect(client.flatMap((g) => g.hits.map((h) => h.to))).toContain("/engagements/ENG-003");

    expect(search(company, "   ")).toEqual([]);
  });
});

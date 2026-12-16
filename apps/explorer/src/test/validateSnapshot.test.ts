import { expect, it } from "vitest";
import { validateSnapshot } from "../data/validateSnapshot";

// Only columns checked at the build boundary are needed in this isolated fixture.
const csv: Record<string, string> = {
  "employees.csv": "employeeId,jobLevel,staffingStatus,managerId,departmentId,officeId\nP,manager,,,D,O",
  "departments.csv": "departmentId,kind,headEmployeeId\nD,practice,P",
  "offices.csv": "officeId,kind\nO,remote",
  "clients.csv": "clientId\nC",
  "sponsors.csv": "sponsorId,clientId\nS,C",
  "engagements.csv":
    "engagementId,clientId,sponsorId,leadDepartmentId,partnerEmployeeId,deliveryLeadEmployeeId,sowPath," +
    "billingType,workEnvironment,unitsComplete,unitsInScope,contractValueUsd,rateDiscountPct,paymentTermsDays\n" +
    "E,C,S,D,P,P,sows/E.md,fixed_fee,client,,,300,,30",
  "workstreams.csv": "workstreamId,engagementId,departmentId,leadEmployeeId\nW,E,D,P",
  "assignments.csv": "assignmentId,employeeId,engagementId,workstreamId,deliveryManagerId,isPrimary\nA,P,E,W,,true",
  "staffing_plan.csv": "engagementId,departmentId,plannedCount\nE,D,1",
  "billing_milestones.csv": "milestoneId,engagementId,status,amountUsd\nM,E,pending,300",
  "invoices.csv": "invoiceId,engagementId,milestoneId,basis,status,billedHours,amountUsd\nI,E,M,milestone,scheduled,,300",
  "systems.csv":
    "systemId,tier,pricingModel,annualCostUsd,seatsPurchased,noticeDays,ownerDepartmentId,ownerEmployeeId\n" +
    "X,1,flat,10,,,D,P\nY,3,per_user,20,4,60,D,P",
  "system_dependencies.csv": "systemId,dependsOnSystemId,effect\nX,Y,stops",
  "engagement_systems.csv": "engagementId,workstreamId,systemId,effect\nE,,X,slows",
};
const sows = { "sows/E.md": "Scope" };
const access = "employeeId,systemId\nP,X";

it("accepts blank optional cells and forward references", () => {
  expect(() => validateSnapshot({ csv, sows }, access)).not.toThrow();
});

it.each([
  ["systems", "tier", "4"],
  ["systems", "pricingModel", "unlimited"],
  ["systems", "annualCostUsd", "Infinity"],
  ["systems", "seatsPurchased", "-Infinity"],
  ["system_dependencies", "effect", "unknown"],
  ["engagement_systems", "effect", ""],
  ["engagements", "contractValueUsd", "  "],
  ["assignments", "employeeId", "missing"],
  ["assignments", "isPrimary", "yes"],
  ["employees", "staffingStatus", "available"],
  ["departments", "kind", "external"],
  ["offices", "kind", "satellite"],
  ["engagements", "billingType", "day_rate"],
  ["engagements", "workEnvironment", "vendor"],
  ["billing_milestones", "status", "paid"],
  ["invoices", "basis", "terms"],
  ["employees", "jobLevel", "senator"],
  ["invoices", "status", "issued"],
])("reports the export, row and invalid %s.%s", (name, column, invalid) => {
  const file = name + ".csv";
  const [header, first, ...rest] = csv[file]!.split("\n");
  const cells = first!.split(",");
  cells[header!.split(",").indexOf(column)] = invalid;
  const changed = { ...csv, [file]: [header, cells.join(","), ...rest].join("\n") };
  expect(() => validateSnapshot({ csv: changed, sows }, access)).toThrow(
    new RegExp(file + " row 2.*" + column),
  );
});

it("checks the deferred account table, agreement paths and key uniqueness", () => {
  expect(() => validateSnapshot({ csv, sows }, access + "\nP,unknown")).toThrow(/system_access\.csv row 3.*systemId/);
  expect(() => validateSnapshot({ csv, sows: {} }, access)).toThrow(/engagements\.csv row 2 \(E\).*sowPath/);
  const duplicate = { ...csv, "clients.csv": "clientId\nC\nC" };
  expect(() => validateSnapshot({ csv: duplicate, sows }, access)).toThrow(/clients\.csv row 3.*clientId/);
});

it("reports missing and malformed exports with the input name", () => {
  expect(() => validateSnapshot({ csv, sows }, "")).toThrow(/Missing export system_access\.csv/);
  expect(() => validateSnapshot({ csv, sows }, "employeeId,systemId")).toThrow(/Empty export system_access\.csv/);
  expect(() => validateSnapshot({ csv, sows }, access + "\nP")).toThrow(/system_access\.csv: CSV row 3/);
  expect(() => validateSnapshot({ csv, sows }, access + '\nP,"X')).toThrow(/system_access\.csv: .*quoted field/);
});

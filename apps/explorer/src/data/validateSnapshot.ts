import { parseCsv } from "./csv";
import {
  BILLING_TYPE, EFFECT, INVOICE_STATUS, JOB_LEVEL, MILESTONE_STATUS, PRICING_MODEL,
  STAFFING_STATUS, TIER, WORK_ENVIRONMENT,
} from "./labels";
import type { SnapshotFiles } from "./model";

type Checks = {
  key?: string;
  choices?: Record<string, readonly string[]>;
  numbers?: string[];
  references?: Record<string, string>;
  optional?: string[];
};

// The static renderer checks the assumptions made by the typed model. Reuse the
// complete label dictionaries for fields whose values also have display labels.
const checks: Record<string, Checks> = {
  employees: {
    key: "employeeId",
    choices: { jobLevel: Object.keys(JOB_LEVEL), staffingStatus: Object.keys(STAFFING_STATUS) },
    references: { managerId: "employees", departmentId: "departments", officeId: "offices" },
    optional: ["managerId", "staffingStatus"],
  },
  departments: {
    key: "departmentId",
    choices: { kind: ["practice", "internal"] },
    references: { headEmployeeId: "employees" },
  },
  offices: { key: "officeId", choices: { kind: ["headquarters", "office", "remote"] } },
  clients: { key: "clientId" },
  sponsors: { key: "sponsorId", references: { clientId: "clients" } },
  engagements: {
    key: "engagementId",
    choices: { billingType: Object.keys(BILLING_TYPE), workEnvironment: Object.keys(WORK_ENVIRONMENT) },
    numbers: ["unitsComplete", "unitsInScope", "contractValueUsd", "rateDiscountPct", "paymentTermsDays"],
    references: {
      clientId: "clients", sponsorId: "sponsors", leadDepartmentId: "departments", partnerEmployeeId: "employees",
      deliveryLeadEmployeeId: "employees", sowPath: "sows",
    },
    optional: ["unitsComplete", "unitsInScope", "rateDiscountPct"],
  },
  workstreams: {
    key: "workstreamId",
    references: { engagementId: "engagements", departmentId: "departments", leadEmployeeId: "employees" },
  },
  assignments: {
    key: "assignmentId",
    choices: { isPrimary: ["true", "false"] },
    references: {
      employeeId: "employees", engagementId: "engagements", workstreamId: "workstreams", deliveryManagerId: "employees",
    },
    optional: ["workstreamId", "deliveryManagerId"],
  },
  staffing_plan: { references: { engagementId: "engagements", departmentId: "departments" }, numbers: ["plannedCount"] },
  billing_milestones: {
    key: "milestoneId",
    references: { engagementId: "engagements" },
    choices: { status: Object.keys(MILESTONE_STATUS) },
    numbers: ["amountUsd"],
  },
  invoices: {
    key: "invoiceId",
    references: { engagementId: "engagements", milestoneId: "billing_milestones" },
    choices: { basis: ["time", "milestone"], status: Object.keys(INVOICE_STATUS) },
    numbers: ["billedHours", "amountUsd"],
    optional: ["milestoneId", "billedHours"],
  },
  systems: {
    key: "systemId",
    choices: { tier: Object.keys(TIER), pricingModel: Object.keys(PRICING_MODEL) },
    numbers: ["annualCostUsd", "seatsPurchased", "noticeDays"],
    references: { ownerDepartmentId: "departments", ownerEmployeeId: "employees" },
    optional: ["seatsPurchased", "noticeDays"],
  },
  system_dependencies: {
    references: { systemId: "systems", dependsOnSystemId: "systems" },
    choices: { effect: Object.keys(EFFECT) },
  },
  system_access: { references: { employeeId: "employees", systemId: "systems" } },
  engagement_systems: {
    references: { engagementId: "engagements", workstreamId: "workstreams", systemId: "systems" },
    choices: { effect: Object.keys(EFFECT) },
    optional: ["workstreamId"],
  },
};

export function validateSnapshot(files: Pick<SnapshotFiles, "csv" | "sows">, access: string) {
  const csv: Record<string, string> = { ...files.csv, "system_access.csv": access };
  const keys = new Map<string, Set<string>>([["sows", new Set(Object.keys(files.sows))]]);
  // Build all indexes before checking references. Departments and employees refer to one another.
  const tables = Object.entries(checks).map(([table, rule]) => {
    const file = table + ".csv";
    const source = csv[file];
    if (!source) throw new Error(`Missing export ${file}.`);
    let rows;
    try {
      rows = parseCsv(source);
    } catch (error) {
      throw new Error(`${file}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
    }
    if (!rows.length) throw new Error(`Empty export ${file}.`);
    if (rule.key) {
      const ids = new Set<string>();
      const column = rule.key;
      rows.forEach((row, i) => {
        const id = row[column];
        if (!id?.trim() || ids.has(id)) {
          throw new Error(`${file} row ${i + 2}: missing or duplicate ${column} "${id}".`);
        }
        ids.add(id);
      });
      keys.set(table, ids);
    }
    return { file, rule, rows };
  });
  for (const { file, rule, rows } of tables) {
    const choices = Object.entries(rule.choices ?? {});
    const references = Object.entries(rule.references ?? {});
    rows.forEach((row, i) => {
      function check(column: string, accept: (value: string) => boolean) {
        const value = row[column];
        if (value === "" && rule.optional?.includes(column)) return;
        if (!value?.trim() || !accept(value)) {
          const record = rule.key ? ` (${row[rule.key]})` : "";
          throw new Error(`${file} row ${i + 2}${record}: invalid ${column} "${value}".`);
        }
      }
      for (const [column, values] of choices) check(column, (value) => values.includes(value));
      for (const column of rule.numbers ?? []) check(column, (value) => Number.isFinite(Number(value)));
      for (const [column, target] of references) check(column, (value) => keys.get(target)!.has(value));
    });
  }
}

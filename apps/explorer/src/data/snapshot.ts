/**
 * The published release 2 snapshot, bundled at build time straight from data/2026-12-31-r2.
 * The explorer reads the same files a system under test would; nothing is copied or derived on disk.
 * Only Part 1 inputs are imported: never the scenarios folder or its answer key.
 */
import manifest from "@snapshot/manifest.json";
import assignmentsCsv from "@snapshot/assignments.csv?raw";
import clientsCsv from "@snapshot/clients.csv?raw";
import departmentsCsv from "@snapshot/departments.csv?raw";
import dependenciesCsv from "@snapshot/system_dependencies.csv?raw";
import employeesCsv from "@snapshot/employees.csv?raw";
import engagementSystemsCsv from "@snapshot/engagement_systems.csv?raw";
import engagementsCsv from "@snapshot/engagements.csv?raw";
import invoicesCsv from "@snapshot/invoices.csv?raw";
import milestonesCsv from "@snapshot/billing_milestones.csv?raw";
import officesCsv from "@snapshot/offices.csv?raw";
import sponsorsCsv from "@snapshot/sponsors.csv?raw";
import staffingPlanCsv from "@snapshot/staffing_plan.csv?raw";
import systemsCsv from "@snapshot/systems.csv?raw";
import workstreamsCsv from "@snapshot/workstreams.csv?raw";
import { buildAccountIndex, buildCompany, type AccountIndex, type SnapshotFiles } from "./model";

const sowFiles = import.meta.glob<string>("@snapshot/sows/*.md", { query: "?raw", import: "default", eager: true });

const snapshotFiles: SnapshotFiles = {
  manifest,
  csv: {
    "employees.csv": employeesCsv,
    "departments.csv": departmentsCsv,
    "offices.csv": officesCsv,
    "clients.csv": clientsCsv,
    "sponsors.csv": sponsorsCsv,
    "engagements.csv": engagementsCsv,
    "workstreams.csv": workstreamsCsv,
    "assignments.csv": assignmentsCsv,
    "staffing_plan.csv": staffingPlanCsv,
    "billing_milestones.csv": milestonesCsv,
    "invoices.csv": invoicesCsv,
    "systems.csv": systemsCsv,
    "system_dependencies.csv": dependenciesCsv,
    "engagement_systems.csv": engagementSystemsCsv,
  },
  // Glob keys are file paths; the engagements file refers to each document as "sows/ENG-xxx.md".
  sows: Object.fromEntries(
    Object.entries(sowFiles).map(([path, content]) => [`sows/${path.split("/").pop()}`, content]),
  ),
};

/** Repository folder the snapshot is read from, shown where a page cites its source file. */
export const SNAPSHOT_RELEASE = "2026-12-31-r2";
export const SNAPSHOT_FOLDER = "data/" + SNAPSHOT_RELEASE;

const accessCsv = () => import("@snapshot/system_access.csv?raw");

// Reject inconsistent exports before building any pages. Keep the schema
// and the extra validation pass out of the browser.
if (import.meta.env.SSR) {
  const [{ validateSnapshot }, { default: csv }] = await Promise.all([import("./validateSnapshot"), accessCsv()]);
  validateSnapshot(snapshotFiles, csv);
}

export const company = buildCompany(snapshotFiles);

let access: AccountIndex | undefined;
let pending: Promise<void> | undefined;

/** All readers share a single request. A ready index can be read synchronously
 * by the static renderer and during the browser's first hydration pass. */
export function prepareAccounts() {
  if (access) return;
  return (pending ??= accessCsv().then(({ default: csv }) => {
    access = buildAccountIndex(csv);
  }));
}

export function accountIndex(): AccountIndex {
  if (!access) throw new Error("Prepare system access before rendering this page.");
  return access;
}

if (import.meta.env.SSR) await prepareAccounts();

import { relative } from "node:path";
import { normalizePath, type Plugin } from "vite";

const release = "data/2026-12-31-r2/";
const inputs = new Set([
  "manifest.json", "employees.csv", "departments.csv", "offices.csv", "clients.csv", "sponsors.csv",
  "engagements.csv", "workstreams.csv", "assignments.csv", "staffing_plan.csv", "billing_milestones.csv",
  "invoices.csv", "systems.csv", "system_dependencies.csv", "system_access.csv", "engagement_systems.csv",
  ...Array.from({ length: 7 }, (_, index) => `sows/ENG-00${index + 1}.md`),
]);

/** Check resolved files, including modules that will be tree-shaken and raw imports behind aliases. */
export function checkInputs(paths: Iterable<string>) {
  const seen = new Set<string>();
  for (const path of paths) {
    if (/^(?:scenarios|scripts|tests|docs|scratch|apps\/design-studies|apps\/explorer\/(?:src\/test|browser))\//i.test(path)) {
      throw new Error(`Excluded module in Explorer: ${path}`);
    }
    if (!path.startsWith("data/")) continue;
    const name = path.slice(release.length);
    if (!path.startsWith(release) || !inputs.has(name)) throw new Error(`Unexpected release input: ${path}`);
    seen.add(name);
  }
  for (const name of inputs) {
    if (!seen.has(name)) throw new Error(`Missing release input: ${name}`);
  }
}

const scoring =
  /answer_key|scenario_answers|definitions\.json|clientHoursLost|savingKeepingAccessUsd|requiresAccessChange|shareKeepingAccess|billingDelayedUsd|orphanedAccounts|seatsToBuyKeepingAccess/i;

export function checkScript(source: string, file: string) {
  const match = scoring.exec(source);
  if (match) throw new Error(`Scoring material in ${file}: ${match[0]}`);
}

export function blindBoundary(repositoryRoot: string): Plugin {
  return {
    name: "blind-boundary",
    apply: "build",
    enforce: "post",
    generateBundle(_, bundle) {
      const paths = Array.from(this.getModuleIds(), (id) => normalizePath(relative(repositoryRoot, id.split("?")[0]!)));
      checkInputs(paths);
      for (const file of Object.values(bundle)) {
        if (file.type === "chunk") checkScript(file.code, file.fileName);
      }
    },
  };
}

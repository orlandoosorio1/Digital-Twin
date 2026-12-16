import { matchRoutes } from "react-router";
import { company, prepareAccounts } from "./data/snapshot";

const consumers = [
  { path: "/people/:employeeId" },
  { path: "/systems/:systemId" },
  { path: "/simulations" },
];

/** Direct record pages need accounts, as do actual runs opened from the library. */
export function needsAccounts(path: string, search = "") {
  const match = matchRoutes(consumers, path)?.[0];
  if (!match) return false;
  if (match.params.employeeId) return company.employeeById.has(match.params.employeeId);
  if (match.params.systemId) return company.systemById.has(match.params.systemId);
  return /^S[1-8]$/.test(new URLSearchParams(search).get("run") ?? "");
}

export function prepareAccess(path: string, search: string) {
  if (needsAccounts(path, search)) return prepareAccounts();
}

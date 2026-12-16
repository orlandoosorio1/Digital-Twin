import type { Params } from "react-router";
import { company } from "./data/snapshot";

/** Use the same decoded route parameters before mount, on later navigations
 * and when deciding which scripts to preload in a static page. */
export type Requirement = (params: Params, search: string) => boolean;

export const personAccounts: Requirement = ({ employeeId }) => company.employeeById.has(employeeId ?? "");
export const systemAccounts: Requirement = ({ systemId }) => company.systemById.has(systemId ?? "");
export const simulationAccounts: Requirement = (_, search) =>
  /^S[1-8]$/.test(new URLSearchParams(search).get("run") ?? "");

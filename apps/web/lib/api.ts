import type { components, paths } from "./schema";

type Models = components["schemas"];
export type Case = Models["Case"];
export type Portfolio = Models["Portfolio"];
export type PortfolioApplication = Models["PortfolioApplication"];
export type Vendor = Models["Vendor"];
export type Dependency = Models["Dependency"];
export type RequirementPaths = Models["RequirementPaths"];
export type TrainingPath = Models["TrainingPath"];
export type PathEdge = Models["PathEdge"];
export type ScenarioResult = Models["ScenarioResult"];
export type ScenarioRequest = Models["ScenarioRequest"];
export type ScenarioSeat = Models["ScenarioSeat"];
export type AssignmentPage = Models["AssignmentPage"];
export type EvidenceDetail = Models["EvidenceDetail"];
export type Fact = Models["Fact"];
export type EvidenceTarget = { evidenceId: string; factId?: string; scenarioId?: string };
export type OpenEvidence = (target: EvidenceTarget, trigger: HTMLElement) => void;

export type AssignmentQuery = NonNullable<paths["/api/v1/datasets/{ds}/scenarios/{scenario_id}/assignments"]["get"]["parameters"]["query"]>;
export type EvidenceQuery = NonNullable<paths["/api/v1/datasets/{ds}/evidence/{evidence_id}"]["get"]["parameters"]["query"]>;

function params(query: Record<string, string | number | null | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null) search.set(key, String(value));
  }
  return search.size ? `?${search}` : "";
}

export function dataset(ds: string) {
  return `/api/v1/datasets/${encodeURIComponent(ds)}`;
}

export async function read<T>(path: string, signal?: AbortSignal, body?: ScenarioRequest): Promise<T> {
  const response = await fetch(path, {
    signal,
    cache: "no-store",
    ...(body && {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(typeof error.detail === "string" ? error.detail : `Request failed (HTTP ${response.status}).`);
  }
  return response.json();
}

export const api = {
  case: (signal?: AbortSignal) => read<Case>("/api/v1/cases/conferencing-renewal", signal),
  portfolio: (ds: string, signal?: AbortSignal) => read<Portfolio>(`${dataset(ds)}/portfolio`, signal),
  createScenario: (ds: string, body: ScenarioRequest, signal?: AbortSignal) =>
    read<ScenarioResult>(`${dataset(ds)}/scenarios`, signal, body),
  scenario: (ds: string, id: string, signal?: AbortSignal) =>
    read<ScenarioResult>(`${dataset(ds)}/scenarios/${encodeURIComponent(id)}`, signal),
  assignments: (ds: string, id: string, query: AssignmentQuery = {}, signal?: AbortSignal) =>
    read<AssignmentPage>(`${dataset(ds)}/scenarios/${encodeURIComponent(id)}/assignments${params(query)}`, signal),
  evidence: (ds: string, id: string, query: EvidenceQuery = {}, signal?: AbortSignal) =>
    read<EvidenceDetail>(`${dataset(ds)}/evidence/${encodeURIComponent(id)}${params(query)}`, signal),
  paths: (ds: string, id: string, providerAppId?: string, signal?: AbortSignal) =>
    read<RequirementPaths>(`${dataset(ds)}/requirements/${encodeURIComponent(id)}/paths${params({ providerAppId })}`, signal),
};

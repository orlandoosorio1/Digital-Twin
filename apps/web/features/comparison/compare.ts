import { api, type ScenarioResult } from "@/lib/api";
import { initialWorkspace, type Comparison, type Draft, type WorkspaceState } from "@/lib/workspace";

type Renewal = WorkspaceState["renewal"];

function verifyResult(renewal: Renewal, result: ScenarioResult, draft: Draft, id?: string) {
  const inputs = result.inputs;
  if (result.ds !== renewal.ds || inputs.appId !== renewal.appId ||
      inputs.contractId !== renewal.contractId || inputs.sku !== renewal.sku ||
      inputs.windowId !== renewal.windowId || result.window.id !== renewal.windowId ||
      inputs.asOf !== renewal.asOf || inputs.renewalOn !== renewal.renewalOn ||
      inputs.requestedSeats !== draft.requestedSeats ||
      (inputs.minimumOverride ?? null) !== draft.minimumOverride ||
      result.basis !== (draft.minimumOverride === null ? "signed" : "assumed") ||
      (id !== undefined && result.scenarioId !== id)) {
    throw new Error("The response does not match the selected renewal and proposal.");
  }
}

function verifyPair(signed: ScenarioResult, hypothetical: ScenarioResult) {
  if (signed.engineVersion !== hypothetical.engineVersion) {
    throw new Error("The proposals were evaluated with different calculation versions. Retry the comparison.");
  }
}

export async function evaluateComparison(renewal: Renewal, draft: Draft, signal: AbortSignal): Promise<Comparison> {
  const request = { contractId: renewal.contractId, windowId: renewal.windowId, requestedSeats: draft.requestedSeats };
  const [signed, hypothetical] = await Promise.all([
    api.createScenario(renewal.ds, { ...request, minimumOverride: null }, signal),
    draft.minimumOverride === null ? null :
      api.createScenario(renewal.ds, { ...request, minimumOverride: draft.minimumOverride }, signal),
  ]);
  verifyResult(renewal, signed, { ...draft, minimumOverride: null });
  if (hypothetical) {
    verifyResult(renewal, hypothetical, draft);
    verifyPair(signed, hypothetical);
  }
  return { signed, hypothetical };
}

export async function restoreComparison(search: URLSearchParams, signal: AbortSignal): Promise<WorkspaceState | null> {
  if (!["ds", "app", "signed", "hypothetical"].some(key => search.has(key))) return null;
  const ds = search.get("ds");
  const app = search.get("app");
  const signedId = search.get("signed");
  const assumedId = search.get("hypothetical");
  const digest = /^[a-f0-9]{64}$/;
  if (!ds || !digest.test(ds) || !app ||
      !signedId || !digest.test(signedId) || (assumedId !== null && !digest.test(assumedId))) {
    throw new Error("The saved comparison link does not match this dataset, application or scenario.");
  }
  const [signed, hypothetical, portfolio] = await Promise.all([
    api.scenario(ds, signedId, signal),
    assumedId ? api.scenario(ds, assumedId, signal) : null,
    api.portfolio(ds, signal),
  ]);
  if (portfolio.ds !== ds || portfolio.renewalOn !== signed.inputs.renewalOn ||
      !portfolio.applications.some(item => item.id === app) ||
      !portfolio.applications.some(item => item.id === signed.inputs.appId && item.caseId === "conferencing-renewal")) {
    throw new Error("The saved proposal does not belong to this portfolio renewal.");
  }
  const minimum = signed.facts.signedMin?.value;
  const supported = signed.facts.supportedSeats?.value;
  const renewal: Renewal = {
    ds, appId: signed.inputs.appId, contractId: signed.inputs.contractId, windowId: signed.inputs.windowId,
    window: signed.window, currency: signed.currency, sku: signed.inputs.sku, asOf: signed.inputs.asOf,
    renewalOn: portfolio.renewalOn, signedMin: typeof minimum === "number" ? minimum : null,
    defaultRequestedSeats: typeof supported === "number" ? supported : null,
    status: signed.status === "blocked" ? "blocked" : "supported", blockers: signed.blockers,
  };
  const draft = { requestedSeats: signed.inputs.requestedSeats, minimumOverride: hypothetical?.inputs.minimumOverride ?? null };
  verifyResult(renewal, signed, { ...draft, minimumOverride: null }, signedId);
  if (hypothetical && assumedId) {
    if (draft.minimumOverride === null) throw new Error("The saved comparison is missing its hypothetical minimum.");
    verifyResult(renewal, hypothetical, draft, assumedId);
    verifyPair(signed, hypothetical);
  }
  return { ...initialWorkspace(renewal, portfolio, signed), selectedAppId: app, draft, committed: { signed, hypothetical } };
}

export function storeComparisonUrl(ds: string, app: string, comparison: Comparison) {
  const url = new URL(window.location.href);
  url.searchParams.set("ds", ds);
  url.searchParams.set("app", app);
  url.searchParams.set("signed", comparison.signed.scenarioId);
  if (comparison.hypothetical) url.searchParams.set("hypothetical", comparison.hypothetical.scenarioId);
  else url.searchParams.delete("hypothetical");
  if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url);
}

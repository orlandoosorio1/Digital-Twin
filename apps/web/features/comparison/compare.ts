import { api, type Portfolio, type ScenarioResult } from "@/lib/api";
import { initialWorkspace, type Comparison, type Draft, type WorkspaceState } from "@/lib/workspace";

type Renewal = WorkspaceState["renewal"];

const usd = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", minimumFractionDigits: 0, maximumFractionDigits: 2,
});

export function formatMoney(cents: number) {
  return usd.format(cents / 100);
}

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

export function verifyPortfolio(renewal: Pick<Renewal, "ds" | "renewalOn" | "appId">, portfolio: Portfolio,
  selectedAppId = renewal.appId) {
  if (portfolio.ds !== renewal.ds || portfolio.renewalOn !== renewal.renewalOn ||
      !portfolio.applications.some(item => item.id === selectedAppId) ||
      !portfolio.applications.some(item => item.id === renewal.appId && item.caseId === "conferencing-renewal")) {
    throw new Error("The portfolio does not match the selected renewal and application.");
  }
}

function verifyPair(signed: ScenarioResult, hypothetical: ScenarioResult) {
  if (signed.engineVersion !== hypothetical.engineVersion) {
    throw new Error("The proposals were evaluated with different calculation versions. Retry the comparison.");
  }
}

export async function evaluateComparison(renewal: Renewal, draft: Draft, signal: AbortSignal,
  previousSigned?: ScenarioResult): Promise<Comparison> {
  const request = { contractId: renewal.contractId, windowId: renewal.windowId, requestedSeats: draft.requestedSeats };
  const fetchSigned = () => api.createScenario(renewal.ds, { ...request, minimumOverride: null }, signal);
  const reusable = previousSigned?.inputs.requestedSeats === draft.requestedSeats ? previousSigned : null;
  const [candidate, hypothetical] = await Promise.all([
    reusable ?? fetchSigned(),
    draft.minimumOverride === null ? null :
      api.createScenario(renewal.ds, { ...request, minimumOverride: draft.minimumOverride }, signal),
  ]);
  // A new engine can evaluate an edited assumption on a historically saved link.
  // Fetch a new signed result in that case so both columns use the same version.
  const signed = reusable && hypothetical && reusable.engineVersion !== hypothetical.engineVersion
    ? await fetchSigned() : candidate;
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
  verifyPortfolio({ ds, renewalOn: signed.inputs.renewalOn, appId: signed.inputs.appId }, portfolio, app);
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

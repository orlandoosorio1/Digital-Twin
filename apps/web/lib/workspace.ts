import type { Case, Portfolio, ScenarioResult } from "./api";

export type Draft = { requestedSeats: number; minimumOverride: number | null };
export type Comparison = { signed: ScenarioResult; hypothetical: ScenarioResult | null };
export type RenewalContext = Pick<Case,
  "ds" | "appId" | "asOf" | "renewalOn" | "contractId" | "windowId" |
  "window" | "currency" | "sku" | "signedMin" | "defaultRequestedSeats" | "status" | "blockers"
>;

export interface WorkspaceState {
  renewal: RenewalContext;
  portfolio: Portfolio;
  selectedAppId: string;
  draft: Draft | null;
  revision: number;
  committed: Comparison | null;
}

export function initialWorkspace(renewal: RenewalContext, portfolio: Portfolio, signed: ScenarioResult | null): WorkspaceState {
  return {
    renewal,
    portfolio,
    selectedAppId: renewal.appId,
    draft: signed ? { requestedSeats: signed.inputs.requestedSeats, minimumOverride: null } : null,
    revision: 0,
    committed: signed ? { signed, hypothetical: null } : null,
  };
}

export type WorkspaceAction =
  | { type: "select"; appId: string }
  | { type: "edit"; draft: Draft }
  | { type: "commit"; revision: number; appId: string; comparison: Comparison };

export function workspaceReducer(state: WorkspaceState, action: WorkspaceAction): WorkspaceState {
  switch (action.type) {
    case "select":
      if (action.appId === state.selectedAppId || !state.portfolio.applications.some(app => app.id === action.appId)) return state;
      return { ...state, selectedAppId: action.appId, revision: state.revision + 1 };
    case "edit":
      return { ...state, draft: action.draft, revision: state.revision + 1 };
    case "commit": {
      if (action.revision !== state.revision || action.appId !== state.selectedAppId || !state.draft) return state;
      const { signed, hypothetical } = action.comparison;
      const matches = (result: ScenarioResult) =>
        result.ds === state.renewal.ds && result.inputs.appId === state.renewal.appId &&
        result.inputs.requestedSeats === state.draft?.requestedSeats;
      if (!matches(signed) || signed.inputs.minimumOverride !== null) return state;
      if (hypothetical ? !matches(hypothetical) || hypothetical.inputs.minimumOverride !== state.draft.minimumOverride
        : state.draft.minimumOverride !== null) return state;
      return { ...state, committed: action.comparison };
    }
  }
}

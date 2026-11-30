"use client";

import { useEffect, useState, type Dispatch } from "react";
import type { Draft, WorkspaceAction, WorkspaceState } from "@/lib/workspace";
import { evaluateComparison, storeComparisonUrl } from "./compare";

export function useComparison(state: WorkspaceState, dispatch: Dispatch<WorkspaceAction>) {
  const { selectedAppId, draft, renewal, revision, committed } = state;
  const [failure, setFailure] = useState<{ revision: number; message: string } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const maxSeats = 150;
  let issue: { field: keyof Draft; message: string } | null = null;
  if (draft && (!Number.isInteger(draft.requestedSeats) || draft.requestedSeats < 1 || draft.requestedSeats > maxSeats)) {
    issue = { field: "requestedSeats", message: `Enter a whole seat count from 1 to ${maxSeats}.` };
  } else if (draft && draft.minimumOverride !== null && (!Number.isInteger(draft.minimumOverride) ||
    draft.minimumOverride < (renewal.signedMin ?? 1) || draft.minimumOverride > maxSeats)) {
    issue = { field: "minimumOverride", message: `Enter a whole minimum from ${renewal.signedMin ?? 1} to ${maxSeats}.` };
  }
  const matches = committed && draft && committed.signed.inputs.requestedSeats === draft.requestedSeats &&
    (committed.hypothetical?.inputs.minimumOverride ?? null) === draft.minimumOverride;
  const needsResult = !!draft && !matches && selectedAppId === renewal.appId;
  useEffect(() => {
    if (!draft || !needsResult || issue) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      evaluateComparison(renewal, draft, controller.signal, committed?.signed).then(comparison => {
        if (!controller.signal.aborted) dispatch({ type: "commit", revision, appId: selectedAppId, comparison });
      }).catch((error: Error) => {
        if (!controller.signal.aborted) setFailure({ revision, message: error.message });
      });
    }, 160);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [attempt, committed, dispatch, draft, issue, needsResult, renewal, revision, selectedAppId]);

  useEffect(() => {
    if (committed) storeComparisonUrl(renewal.ds, selectedAppId, committed);
  }, [committed, renewal.ds, selectedAppId]);

  const networkError = failure?.revision === revision ? failure.message : null;
  return {
    maxSeats,
    pending: needsResult && !issue && !networkError,
    error: issue?.message ?? networkError,
    invalidField: issue?.field,
    edit: (next: Draft) => dispatch({ type: "edit", draft: next }),
    retry: () => { setFailure(null); setAttempt(count => count + 1); },
    canRetry: !!networkError,
  };
}

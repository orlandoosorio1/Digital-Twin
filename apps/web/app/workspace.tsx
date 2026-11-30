"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { api, type Case, type EvidenceTarget, type OpenEvidence, type TrainingPath } from "@/lib/api";
import { initialWorkspace, workspaceReducer, type WorkspaceState } from "@/lib/workspace";
import { PortfolioPanel } from "@/features/portfolio/PortfolioPanel";
import { PortfolioScene } from "@/features/scene/PortfolioScene";
import { AssignmentWorklist } from "@/features/assignments/AssignmentWorklist";
import { EvidenceDrawer } from "@/features/evidence/EvidenceDrawer";
import { ComparisonPanel, restoreComparison, useComparison } from "@/features/comparison";
import { evaluateComparison, verifyPortfolio } from "@/features/comparison/compare";
import { CaseHeading, CaseOverview, EvidenceInventory } from "./case-overview";

function BlockedCase({ blockers, onEvidence }: {blockers: Case["blockers"]; onEvidence: OpenEvidence}) {
  return <section className="panel" aria-label="Evidence needed">
    <h2>Evidence needed</h2>
    {blockers.map(blocker => {
      const sources = new Map<string, string>();
      for (const term of blocker.candidates) {
        sources.set(term.anchor, `Candidate term · ${term.termId}`);
        sources.set(term.signatureAnchor, `Signature · ${term.instrumentId}`);
      }
      for (const id of blocker.evidenceIds) {
        if (!sources.has(id)) sources.set(id, `Source · ${id.replace(/^ev:/, "").replaceAll(":", " / ")}`);
      }
      return <div className="case-blocker" key={blocker.key}>
        <output>{blocker.reason.replaceAll("_", " ")} · {blocker.question} ({blocker.ownerId})</output>
        {blocker.candidates.length > 0 && <ul aria-label="Candidate terms">
          {blocker.candidates.map(term => <li key={term.termId}>{term.termId} · {term.value} {term.unit.replaceAll("_", " ")}</li>)}
        </ul>}
        <div className="source-actions">{Array.from(sources, ([id, label]) =>
          <button type="button" className="text-action" key={id}
            onClick={event => onEvidence({evidenceId: id}, event.currentTarget)}>{label}</button>)}</div>
      </div>;
    })}
  </section>;
}

function CaseView({ initial, rememberAddress }: { initial: WorkspaceState; rememberAddress: () => void }) {
  const [state, dispatch] = useReducer(workspaceReducer, initial);
  const controls = useComparison(state, dispatch);
  const [review, setReview] = useState<{
    scenarioId: string; revision: number; trigger: HTMLElement; initialSeatId?: string;
  } | null>(null);
  const reviewRegion = useRef<HTMLElement>(null);
  const decisionRegion = useRef<HTMLElement>(null);
  const portfolioRegion = useRef<HTMLElement>(null);
  const [path, setPath] = useState<TrainingPath | null>(null);
  const [citation, setCitation] = useState<{ target: EvidenceTarget; trigger: HTMLElement; revision: number } | null>(null);
  const { renewal, portfolio, committed, selectedAppId } = state;
  const renewalApplication = portfolio.applications.find(app => app.id === renewal.appId);
  // useComparison persists the committed decision with replaceState.
  useEffect(rememberAddress, [rememberAddress, committed, selectedAppId]);
  // A saved link can arrive before the API has supplied the fragment's destination.
  useEffect(() => {
    if (window.location.hash === "#portfolio") {
      portfolioRegion.current?.focus({preventScroll: true});
      portfolioRegion.current?.scrollIntoView({block: "start"});
    }
  }, []);
  const signed = committed?.signed;
  const reviewedScenario = review?.revision === state.revision ?
    [signed, committed?.hypothetical].find(scenario => scenario?.scenarioId === review.scenarioId) : null;
  useEffect(() => {
    if (reviewedScenario) reviewRegion.current?.focus();
  }, [reviewedScenario, review]);
  const disputedHosts = path && signed && signed.inputs.requestedSeats === state.draft?.requestedSeats ?
    signed.assignments.filter(seat => seat.conflict && seat.ownerId === path.ownerId &&
      seat.assertionIds.some(id => id.startsWith("roster:"))) : [];
  function selectApp(appId: string) {
    if (appId === selectedAppId) return;
    setPath(null);
    setCitation(null);
    dispatch({type: "select", appId});
  }
  function openEvidence(target: EvidenceTarget, trigger: HTMLElement) {
    setCitation({target, trigger, revision: state.revision});
  }
  return <>
    <CaseHeading renewal={renewal} applicationName={renewalApplication?.name ?? renewal.appId} />
    {signed && <CaseOverview signed={signed} />}
    <div className="decision-grid">
      <section className="decision-column" ref={decisionRegion} tabIndex={-1} aria-label="Conferencing renewal decision">
        {renewal.status === "blocked" ? <BlockedCase blockers={renewal.blockers} onEvidence={openEvidence} />
        : <ComparisonPanel state={state} controls={controls} onEvidence={openEvidence}
          onReview={(scenario, trigger) => setReview({scenarioId: scenario.scenarioId, revision: state.revision, trigger})} />}

        {review && reviewedScenario && <section ref={reviewRegion} className="worklist-container" tabIndex={-1} aria-label="Conferencing seat review">
          <AssignmentWorklist key={`${reviewedScenario.scenarioId}/${review.initialSeatId ?? ""}`} ds={renewal.ds}
            scenario={reviewedScenario} initialSeatId={review.initialSeatId} onEvidence={openEvidence}
            onClose={() => { setReview(null); review.trigger.focus(); }} />
        </section>}
        {signed && <EvidenceInventory signed={signed} />}
        <a className="portfolio-jump" href="#portfolio">Explore application dependencies <span aria-hidden="true">↓</span></a>
      </section>
      <section className="portfolio-column" id="portfolio" ref={portfolioRegion} aria-label="Application dependencies" tabIndex={-1}>
        <PortfolioScene portfolio={portfolio} selectedAppId={selectedAppId} onSelect={selectApp} path={path} />
        <PortfolioPanel portfolio={portfolio} selectedAppId={selectedAppId} caseAppId={renewal.appId}
          onSelect={selectApp} onEvidence={openEvidence} onPathChange={setPath}
          onReturn={() => {
            selectApp(renewal.appId);
            if (window.location.hash === "#portfolio") {
              window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
            }
            decisionRegion.current?.focus({preventScroll: true});
            decisionRegion.current?.scrollIntoView({block: "start"});
          }} />
        {disputedHosts.length > 0 && signed && <section className="panel" aria-label="Training hosts needing review">
          <h2>Training host review</h2>
          {disputedHosts.map(seat => <button key={seat.seatId} type="button" className="text-action"
            onClick={event => setReview({scenarioId: signed.scenarioId, revision: state.revision,
              trigger: event.currentTarget, initialSeatId: seat.seatId})}>Inspect conflicting records for {seat.seatId}</button>)}
        </section>}
      </section>
    </div>
    {citation?.revision === state.revision && <EvidenceDrawer ds={renewal.ds} target={citation.target}
      trigger={citation.trigger} onClose={() => setCitation(null)} />}
  </>;
}

export function Workspace() {
  const [loaded, setLoaded] = useState<WorkspaceState | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const address = useRef("");
  const rememberAddress = useCallback(() => { address.current = window.location.search; }, []);
  useEffect(() => {
    address.current = window.location.search;
    function reopen() {
      if (window.location.search === address.current) return;
      address.current = window.location.search;
      setError("");
      setLoaded(null);
      setAttempt(value => value + 1);
    }
    window.addEventListener("popstate", reopen);
    return () => window.removeEventListener("popstate", reopen);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function open() {
      const restored = await restoreComparison(new URLSearchParams(window.location.search), signal);
      if (restored) { if (!signal.aborted) setLoaded(restored); return; }
      const renewal = await api.case(signal);
      const [portfolio, comparison] = await Promise.all([
        api.portfolio(renewal.ds, signal),
        renewal.status === "supported" && renewal.defaultRequestedSeats !== null
          ? evaluateComparison(renewal, { requestedSeats: renewal.defaultRequestedSeats, minimumOverride: null }, signal)
          : null,
      ]);
      verifyPortfolio(renewal, portfolio);
      if (!signal.aborted) setLoaded(initialWorkspace(renewal, portfolio, comparison?.signed ?? null));
    }
    open().catch((reason: Error) => { if (!signal.aborted) setError(reason.message); });
    return () => controller.abort();
  }, [attempt]);

  return <>
    <a className="skip" href="#workspace">Skip to decision</a>
    <header className="topbar"><div className="topbar-inner">
      <span className="brand"><span className="brand-mark" aria-hidden="true" /> Portfolio workspace</span>
      <span className="workspace-status">Synthetic portfolio</span>
    </div></header>
    <main id="workspace" className="workspace" tabIndex={-1}>
      {loaded ? <CaseView initial={loaded} rememberAddress={rememberAddress} /> : error ? <section className="panel" role="alert"><h1>Unable to open the renewal</h1><p>{error}</p>
        <div className="source-actions"><button onClick={() => { setError(""); setAttempt(value => value + 1); }}>Retry</button>
          <a href="/">Open current case</a></div></section> :
        <output>Opening the renewal case…</output>}
    </main>
  </>;
}

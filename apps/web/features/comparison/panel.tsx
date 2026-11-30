"use client";

import type { OpenEvidence, ScenarioResult } from "@/lib/api";
import type { WorkspaceState } from "@/lib/workspace";
import type { useComparison } from "./use-comparison";
import { formatMoney } from "./compare";
import styles from "./panel.module.css";

type Props = {
  state: WorkspaceState;
  controls: ReturnType<typeof useComparison>;
  onEvidence: OpenEvidence;
  onReview: (scenario: ScenarioResult, trigger: HTMLElement) => void;
};

const metrics = [
  { label: "Annual cost", fact: "proposedCostCents", dollars: true },
  { label: "Projected savings", fact: "proposedDeltaCents", dollars: true },
  { label: "Supported savings", detail: "Maximum with current clearances", fact: "supportedMaxSavingsCents", dollars: true },
  { label: "Savings ceiling", detail: "Maximum at the contract or assumed minimum", fact: "ceilingCents", dollars: true },
  { label: "Additional clearances", fact: "releaseGap", dollars: false },
];

function amount(result: ScenarioResult, key: string, dollars: boolean) {
  const value = result.facts[key]?.value;
  if (typeof value !== "number") return "—";
  return dollars ? formatMoney(value) : value.toLocaleString("en-US");
}

function decision(result: ScenarioResult) {
  switch (result.status) {
    case "supported": return "Supported";
    case "needs_review": return "Needs owner review";
    case "below_minimum": return result.basis === "assumed" ? "Below assumed minimum" : "Below signed minimum";
    case "blocked": return "Evidence needed";
  }
}

export function ComparisonPanel({ state, controls, onEvidence, onReview }: Props) {
  const { committed, draft, renewal } = state;
  if (!committed || !draft) return null;
  const { signed, hypothetical } = committed;
  const { maxSeats, pending, error, edit, invalidField } = controls;
  const updating = pending || !!error;
  const min = renewal.signedMin ?? 1;
  const signedTerm = signed.terms.signedMinimum;
  const priceTerm = signed.terms.renewalPrice;
  const coverageFact = signed.facts.completeCoverage;
  const coverageAnchor = signed.window.evidenceIds.find(id => coverageFact?.evidenceIds.includes(id));
  const minimum = signed.facts.signedMin?.value;
  const supported = signed.facts.supportedSeats?.value;
  const gap = signed.facts.releaseGap?.value;
  const supportedSavings = signed.facts.supportedMaxSavingsCents?.value;
  const presets = [
    { label: "Try signed minimum", seats: minimum === supported ? null : minimum },
    { label: "Use recommendation", seats: supported },
  ];
  const citations = [
    { text: `Signed minimum · ${min} seats`, fact: signed.facts.signedMin, anchor: signedTerm?.anchor },
    { text: `Seat price · ${amount(signed, "renewalPrice", true)} / month`, fact: signed.facts.renewalPrice, anchor: priceTerm?.anchor },
    { text: "Usage coverage", fact: coverageFact, anchor: coverageAnchor },
  ];
  return <section className={styles.panel} aria-labelledby="comparison-heading">
    <div className={styles.header}>
      <h2 id="comparison-heading">Renewal comparison</h2>
      <span aria-live="polite" className={styles.status} data-tone={updating ? "neutral" : signed.status}>
        {pending ? "Updating…" : error ? "Check proposal" : `Signed · ${decision(signed)}`}
      </span>
    </div>
    <div className={styles.proposal}>
      <label className={styles.seats} htmlFor="requested-seats">Requested seats
        <input id="requested-seats" type="number" min={1} max={maxSeats} step={1}
          aria-invalid={invalidField === "requestedSeats"} aria-describedby={invalidField === "requestedSeats" ? "proposal-error" : undefined}
          value={Number.isFinite(draft.requestedSeats) ? draft.requestedSeats : ""}
          onChange={event => edit({ ...draft, requestedSeats: event.currentTarget.valueAsNumber })} />
      </label>
      <div className={styles.scale}>
        <input className={styles.slider} type="range" aria-label="Requested seats" min={1} max={maxSeats} step={1}
          value={Number.isFinite(draft.requestedSeats) ? draft.requestedSeats : 1}
          onChange={event => edit({ ...draft, requestedSeats: event.currentTarget.valueAsNumber })} />
        <div className={styles.endpoints} aria-hidden="true"><span>1</span><span>{maxSeats} seats</span></div>
      </div>
      <div className={styles.reviewActions}>
        <button type="button" className={styles.review} disabled={updating} onClick={event => onReview(signed, event.currentTarget)}>
          {hypothetical ? "Review signed assignments" : "Review assignments"} <span aria-hidden="true">→</span></button>
        {hypothetical && <button type="button" className={styles.alternate} disabled={updating}
          onClick={event => onReview(hypothetical, event.currentTarget)}>Review hypothetical assignments</button>}
      </div>
    </div>
    <fieldset className={styles.presets} aria-label="Choose a proposal under signed terms">
      {presets.map(({ label, seats }) => {
        if (typeof seats !== "number") return null;
        const selected = seats === draft.requestedSeats && draft.minimumOverride === null;
        return <button type="button" key={label} aria-disabled={selected}
          onClick={() => { if (!selected) edit({ requestedSeats: seats, minimumOverride: null }); }}>
          {label} · {seats}
        </button>;
      })}
    </fieldset>
    {!updating && signed.status === "needs_review" && typeof gap === "number" && gap > 0 &&
      <p className={styles.clearances}>{gap} additional {gap === 1 ? "clearance" : "clearances"} required for the signed proposal.{" "}
        {typeof supportedSavings === "number" && <>Current clearances support up to {formatMoney(supportedSavings)} in annual savings.</>}
      </p>}
    {!updating && signed.status === "below_minimum" && typeof minimum === "number" &&
      <p className={styles.clearances}>Choose at least {minimum} seats to price a renewal under the signed contract.</p>}
    <div className={styles.floor}>
      <label><input type="checkbox" checked={draft.minimumOverride !== null}
        onChange={event => edit({ ...draft, minimumOverride: event.target.checked ? min : null })} />
        Compare a hypothetical minimum</label>
      {draft.minimumOverride !== null && <label>Assumed minimum
        <input type="number" min={min} max={maxSeats} step={1} value={Number.isFinite(draft.minimumOverride) ? draft.minimumOverride : ""}
          aria-invalid={invalidField === "minimumOverride"} aria-describedby={invalidField === "minimumOverride" ? "proposal-error" : undefined}
          onChange={event => edit({ ...draft, minimumOverride: event.currentTarget.valueAsNumber })} />
      </label>}
    </div>
    {error && <p id="proposal-error" className={styles.error} role="alert">{error} {controls.canRetry && <button onClick={controls.retry}>Retry comparison</button>}</p>}
    {/* A wide comparison scrolls horizontally on phones. Its named region must accept arrow-key focus. */}
    {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
    <section className={styles.tableWrap} tabIndex={hypothetical ? 0 : undefined}
      aria-busy={pending} aria-label="Annual cost ledger">
      <table aria-label="Renewal comparison" data-expanded={!!hypothetical}>
        {updating && <caption>Last calculated for {signed.inputs.requestedSeats} seats.</caption>}
        <thead><tr><th scope="col">Annual figures</th><th scope="col">Current</th><th scope="col">Signed</th>
          {hypothetical && <th scope="col">Hypothetical</th>}</tr></thead>
        <tbody>{metrics.map(metric => <tr key={metric.fact}>
          <th scope="row"><span>{metric.label}</span>{metric.detail && <small>{metric.detail}</small>}</th>
          <td>{metric.fact === "proposedCostCents" ? amount(signed, "baselineCents", true) : "—"}</td>
          <td>{amount(signed, metric.fact, metric.dollars)}</td>
          {hypothetical && <td>{amount(hypothetical, metric.fact, metric.dollars)}</td>}
        </tr>)}
          <tr><th scope="row">Decision</th><td>Current contract</td><td>{decision(signed)}</td>
            {hypothetical && <td>{decision(hypothetical)}</td>}</tr>
        </tbody>
      </table>
    </section>
    {hypothetical && <p className={styles.note}>The hypothetical column uses your assumed minimum of {hypothetical.inputs.minimumOverride} seats.
      {typeof minimum === "number" && <> The signed contract sets the minimum at {minimum}.</>}</p>}
    <section aria-label="Supporting sources" className={styles.sources}>
      {citations.map(({ text, fact, anchor }) => fact && anchor && <button type="button" key={fact.id} aria-label={`${text} source`}
        disabled={updating} onClick={event => onEvidence({ evidenceId: anchor, factId: fact.id, scenarioId: signed.scenarioId }, event.currentTarget)}>
        {text}<span aria-hidden="true"> ↗</span></button>)}
    </section>
  </section>;
}

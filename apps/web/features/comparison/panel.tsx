"use client";

import type { OpenEvidence, ScenarioResult } from "@/lib/api";
import type { WorkspaceState } from "@/lib/workspace";
import type { useComparison } from "./use-comparison";
import styles from "./panel.module.css";

type Props = {
  state: WorkspaceState;
  controls: ReturnType<typeof useComparison>;
  onEvidence: OpenEvidence;
  onReview: (scenario: ScenarioResult, trigger: HTMLElement) => void;
};

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2, minimumFractionDigits: 0 });
const metrics = [
  { label: "Annual cost", fact: "proposedCostCents", dollars: true },
  { label: "Projected savings", fact: "proposedDeltaCents", dollars: true },
  { label: "Supported savings", fact: "supportedMaxSavingsCents", dollars: true },
  { label: "Savings ceiling", fact: "ceilingCents", dollars: true },
  { label: "Additional clearances", fact: "releaseGap", dollars: false },
];

function amount(result: ScenarioResult, key: string, dollars: boolean) {
  const value = result.facts[key]?.value;
  if (typeof value !== "number") return "—";
  return dollars ? money.format(value / 100) : value.toLocaleString("en-US");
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
  const { pending, error, edit } = controls;
  const updating = pending || !!error;
  const min = renewal.signedMin ?? 1;
  const signedTerm = signed.terms.signedMinimum;
  const priceTerm = signed.terms.renewalPrice;
  const coverageFact = signed.facts.completeCoverage;
  const coverageAnchor = signed.window.evidenceIds.find(id => coverageFact?.evidenceIds.includes(id));
  const statusResult = hypothetical ?? signed;
  const citations = [
    { label: "Minimum source", text: `Signed minimum · ${min} seats`, fact: signed.facts.signedMin, anchor: signedTerm?.anchor },
    { label: "Price source", text: `Seat price · ${amount(signed, "renewalPrice", true)} / month`, fact: signed.facts.renewalPrice, anchor: priceTerm?.anchor },
    { label: "Usage coverage source", text: "Usage coverage", fact: coverageFact, anchor: coverageAnchor },
  ];
  return <section className={styles.panel} aria-labelledby="comparison-heading">
    <div className={styles.header}>
      <h2 id="comparison-heading">Renewal comparison</h2>
      <span aria-live="polite" className={styles.status} data-tone={updating ? "neutral" : statusResult.status}>
        {pending ? "Updating…" : error ? "Check proposal" : decision(statusResult)}
      </span>
    </div>
    <div className={styles.inputs}>
      <div className={styles.seats}>
        <label htmlFor="requested-seats">Requested seats</label>
        <input id="requested-seats" type="number" min={1} max={150} step={1}
          value={Number.isFinite(draft.requestedSeats) ? draft.requestedSeats : ""}
          onChange={event => edit({ ...draft, requestedSeats: event.currentTarget.valueAsNumber })} />
      </div>
      <input className={styles.slider} type="range" aria-label="Requested seats" min={1} max={150} step={1}
        value={Number.isFinite(draft.requestedSeats) ? draft.requestedSeats : 1}
        onChange={event => edit({ ...draft, requestedSeats: event.currentTarget.valueAsNumber })} />
      <div className={styles.endpoints} aria-hidden="true"><span>1 seat</span><span>150 seats</span></div>
      <div className={styles.floor}>
        <label><input type="checkbox" checked={draft.minimumOverride !== null}
          onChange={event => edit({ ...draft, minimumOverride: event.target.checked ? min : null })} />
          Compare a hypothetical minimum</label>
        {draft.minimumOverride !== null && <label className={styles.floorInput}>Assumed minimum
          <input type="number" min={min} max={150} step={1} value={Number.isFinite(draft.minimumOverride) ? draft.minimumOverride : ""}
            onChange={event => edit({ ...draft, minimumOverride: event.currentTarget.valueAsNumber })} />
        </label>}
      </div>
    </div>
    {error && <p className={styles.error} role="alert">{error} {controls.canRetry && <button onClick={controls.retry}>Retry comparison</button>}</p>}
    <div className={styles.tableWrap} aria-busy={pending}>
      <table aria-label="Renewal comparison">
        <thead><tr><th scope="col">Annual figures</th><th scope="col">Current</th><th scope="col">Signed</th>
          {hypothetical && <th scope="col">Hypothetical</th>}</tr></thead>
        <tbody>{metrics.map(metric => <tr key={metric.fact}>
          <th scope="row">{metric.label}</th>
          <td>{metric.fact === "proposedCostCents" ? amount(signed, "baselineCents", true) : "—"}</td>
          <td>{amount(signed, metric.fact, metric.dollars)}</td>
          {hypothetical && <td>{amount(hypothetical, metric.fact, metric.dollars)}</td>}
        </tr>)}
          <tr><th scope="row">Decision</th><td>Current contract</td><td>{decision(signed)}</td>
            {hypothetical && <td>{decision(hypothetical)}</td>}</tr>
        </tbody>
      </table>
    </div>
    {hypothetical && <p className={styles.note}>The hypothetical column uses your assumed minimum of {hypothetical.inputs.minimumOverride} seats.</p>}
    <div className={styles.actions}>
      <button className={styles.review} disabled={updating} onClick={event => onReview(signed, event.currentTarget)}>
        {hypothetical ? "Review signed assignments" : "Review assignments"} <span aria-hidden="true">→</span></button>
      {hypothetical && <button className={styles.review} disabled={updating}
        onClick={event => onReview(hypothetical, event.currentTarget)}>Review hypothetical assignments <span aria-hidden="true">→</span></button>}
      <div aria-label="Supporting sources" className={styles.sources}>
        {citations.map(({ label, text, fact, anchor }) => fact && anchor && <button key={label} aria-label={label}
          disabled={updating} onClick={event => onEvidence({ evidenceId: anchor, factId: fact.id, scenarioId: signed.scenarioId }, event.currentTarget)}>
          {text}<span aria-hidden="true"> ↗</span></button>)}
      </div>
    </div>
  </section>;
}

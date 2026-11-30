"use client";

import { useEffect, useId, useRef, useState } from "react";
import { api, type AssignmentPage, type OpenEvidence, type ScenarioResult, type ScenarioSeat } from "@/lib/api";
import styles from "./worklist.module.css";

type Props = { ds: string; scenario: ScenarioResult; onEvidence: OpenEvidence; onClose: () => void; initialSeatId?: string };
type Group = ScenarioSeat["disposition"];
const pageSize = 10;
const reasonLabels: Record<string, string> = {
  confirmed_activity: "Confirmed host activity", conflicting_assertions: "Conflicting records",
  incomplete_telemetry: "Incomplete usage records", missing_clearance: "Missing owner clearance",
  owner_cleared_complete_zero: "Owner cleared, zero activity", required_host: "Required host",
};
const sourceNames: Record<string, string> = {
  "release-attestations": "Release clearance", "training-roster": "Training roster",
  "coverage-exceptions": "Coverage exception", assignments: "License assignment",
  "decision-scope": "Decision scope", departments: "Department record",
  ownership: "Ownership record", "training-runbook": "Training runbook",
  "usage-coverage": "Usage export coverage", usage: "Host activity",
};
const dispositionLabels = { pending: "Pending review", protected: "Protected", cleared: "Cleared for release" };
const reasonLabel = (value: string) => reasonLabels[value] ?? value.replaceAll("_", " ");

function SourceRecords({ title, ids, onEvidence }: { title: string; ids: string[]; onEvidence: OpenEvidence }) {
  if (!ids.length) return null;
  return <div>
    <h3>{title}</h3>
    <div className={styles.sources}>{ids.map(evidenceId => {
      const kind = evidenceId.split(":")[1];
      return <button key={evidenceId} type="button" onClick={event => onEvidence({evidenceId}, event.currentTarget)}>
        {sourceNames[kind] ?? kind.replaceAll("-", " ")} <span aria-hidden="true">→</span>
      </button>;
    })}</div>
  </div>;
}

function SeatDetail({ seat, onEvidence, id }: { seat: ScenarioSeat; onEvidence: OpenEvidence; id: string }) {
  // CSV evidence IDs contain the original row key after the document family.
  const assertionIds = new Set(seat.assertionIds);
  const conflicting = seat.conflict ? seat.evidenceIds.filter(id => assertionIds.has(id.split(":").slice(2).join(":"))) : [];
  const supporting = seat.evidenceIds.filter(id => !conflicting.includes(id));
  return <section id={id} aria-label={`Details for ${seat.seatId}`} className={styles.detail}>
    {seat.question && <p className={styles.question}>{seat.question}</p>}
    <SourceRecords title="Conflicting source records" ids={conflicting} onEvidence={onEvidence} />
    <dl><div><dt>Assigned to</dt><dd>{seat.personId}</dd></div><div><dt>Review owner</dt><dd>{seat.ownerId}</dd></div>
      <div><dt>Host activity</dt><dd>{seat.activity}</dd></div><div><dt>Usage coverage</dt><dd>{seat.coverage}</dd></div>
      <div><dt>Recorded sessions</dt><dd>{seat.events ?? "Unknown"}</dd></div>
      <div><dt>Disposition</dt><dd>{dispositionLabels[seat.disposition]}</dd></div>
    </dl>
    <SourceRecords title={conflicting.length ? "Other source records" : "Source records"} ids={supporting} onEvidence={onEvidence} />
  </section>;
}

function Rows({ ds, scenarioId, group, reason, seatId, onEvidence, initialSeatId }: {
  ds: string; scenarioId: string; group: Group; reason: string; seatId: string; onEvidence: OpenEvidence; initialSeatId?: string;
}) {
  const [cursors, setCursors] = useState<(string | undefined)[]>([undefined]);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<AssignmentPage | null>(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<string | null>(seatId === initialSeatId ? seatId : null);
  const prefix = useId();
  const pageStatusRef = useRef<HTMLOutputElement>(null);
  const cursor = cursors.at(-1);
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      api.assignments(ds, scenarioId, {group, reason: reason || undefined, assignmentId: seatId || undefined,
        cursor, limit: pageSize}, controller.signal).then(page => {
        if (!controller.signal.aborted) setResult(page);
      }).catch((failure: Error) => {
        if (controller.signal.aborted) return;
        if (failure.message === "Unknown assignment in this scenario") setResult({ items: [], total: 0, nextCursor: null });
        else setError(failure.message);
      });
    }, seatId ? 140 : 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [ds, scenarioId, group, reason, seatId, cursor, attempt]);
  function turnPage(next: (string | undefined)[]) {
    // The paging button may become disabled. Keep keyboard focus at the rows.
    pageStatusRef.current?.focus();
    setSelected(null); setResult(null); setError(""); setCursors(next);
  }
  const start = (cursors.length - 1) * pageSize;
  return <>
    <output ref={pageStatusRef} className={styles.count} tabIndex={-1}>
      {result ? (result.total ? `${start + 1}–${start + result.items.length} of ${result.total} ${result.total === 1 ? "assignment" : "assignments"}` :
        "No assignments match these filters.") : !error && "Loading assignments…"}
    </output>
    {error ? <div role="alert"><p>Unable to load assignments. {error}</p><button type="button" onClick={() => {
      setError(""); setAttempt(n => n + 1);
    }}>Retry assignments</button></div> : result && <>
      <ul className={styles.rows}>{result.items.map(seat => {
        const isOpen = selected === seat.seatId;
        const detailId = `${prefix}-${seat.seatId}`;
        return <li key={seat.seatId}><button className={styles.seat} type="button" aria-expanded={isOpen}
          aria-controls={isOpen ? detailId : undefined} onClick={() => setSelected(isOpen ? null : seat.seatId)}>
          <strong>{seat.seatId} </strong><span>{reasonLabel(seat.reason)} </span><small>Owner {seat.ownerId}</small>
          <span aria-hidden="true">{isOpen ? "−" : "+"}</span>
        </button>{isOpen && <SeatDetail seat={seat} id={detailId} onEvidence={onEvidence} />}</li>;
      })}</ul>
    </>}
    {(cursors.length > 1 || result?.nextCursor) && <nav aria-label="Assignment pages" className={styles.pager}>
      <button type="button" disabled={cursors.length < 2} onClick={() => turnPage(cursors.slice(0, -1))}>Previous</button>
      <button type="button" disabled={!result?.nextCursor} onClick={() => {
        if (result?.nextCursor) turnPage([...cursors, result.nextCursor]);
      }}>Next</button>
    </nav>}
  </>;
}

export function AssignmentWorklist({ ds, scenario, onEvidence, onClose, initialSeatId }: Props) {
  const [group, setGroup] = useState<Group>(() =>
    scenario.assignments.find(seat => seat.seatId === initialSeatId)?.disposition ?? "pending");
  const [reason, setReason] = useState("");
  const [seatId, setSeatId] = useState(initialSeatId ?? "");
  const dispositionRef = useRef<HTMLSelectElement>(null);
  const reasonRef = useRef<HTMLSelectElement>(null);
  const reasons = [...new Set(scenario.assignments.filter(seat => seat.disposition === group).map(seat => seat.reason))].sort();
  const normalized = seatId.trim().toUpperCase();
  const filtered = group !== "pending" || !!reason || !!seatId;
  const showConflictShortcut = group === "pending" && reasons.includes("conflicting_assertions") && reason !== "conflicting_assertions";
  const hypothetical = scenario.basis === "assumed";
  const gap = scenario.facts.releaseGap?.value;
  const pending = scenario.facts.pendingCount?.value;
  return <section className={styles.panel} aria-label="Seat assignment review">
    <header><h2>Seat assignment review</h2><button type="button" className={styles.close} onClick={onClose}>Close worklist <span aria-hidden="true">×</span></button></header>
    <div className={styles.context}>
      <strong>{hypothetical ? "Hypothetical" : "Signed"} proposal · {scenario.inputs.requestedSeats} {scenario.inputs.requestedSeats === 1 ? "seat" : "seats"} requested
        {hypothetical && ` · assumed minimum of ${scenario.inputs.minimumOverride}`}</strong>
      <p>{scenario.status === "below_minimum" && `The proposal falls below the ${hypothetical ? "assumed" : "signed"} minimum. `}
        {scenario.status === "blocked" && "Unresolved evidence prevents a decision. "}
        {scenario.status === "supported" && "No additional owner clearance is needed. "}
        {scenario.status === "needs_review" && typeof gap === "number" && gap > 0 &&
          `${gap} additional owner ${gap === 1 ? "clearance is" : "clearances are"} needed. `}
        {typeof pending === "number" && `${pending} ${pending === 1 ? "assignment awaits" : "assignments await"} owner review.`}</p>
    </div>
    <div className={styles.filters}>
      <label>Disposition<select ref={dispositionRef} value={group} onChange={event => { setGroup(event.target.value as Group); setReason(""); }}>
        {(["pending", "cleared", "protected"] as const).map(key => <option value={key} key={key}>{dispositionLabels[key]}</option>)}
      </select></label>
      <label>Reason<select ref={reasonRef} value={reason} onChange={event => setReason(event.target.value)}><option value="">All reasons</option>
        {reasons.map(key => <option value={key} key={key}>{reasonLabel(key)}</option>)}</select></label>
      <label>Seat ID<input type="text" value={seatId} maxLength={128} placeholder="Exact seat ID"
        onChange={event => setSeatId(event.target.value)} /></label>
    </div>
    {(showConflictShortcut || filtered) && <div className={styles.filterActions}>
      {showConflictShortcut && <button type="button" onClick={() => {
        setReason("conflicting_assertions"); setSeatId(""); reasonRef.current?.focus();
      }}>Show conflicting records</button>}
      {filtered && <button type="button" onClick={() => {
        setGroup("pending"); setReason(""); setSeatId(""); dispositionRef.current?.focus();
      }}>Reset filters</button>}
    </div>}
    <Rows key={JSON.stringify([ds, scenario.scenarioId, group, reason, normalized])} ds={ds} scenarioId={scenario.scenarioId}
      group={group} reason={reason} seatId={normalized} initialSeatId={initialSeatId} onEvidence={onEvidence} />
  </section>;
}

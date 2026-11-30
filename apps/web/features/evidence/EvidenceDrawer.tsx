"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { api, type EvidenceDetail, type EvidenceTarget } from "@/lib/api";
import styles from "./EvidenceDrawer.module.css";

interface EvidenceDrawerProps {
  ds: string;
  target: EvidenceTarget;
  trigger: HTMLElement;
  onClose: () => void;
}

function Source({ detail }: { detail: EvidenceDetail }) {
  const isRow = detail.locatorKind === "row";
  const isContractTerm = detail.factIds.some(id => id.startsWith("term:"));
  const sourceKind = isRow ? "CSV record" : isContractTerm ? "Contract clause" : "Document section";
  const excerptStart = detail.context.lastIndexOf(detail.excerpt);
  const before = excerptStart < 0 ? "" : detail.context.slice(0, excerptStart);
  const after = excerptStart < 0 ? "" : detail.context.slice(excerptStart + detail.excerpt.length);

  return <>
    <header className={styles.file}>
      <p className={styles.kind}>{sourceKind}</p>
      <h3>{detail.title}</h3>
      <dl className={styles.metadata}>
        <div><dt>Revision</dt><dd>{detail.revision}</dd></div>
        <div><dt>{isRow ? "Row" : "Section"}</dt><dd>{isRow ? "" : "§"}{detail.locator}</dd></div>
      </dl>
    </header>
    <section aria-label="Cited passage" className={styles.passage}>
      <pre>{before}<mark>{detail.excerpt}</mark>{after}</pre>
    </section>
    <a className={styles.original} href={detail.documentUrl} target="_blank" rel="noopener noreferrer">
      Open original document <span aria-hidden="true">↗</span><span className={styles.visuallyHidden}> in a new tab</span>
    </a>
    <details className={styles.identifiers}>
      <summary>Source identifiers</summary>
      <dl className={styles.metadata}>
        <div><dt>Evidence ID</dt><dd>{detail.evidenceId}</dd></div>
        <div><dt>Document SHA-256</dt><dd>{detail.sha256}</dd></div>
        <div><dt>Excerpt SHA-256</dt><dd>{detail.excerptSha256}</dd></div>
      </dl>
    </details>
  </>;
}

function EvidenceContents({ ds, target }: Pick<EvidenceDrawerProps, "ds" | "target">) {
  const [detail, setDetail] = useState<EvidenceDetail | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const { evidenceId, factId, scenarioId } = target;

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      if (scenarioId && !factId) throw new Error("A saved citation requires its fact ID.");
      const result = await api.evidence(ds, evidenceId, { factId, scenarioId }, controller.signal);
      if (controller.signal.aborted) return;
      if (result.ds !== ds || result.evidenceId !== evidenceId || (factId && !result.factIds.includes(factId))) {
        throw new Error("The returned source does not match this citation.");
      }
      const original = new URL(result.documentUrl, window.location.origin);
      const expected = `/api/v1/datasets/${ds}/documents/${result.documentId}`;
      if (original.origin !== window.location.origin || decodeURIComponent(original.pathname) !== expected) {
        throw new Error("The original document could not be located in this dataset.");
      }
      setDetail(result);
    }
    load().catch((reason: Error) => {
      if (!controller.signal.aborted) setError(reason.message);
    });
    return () => controller.abort();
  }, [ds, evidenceId, factId, scenarioId, attempt]);

  if (error) return <div role="alert">
    <h3>Unable to open the source</h3><p>{error}</p>
    <button className={styles.button} onClick={() => { setError(""); setAttempt(value => value + 1); }}>Retry</button>
  </div>;
  if (!detail) return <output>Opening the cited source…</output>;
  return <Source detail={detail} />;
}

export function EvidenceDrawer({ ds, target, trigger, onClose }: EvidenceDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [trigger]);

  return <dialog ref={dialogRef} className={styles.drawer} aria-labelledby="evidence-drawer-title"
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <div className={styles.bar}>
      <h2 id="evidence-drawer-title">Source evidence</h2>
      <button type="button" className={styles.button} onClick={onClose} aria-label="Close source evidence">Close</button>
    </div>
    <div className={styles.content}>
      <EvidenceContents key={JSON.stringify([ds, target.evidenceId, target.factId, target.scenarioId])}
        ds={ds} target={target} />
    </div>
  </dialog>;
}

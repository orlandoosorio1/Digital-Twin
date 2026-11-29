"use client";

import { useEffect, useId, useState } from "react";
import { api, type OpenEvidence, type Portfolio, type TrainingPath } from "@/lib/api";
import styles from "./portfolio.module.css";

type Props = {
  portfolio: Portfolio;
  selectedAppId: string;
  caseAppId: string;
  onSelect: (appId: string) => void;
  onEvidence: OpenEvidence;
  onPathChange: (path: TrainingPath | null) => void;
};

type PathResult =
  | { status: "loading" }
  | { status: "ready"; paths: TrainingPath[] }
  | { status: "error"; message: string };

function PathDetail({ path, portfolio, onEvidence, id }: {
  path: TrainingPath; portfolio: Portfolio; onEvidence: OpenEvidence; id: string;
}) {
  const names = new Map(portfolio.applications.map(app => [app.id, app.name]));
  const vendors = new Map(portfolio.vendors.map(vendor => [vendor.id, vendor.name]));
  const [requirementId, consumerId, capabilityId, providerId] = path.orderedNodeIds;
  const nodes = [
    { id: requirementId, label: "Business requirement", name: path.title },
    { id: consumerId, label: vendors.get(path.vendorIdsInOrder[0]), name: names.get(consumerId) },
    { id: capabilityId, label: "Required capability", name: path.capability },
    { id: providerId, label: vendors.get(path.vendorIdsInOrder[1]), name: names.get(providerId) },
  ];
  return <section id={id} aria-label="Training dependency path" className={styles.detail}>
    <ol className={styles.route}>
      {nodes.map(node => {
        const edge = path.edges.find(edge => edge.targetId === node.id);
        return <li key={node.id}>
          <small>{node.label}</small><strong>{node.name ?? node.id}</strong>
          {edge?.evidenceIds.map((evidenceId, index) =>
            <button key={evidenceId} type="button" className={styles.cite}
              aria-label={`Open path source for ${node.name ?? node.id}${index ? ` (${index + 1})` : ""}`}
              onClick={event => onEvidence({ evidenceId }, event.currentTarget)}>View source</button>)}
        </li>;
      })}
    </ol>
    <dl className={styles.facts}>
      <div><dt>Schedule</dt><dd>{path.cadence}</dd></div>
      <div><dt>Department</dt><dd>{path.departmentName}</dd></div>
      <div><dt>Training owner</dt><dd>{path.ownerName} <span>({path.ownerId})</span>
        {path.ownerEvidenceIds.map((evidenceId, index) => <button key={evidenceId} type="button"
          aria-label={`Open owner source for ${path.ownerName}${index ? ` (${index + 1})` : ""}`}
          className={styles.cite} onClick={event => onEvidence({ evidenceId }, event.currentTarget)}>View source</button>)}
      </dd></div>
    </dl>
  </section>;
}

function TrainingTrace({ portfolio, selectedAppId, caseAppId, onEvidence, onPathChange }: Omit<Props, "onSelect">) {
  const [result, setResult] = useState<PathResult>({ status: "loading" });
  const [expanded, setExpanded] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);
  const detailId = useId();
  useEffect(() => {
    const controller = new AbortController();
    onPathChange(null);
    const provider = selectedAppId === caseAppId ? selectedAppId : undefined;
    api.paths(portfolio.ds, "req:client-training", provider, controller.signal).then(response => {
      if (controller.signal.aborted) return;
      if (response.ds !== portfolio.ds || response.renewalOn !== portfolio.renewalOn) {
        throw new Error("The training path belongs to a different renewal.");
      }
      const paths = response.paths.filter(path => path.orderedNodeIds.includes(selectedAppId));
      setResult({ status: "ready", paths });
    }).catch((error: Error) => {
      if (!controller.signal.aborted) setResult({ status: "error", message: error.message });
    });
    return () => controller.abort();
  }, [portfolio.ds, portfolio.renewalOn, selectedAppId, caseAppId, attempt, onPathChange]);

  if (result.status === "loading") return <output className={styles.status}>Loading training dependencies…</output>;
  if (result.status === "error") return <div role="alert" className={styles.status}>
    <p>Unable to load the training path. {result.message}</p>
    <button type="button" className={styles.action} onClick={() => {
      setResult({ status: "loading" }); setAttempt(value => value + 1);
    }}>Retry path lookup</button>
  </div>;
  if (!result.paths.length) return <output className={styles.status}>No active client-training path for this application on {portfolio.renewalOn}.</output>;

  return <div className={styles.trace}>{result.paths.map((path, index) => {
    const active = expanded === index;
    return <div key={JSON.stringify(path.orderedNodeIds)}>
      <button type="button" className={styles.action} aria-expanded={active}
        aria-controls={active ? `${detailId}-${index}` : undefined}
        onClick={() => { setExpanded(active ? null : index); onPathChange(active ? null : path); }}>
        {result.paths.length === 1 ? "Trace client training" : `Trace ${path.title} through ${portfolio.applications.find(app => app.id === path.orderedNodeIds[1])?.name ?? path.orderedNodeIds[1]}`}
        <span aria-hidden="true">{active ? "−" : "→"}</span>
      </button>
      {active && <PathDetail path={path} portfolio={portfolio} onEvidence={onEvidence} id={`${detailId}-${index}`} />}
    </div>;
  })}</div>;
}

export function PortfolioPanel(props: Props) {
  const { portfolio, selectedAppId, caseAppId, onSelect } = props;
  const headingId = useId();
  return <section className={styles.panel} aria-labelledby={headingId}>
    <h2 id={headingId}>Applications</h2>
    <ul className={styles.catalog}>
      {portfolio.applications.map(app => <li key={app.id}>
        <button type="button" className={styles.application} aria-label={app.name}
          aria-pressed={selectedAppId === app.id} onClick={() => onSelect(app.id)}>
          <span className={styles.selection} aria-hidden="true" />
          <span><strong>{app.name}</strong><small>{portfolio.vendors.find(vendor => vendor.id === app.vendorId)?.name ?? app.vendorId}</small></span>
          <span className={styles.kind}>{app.kind.replaceAll("-", " ")}</span>
        </button>
      </li>)}
    </ul>
    <TrainingTrace key={`${portfolio.ds}/${selectedAppId}`} {...props} />
    {selectedAppId !== caseAppId && <button type="button" className={styles.return}
      onClick={() => onSelect(caseAppId)}>Return to renewal</button>}
  </section>;
}

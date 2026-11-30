"use client";

import { useCallback, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ResourceStatus, SourceButton } from "@/app/portal-controls";
import { readDataset, usePortalResource } from "@/lib/portal";
import type { components } from "@/lib/schema";
import styles from "./workforce.module.css";

type Profile = components["schemas"]["WorkforceProfile"];
const roleLabels = {
  application: "Application inventory owner",
  contract: "Renewal contract owner",
  department: "Seat review owner",
  program: "Program owner",
};

const formatDate = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

function Records({ ds, ids, label }: { ds: string; ids: string[]; label: string }) {
  return <>{ids.map((id, i) => <SourceButton key={id} ds={ds} evidenceId={id}>
    {label}{ids.length > 1 && ` · ${i + 1}`}
  </SourceButton>)}</>;
}

export function PersonProfile({ personId }: { personId: string }) {
  const params = useSearchParams();
  const query = new URLSearchParams();
  for (const key of ["q", "department", "page"]) {
    const value = params.get(key);
    if (value) query.set(key, value);
  }
  const listHref = `/workforce${query.size ? "?" + query + "#person-" + encodeURIComponent(personId) : ""}`;
  const load = useCallback(async (ds: string, signal: AbortSignal) => {
    const result = await readDataset<Profile>(ds, `people/${encodeURIComponent(personId)}`, signal);
    if (result.id !== personId) throw new Error("The returned profile belongs to a different person.");
    return result;
  }, [personId]);
  const { data: person, error, retry } = usePortalResource(load);
  useEffect(() => {
    if (person) document.title = person.displayName + " | Workforce | Enterprise Twin";
  }, [person]);
  const back = <Link className={styles.back} href={listHref}>← Workforce</Link>;
  if (!person) return <>{back}<h1>Person profile</h1><ResourceStatus error={error} retry={retry} /></>;
  return <>
    {back}
    <h1>{person.displayName}</h1>
    <p className="portal-intro">{person.departmentName} <span aria-hidden="true">·</span> {person.id}</p>
    <div className={styles.sources}>
      <Records ds={person.ds} ids={person.evidenceIds} label="Employee directory record" />
      <Records ds={person.ds} ids={person.departmentEvidenceIds} label="Department record" />
    </div>
    <div className="portal-grid">
      <section className="portal-panel" aria-labelledby="access-title">
        <h2 id="access-title">Application access</h2>
        <p className={styles.meta}>Assigned as of {formatDate.format(new Date(person.asOf))}</p>
        {person.assignments.length ? person.assignments.map(seat =>
          <article className={styles.entry} key={seat.id}>
            <h3><Link href={`/applications/${encodeURIComponent(seat.applicationId)}`}>{seat.applicationName}</Link></h3>
            <p>{seat.role === "named-host" ? "Named host" : seat.role} · Seat {seat.id}</p>
            <Records ds={person.ds} ids={seat.evidenceIds} label="Assignment record" />
          </article>) : <p>No application assignments are recorded for this person.</p>}
      </section>
      <section className="portal-panel" aria-labelledby="responsibility-title">
        <h2 id="responsibility-title">Responsibilities</h2>
        {person.responsibilities.length ? person.responsibilities.map(role =>
          <article className={styles.entry} key={role.subjectId}>
            <h3>{role.kind === "application" ? <Link href={`/applications/${encodeURIComponent(role.subjectId)}`}>{role.subjectName}</Link> : role.subjectName}</h3>
            <p>{roleLabels[role.kind]}</p>
            <Records ds={person.ds} ids={role.evidenceIds} label={role.kind === "program" ? "Training runbook" : "Ownership record"} />
          </article>) : <p>No ownership or review responsibilities are recorded for this person.</p>}
      </section>
    </div>
    {person.trainingDuties.length > 0 && <section className={styles.training} aria-labelledby="host-title">
      <h2 id="host-title">Training host status</h2>
      <p className={styles.meta}>Records effective {formatDate.format(new Date(person.dutiesOn))}</p>
      {person.trainingDuties.map(duty => <article className={styles.entry} key={duty.requirementId + "/" + duty.assignmentId}>
        <h3>{duty.clearanceEvidenceIds.length ? "Needs owner confirmation" : "Confirmed training host"}</h3>
        <p>{person.displayName} is listed on the roster for {duty.title.toLowerCase()} in {duty.cadence}.</p>
        {duty.clearanceEvidenceIds.length > 0 && <p>The release register also clears seat {duty.assignmentId}. Review owner:{" "}
          <Link href={`/workforce/${encodeURIComponent(duty.reviewOwnerId)}`}>{duty.reviewOwnerName}</Link>.</p>}
        <div className={styles.sources}>
          <Records ds={person.ds} ids={duty.rosterEvidenceIds} label="Training roster" />
          <Records ds={person.ds} ids={duty.clearanceEvidenceIds} label="Release clearance" />
        </div>
      </article>)}
      <Link href="/scenarios/outage">Explore the conferencing outage scenario →</Link>
    </section>}
  </>;
}

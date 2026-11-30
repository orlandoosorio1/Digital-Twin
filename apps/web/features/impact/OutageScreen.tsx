"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { ResourceStatus, SourceButton } from "@/app/portal-controls";
import { readDataset, usePortalResource } from "@/lib/portal";
import type { components } from "@/lib/schema";
import styles from "./impact.module.css";

type Impact = components["schemas"]["OutageImpact"];
type Person = Impact["people"][number];
type HostStatus = Person["assignments"][number]["hostStatus"];
const dateFormat = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
const formatDate = (value: string) => dateFormat.format(new Date(value));
const personHref = (id: string) => `/workforce/${encodeURIComponent(id)}`;
const appHref = (id: string) => `/applications/${encodeURIComponent(id)}`;

function PersonRow({ person, ds, status }: { person: Person; ds: string; status?: HostStatus }) {
  const seats = person.assignments.filter(seat => !status || seat.hostStatus === status);
  return <li className={styles.person}>
    <div><Link href={personHref(person.id)}>{person.displayName}</Link><small>{person.departmentName} · {person.id}</small></div>
    <div className={styles.sources}>{seats.map(seat => status ?
      seat.assertions.flatMap(assertion => assertion.evidenceIds.map(ref =>
        <SourceButton key={ref} ds={ds} evidenceId={ref}>
          {assertion.disposition === "required" ? "Roster entry" : "Release clearance"} · {seat.id}
        </SourceButton>)) :
      seat.evidenceIds.map(ref => <SourceButton key={ref} ds={ds} evidenceId={ref}>Assignment · {seat.id}</SourceButton>))}</div>
  </li>;
}

function Workflow({ path, result }: { path: Impact["workflows"][number]; result: Impact }) {
  const [requirement, consumer] = path.orderedNodeIds;
  const dependency = path.edges.find(edge => edge.type === "PROVIDER");
  const business = path.edges.find(edge => edge.sourceId === requirement);
  return <article className={styles.workflow}>
    <h3>{path.title}</h3>
    <p><Link href={appHref(consumer)}>{path.consumerName}</Link> relies on <Link href={appHref(result.providerAppId)}>{result.providerName}</Link> for {path.purpose.toLowerCase()}.</p>
    <dl className={styles.facts}>
      <div><dt>Program owner</dt><dd><Link href={personHref(path.ownerId)}>{path.ownerName}</Link></dd></div>
      <div><dt>Department</dt><dd>{path.departmentName}</dd></div>
      <div><dt>Scheduled months</dt><dd>{path.cadence}</dd></div>
    </dl>
    <div className={styles.sources}>
      {dependency?.evidenceIds.map(ref => <SourceButton ds={result.ds} evidenceId={ref} key={ref}>Hosting dependency</SourceButton>)}
      {business?.evidenceIds.map(ref => <SourceButton ds={result.ds} evidenceId={ref} key={ref}>Training calendar and owner</SourceButton>)}
    </div>
  </article>;
}

function ImpactReport({ result }: { result: Impact }) {
  const [browse, setBrowse] = useState(false);
  const { workflows, people, ds } = result;
  const confirmed = people.filter(person => person.assignments.some(seat => seat.hostStatus === "confirmed"));
  const disputed = people.filter(person => person.assignments.some(seat => seat.hostStatus === "disputed"));
  return <>
    <section aria-labelledby="activities-heading">
      <h2 id="activities-heading">Business activities at risk</h2>
      {workflows.length ? workflows.map(path => <Workflow key={path.orderedNodeIds.join("/")} path={path} result={result} />) :
        <p className={styles.empty}>No documented workflow depends on this capability on {formatDate(result.on)}.</p>}
    </section>
    <section aria-labelledby="hosts-heading">
      <h2 id="hosts-heading">Who would need to act?</h2>
      <div className={styles.hostGrid}>
        <article><h3>{confirmed.length} confirmed {confirmed.length === 1 ? "host" : "hosts"}</h3>
          <p>Designated hosts for the affected workflow.</p>
          {confirmed.length > 0 && <ul className={styles.people}>{confirmed.map(person =>
            <PersonRow key={person.id} person={person} ds={ds} status="confirmed" />)}</ul>}
        </article>
        <article className={styles.dispute}><h3>{disputed.length} disputed {disputed.length === 1 ? "host" : "hosts"}</h3>
          <p>{disputed.length ? "The training roster and release register disagree. The program owner needs to confirm host coverage." :
            "No conflicting host records apply to this exercise."}</p>
          {disputed.length > 0 && <ul className={styles.people}>{disputed.map(person =>
            <PersonRow key={person.id} person={person} ds={ds} status="disputed" />)}</ul>}
        </article>
      </div>
    </section>
    <section aria-labelledby="exposure-heading">
      <h2 id="exposure-heading">Wider exposure</h2>
      <p><strong>{people.length} {people.length === 1 ? "person holds" : "people hold"} named-host access.</strong> This total includes the rostered hosts. Actual use, attendance, downtime and fallback arrangements are unknown.</p>
      {people.length > 0 && <details className={styles.directory} onToggle={event => setBrowse(event.currentTarget.open)}>
        <summary>Browse assigned people ({people.length})</summary>
        {browse && <ul className={styles.people}>{people.map(person => <PersonRow key={person.id} person={person} ds={ds} />)}</ul>}
      </details>}
      <p className={styles.asOf}>Evidence snapshot · {formatDate(result.asOf)}</p>
    </section>
  </>;
}

export function OutageScreen({ on }: { on: string }) {
  const load = useCallback(async (ds: string, signal: AbortSignal) => {
    const query = new URLSearchParams({ providerAppId: "app:meet", capability: "named-host", on });
    const result = await readDataset<Impact>(ds, `/impact?${query}`, signal);
    if (result.on !== on || result.providerAppId !== "app:meet" || result.capability !== "named-host") {
      throw new Error("The returned impact belongs to a different exercise.");
    }
    return result;
  }, [on]);
  const { data, error, retry } = usePortalResource(load);
  return <main id="portal-main" tabIndex={-1} className={`portal-page ${styles.page}`}>
    <Link className={styles.back} href="/scenarios">← Scenarios</Link>
    <p className="portal-kicker">Outage simulation</p>
    <h1>Meridian Meet is unavailable</h1>
    <p className="portal-intro">Assume hosts cannot start a Meet session. Trace the business activities and people that depend on that capability.</p>
    <form className={styles.exercise} action="/scenarios/outage" method="get">
      <label htmlFor="exercise-date">Exercise date</label>
      <div><input id="exercise-date" type="date" name="on" defaultValue={on} required />
        <button type="submit">View impact</button></div>
    </form>
    {data ? <ImpactReport result={data} /> : <ResourceStatus error={error} retry={retry} />}
  </main>;
}

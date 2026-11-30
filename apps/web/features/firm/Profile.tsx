"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ResourceStatus } from "@/app/portal-controls";
import { AppLink, Back, Sources, dateText, peopleHref, personHref, roleText, type Model, useFirm } from "./shared";
import styles from "./profile.module.css";

type Profile = Model["FirmProfile"];
type Grant = Profile["grants"][number];

function ApplicationAccess({person}: {person: Profile}) {
  const byApp = new Map<string, Grant[]>();
  for (const grant of person.grants) {
    const group = byApp.get(grant.application.id);
    if (group) group.push(grant);
    else byApp.set(grant.application.id, [grant]);
  }
  const groups = Array.from(byApp.values()).sort((a, b) => a[0].application.name.localeCompare(b[0].application.name));
  return <section className={styles.access} aria-labelledby="firm-access">
    <div className={styles.sectionHeading}>
      <h2 id="firm-access">Application access</h2>
      <p>{groups.length} {groups.length === 1 ? "application" : "applications"} · As of <time dateTime={person.asOf}>{dateText(person.asOf)}</time></p>
    </div>
    <ul className={styles.accessList}>
      {groups.map(grants => {
        const app = grants[0].application;
        const seats = app.id === "app:meet" ? person.hostSeats : [];
        return <li key={app.id}><details className={styles.disclosure}>
          <summary>
            <span className={styles.appName}>{app.name}</span>
            <span className={styles.roleSummary}>{grants.map(grant =>
              <span key={grant.id}>{roleText(grant.role)}{grant.role === "named-host" && seats.map(seat =>
                <span key={seat.id} className={styles.paidSeat}> · Paid seat {seat.historicalSeatId}</span>)}</span>
            )}</span>
          </summary>
          <div className={styles.detailBody}>
            {grants.map(grant => <div key={grant.id} className={styles.grant}>
              <h3>{roleText(grant.role)}</h3>
              <div><p>{grant.reason}</p>
                <Sources ds={person.ds} ids={grant.evidenceIds} fact={grant.id} label="Access record"/>
                {grant.role === "named-host" && seats.map(seat => <div className={styles.seatRecord} key={seat.id}>
                  <p>Paid host seat <strong>{seat.historicalSeatId}</strong></p>
                  <Sources ds={person.ds} ids={seat.evidenceIds} fact={seat.id} label="Host seat mapping"/>
                  <Link href={"/workforce/" + encodeURIComponent(seat.historicalPersonId)}>Historical employee record</Link>
                </div>)}
              </div>
            </div>)}
            <AppLink id={app.id}>Open {app.name}</AppLink>
          </div>
        </details></li>;
      })}
    </ul>
  </section>;
}

export function FirmPerson({id}: {id: string}) {
  const {data: person, error, retry} = useFirm<Profile>("/people/" + encodeURIComponent(id), {key: "id", value: id});
  const params = useSearchParams();
  const query = new URLSearchParams();
  for (const key of ["q", "department", "office", "jobFamily", "page"]) {
    const value = params.get(key);
    if (value) query.set(key, value);
  }
  const returnPerson = params.get("returnPerson") || id;
  const workforceHref = peopleHref + (query.size ? "?" + query : "") + "#person-" + encodeURIComponent(returnPerson);
  const managerQuery = new URLSearchParams(query);
  managerQuery.set("returnPerson", returnPerson);

  return <main className={"portal-page " + styles.profile} id="portal-main" tabIndex={-1}>
    <Back href={workforceHref}>Back to Workforce</Back>
    {person ? <article key={person.id}>
      <header className={styles.header}>
        <div>
          <h1>{person.displayName}</h1>
          <p className={styles.position}>{person.jobTitle} <span>· {person.departmentName}</span></p>
          <p className={styles.work}>{person.responsibility}</p>
          <dl className={styles.workplace}>
            <div><dt>Office</dt><dd>{person.office}</dd></div>
            <div><dt>Reports to</dt><dd>{person.manager
              ? <Link href={personHref(person.manager.id) + "?" + managerQuery} prefetch={false}>{person.manager.displayName}</Link>
              : "Board of directors"}</dd></div>
          </dl>
        </div>
        <div className={styles.record}>
          <dl>
            <div><dt>Employee ID</dt><dd className={styles.id}>{person.id}</dd></div>
            <div><dt>Job family</dt><dd>{person.jobFamily}</dd></div>
            <div><dt>Start date</dt><dd><time dateTime={person.startDate}>{dateText(person.startDate)}</time></dd></div>
          </dl>
          <Sources ds={person.ds} ids={person.evidenceIds} fact={person.id} label="Employee directory record"/>
        </div>
      </header>
      {person.ownedApplications.length > 0 && <section className={styles.ownership} aria-labelledby="firm-owned">
        <h2 id="firm-owned">Systems owned</h2>
        <ul>{person.ownedApplications.map(app => <li key={app.id}>
          <AppLink id={app.id}>{app.name}<span aria-hidden="true"> →</span></AppLink>
        </li>)}</ul>
      </section>}
      <ApplicationAccess person={person}/>
    </article> : <><h1>Employee profile</h1><ResourceStatus error={error} retry={retry}/></>}
  </main>;
}

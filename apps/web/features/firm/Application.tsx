"use client";

import { useRef } from "react";
import Link from "next/link";
import { ResourceStatus } from "@/app/portal-controls";
import {
  AppLink, Back, PersonLink, Sources, dateText, roleText, type Model, useFirm,
  workflowHref, workflowNames, type Workflow,
} from "./shared";
import styles from "./application.module.css";

type Application = Model["FirmApplicationDetail"];

const workflowApps: Record<Workflow, readonly string[]> = {
  onboarding: ["app:people", "app:service-desk", "app:identity", "app:workspace", "app:academy", "app:meet"],
  billing: ["app:crm", "app:contracts", "app:engagements", "app:financials"],
};

function DependencyDirection({ application, upstream }: { application: Application; upstream: boolean }) {
  const ownSide = upstream ? "consumer" : "provider";
  const otherSide = upstream ? "provider" : "consumer";
  const dependencies = application.dependencies.filter(dep => dep[ownSide].id === application.id);
  const headingId = upstream ? "firm-upstream" : "firm-downstream";

  return <section aria-labelledby={headingId} className={styles.direction}>
    <h3 id={headingId}>{upstream ? "What " + application.name + " uses" : "What relies on " + application.name}</h3>
    {dependencies.length ? <ul className={styles.dependencies}>
      {dependencies.map(dep => <li key={dep.id}>
        <AppLink id={dep[otherSide].id}>{dep[otherSide].name}</AppLink>
        <p>{dep.purpose}</p>
        <Sources ds={application.ds} ids={dep.evidenceIds} fact={dep.id} label={dep[otherSide].name + " dependency record"}/>
      </li>)}
    </ul> : <p className={styles.empty}>{upstream
      ? "This system has no recorded reliance on another application."
      : "No applications are recorded as relying on this system."}</p>}
  </section>;
}

function Access({ application }: { application: Application }) {
  return <section className={styles.section} aria-labelledby="firm-users">
    <header className={styles.sectionHeading}>
      <h2 id="firm-users">Who uses it</h2>
      <p>Access as of <time dateTime={application.asOf}>{dateText(application.asOf)}</time></p>
    </header>
    <p>{application.typicalUsers}</p>
    <dl className={styles.metrics}>
      <div><dt>People with access</dt><dd>{application.peopleWithAccess.toLocaleString("en-US")}</dd></div>
      <div><dt>Active role grants</dt><dd>{application.activeGrantCount.toLocaleString("en-US")}</dd></div>
      {(application.id === "app:meet" || application.paidHostSeats > 0) && <div><dt>Paid named-host seats</dt><dd>{application.paidHostSeats.toLocaleString("en-US")}</dd></div>}
    </dl>
    <ul className={styles.roles}>
      {application.roles.map(role => {
        const person = role.examplePerson;
        // The consulting grant register keys each row by employee, application slug and role.
        const grantId = ["grant", person.id, application.id.slice("app:".length), role.role].join(":");
        return <li key={role.role}>
          <div><h3>{roleText(role.role)}</h3>
            <p>{role.people.toLocaleString("en-US")} {role.people === 1 ? "person" : "people"}</p></div>
          <div><p>Example employee · <PersonLink id={person.id}>{person.name}</PersonLink></p>
            <Sources ds={application.ds} ids={role.evidenceIds} fact={grantId} label={roleText(role.role) + " access record"}/></div>
        </li>;
      })}
    </ul>
  </section>;
}

export function FirmApplication({ id }: { id: string }) {
  const { data: application, error, retry } = useFirm<Application>("/applications/" + encodeURIComponent(id), { key: "id", value: id });
  const title = useRef<HTMLHeadingElement>(null);
  const journeys = (Object.keys(workflowApps) as Workflow[]).filter(kind => workflowApps[kind].includes(id));

  return <main className={"portal-page " + styles.page} id="portal-main" tabIndex={-1}>
    <Back href="/#applications">Applications</Back>
    <header className={styles.header}>
      <div>
        <h1 ref={title} tabIndex={-1}>{application?.name ?? "Application"}</h1>
        {application && <p className="portal-intro">{application.purpose}</p>}
      </div>
      {application && <section className={styles.owner} aria-labelledby="firm-owner">
        <h2 id="firm-owner">Accountable owner</h2>
        <PersonLink id={application.owner.id}>{application.owner.displayName}</PersonLink>
        <p>{application.owner.jobTitle}</p>
        <p>{application.owner.departmentName}</p>
      </section>}
    </header>
    {application ? <div key={application.id}>
      <div className={styles.record}>
        <dl><div><dt>Category</dt><dd>{application.kind}</dd></div>
          <div><dt>Vendor</dt><dd>{application.vendor}</dd></div></dl>
        <Sources ds={application.ds} ids={application.evidenceIds} fact={application.id} label="Application inventory record"/>
      </div>
      <section className={styles.section} aria-labelledby="firm-dependencies">
        <h2 id="firm-dependencies">Operational dependencies</h2>
        <div className={styles.directions}>
          <DependencyDirection application={application} upstream/>
          <DependencyDirection application={application} upstream={false}/>
        </div>
        {journeys.map(kind => <div className={styles.journey} key={kind}>
          <span>Worked example</span>
          <Link href={workflowHref(kind)} prefetch={false}>{workflowNames[kind]} <span aria-hidden="true">→</span></Link>
        </div>)}
      </section>
      <Access application={application}/>
    </div> : <ResourceStatus error={error} retry={() => { title.current?.focus(); retry(); }}/>}
  </main>;
}

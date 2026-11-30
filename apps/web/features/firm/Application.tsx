"use client";

import Link from "next/link";
import { ResourceStatus } from "@/app/portal-controls";
import { AppLink, Back, PersonLink, Sources, dateText, roleText, type Model, useFirm, workflowHref, workflowNames, type Workflow } from "./shared";

const workflowApps: Record<Workflow, readonly string[]> = {
  onboarding:["app:people","app:service-desk","app:identity","app:workspace","app:academy","app:meet"],
  billing:["app:crm","app:contracts","app:engagements","app:financials"],
};

export function FirmApplication({id}:{id:string}) {
  const {data:a,error,retry}=useFirm<Model["FirmApplicationDetail"]>("/applications/"+encodeURIComponent(id),{key:"id",value:id});
  const journeys = (Object.keys(workflowApps) as Workflow[]).filter(k=>workflowApps[k].includes(id));
  return <main className="portal-page" id="portal-main" tabIndex={-1}><Back href="/#applications">Applications</Back>
    {a ? <>
      <header className="portal-page-heading"><h1>{a.name}</h1><p className="portal-intro">{a.purpose}</p></header>
      <div className="portal-grid"><div>
        <section className="portal-panel" aria-labelledby="firm-owner"><h2 id="firm-owner">Accountable owner</h2>
          <div className="portal-owner-detail firm-scope"><PersonLink id={a.owner.id}>{a.owner.displayName}</PersonLink><p>{a.owner.jobTitle} · {a.owner.departmentName}</p></div>
          <p>{a.kind} · {a.vendor}</p><Sources ds={a.ds} ids={a.evidenceIds} fact={a.id} label="Application inventory record"/></section>
        <section className="portal-panel" aria-labelledby="firm-dependencies"><h2 id="firm-dependencies">Operational dependencies</h2>
          {a.dependencies.length===0 ? <p>No dependencies are recorded for this system.</p> : <ul className="firm-list">{a.dependencies.map(d=>{
            const uses = d.consumer.id===a.id;
            const other = uses ? d.provider : d.consumer;
            return <li key={d.id}><h3>{uses?"Uses ":"Used by "}<AppLink id={other.id}>{other.name}</AppLink></h3>
              <p>{d.purpose}</p><Sources ds={a.ds} ids={d.evidenceIds} fact={d.id} label="Dependency record"/></li>;
          })}</ul>}
        </section>
        {journeys.length>0 && <section className="portal-panel"><h2>Related workflows</h2><ul className="firm-list">{journeys.map(k=><li key={k}><Link href={workflowHref(k)}>{workflowNames[k]}</Link></li>)}</ul></section>}
      </div><section className="portal-panel" aria-labelledby="firm-users"><h2 id="firm-users">Who uses it</h2>
        <p className="firm-scope">{a.typicalUsers}</p><p className="firm-meta">Access as of {dateText(a.asOf)}</p>
        <dl className="firm-facts"><div><dt>People with access</dt><dd>{a.peopleWithAccess.toLocaleString("en-US")}</dd></div>
          <div><dt>Active role grants</dt><dd>{a.activeGrantCount.toLocaleString("en-US")}</dd></div>
          {(a.id==="app:meet" || a.paidHostSeats>0) && <div><dt>Paid named-host seats</dt><dd>{a.paidHostSeats}</dd></div>}</dl>
        <ul className="firm-list">{a.roles.map(r=><li key={r.role}><h3>{roleText(r.role)}</h3>
          <p>{r.people.toLocaleString("en-US")} {r.people===1?"person":"people"} · Example: <PersonLink id={r.examplePerson.id}>{r.examplePerson.name}</PersonLink></p>
          <Sources ds={a.ds} ids={r.evidenceIds} label="Example access record"/></li>)}</ul>
      </section></div>
    </> : <><h1>Application</h1><ResourceStatus error={error} retry={retry}/></>}
  </main>;
}

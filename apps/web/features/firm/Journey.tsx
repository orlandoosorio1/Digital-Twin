"use client";

import { ResourceStatus } from "@/app/portal-controls";
import { AppLink, Back, PersonLink, Sources, dateText, roleText, type Model, useFirm, workflowNames, type Workflow } from "./shared";

const relationships: Record<string,string> = {
  REQUESTED_EQUIPMENT:"Equipment request", AUTHORIZED_ACCESS:"Access approval", GRANTED:"Access granted",
  SCHEDULED:"Schedule", ASSIGNED_LEARNING:"Course assignment", COMPLETED_BY:"Completion",
  INVITED:"Calendar invitation", ATTENDED:"Attendance record", ATTENDED_SESSION:"Live session",
  HOSTED_WITH:"Paid host seat", RECORDED_BY:"Recorded by", RESOLVED_BY:"Resolved by",
  PROVISIONED_BY:"Provisioned by", BILLS_TIME:"Approved time entry", PRICED_UNDER:"Contract rate",
  CHARGED_TO:"Project", APPROVED_BY:"Approved by", ORIGINATED_FROM:"Won opportunity",
  GOVERNED_BY:"Governing rate", STAFFED_BY:"Engagement team",
};
const money = (cents:number,currency="USD")=>new Intl.NumberFormat("en-US",{style:"currency",currency,minimumFractionDigits:cents%100===0?0:2}).format(cents/100);
const hours = (minutes:number)=>(minutes/60).toLocaleString("en-US",{maximumFractionDigits:3})+" hours";

function Charge({b}:{b:Model["BillingCheck"]}) {
  return <section className="firm-figure" aria-labelledby="charge-heading"><h2 id="charge-heading">Invoice reconciliation</h2>
    <dl className="firm-stats">
      <div><dt>Posted charge</dt><dd>{money(b.postedCents,b.currency)}</dd></div>
      <div><dt>Supported charge</dt><dd>{money(b.supportedCents,b.currency)}</dd></div>
      <div><dt>{b.differenceCents>0?"Overcharge":b.differenceCents<0?"Undercharge":"Difference"}</dt><dd>{money(Math.abs(b.differenceCents),b.currency)}</dd></div>
    </dl><p>Billed {hours(b.billedMinutes)} at {money(b.postedRateCents,b.currency)}/hour. Approved {hours(b.approvedMinutes)} at the signed rate of {money(b.contractRateCents,b.currency)}/hour.</p>
  </section>;
}

function RecordStep({step,ds}:{step:Model["JourneyStep"];ds:string}) {
  return <li id={step.id} tabIndex={-1}>
    <div className="firm-meta">{dateText(step.occurredOn)} · <AppLink id={step.application.id}>{step.application.name}</AppLink> · {roleText(step.status)}</div>
    <h3>{step.title}</h3><p>{step.detail}</p>
    {step.person && <p><PersonLink id={step.person.id}>{step.person.name}</PersonLink></p>}
    {step.validFrom && step.validTo && <p className="firm-meta">Effective {dateText(step.validFrom)} until {dateText(step.validTo)} (exclusive).</p>}
    <div className="firm-inline"><Sources ds={ds} fact={step.id} ids={step.evidenceIds} label="Source record"/></div>
    {step.links.length>0 && <details><summary>Linked records ({step.links.length})</summary>
      <ul className="firm-links">{step.links.map(l=><li key={l.relationship+"/"+l.targetId}>
        {relationships[l.relationship] ?? roleText(l.relationship.toLowerCase().replaceAll("_","-"))} · {" "}
        {l.targetKind==="person" ? <PersonLink id={l.targetId}>{l.targetName}</PersonLink> :
          l.targetKind==="record" ? <a href={"#"+encodeURIComponent(l.targetId)}>{l.targetName}</a> : <strong>{l.targetName}</strong>}
        <div className="firm-inline">
          <Sources ds={ds} ids={l.evidenceIds} label="Link evidence"/>
          {(l.targetKind==="grant" || l.targetKind==="hostSeat") && <Sources ds={ds} ids={l.targetEvidenceIds} fact={l.targetId} label={l.targetKind==="grant"?"Access record":"Seat record"}/>}
        </div></li>)}</ul></details>}
  </li>;
}
export function FirmWorkflow({kind}:{kind:Workflow}) {
  const {data,error,retry}=useFirm<Model["FirmJourney"]>("/journeys/"+kind,{key:"kind",value:kind});
  const root = data?.steps.find(s=>s.id===data.rootId);
  return <main className="portal-page" id="portal-main" tabIndex={-1}><Back href="/#workflows">Workflows</Back>
    <h1>{workflowNames[kind]}</h1>
    {data ? <>{root && <p className="portal-intro">{root.title}{root.projectCode?" · "+root.projectCode:""}</p>}
      {data.billing && <Charge b={data.billing}/>}
      <section className="portal-panel firm-panel" aria-labelledby="journey-records"><h2 id="journey-records">{kind==="billing"?"Trace the charge":"Onboarding records"}</h2>
        <ol className="firm-timeline">{data.steps.map(step=><RecordStep key={step.id} ds={data.ds} step={step}/>)}</ol>
      </section></> : <ResourceStatus error={error} retry={retry}/>}
  </main>;
}

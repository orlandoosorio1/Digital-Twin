"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ResourceStatus } from "@/app/portal-controls";
import { AppLink, Back, Sources, dateText, peopleHref, personHref, roleText, type Model, useFirm } from "./shared";

export function FirmPerson({id}:{id:string}) {
  const {data:p,error,retry} = useFirm<Model["FirmProfile"]>("/people/"+encodeURIComponent(id),{key:"id",value:id});
  const params = useSearchParams();
  const query = new URLSearchParams();
  for (const key of ["q","department","office","jobFamily","page"]) {
    const value=params.get(key);
    if (value) query.set(key,value);
  }
  const returnPerson = params.get("returnPerson") || id;
  const workforceHref = peopleHref + (query.size ? "?" + query : "") + "#person-" + encodeURIComponent(returnPerson);
  const managerQuery = new URLSearchParams(query);
  managerQuery.set("returnPerson", returnPerson);
  return <main className="portal-page" id="portal-main" tabIndex={-1}>
    <Back href={workforceHref}>Workforce</Back>
    {p ? <>
      <h1>{p.displayName}</h1><p className="portal-intro">{p.jobTitle} · {p.departmentName}</p>
      <dl className="firm-facts"><div><dt>Employee</dt><dd>{p.id}</dd></div>
        <div><dt>Reports to</dt><dd>{p.manager ? <Link href={personHref(p.manager.id) + "?" + managerQuery} prefetch={false}>{p.manager.displayName}</Link> : "Board of directors"}</dd></div>
        <div><dt>Office</dt><dd>{p.office}</dd></div><div><dt>Job family</dt><dd>{p.jobFamily}</dd></div>
        <div><dt>Start date</dt><dd>{dateText(p.startDate)}</dd></div></dl>
      <section className="portal-panel"><h2>Responsibilities</h2><p className="firm-scope">{p.responsibility}</p>
        {p.ownedApplications.length>0 && <p>Accountable for {p.ownedApplications.map((a,i)=><span key={a.id}>{i>0?", ":""}<AppLink id={a.id}>{a.name}</AppLink></span>)}.</p>}
        <Sources ds={p.ds} ids={p.evidenceIds} fact={p.id} label="Employee directory record"/></section>
      <section className="portal-panel firm-panel" aria-labelledby="firm-access"><h2 id="firm-access">Application access</h2>
        <p className="firm-meta">Effective {dateText(p.asOf)}</p><ul className="firm-list">{p.grants.map(g=><li key={g.id}>
          <h3><AppLink id={g.application.id}>{g.application.name}</AppLink> · {roleText(g.role)}</h3><p>{g.reason}</p>
          <Sources ds={p.ds} ids={g.evidenceIds} fact={g.id} label="Access record"/>
        </li>)}</ul></section>
      {p.hostSeats.length>0 && <section className="portal-panel firm-panel"><h2>Paid Meet host seat</h2>
        {p.hostSeats.map(s=><div className="portal-row" key={s.id}><p>Named seat {s.historicalSeatId} · <Link href={"/workforce/"+encodeURIComponent(s.historicalPersonId)}>Historical employee record</Link></p>
          <Sources ds={p.ds} ids={s.evidenceIds} fact={s.id} label="Host seat mapping"/></div>)}</section>}
    </> : <><h1>Employee profile</h1><ResourceStatus error={error} retry={retry}/></>}
  </main>;
}

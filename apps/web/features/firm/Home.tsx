"use client";

import Link from "next/link";
import { useState } from "react";
import { ResourceStatus } from "@/app/portal-controls";
import { appHref, peopleHref, workflowHref, workflowNames, PersonLink, useFirm, dateText, type Model } from "./shared";

export function FirmHome() {
  const {data,error,retry} = useFirm<Model["FirmSummary"]>("");
  const [search,setSearch] = useState("");
  const needle = search.trim().toLowerCase();
  const apps = data?.applications.filter(a => [a.name,a.kind,a.owner.departmentName].some(v=>v.toLowerCase().includes(needle))) ?? [];
  const departments = data ? [...data.departments].sort((a,b)=>b.headcount-a.headcount) : [];
  return <main className="portal-page firm-page" id="portal-main" tabIndex={-1}>
    <header className="portal-page-heading firm-heading"><div><h1>Consulting portfolio</h1>
      <p className="portal-intro">Explore the people, applications and records behind the firm’s work.</p></div>
      {data && <p className="firm-date">As of {dateText(data.asOf)}</p>}
    </header>
    {data ? <dl className="firm-stats">
      <div><dt>Employees</dt><dd><Link href={peopleHref}>{data.headcount.toLocaleString("en-US")}</Link></dd></div>
      <div><dt>Departments</dt><dd><a href="#departments">{data.departments.length}</a></dd></div>
      <div><dt>Applications</dt><dd><a href="#applications">{data.applications.length}</a></dd></div>
    </dl> : <ResourceStatus error={error} retry={retry}/>}
    <div className="firm-overview">
      <section className="portal-panel" id="applications" aria-labelledby="catalog-heading">
        <h2 id="catalog-heading">Applications</h2>
        <label className="firm-search">Find an application
          <input type="search" placeholder="Name, purpose area or department" value={search} onChange={e=>setSearch(e.target.value)} />
        </label>
        {data && <><output className="firm-meta">{apps.length} {apps.length === 1 ? "application" : "applications"}</output>
          <ul className="portal-applications">{apps.map(app=><li key={app.id} className="portal-application">
            <Link className="portal-app-link" href={appHref(app.id)} prefetch={false} aria-labelledby={"name-"+app.id} aria-describedby={"kind-"+app.id}>
              <span className="portal-app-name" id={"name-"+app.id}>{app.name}</span><span className="portal-app-meta" id={"kind-"+app.id}>{app.kind}</span>
            </Link><div className="portal-app-owner"><span>Accountable owner</span><PersonLink id={app.owner.id}>{app.owner.displayName}</PersonLink></div>
          </li>)}</ul>
          {!apps.length && <button type="button" className="text-action" onClick={()=>setSearch("")}>Clear application search</button>}
        </>}
      </section>
      <div>
        <section className="portal-panel" id="workflows" aria-labelledby="workflows-heading"><h2 id="workflows-heading">Follow a workflow</h2>
          <ul className="portal-choices firm-choices">{(["onboarding","billing"] as const).map(kind=>
            <li key={kind}><Link className="portal-choice" href={workflowHref(kind)} prefetch={false} aria-labelledby={"title-"+kind} aria-describedby={"description-"+kind}>
              <strong id={"title-"+kind}>{workflowNames[kind]}</strong><span className="portal-choice-detail" id={"description-"+kind}>{kind === "billing" ? "Check the charge against approved time and signed terms." : "Follow a hire from HR approval to a live training session."}</span>
              <span className="portal-arrow" aria-hidden="true">↗</span>
            </Link></li>)}</ul>
        </section>
        <section className="portal-workforce" id="departments" aria-labelledby="department-heading">
          <div className="portal-section-heading"><h2 id="department-heading">Departments</h2><Link href={peopleHref}>Browse workforce</Link></div>
          <ul className="firm-departments">{departments.map(d=><li key={d.id}>
            <Link href={peopleHref+"?department="+encodeURIComponent(d.id)}>{d.name}</Link><span>{d.headcount}</span>
            <i aria-hidden="true" style={{width:(100*d.headcount/departments[0].headcount)+"%"}}/>
          </li>)}</ul>
        </section>
      </div>
    </div>
  </main>;
}

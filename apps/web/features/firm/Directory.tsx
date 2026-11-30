"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ResourceStatus } from "@/app/portal-controls";
import { rememberPerson, setDirectoryFields, useDirectoryQuery } from "@/lib/directory-url";
import { Back, personHref, type Model, useFirm } from "./shared";
import styles from "@/features/workforce/workforce.module.css";

type Page = Model["FirmPeoplePage"];
const pageSize = 20;
export function FirmDirectory() {
  const query = useDirectoryQuery();
  const params = new URLSearchParams(query);
  const search = params.get("q") ?? "";
  const department = params.get("department") ?? "";
  const office = params.get("office") ?? "";
  const family = params.get("jobFamily") ?? "";
  const requested = Number(params.get("page"));
  const page = Number.isSafeInteger(requested) && requested > 0 && requested <= 2147483647 ? requested : 1;
  const request = new URLSearchParams({q:search,department,office,jobFamily:family,page:String(page),pageSize:String(pageSize)});
  const {data,previousData,error,retry} = useFirm<Page>("/people?" + request, {key:"page",value:page});
  const input = useRef<HTMLInputElement>(null);
  const count = useRef<HTMLOutputElement>(null);
  const focusPage = useRef(false);
  useEffect(() => {
    if (!data) return;
    if (window.location.hash.startsWith("#person-")) document.getElementById(window.location.hash.slice(1))?.focus();
    else if (focusPage.current) {count.current?.focus();focusPage.current=false;}
  },[data]);
  const filters = data ?? previousData;
  const totalPages = data ? Math.max(1,Math.ceil(data.total/pageSize)) : 1;
  function turn(n:number) { focusPage.current=true;setDirectoryFields({page:n > 1 ? String(n) : ""}); }
  const fields = [
    {label:"Department", key:"department", value:department, all:"All departments", options:filters?.departments.map(d=>({id:d.id,name:d.name})) ?? []},
    {label:"Job family", key:"jobFamily", value:family, all:"All job families", options:(filters?.jobFamilies ?? []).map(v=>({id:v,name:v}))},
    {label:"Office", key:"office", value:office, all:"All offices", options:(filters?.offices ?? []).map(v=>({id:v,name:v}))},
  ];
  return <main className="portal-page" id="portal-main" tabIndex={-1}><Back/><h1>Workforce</h1>
    <div className={styles.filters}><label>Search people
      <input type="search" ref={input} maxLength={200} value={search} placeholder="Name or employee ID" autoComplete="off"
        onChange={e=>setDirectoryFields({q:e.target.value,page:""})}/></label>
      {fields.map(f=><label key={f.key}>{f.label}<select value={f.value} onChange={e=>setDirectoryFields({[f.key]:e.target.value,page:""})}>
        <option value="">{f.all}</option>{f.value && !f.options.some(o=>o.id===f.value) && <option value={f.value}>{f.value}</option>}
        {f.options.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}
      </select></label>)}
      {(search || department || office || family) && <button type="button" className="text-action" onClick={()=>{
        setDirectoryFields({q:"",department:"",office:"",jobFamily:"",page:""});input.current?.focus();
      }}>Clear filters</button>}
    </div>
    {data ? <>
      <output className={styles.count} ref={count} tabIndex={-1}>{data.total === 0 ? "No people match these filters." :
        !data.people.length ? "This page is outside the available results." :
        data.total === 1 ? "1 person" : `Showing ${(page-1)*pageSize+1}–${(page-1)*pageSize+data.people.length} of ${data.total.toLocaleString("en-US")} people`}</output>
      {data.people.length > 0 && <table className={styles.directory} aria-label="People in the workforce">
        <thead><tr><th scope="col">Person</th><th scope="col">Team and office</th></tr></thead>
        <tbody>{data.people.map(p=><tr key={p.id}><th scope="row">
          <Link id={"person-"+p.id} href={personHref(p.id)+(query?"?"+query:"")} onNavigate={()=>rememberPerson(p.id)} prefetch={false}>{p.displayName}</Link>
          <small>{p.id} · {p.jobTitle}</small></th><td>{p.departmentName}<small>{p.office}</small></td></tr>)}</tbody>
      </table>}
      {page>totalPages ? <button type="button" className="text-action" onClick={()=>turn(1)}>Return to first page</button> :
        totalPages>1 && <nav className={styles.paging} aria-label="Directory pages">
          <button type="button" disabled={page===1} onClick={()=>turn(page-1)}>Previous page</button>
          <span>Page {page} of {totalPages}</span><button type="button" disabled={page===totalPages} onClick={()=>turn(page+1)}>Next page</button>
        </nav>}
    </> : <ResourceStatus error={error} retry={retry}/>}
  </main>;
}

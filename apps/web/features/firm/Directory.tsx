"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ResourceStatus } from "@/app/portal-controls";
import { rememberPerson, setDirectoryFields, useDirectoryQuery } from "@/lib/directory-url";
import { Back, dateText, personHref, type Model, useFirm } from "./shared";
import { WorkforceChart } from "./WorkforceCharts";
import styles from "./dashboard.module.css";
import directoryStyles from "@/features/workforce/workforce.module.css";

type Page = Model["FirmPeoplePage"];
const pageSize = 20;

function resultSummary(data: Page, page: number) {
  if (data.total === 0) return "No people match these filters.";
  if (!data.people.length) return "This page is outside the available results.";
  if (data.total === 1) return "1 person";
  const first = (page - 1) * pageSize + 1;
  return `Showing ${first}–${first + data.people.length - 1} of ${data.total.toLocaleString("en-US")} people`;
}

export function FirmDirectory() {
  const query = useDirectoryQuery();
  const params = new URLSearchParams(query);
  const search = params.get("q") ?? "";
  const department = params.get("department") ?? "";
  const office = params.get("office") ?? "";
  const family = params.get("jobFamily") ?? "";
  const requested = Number(params.get("page"));
  const page = Number.isSafeInteger(requested) && requested > 0 && requested <= 2147483647 ? requested : 1;
  const request = new URLSearchParams({ q: search, department, office, jobFamily: family, page: String(page), pageSize: String(pageSize) });
  const { data, previousData, error, retry } = useFirm<Page>("/people?" + request, { key: "page", value: page });
  const snapshot = data ?? previousData;
  const input = useRef<HTMLInputElement>(null);
  const count = useRef<HTMLOutputElement>(null);
  const focusPage = useRef(false);

  useEffect(() => {
    if (!data) return;
    if (window.location.hash.startsWith("#person-")) {
      document.getElementById(window.location.hash.slice(1))?.focus();
    } else if (focusPage.current) {
      count.current?.focus();
    }
    focusPage.current = false;
  }, [data]);

  function changeFilter(key: string, value: string) {
    focusPage.current = false;
    setDirectoryFields({ [key]: value, page: "" });
  }

  function turn(nextPage: number) {
    focusPage.current = true;
    setDirectoryFields({ page: nextPage > 1 ? String(nextPage) : "" });
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / pageSize)) : 1;
  const fields = [
    { label: "Department", key: "department", value: department, all: "All departments", options: snapshot?.departments ?? [] },
    { label: "Job family", key: "jobFamily", value: family, all: "All job families", options: (snapshot?.jobFamilies ?? []).map(name => ({ id: name, name })) },
    { label: "Office", key: "office", value: office, all: "All offices", options: (snapshot?.offices ?? []).map(name => ({ id: name, name })) },
  ];
  const selections = fields.filter(field => field.value).map(field => ({
    key: field.key, label: field.label, name: field.options.find(option => option.id === field.value)?.name ?? field.value,
  }));
  if (search) selections.unshift({ key: "q", label: "Search", name: search });
  function chartScope(dimension: string) {
    return selections.filter(selection => selection.key !== dimension)
      .map(selection => selection.key === "q" ? `Matching “${selection.name}”` : selection.name);
  }

  return <main className="portal-page" id="portal-main" tabIndex={-1}>
    <Back />
    <header className={styles.heading}>
      <div>
        <h1>Workforce</h1>
        {snapshot && <p className={styles.date}>As of <time dateTime={snapshot.asOf}>{dateText(snapshot.asOf)}</time></p>}
      </div>
      <search><form className={styles.search} onSubmit={event => {
        event.preventDefault();
        count.current?.focus();
      }}>
        <label htmlFor="workforce-q">Search people</label>
        <div className={styles.searchControls}>
          <input id="workforce-q" type="search" ref={input} maxLength={200} value={search}
            placeholder="Name or employee ID" autoComplete="off" onChange={event => changeFilter("q", event.target.value)} />
          <a href="#people-results" onClick={event => {
            event.preventDefault();
            count.current?.focus();
          }}>Jump to people <span aria-hidden="true">↓</span></a>
        </div>
      </form></search>
    </header>

    {snapshot && <>
      <dl className={styles.metrics} aria-label="Firm totals">
        <div><dt>Employees</dt><dd>{snapshot.departments.reduce((sum, d) => sum + d.headcount, 0).toLocaleString("en-US")}</dd></div>
        <div><dt>Departments</dt><dd>{snapshot.departments.length}</dd></div>
        <div><dt>Offices</dt><dd>{snapshot.offices.length}</dd></div>
        <div><dt>Job families</dt><dd>{snapshot.jobFamilies.length}</dd></div>
      </dl>
      <div className={styles.charts} aria-busy={!data}>
        <WorkforceChart dimension="department" pending={!data} buckets={snapshot.departmentCounts} selected={department} scope={chartScope("department")}
          onChange={value => changeFilter("department", value)} />
        <WorkforceChart dimension="office" pending={!data} buckets={snapshot.officeCounts} selected={office} scope={chartScope("office")}
          onChange={value => changeFilter("office", value)} />
      </div>
    </>}

    <section aria-labelledby="people-heading" className={styles.people}>
      <h2 id="people-heading">People</h2>
      <div className={styles.filters}>
        {fields.map(field => <label key={field.key} htmlFor={"workforce-" + field.key}>{field.label}
          <select id={"workforce-" + field.key} value={field.value} onChange={event => changeFilter(field.key, event.target.value)}>
            <option value="">{field.all}</option>
            {field.value && !field.options.some(option => option.id === field.value) && <option value={field.value}>{field.value}</option>}
            {field.options.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}
          </select>
        </label>)}
      </div>
      {selections.length > 0 && <fieldset className={styles.selections} aria-label="Active filters">
        {selections.map(selection => <button type="button" key={selection.key}
          aria-label={`Remove ${selection.label.toLowerCase()} filter ${selection.name}`}
          onClick={() => {
            changeFilter(selection.key, "");
            document.getElementById("workforce-" + selection.key)?.focus();
          }}>{selection.name} <span aria-hidden="true">×</span></button>)}
        <button type="button" className="text-action" onClick={() => {
          focusPage.current = false;
          setDirectoryFields({ q: "", department: "", office: "", jobFamily: "", page: "" });
          input.current?.focus();
        }}>Clear filters</button>
      </fieldset>}

      <output className={styles.count} id="people-results" ref={count} tabIndex={-1} aria-live="polite" aria-atomic="true">
        {data ? resultSummary(data, page) : error ? "People results unavailable." : "Loading people…"}
      </output>
      {error && <ResourceStatus error={error} retry={retry} />}
      {data && <>
        {data.people.length > 0 && <table className={directoryStyles.directory + " " + styles.roster} aria-label="People in the workforce">
          <thead><tr><th scope="col">Person</th><th scope="col">Team and office</th></tr></thead>
          <tbody>{data.people.map(person => <tr key={person.id}>
            <th scope="row">
              <Link id={"person-" + person.id} href={personHref(person.id) + (query ? "?" + query : "")}
                onNavigate={() => rememberPerson(person.id)} prefetch={false}>{person.displayName}</Link>
              <small>{person.id} · {person.jobTitle}</small>
            </th>
            <td>{person.departmentName}<small>{person.office}</small></td>
          </tr>)}</tbody>
        </table>}
        {page > totalPages ? <button type="button" className="text-action" onClick={() => turn(1)}>Return to first page</button> :
          totalPages > 1 && <nav className={directoryStyles.paging} aria-label="Directory pages">
            <button type="button" disabled={page === 1} onClick={() => turn(page - 1)}>Previous page</button>
            <span>Page {page} of {totalPages}</span>
            <button type="button" disabled={page === totalPages} onClick={() => turn(page + 1)}>Next page</button>
          </nav>}
      </>}
    </section>
  </main>;
}

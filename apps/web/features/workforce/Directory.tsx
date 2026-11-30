"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ResourceStatus } from "@/app/portal-controls";
import { readDataset, usePortalResource } from "@/lib/portal";
import type { components } from "@/lib/schema";
import styles from "./workforce.module.css";

type Directory = components["schemas"]["WorkforceDirectory"];
const pageSize = 20;

function loadDirectory(ds: string, signal: AbortSignal) {
  return readDataset<Directory>(ds, "people", signal);
}

function subscribeToFilters(notify: () => void) {
  window.addEventListener("workforce-filter-change", notify);
  window.addEventListener("popstate", notify);
  return () => {
    window.removeEventListener("workforce-filter-change", notify);
    window.removeEventListener("popstate", notify);
  };
}

function currentQuery() {
  return window.location.search.slice(1);
}

export function WorkforceDirectoryView() {
  const { data, error, retry } = usePortalResource(loadDirectory);
  const routeParams = useSearchParams();
  const query = useSyncExternalStore(subscribeToFilters, currentQuery, () => routeParams.toString());
  const params = new URLSearchParams(query);
  const search = params.get("q") ?? "";
  const department = params.get("department") ?? "";
  const statusRef = useRef<HTMLOutputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const people = data?.people ?? [];
  const departments = new Map(people.map(person => [person.departmentId, person.departmentName]));
  const needle = search.trim().toLowerCase();
  const matches = people.filter(person => (!department || person.departmentId === department)
    && (person.displayName.toLowerCase().includes(needle) || person.id.toLowerCase().includes(needle)));
  const totalPages = Math.max(1, Math.ceil(matches.length / pageSize));
  const rawPage = Number(params.get("page"));
  const page = Number.isSafeInteger(rawPage) ? Math.max(1, Math.min(rawPage, totalPages)) : 1;
  const first = (page - 1) * pageSize;
  const visible = matches.slice(first, first + pageSize);

  useEffect(() => {
    if (data && window.location.hash.startsWith("#person-")) {
      document.getElementById(window.location.hash.slice(1))?.focus();
    }
  }, [data, query]);

  function updateFilters(q: string, dept: string, nextPage = 1) {
    const url = new URL(window.location.href);
    url.hash = "";
    for (const [key, value] of [["q", q], ["department", dept], ["page", nextPage > 1 ? String(nextPage) : ""]]) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    // replaceState does not emit popstate. Notify the controlled fields immediately.
    window.history.replaceState(null, "", url);
    window.dispatchEvent(new Event("workforce-filter-change"));
  }

  function turnPage(next: number) {
    updateFilters(search, department, next);
    statusRef.current?.focus();
  }

  if (!data) return <ResourceStatus error={error} retry={retry} />;
  return <>
    <p className="portal-intro">{people.length} {people.length === 1 ? "person" : "people"} across {departments.size} {departments.size === 1 ? "department" : "departments"}</p>
    <div className={styles.filters}>
      <label>Search people
        <input type="search" ref={searchRef} autoComplete="off" value={search} placeholder="Name or person ID"
          onChange={event => updateFilters(event.target.value, department)} />
      </label>
      <label>Department
        <select value={department} onChange={event => updateFilters(search, event.target.value)}>
          <option value="">All departments</option>
          {department && !departments.has(department) && <option value={department}>Unknown department</option>}
          {[...departments].sort((a, b) => a[1].localeCompare(b[1])).map(([id, name]) =>
            <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      {(search || department) && <button className="text-action" type="button"
        onClick={() => { updateFilters("", ""); searchRef.current?.focus(); }}>Clear filters</button>}
    </div>
    <output className={styles.count} ref={statusRef} tabIndex={-1}>
      {matches.length === 0 ? "No people match these filters." : matches.length === 1 ? "1 person" :
        `Showing ${first + 1}–${first + visible.length} of ${matches.length} people`}
    </output>
    {visible.length > 0 && <table className={styles.directory} aria-label="People in the workforce">
      <thead><tr><th scope="col">Person</th><th scope="col">Department</th></tr></thead>
      <tbody>{visible.map(person => <tr key={person.id}>
        <th scope="row"><Link id={`person-${person.id}`} prefetch={false}
          href={`/workforce/${encodeURIComponent(person.id)}${query ? "?" + query : ""}`}
          onNavigate={() => {
            const url = new URL(window.location.href);
            url.hash = `person-${person.id}`;
            window.history.replaceState(null, "", url);
          }}>{person.displayName}</Link><small>{person.id}</small></th>
        <td>{person.departmentName}</td>
      </tr>)}</tbody>
    </table>}
    {totalPages > 1 && <nav aria-label="Directory pages" className={styles.paging}>
      <button type="button" disabled={page === 1} onClick={() => turnPage(page - 1)}>Previous page</button>
      <span>Page {page} of {totalPages}</span>
      <button type="button" disabled={page === totalPages} onClick={() => turnPage(page + 1)}>Next page</button>
    </nav>}
  </>;
}

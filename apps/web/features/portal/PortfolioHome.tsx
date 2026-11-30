"use client";

import Link from "next/link";
import { ResourceStatus } from "@/app/portal-controls";
import { usePortalResource } from "@/lib/portal";
import { loadInventory, applicationHref } from "./inventory";
import { ScenarioList } from "./ScenarioList";

export function PortfolioHome() {
  const { data, error, retry } = usePortalResource(loadInventory);
  const departments = new Map<string, number>();
  for (const person of data?.people ?? []) {
    departments.set(person.departmentName, (departments.get(person.departmentName) ?? 0) + 1);
  }
  return <main className="portal-page" id="portal-main" tabIndex={-1}>
    <header className="portal-page-heading">
      <h1>Portfolio</h1>
      <p className="portal-intro">Explore the applications your teams use and the work that depends on them.</p>
    </header>
    <div className="portal-grid">
      <div>
        <section className="portal-panel" aria-labelledby="applications-heading">
          <div className="portal-section-heading"><h2 id="applications-heading">Applications</h2>
            {data && <span>{data.portfolio.applications.length} in inventory</span>}
          </div>
          {data ? <ul className="portal-applications">
            {data.portfolio.applications.map(app => {
              const vendor = data.portfolio.vendors.find(v => v.id === app.vendorId);
              const owner = data.people.find(p => p.id === app.ownerId);
              return <li className="portal-application" key={app.id}>
                <Link className="portal-app-link" href={applicationHref(app.id)} prefetch={false}
                  aria-labelledby={`app-name-${app.id}`} aria-describedby={`app-meta-${app.id}`}>
                  <span className="portal-app-name" id={`app-name-${app.id}`}>{app.name}</span>
                  <span className="portal-app-meta" id={`app-meta-${app.id}`}>{app.kind.replaceAll("-", " ")} · {vendor?.name ?? app.vendorId}</span>
                </Link>
                <div className="portal-app-owner"><span>Owner</span><Link href={`/workforce/${encodeURIComponent(app.ownerId)}`} prefetch={false}>{owner?.displayName ?? app.ownerId}</Link></div>
              </li>;
            })}
          </ul> : <ResourceStatus error={error} retry={retry} />}
          {data && !data.portfolio.applications.length && <p>No applications in this snapshot.</p>}
        </section>
        <section className="portal-workforce" aria-labelledby="workforce-heading">
          <div className="portal-workforce-heading"><h2 id="workforce-heading">Workforce</h2>
            <Link href="/workforce" className="portal-action" prefetch={false}>Browse people <span aria-hidden="true">→</span></Link>
          </div>
          {data ? <>
            <p className="portal-headcount"><strong>{data.people.length}</strong> people</p>
            <ul className="portal-team-counts" aria-label="People by department">{Array.from(departments, ([department, count]) =>
              <li key={department}><strong>{count}</strong> {department}</li>)}</ul>
          </> : <p>Find people, application access and responsibilities.</p>}
        </section>
      </div>
      <section className="portal-panel portal-scenarios" aria-labelledby="scenarios-heading">
        <div className="portal-section-heading"><h2 id="scenarios-heading">Explore a scenario</h2></div>
        <ScenarioList />
      </section>
    </div>
  </main>;
}

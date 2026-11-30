"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ResourceStatus, SourceButton } from "@/app/portal-controls";
import { PortfolioScene } from "@/features/scene/PortfolioScene";
import { usePortalResource } from "@/lib/portal";
import { applicationHref, loadInventory } from "./inventory";
import { ScenarioList } from "./ScenarioList";

const fullDate = new Intl.DateTimeFormat("en-US", {month: "long", day: "numeric", year: "numeric", timeZone: "UTC"});

export function ApplicationPage({ appId }: { appId: string }) {
  const { data, ds, error, retry } = usePortalResource(loadInventory);
  const [showMap, setShowMap] = useState(false);
  const router = useRouter();
  const app = data?.portfolio.applications.find(item => item.id === appId);
  const owner = data?.people.find(item => item.id === app?.ownerId);
  const vendor = data?.portfolio.vendors.find(item => item.id === app?.vendorId);
  const dependencies = data?.portfolio.dependencies.filter(item => item.providerAppId === appId || item.consumerAppId === appId) ?? [];
  const scenarios: Array<"outage" | "renewal"> = [];
  if (appId === "app:meet" || dependencies.some(d => d.providerAppId === "app:meet")) scenarios.push("outage");
  if (app?.caseId === "conferencing-renewal") scenarios.push("renewal");

  return <main id="portal-main" tabIndex={-1} className="portal-page">
    <Link href="/historical" className="portal-back" prefetch={false}><span aria-hidden="true">← </span>Portfolio</Link>
    <header className="portal-page-heading"><h1>{app?.name ?? (data ? "Application unavailable" : "Application")}</h1>
      {app && <p className="portal-intro portal-app-meta">{app.kind.replaceAll("-", " ")} · {vendor?.name ?? app.vendorId}</p>}
    </header>
    {!data ? <ResourceStatus error={error} retry={retry} /> : !app || !ds ? <p>This application is missing from the selected portfolio.</p> :
      <div className="portal-grid">
        <div>
          <section className="portal-panel" aria-labelledby="owner-heading">
            <div className="portal-section-heading"><h2 id="owner-heading">Inventory owner</h2></div>
            <div className="portal-owner-detail">
              <Link href={`/workforce/${encodeURIComponent(app.ownerId)}`} prefetch={false}>{owner?.displayName ?? app.ownerId}</Link>
              {owner && <p>{owner.departmentName}</p>}
            </div>
          </section>
          <section className="portal-panel portal-dependencies" aria-labelledby="dependencies-heading">
            <div className="portal-section-heading"><h2 id="dependencies-heading">Operational dependencies</h2></div>
            <p className="portal-effective">Effective {fullDate.format(new Date(data.portfolio.renewalOn))}</p>
            {dependencies.length ? <ul>{dependencies.map(dependency => {
              const isProvider = dependency.providerAppId === app.id;
              const relatedId = isProvider ? dependency.consumerAppId : dependency.providerAppId;
              const related = data.portfolio.applications.find(item => item.id === relatedId);
              return <li className="portal-dependency" key={dependency.id}>
                <h3>{dependency.purpose}</h3>
                <p>{isProvider ? "Provides " : "Uses "}{dependency.capability.replaceAll("-", " ")} access {isProvider ? "for " : "from "}
                  <Link href={applicationHref(relatedId)} prefetch={false}>{related?.name ?? relatedId}</Link>.</p>
                {dependency.evidenceIds.map((id, index) => <SourceButton ds={ds} evidenceId={id} key={id}>
                  {dependency.evidenceIds.length === 1 ? "Dependency source" : `Dependency source ${index + 1}`}</SourceButton>)}
              </li>;
            })}</ul> : <p>No active dependencies are recorded for this application on this date.</p>}
          </section>
          <button type="button" className="portal-disclosure" aria-expanded={showMap} aria-controls="application-map"
            onClick={() => setShowMap(value => !value)}>{showMap ? "Hide portfolio map" : "View portfolio map"}
            <span aria-hidden="true">{showMap ? "−" : "+"}</span></button>
          <div id="application-map" hidden={!showMap}>{showMap && <>
            <PortfolioScene portfolio={data.portfolio} selectedAppId={app.id} path={null}
              onSelect={id => { if (id !== app.id) router.push(applicationHref(id)); }} />
            <ul className="portal-map-links" aria-label="Applications in the map">{data.portfolio.applications.map(item =>
              <li key={item.id}><Link href={applicationHref(item.id)} aria-current={item.id === app.id ? "page" : undefined}
                prefetch={false}>{item.name}</Link></li>)}</ul>
          </>}</div>
        </div>
        <div>
          {scenarios.length > 0 && <section className="portal-panel" aria-labelledby="related-scenarios">
            <div className="portal-section-heading"><h2 id="related-scenarios">Related scenarios</h2></div>
            <ScenarioList include={scenarios} />
          </section>}
          <section className="portal-panel portal-records" aria-labelledby="sources-heading">
            <div className="portal-section-heading"><h2 id="sources-heading">Source records</h2></div>
            <div className="portal-source-links">{app.evidenceIds.map(id => <SourceButton key={id} ds={ds} evidenceId={id}>
              {id.startsWith("ev:ownership:") ? "Application ownership" : "Application inventory"}</SourceButton>)}
              {vendor?.evidenceIds.map(id => <SourceButton key={id} ds={ds} evidenceId={id}>Vendor record</SourceButton>)}
            </div>
          </section>
        </div>
      </div>}
  </main>;
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import "./portal.css";

const historical = [
  { href: "/historical", label: "Portfolio" },
  { href: "/workforce", label: "Workforce" },
  { href: "/scenarios", label: "Scenarios" },
];
const firm = [
  { href: "/", label: "Portfolio" },
  { href: "/firm/people", label: "Workforce" },
  { href: "/#workflows", label: "Workflows" },
];

export function PortalNavigation() {
  const pathname = usePathname();
  const renewal = pathname === "/scenarios/renewal";
  const consulting = pathname === "/" || pathname.startsWith("/firm/");
  const destinations = consulting ? firm : historical;
  return <>
    <a className="skip" href={renewal ? "#workspace" : "#portal-main"}>{renewal ? "Skip to decision" : "Skip to content"}</a>
    <header className="portal-banner">
      <div className="portal-bar">
        <span className="portal-wordmark"><i className="portal-brand-symbol" aria-hidden="true" />Enterprise Twin</span>
        <nav aria-label="Main navigation" className="portal-nav">
          {destinations.map(({ href, label }) => {
            const current = pathname === href;
            const inSection = href === "/" ? pathname.startsWith("/firm/applications/") :
              href === "/historical" ? pathname.startsWith("/applications/") :
              href === "/#workflows" ? pathname.startsWith("/firm/journeys/") : pathname.startsWith(href + "/");
            return <Link key={href} href={href} prefetch={false}
              aria-current={current ? "page" : inSection ? "location" : undefined}>{label}</Link>;
          })}
        </nav>
        <Link className="portal-environment" href={consulting ? "/historical" : "/"} prefetch={false}>
          {consulting ? "Historical portfolio" : "Consulting portfolio"}
        </Link>
      </div>
    </header>
  </>;
}

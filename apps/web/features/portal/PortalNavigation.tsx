"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import "./portal.css";

const destinations = [
  { href: "/", label: "Portfolio" },
  { href: "/workforce", label: "Workforce" },
  { href: "/scenarios", label: "Scenarios" },
];

export function PortalNavigation() {
  const pathname = usePathname();
  const renewal = pathname === "/scenarios/renewal";
  return <>
    <a className="skip" href={renewal ? "#workspace" : "#portal-main"}>{renewal ? "Skip to decision" : "Skip to content"}</a>
    <header className="portal-banner">
      <div className="portal-bar">
        <span className="portal-wordmark"><i className="portal-brand-symbol" aria-hidden="true" />Enterprise Twin</span>
        <nav aria-label="Main navigation" className="portal-nav">
          {destinations.map(({ href, label }) => {
            const current = pathname === href;
            const inSection = href === "/" ? pathname.startsWith("/applications/") : pathname.startsWith(href + "/");
            return <Link key={href} href={href} prefetch={false}
              aria-current={current ? "page" : inSection ? "location" : undefined}>{label}</Link>;
          })}
        </nav>
        <span className="portal-environment">Synthetic portfolio</span>
      </div>
    </header>
  </>;
}

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router";
import readmeUrl from "../../../../README.md?url&no-inline";
import { formatLongDate } from "../data/dates";
import { company, SNAPSHOT_FOLDER } from "../data/snapshot";
import { ClosingBand } from "../pages/Overview";
import { Icon } from "./Icons";
import { OnThisPage } from "./OnThisPage";
import { useMasthead, useReducedMotion, useReveal } from "./motion";

const pages = ["Overview", "People", "Organization", "Departments", "Engagements", "Systems", "Documents"];
const pathFor = (name: string) => name === "Overview" ? "/" : "/" + name.toLowerCase();
export const snapshotLabel = "As of " + formatLongDate(company.snapshotDate);

function PageLink({ name, onClick }: { name: string; onClick?: () => void }) {
  const { pathname } = useLocation();
  const to = pathFor(name);
  const active = pathname === to || (to !== "/" && pathname.startsWith(to + "/")) ||
    (name === "Engagements" && pathname.startsWith("/workstreams/"));
  return <Link to={to} aria-current={active ? "page" : undefined} onClick={onClick}>{name}</Link>;
}

function Masthead({ reduced }: { reduced: boolean }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { compact, hidden, ruled } = useMasthead(reduced);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDialogElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setSearching(false);
    setQuery(new URLSearchParams(location.search).get("q") ?? "");
    menu.current?.close();
  }, [location.key, location.search]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    function shortcut(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey ||
          target?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target?.tagName ?? "")) return;
      event.preventDefault();
      menu.current?.close();
      setSearching(true);
    }
    const desktop = window.matchMedia?.("(min-width: 1100px)");
    const closeMenu = () => { if (desktop?.matches) menu.current?.close(); };
    desktop?.addEventListener("change", closeMenu);
    window.addEventListener("keydown", shortcut);
    return () => {
      desktop?.removeEventListener("change", closeMenu);
      window.removeEventListener("keydown", shortcut);
    };
  }, []);

  useEffect(() => {
    if (searching) { field.current?.focus(); field.current?.select(); }
  }, [searching]);

  function closeSearch() {
    setSearching(false);
    trigger.current?.focus();
  }

  return <header className="masthead" data-compact={compact} data-hidden={hidden && !menuOpen && !searching} data-ruled={ruled}>
    <div className="mast-inner frame">
      <nav className="pills" aria-label="Company">{pages.slice(1, 5).map(name => <PageLink key={name} name={name} />)}</nav>
      <Link to="/" className="wordmark" aria-label={company.manifest.companyName} aria-current={location.pathname === "/" ? "page" : undefined}>
        <span>{company.manifest.companyName}</span><i aria-hidden="true" className="monogram" />
      </Link>
      <div className="mast-tools">
        <nav className="pills" aria-label="Resources">{pages.slice(5).map(name => <PageLink key={name} name={name} />)}</nav>
        <button type="button" className="pill search-trigger" ref={trigger} aria-label="Open search" aria-keyshortcuts="/" aria-expanded={searching}
          onClick={() => setSearching(true)}><Icon name="search" /><span>Search</span><kbd>/</kbd></button>
        {searching && <form className="mast-search" role="search" aria-label="Site search"
          onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setSearching(false); }}
          onKeyDown={e => { if (e.key === "Escape") { e.preventDefault(); closeSearch(); } }}
          onSubmit={e => {
            e.preventDefault();
            if (query.trim()) { setSearching(false); navigate("/search?q=" + encodeURIComponent(query.trim())); }
          }}>
          <input type="search" ref={field} value={query} onChange={e => setQuery(e.target.value)} aria-label="Name or ID" placeholder="Name or ID" />
          <button type="submit">Go</button>
          <button type="button" aria-label="Close search" onClick={closeSearch}>×</button>
        </form>}
        <button type="button" ref={menuButton} className="pill menu-trigger" aria-haspopup="dialog" aria-expanded={menuOpen}
          onClick={() => { menu.current?.showModal(); setMenuOpen(true); }}>Menu</button>
      </div>
    </div>
    <dialog ref={menu} className="menu-overlay" aria-label="Site menu" onClose={() => {
      setMenuOpen(false);
      if (!field.current) menuButton.current?.focus({ preventScroll: true });
    }}>
      <div className="menu-top"><span>{company.manifest.companyName}</span><button type="button" className="pill" onClick={() => menu.current?.close()}>Close</button></div>
      <nav aria-label="Main">{pages.map((name, index) => <div key={name} style={{ "--delay": index * 40 + "ms" } as CSSProperties}>
        <PageLink name={name} onClick={() => menu.current?.close()} />
      </div>)}</nav>
    </dialog>
  </header>;
}

function FooterGroup({ title, children }: { title: string; children: ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  const id = "footer-" + title.toLowerCase();
  return <div className="footer-group">
    <strong>{title}</strong>
    <button type="button" aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded(!expanded)}>
      {title}<span aria-hidden="true">{expanded ? "−" : "+"}</span>
    </button>
    <div id={id} data-expanded={expanded}>{children}</div>
  </div>;
}

export function Layout() {
  const location = useLocation();
  const main = useRef<HTMLElement>(null);
  const lastPath = useRef(location.pathname);
  const reduced = useReducedMotion();
  useReveal(location.key, reduced);
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (lastPath.current !== location.pathname || location.pathname === "/search") {
      window.scrollTo(0, 0);
      main.current?.focus({ preventScroll: true });
    }
    lastPath.current = location.pathname;
  }, [location.pathname, location.search]);

  return <>
    <button className="skip-link" onClick={() => main.current?.focus()}>Skip to content</button>
    <Masthead reduced={reduced} />
    <main id="main" ref={main} tabIndex={-1} className="frame">
      <div className={"page-grid" + (location.pathname === "/" ? " home-grid" : "")}>
        {location.pathname !== "/" && <OnThisPage />}
        <div className="page" key={location.pathname}><Outlet /></div>
      </div>
    </main>
    {location.pathname === "/" && <ClosingBand />}
    <footer className="site-footer"><div className="frame">
      <div className="footer-columns">
        <div><Link className="footer-brand" to="/">{company.manifest.companyName}</Link>
          <p>Synthetic company. All names and figures are fictional.</p></div>
        <FooterGroup title="Explore"><nav aria-label="Explore">{pages.map(name => <PageLink key={name} name={name} />)}</nav></FooterGroup>
        <FooterGroup title="Data"><span>{SNAPSHOT_FOLDER}</span><span>{snapshotLabel}</span><a href={readmeUrl}>README</a></FooterGroup>
      </div>
      <small>© 2026 Osorio Consulting Group, a fictional firm</small>
    </div></footer>
  </>;
}

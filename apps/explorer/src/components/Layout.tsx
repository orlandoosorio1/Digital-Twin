import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, ViewTransition, type ReactNode } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router";
import { formatLongDate } from "../data/dates";
import { company, SNAPSHOT_RELEASE } from "../data/snapshot";
import { departmentColor } from "../data/departmentColors";
import { AboutProject } from "./AboutProject";
import { ClosingBand } from "./ClosingBand";
import { SearchIcon } from "./Icons";
import { RouteBoundary } from "./RouteBoundary";
import { MASTHEAD_MOVE, useMasthead, useReducedMotion, useSlidingMark } from "./motion";

const pages = ["Overview", "People", "Organization", "Departments", "Engagements", "Systems", "Documents", "Simulations"];
/** The repository's README, which describes the firm and how the data is organized. GitHub renders the Markdown. */
const README_URL = "https://github.com/orlandoosorio1/Digital-Twin/blob/main/README.md";
const pathFor = (name: string) => (name === "Overview" ? "/" : "/" + name.toLowerCase());
const snapshotLabel = "As of " + formatLongDate(company.snapshotDate);

function PageLink({ name, onClick }: { name: string; onClick?: () => void }) {
  const { pathname } = useLocation();
  const to = pathFor(name);
  const active =
    pathname === to ||
    (to !== "/" && pathname.startsWith(to + "/")) ||
    (name === "Engagements" && pathname.startsWith("/workstreams/"));
  // Some WebKit configurations skip ordinary links with Tab. The menu
  // and the static footer must include every page in keyboard order.
  return (
    <Link to={to} tabIndex={0} aria-current={active ? "page" : undefined} onClick={onClick}>
      {name}
    </Link>
  );
}

function Masthead({ reduced, onMenuNavigate }: { reduced: boolean; onMenuNavigate: () => void }) {
  const location = useLocation();
  const navigate = useNavigate();
  const hidden = useMasthead(reduced);
  // Keep drafts on close, but discard them before a new history entry renders.
  const [search, setSearch] = useState<{ key: string; query: string; open: boolean }>();
  if (search && search.key !== location.key) setSearch(undefined);
  const searching = search?.open ?? false;
  const query = search?.query ?? new URLSearchParams(location.search).get("q") ?? "";
  function setSearching(open: boolean) {
    setSearch({ key: location.key, query, open });
  }
  const openShortcut = useEffectEvent(() => setSearching(true));
  const field = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDialogElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const concealed = hidden && !menuOpen && !searching;
  const nav = useRef<HTMLElement>(null);
  const navMark = useRef<HTMLSpanElement>(null);
  useSlidingMark(nav, navMark, "[aria-current]", location.pathname);

  // Tell sticky table labels the masthead is moving, before the browser paints its first step (Table.tsx).
  useLayoutEffect(() => {
    document.dispatchEvent(new Event(MASTHEAD_MOVE));
  }, [concealed]);

  useEffect(() => {
    menu.current?.close();
  }, [location.key, location.search]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    function shortcut(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (
        event.key !== "/" ||
        document.querySelector('dialog[open], [aria-modal="true"]') ||
        event.defaultPrevented ||
        event.isComposing ||
        !event.ctrlKey ||
        event.shiftKey ||
        event.metaKey ||
        event.altKey ||
        target?.isContentEditable ||
        /^(INPUT|TEXTAREA|SELECT)$/.test(target?.tagName ?? "")
      )
        return;
      event.preventDefault();
      menu.current?.close();
      openShortcut();
    }
    const desktop = window.matchMedia?.("(min-width: 1100px)");
    const closeMenu = () => {
      if (desktop?.matches) menu.current?.close();
    };
    desktop?.addEventListener("change", closeMenu);
    window.addEventListener("keydown", shortcut);
    return () => {
      desktop?.removeEventListener("change", closeMenu);
      window.removeEventListener("keydown", shortcut);
    };
  }, []);

  useEffect(() => {
    if (searching) {
      field.current?.focus({ preventScroll: true });
      field.current?.select();
    }
  }, [searching]);

  function closeSearch() {
    setSearching(false);
    trigger.current?.focus();
  }

  return (
    <header className="masthead" data-hidden={concealed}>
      <div className="mast-inner frame">
        <Link
          to="/"
          className="wordmark"
          aria-label={company.manifest.companyName}
          aria-current={location.pathname === "/" ? "page" : undefined}
        >
          <img src="/favicon.svg" width="26" height="26" alt="" />
          <span className="wordmark-name">Osorio</span>
        </Link>
        <nav className="primary-nav" aria-label="Company" ref={nav}>
          {pages.map((name) => (
            <PageLink key={name} name={name} />
          ))}
          <span className="slide-mark" ref={navMark} aria-hidden="true" />
        </nav>
        <div className="mast-tools">
          <button
            type="button"
            className="search-trigger"
            ref={trigger}
            aria-keyshortcuts="Control+/"
            aria-expanded={searching}
            onClick={() => setSearching(true)}
          >
            <SearchIcon />
            <span>Search</span>
            <kbd aria-hidden="true">Ctrl+/</kbd>
          </button>
          {searching && (
            <form
              className="mast-search"
              role="search"
              aria-label="Site search"
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) setSearching(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  closeSearch();
                }
              }}
              onSubmit={(e) => {
                e.preventDefault();
                if (query.trim()) {
                  setSearching(false);
                  navigate("/search?q=" + encodeURIComponent(query.trim()));
                }
              }}
            >
              <input
                type="search"
                ref={field}
                value={query}
                onChange={(e) => setSearch({ key: location.key, query: e.target.value, open: true })}
                aria-label="Name or ID"
                placeholder="Name or ID"
              />
              <button type="submit">Go</button>
              <button type="button" aria-label="Close search" onClick={closeSearch}>
                ×
              </button>
            </form>
          )}
          <button
            type="button"
            ref={menuButton}
            className="menu-trigger"
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            onClick={() => {
              menu.current?.showModal();
              setMenuOpen(true);
            }}
          >
            Menu
          </button>
        </div>
      </div>
      <dialog
        ref={menu}
        className="menu-overlay"
        aria-label="Site menu"
        onKeyDown={(event) => {
          if (event.key !== "Tab") return;
          const controls = event.currentTarget.querySelectorAll<HTMLElement>("button, a[href]");
          const first = controls[0];
          const last = controls[controls.length - 1];
          if (event.shiftKey && event.target === first) {
            event.preventDefault();
            last?.focus();
          } else if (!event.shiftKey && event.target === last) {
            event.preventDefault();
            first?.focus();
          }
        }}
        onClose={() => {
          setMenuOpen(false);
          if (!field.current) menuButton.current?.focus({ preventScroll: true });
        }}
      >
        <div className="menu-top">
          <span className="wordmark" role="img" aria-label="Osorio">
            <img src="/favicon.svg" width="26" height="26" alt="" />
            <span className="wordmark-name">Osorio</span>
          </span>
          <button type="button" onClick={() => menu.current?.close()}>
            Close
          </button>
        </div>
        <nav aria-label="Main">
          {pages.map((name) => (
            <div key={name}>
              <PageLink
                name={name}
                onClick={() => {
                  if (pathFor(name) !== location.pathname || location.search) onMenuNavigate();
                  menu.current?.close();
                }}
              />
            </div>
          ))}
        </nav>
      </dialog>
    </header>
  );
}

function FooterGroup({ title, children }: { title: string; children: ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  const id = "footer-" + title.toLowerCase();
  return (
    <div className="footer-group">
      <strong>{title}</strong>
      <button type="button" aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded(!expanded)}>
        {title}
        <span aria-hidden="true">{expanded ? "−" : "+"}</span>
      </button>
      <div id={id} data-expanded={expanded}>
        {children}
      </div>
    </div>
  );
}

export function Layout() {
  const location = useLocation();
  const section = location.pathname.split("/")[1];
  const pageIndex = pages.findIndex(
    (name) => pathFor(name) === "/" + (section === "workstreams" ? "engagements" : section),
  );
  const folio = String(pageIndex < 0 ? pages.length + 1 : pageIndex + 1).padStart(2, "0");
  const main = useRef<HTMLElement>(null);
  // The static footer is already navigable. Collapse its groups only once the controls have handlers.
  useLayoutEffect(() => {
    const doc = document.documentElement;
    doc.setAttribute("data-enhanced", "");
    return () => doc.removeAttribute("data-enhanced");
  }, []);
  const returningToMenu = useRef(false);
  const lastPath = useRef(location.pathname);
  const reduced = useReducedMotion();
  // Focus the destination before paint so the visitor's first choice of
  // control on the new page takes precedence.
  useLayoutEffect(() => {
    if (typeof window === "undefined") return;
    if (lastPath.current !== location.pathname || location.pathname === "/search") {
      window.scrollTo(0, 0);
      if (!returningToMenu.current) main.current?.focus({ preventScroll: true });
    }
    returningToMenu.current = false;
    lastPath.current = location.pathname;
  }, [location.pathname, location.search]);

  return (
    <>
      <a href="#main" className="skip-link button" tabIndex={0}>
        Skip to content
      </a>
      <Masthead
        reduced={reduced}
        onMenuNavigate={() => {
          returningToMenu.current = true;
        }}
      />
      <main id="main" ref={main} tabIndex={-1} className="frame">
        <div className={"page-grid" + (location.pathname === "/" ? " home-grid" : "")}>
          {/* Going to another page, the old one fades out and the new one rises in (styles.css), while the masthead
              stays put. A filter or other change within a page is left to the page itself. */}
          <ViewTransition
            key={location.pathname}
            enter={reduced ? "none" : "page-in"}
            exit={reduced ? "none" : "page-out"}
            update="none"
            default="none"
          >
            <div className="page" style={{ "--folio": JSON.stringify(folio) } as React.CSSProperties}>
              <RouteBoundary address={location.pathname + location.search}>
                <Outlet />
              </RouteBoundary>
            </div>
          </ViewTransition>
        </div>
      </main>
      {location.pathname === "/" && <ClosingBand />}
      <footer className="site-footer">
        <div className="frame">
          <div className="footer-columns">
            <div>
              <Link className="footer-brand" to="/">
                <img src="/favicon.svg" width="40" height="40" alt="" />
                {company.manifest.companyName}
              </Link>
              <p>Synthetic company. All names and figures are fictional.</p>
              <AboutProject />
            </div>
            <FooterGroup title="Explore">
              <nav aria-label="Explore">
                {pages.map((name) => (
                  <PageLink key={name} name={name} />
                ))}
              </nav>
            </FooterGroup>
            <FooterGroup title="Data">
              <span>{SNAPSHOT_RELEASE}</span>
              <span>{snapshotLabel}</span>
              <a href={README_URL}>README</a>
            </FooterGroup>
          </div>
          <div className="workforce-strip" aria-label="Employees by department, in register order" role="img">
            {company.departments.map(({ departmentId, name }) => {
              const size = company.employeesByDepartment.get(departmentId)?.filter(company.isEmployed).length ?? 0;
              return (
                <span
                  key={departmentId}
                  title={name + " · " + size}
                  style={{ flexGrow: size, background: departmentColor(departmentId).strong }}
                />
              );
            })}
          </div>
          <small>© 2026 Osorio Consulting Group, a fictional firm</small>
        </div>
      </footer>
    </>
  );
}

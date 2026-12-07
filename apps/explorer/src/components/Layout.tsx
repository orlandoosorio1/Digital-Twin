import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router";
import { formatLongDate } from "../data/dates";
import { company, SNAPSHOT_RELEASE } from "../data/snapshot";
import { ClosingBand } from "../pages/Overview";
import { SearchIcon } from "./Icons";
import { OnThisPage } from "./OnThisPage";
import { MASTHEAD_MOVE, useMasthead, useReducedMotion, useReveal } from "./motion";

const pages = ["Overview", "People", "Organization", "Departments", "Engagements", "Systems", "Documents"];
/** The repository's README, which describes the firm and how the data is organized. GitHub renders the Markdown. */
const README_URL = "https://github.com/orlandoosorio1/Digital-Twin#readme";
const pathFor = (name: string) => (name === "Overview" ? "/" : "/" + name.toLowerCase());
const snapshotLabel = "As of " + formatLongDate(company.snapshotDate);

function PageLink({ name, onClick }: { name: string; onClick?: () => void }) {
  const { pathname } = useLocation();
  const to = pathFor(name);
  const active =
    pathname === to ||
    (to !== "/" && pathname.startsWith(to + "/")) ||
    (name === "Engagements" && pathname.startsWith("/workstreams/"));
  return (
    <Link to={to} aria-current={active ? "page" : undefined} onClick={onClick}>
      {name}
    </Link>
  );
}

function Masthead({ reduced, onMenuNavigate }: { reduced: boolean; onMenuNavigate: () => void }) {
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
  const concealed = hidden && !menuOpen && !searching;

  // Tell sticky table labels the masthead is moving, before the browser paints its first step (Table.tsx).
  useLayoutEffect(() => {
    document.dispatchEvent(new Event(MASTHEAD_MOVE));
  }, [concealed]);

  useEffect(() => {
    setSearching(false);
    setQuery(new URLSearchParams(location.search).get("q") ?? "");
    menu.current?.close();
  }, [location.key, location.search]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    function shortcut(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (
        event.key !== "/" ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        target?.isContentEditable ||
        /^(INPUT|TEXTAREA|SELECT)$/.test(target?.tagName ?? "")
      )
        return;
      event.preventDefault();
      menu.current?.close();
      setSearching(true);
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
    <header className="masthead" data-compact={compact} data-hidden={concealed} data-ruled={ruled}>
      <div className="mast-inner frame">
        <nav className="pills" aria-label="Company">
          {pages.slice(1, 5).map((name) => (
            <PageLink key={name} name={name} />
          ))}
        </nav>
        <Link
          to="/"
          className="wordmark"
          aria-label={company.manifest.companyName}
          aria-current={location.pathname === "/" ? "page" : undefined}
        >
          <span>{company.manifest.companyName}</span>
          <i aria-hidden="true" className="monogram" />
        </Link>
        <div className="mast-tools">
          <nav className="pills" aria-label="Resources">
            {pages.slice(5).map((name) => (
              <PageLink key={name} name={name} />
            ))}
          </nav>
          <button
            type="button"
            className="pill search-trigger"
            ref={trigger}
            aria-label="Open search"
            aria-keyshortcuts="/"
            aria-expanded={searching}
            onClick={() => setSearching(true)}
          >
            <SearchIcon />
            <span>Search</span>
            <kbd>/</kbd>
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
                onChange={(e) => setQuery(e.target.value)}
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
            className="pill menu-trigger"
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
          <span>{company.manifest.companyName}</span>
          <button type="button" className="pill" onClick={() => menu.current?.close()}>
            Close
          </button>
        </div>
        <nav aria-label="Main">
          {pages.map((name, index) => (
            <div key={name} style={{ "--delay": index * 40 + "ms" } as CSSProperties}>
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
  const main = useRef<HTMLElement>(null);
  const returningToMenu = useRef(false);
  const lastPath = useRef(location.pathname);
  const reduced = useReducedMotion();
  useReveal(location.key, reduced);
  useEffect(() => {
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
      <button className="skip-link" onClick={() => main.current?.focus()}>
        Skip to content
      </button>
      <Masthead
        reduced={reduced}
        onMenuNavigate={() => {
          returningToMenu.current = true;
        }}
      />
      <main id="main" ref={main} tabIndex={-1} className="frame">
        <div className={"page-grid" + (location.pathname === "/" ? " home-grid" : "")}>
          {location.pathname !== "/" && <OnThisPage />}
          <div className="page" key={location.pathname}>
            <Outlet />
          </div>
        </div>
      </main>
      {location.pathname === "/" && <ClosingBand />}
      <footer className="site-footer">
        <div className="frame">
          <div className="footer-columns">
            <div>
              <Link className="footer-brand" to="/">
                {company.manifest.companyName}
              </Link>
              <p>Synthetic company. All names and figures are fictional.</p>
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
          <small>© 2026 Osorio Consulting Group, a fictional firm</small>
        </div>
      </footer>
    </>
  );
}

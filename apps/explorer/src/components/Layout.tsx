import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from "react-router";
import { company } from "../data/snapshot";
import { formatLongDate } from "../data/dates";
import { Icon, type IconName } from "./Icons";

interface MenuItem {
  to: string;
  label: string;
  icon: IconName;
  /** Other sections that live under this menu item, so it stays highlighted there. */
  also?: string[];
}

const MENU: MenuItem[] = [
  { to: "/", label: "Overview", icon: "overview" },
  { to: "/people", label: "People", icon: "people" },
  { to: "/organization", label: "Organization", icon: "organization" },
  { to: "/departments", label: "Departments", icon: "departments" },
  { to: "/engagements", label: "Engagements", icon: "engagements", also: ["/workstreams/"] },
  { to: "/systems", label: "Systems", icon: "systems" },
  { to: "/documents", label: "Documents", icon: "documents" },
];

export function Layout() {
  const { pathname } = useLocation();

  // A new page starts at the top, as it would on a multi-page site.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      {/* A button, not an anchor: with hash routing, href="#main" would be read as a route. */}
      <button type="button" className="skip-link" onClick={() => document.getElementById("main")?.focus()}>
        Skip to content
      </button>
      <header>
        <p className="brand">
          <Link to="/">
            <span className="brand-mark" aria-hidden="true">
              {company.manifest.companyName.charAt(0)}
            </span>
            <strong>{company.manifest.companyName}</strong>
          </Link>
          <small>As of {formatLongDate(company.snapshotDate)}</small>
        </p>
        <SearchBox />
        <nav aria-label="Main">
          {MENU.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                isActive || item.also?.some((prefix) => pathname.startsWith(prefix)) ? "active" : undefined
              }
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <OnThisPage />
      </header>
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
      <footer>
        <p>
          <small>Synthetic company. All names and figures are fictional.</small>
        </p>
      </footer>
    </>
  );
}

function SearchBox() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const current = params.get("q") ?? "";
  const [query, setQuery] = useState(current);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setQuery(current);
  }, [current]);

  // "/" jumps to the search box from anywhere on the page, except while typing in a field.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      event.preventDefault();
      input.current?.focus();
      input.current?.select();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    const q = query.trim();
    if (q) navigate(`/search?q=${encodeURIComponent(q)}`);
  }

  return (
    <form role="search" onSubmit={submit}>
      <label>
        <span className="visually-hidden">Search</span>
        <Icon name="search" />
        <input
          ref={input}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Name or ID"
          aria-keyshortcuts="/"
        />
        <kbd aria-hidden="true">/</kbd>
      </label>
      <button type="submit">Go</button>
    </form>
  );
}

/** Pages with fewer sections than this are short enough to scan without a contents list. */
const MIN_SECTIONS = 3;

/** How far below the top of the window a section heading must pass before that section counts as the one being read. */
const READING_LINE = 120;

/**
 * A contents list for the page being read, built from its section headings (h2), with the current section marked.
 * It reads the rendered page rather than asking every page to declare its sections, so new pages get it for free.
 */
function OnThisPage() {
  const { pathname, search } = useLocation();
  const [headings, setHeadings] = useState<HTMLHeadingElement[]>([]);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const found = [...document.querySelectorAll<HTMLHeadingElement>("main h2")];
    setHeadings(found.length >= MIN_SECTIONS ? found : []);
    setCurrent(0);
  }, [pathname, search]);

  useEffect(() => {
    if (headings.length === 0) return;
    let frame = 0;

    function update() {
      frame = 0;
      let index = 0;
      headings.forEach((heading, i) => {
        if (heading.getBoundingClientRect().top <= READING_LINE) index = i;
      });
      // Once scrolled to the very end, the last section is the one being read, even if its heading sits low.
      const atEnd = window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      setCurrent(atEnd ? headings.length - 1 : index);
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [headings]);

  if (headings.length === 0) return null;

  function jump(heading: HTMLHeadingElement) {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    heading.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    // Move keyboard focus with the view, so Tab continues from the chosen section.
    heading.setAttribute("tabindex", "-1");
    heading.focus({ preventScroll: true });
  }

  return (
    <nav aria-label="On this page" className="on-this-page">
      <p>On this page</p>
      <ul>
        {headings.map((heading, index) => (
          <li key={index}>
            <button
              type="button"
              aria-current={index === current ? "location" : undefined}
              onClick={() => jump(heading)}
            >
              {heading.textContent}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

import { useEffect, useState, type FormEvent } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from "react-router";
import { company } from "../data/snapshot";
import { formatLongDate } from "../data/dates";

const MENU = [
  { to: "/", label: "Overview" },
  { to: "/people", label: "People" },
  { to: "/organization", label: "Organization" },
  { to: "/departments", label: "Departments" },
  { to: "/engagements", label: "Engagements" },
  { to: "/systems", label: "Systems" },
  { to: "/documents", label: "Documents" },
];

export function Layout() {
  const { pathname } = useLocation();

  // A new page starts at the top, as it would on a multi-page site.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <header>
        <p>
          <Link to="/">
            <strong>{company.manifest.companyName}</strong>
          </Link>{" "}
          · As of {formatLongDate(company.snapshotDate)}
        </p>
        <nav aria-label="Main">
          {MENU.map((item, index) => (
            <span key={item.to}>
              {index > 0 && " | "}
              <NavLink to={item.to} end={item.to === "/"}>
                {item.label}
              </NavLink>
            </span>
          ))}
        </nav>
        <SearchBox />
        <hr />
      </header>
      <main>
        <Outlet />
      </main>
      <footer>
        <hr />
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

  useEffect(() => {
    setQuery(current);
  }, [current]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const q = query.trim();
    if (q) navigate(`/search?q=${encodeURIComponent(q)}`);
  }

  return (
    <form role="search" onSubmit={submit}>
      <label>
        Search{" "}
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Name or ID"
        />
      </label>{" "}
      <button type="submit">Go</button>
    </form>
  );
}

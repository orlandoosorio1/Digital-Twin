import { OnThisPage } from "../components/OnThisPage";
import { Link, useSearchParams } from "react-router";
import { usePageTitle } from "../components/Page";
import { search } from "../data/search";
import { company } from "../data/snapshot";

/** Long result lists are cut here; the full list is one more specific word away. */
const LIMIT = 100;

export function Search() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q")?.trim() ?? "";
  usePageTitle(query ? `Search: ${query}` : "Search");
  const groups = search(company, query);
  const total = groups.reduce((sum, group) => sum + group.hits.length, 0);

  return (
    <>
      <header className="index-lead on-field bleed">
        <h1>Search</h1>
        <form
          key={query}
          className="search-page"
          role="search"
          aria-label="Search records"
          onSubmit={(event) => {
            event.preventDefault();
            const next = String(new FormData(event.currentTarget).get("q") ?? "").trim();
            setParams(next ? { q: next } : {});
          }}
        >
          <input
            type="search"
            name="q"
            defaultValue={query}
            aria-label="Search by name or ID"
            placeholder="Search by name or ID"
          />
          <button type="submit" className="button primary">
            Search
          </button>
        </form>
      </header>
      {!query ? (
        <p>Type a name or ID in the search box, such as a person, client, engagement, workstream or system.</p>
      ) : (
        <p>
          {total === 0 ? "No results" : `${total} ${total === 1 ? "result" : "results"}`} for “{query}”.
        </p>
      )}
      <OnThisPage />
      {groups.map((group) => (
        <section className="result-group" key={group.title}>
          <h2 className="section-label">
            {group.title}
            {groups.length > 1 && " (" + group.hits.length + ")"}
          </h2>
          <ul>
            {group.hits.slice(0, LIMIT).map((hit) => (
              <li key={hit.to}>
                <Link to={hit.to}>{hit.label}</Link>
                <span>
                  {/* The layout separates name and detail; the colon keeps them apart when read aloud or copied. */}
                  <span className="visually-hidden">: </span>
                  {hit.detail}
                </span>
              </li>
            ))}
          </ul>
          {group.hits.length > LIMIT && <p>Showing the first {LIMIT}. Add a word to narrow the search.</p>}
        </section>
      ))}
    </>
  );
}

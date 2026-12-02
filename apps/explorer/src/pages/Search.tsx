import { Link, useSearchParams } from "react-router";
import { usePageTitle } from "../components/Page";
import { search } from "../data/search";
import { company } from "../data/snapshot";

/** Long result lists are cut here; the full list is one more specific word away. */
const LIMIT = 100;

export function Search() {
  const [params] = useSearchParams();
  const query = params.get("q")?.trim() ?? "";
  usePageTitle(query ? `Search: ${query}` : "Search");
  const groups = search(company, query);
  const total = groups.reduce((sum, group) => sum + group.hits.length, 0);

  return (
    <>
      <h1>Search</h1>
      {!query ? (
        <p>Type a name or ID in the search box, such as a person, client, engagement, workstream or system.</p>
      ) : (
        <p>
          {total === 0 ? "No results" : `${total} ${total === 1 ? "result" : "results"}`} for “{query}”.
        </p>
      )}
      {groups.map((group) => (
        <section key={group.title}>
          <h2>
            {group.title} ({group.hits.length})
          </h2>
          <ul>
            {group.hits.slice(0, LIMIT).map((hit) => (
              <li key={hit.to}>
                <Link to={hit.to}>{hit.label}</Link>: {hit.detail}
              </li>
            ))}
          </ul>
          {group.hits.length > LIMIT && <p>Showing the first {LIMIT}. Add a word to narrow the search.</p>}
        </section>
      ))}
    </>
  );
}

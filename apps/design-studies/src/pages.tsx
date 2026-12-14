import { Inventory } from "./contract";
import { pages, titles } from "./content";
export const directions = ["inventory"];
export const routes = () =>
  Object.fromEntries(
    directions.flatMap((k) =>
      pages.map((page) => [k + "-" + page, { title: titles[page], body: <Inventory page={page} /> }] as const),
    ),
  );
export function lookup(path: string) {
  const all = routes();
  return (
    all[path] ?? {
      title: "Content contract",
      body: (
        <main>
          <h1>Content contract</h1>
          {Object.entries(all).map(([key, v]) => (
            <p key={key}>
              <a href={key + ".html"}>{v.title}</a>
            </p>
          ))}
        </main>
      ),
    }
  );
}

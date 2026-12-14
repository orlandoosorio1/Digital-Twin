import { Sheet } from "./sheet";
import { Home } from "./home";
import { Directory, Profile, Engagement, Statement, Organization } from "./records";
import { Inventory } from "./contract";
import { pages, titles } from "./content";
import { Context, designs, views, tokens, type Direction, type View } from "./design";
import { Specimen } from "./specimen";
import { End, Mast, Running } from "./elements";
const screens = {
  home: Home,
  people: Directory,
  person: Profile,
  engagement: Engagement,
  statement: Statement,
  organization: Organization,
};
function Edition({ k, page }: { k: Direction; page: View }) {
  const Screen = page === "specimen" ? Specimen : screens[page];
  return (
    <Context.Provider value={k}>
      <div className={"study " + k + " " + page + "Page"} style={tokens(k)}>
        <Mast page={page} />
        {k === "counsel" && <Running page={page} />}
        {page === "specimen" ? (
          <Specimen />
        ) : (
          <main className="frame">
            <Screen />
          </main>
        )}
        <End page={page} />
      </div>
    </Context.Provider>
  );
}
export const directions = ["inventory", ...Object.keys(designs)];
export function routes() {
  const all: Record<string, { title: string; body: React.ReactElement }> = {};
  for (const page of pages) all["inventory-" + page] = { title: titles[page], body: <Inventory page={page} /> };
  for (const k of Object.keys(designs) as Direction[])
    for (const page of views)
      all[k + "-" + page] = {
        title: designs[k].name + " · " + (page === "specimen" ? "Specimen" : titles[page]),
        body: <Edition k={k} page={page} />,
      };
  return all;
}
export function lookup(path: string) {
  return routes()[path] ?? { title: "Osorio Explorer · Design studies", body: <Sheet /> };
}

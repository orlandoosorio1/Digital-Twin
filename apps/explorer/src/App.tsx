import { use, useEffect, type ComponentType } from "react";
import { matchRoutes, useLocation, useParams, useRoutes } from "react-router";
import { Layout } from "./components/Layout";
import { NotFound } from "./components/Page";
import { prepareAccounts } from "./data/snapshot";
import { personAccounts, systemAccounts, simulationAccounts, type Requirement } from "./requirements";

/** A single loader serves direct visits and navigation. Once resolved, the same
 * component renders synchronously on the server and in the browser. */
function page(
  path: string,
  file: string,
  load: () => Promise<ComponentType>,
  needsAccounts: Requirement = () => false,
) {
  let initial: ComponentType | undefined;
  let initialAccounts = false;
  let module: Promise<ComponentType> | undefined;
  let withAccounts: Promise<ComponentType> | undefined;

  // Keep the same promise through a transition and its React retries,
  // including the render after the module and accounts finish loading.
  function request(accounts: boolean) {
    const view = (module ??= load());
    if (!accounts) return view;
    return (withAccounts ??= Promise.all([view, prepareAccounts()]).then(([component]) => component));
  }

  // Only the server and the browser entry run this, before rendering starts.
  async function prepare(accounts: boolean) {
    initial = await request(accounts);
    initialAccounts = accounts;
  }

  function Component() {
    const { search } = useLocation();
    const accounts = needsAccounts(useParams(), search);
    const View = initial && (!accounts || initialAccounts) ? initial : use(request(accounts));
    return <View />;
  }

  return { path, file, request, prepare, needsAccounts, Component };
}

// Follow the contract into its delivery team or cross between an employee
// and a system without another request for the next record's component.
const delivery = () => import("./pages/Delivery");
const accounts = () => import("./pages/AccountRecords");

const pages = [
  page("/", "Overview", () => import("./pages/Overview").then((m) => m.Overview)),
  page("people", "People", () => import("./pages/People").then((m) => m.People)),
  page("people/:employeeId", "Person", () => accounts().then((m) => m.Person), personAccounts),
  page("organization", "Organization", () => import("./pages/Organization").then((m) => m.Organization)),
  page("departments", "Departments", () => import("./pages/Departments").then((m) => m.Departments)),
  page("departments/:departmentId", "Departments", () => import("./pages/Departments").then((m) => m.Department)),
  page("engagements", "Engagements", () => import("./pages/Engagements").then((m) => m.Engagements)),
  page("engagements/:engagementId", "Engagement", () => delivery().then((m) => m.Engagement)),
  page("workstreams/:workstreamId", "Workstream", () => delivery().then((m) => m.Workstream)),
  page("systems", "Systems", () => import("./pages/Systems").then((m) => m.Systems)),
  page("systems/:systemId", "System", () => accounts().then((m) => m.System), systemAccounts),
  page("documents", "Documents", () => delivery().then((m) => m.Documents)),
  page("documents/:engagementId", "Documents", () => delivery().then((m) => m.Document)),
  page("simulations", "Simulations", () => import("./pages/Simulations").then((m) => m.Simulations), simulationAccounts),
  page("search", "Search", () => import("./pages/Search").then((m) => m.Search)),
];

// Static rendering cannot suspend. A missing module must fail the build.
if (import.meta.env.SSR) await Promise.all(pages.map((page) => page.prepare(true)));

export function matchedPage(path: string, search = "") {
  const match = matchRoutes(pages, path)?.[0];
  if (!match) return;
  const { route, params } = match;
  const accounts = route.needsAccounts(params, search);
  return {
    file: route.file,
    accounts,
    prepare: () => route.prepare(accounts),
    start: () => route.request(accounts),
  };
}

const routes = [{ Component: Layout, children: [...pages, { path: "*", Component: NotFound }] }];

export function App() {
  useEffect(() => {
    const navigation = window.navigation;
    if (!navigation) return;

    // Start the same request the route reads, as soon as the address
    // changes. Without this event the route starts it during render.
    function startPage() {
      const { pathname, search } = window.location;
      // Keep the rejection on the cached promise for the route boundary.
      matchedPage(pathname, search)?.start().catch(() => {});
    }
    navigation.addEventListener("currententrychange", startPage);
    return () => navigation.removeEventListener("currententrychange", startPage);
  }, []);

  return useRoutes(routes);
}

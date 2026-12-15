import { useSearchParams } from "react-router";
import { DepartmentLink, PersonLink, SystemLink } from "../components/links";
import { useSettling } from "../components/motion";
import { usePageTitle } from "../components/Page";
import { Rolling } from "../components/Rolling";
import { Table } from "../components/Table";
import { formatUsd, TIER } from "../data/labels";
import { company } from "../data/snapshot";

type Filter = "department" | "capability" | "tier";

export function Systems() {
  usePageTitle("Systems");
  const [params, setParams] = useSearchParams();
  const department = params.get("department");
  const capability = params.get("capability");
  const tier = params.get("tier");

  const rows = company.systems.filter(
    (s) =>
      (!department || s.ownerDepartmentId === department) &&
      (!capability || s.capability === capability) &&
      (!tier || String(s.tier) === tier),
  );
  const owningDepartments = company.departments.filter((d) => company.systemsByDepartment.has(d.departmentId));
  const capabilities = [...new Set(company.systems.map((s) => s.capability))].sort();
  // Systems a filter brings into the list settle in; those already listed stay still.
  const settle = useSettling(rows.map((s) => s.systemId));

  function setFilter(name: Filter, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true });
  }

  const cost = formatUsd(rows.reduce((sum, s) => sum + s.annualCostUsd, 0));
  return (
    <>
      <header className="index-lead on-field bleed" data-rise="">
        <h1>Systems</h1>
        <p className="price">
          <strong>
            <Rolling>{cost}</Rolling>
          </strong>{" "}
          per year across <Rolling>{String(rows.length)}</Rolling> {rows.length === 1 ? "system" : "systems"}
        </p>
      </header>
      <form className="filters" onSubmit={(event) => event.preventDefault()}>
        <div className="filter">
          <label htmlFor="filter-owning-department">Owning department</label>
          <div className="select-wrap" data-default="All">
            <select
              id="filter-owning-department"
              value={department ?? ""}
              onChange={(e) => setFilter("department", e.target.value)}
            >
              <option value="">All departments</option>
              {owningDepartments.map((d) => (
                <option key={d.departmentId} value={d.departmentId}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        </div>{" "}
        <div className="filter">
          <label htmlFor="filter-capability">Capability</label>
          <div className="select-wrap" data-default="All">
            <select
              id="filter-capability"
              value={capability ?? ""}
              onChange={(e) => setFilter("capability", e.target.value)}
            >
              <option value="">All capabilities</option>
              {capabilities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>{" "}
        <div className="filter">
          <label htmlFor="filter-tier">Tier</label>
          <div className="select-wrap" data-default="All">
            <select id="filter-tier" value={tier ?? ""} onChange={(e) => setFilter("tier", e.target.value)}>
              <option value="">All tiers</option>
              {([1, 2, 3] as const).map((t) => (
                <option key={t} value={t}>
                  {TIER[t]}
                </option>
              ))}
            </select>
          </div>
        </div>{" "}
        {(department || capability || tier) && (
          <button type="button" onClick={() => setParams({}, { replace: true })}>
            Clear filters
          </button>
        )}
      </form>

      <Table>
        <thead>
          <tr>
            <th scope="col">System</th>
            <th scope="col">Capability</th>
            <th scope="col">Owner</th>
            <th scope="col">Owning department</th>
            <th scope="col">Tier</th>
            <th scope="col">Vendor</th>
            <th scope="col" align="right">
              Annual cost
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((system) => (
            <tr key={system.systemId} {...settle(system.systemId)}>
              <td>
                <SystemLink id={system.systemId} />
              </td>
              <td>{system.capability}</td>
              <td>
                <PersonLink id={system.ownerEmployeeId} />
              </td>
              <td>
                <DepartmentLink id={system.ownerDepartmentId} />
              </td>
              <td>{TIER[system.tier]}</td>
              <td>{system.vendor}</td>
              <td align="right">{formatUsd(system.annualCostUsd)}</td>
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  );
}

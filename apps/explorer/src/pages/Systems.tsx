import { DirectorySelect, useDirectoryFilters } from "../components/DirectorySelect";
import { DepartmentLink, PersonLink, SystemLink } from "../components/links";
import { useSettling } from "../components/motion";
import { usePageTitle } from "../components/Page";
import { Rolling } from "../components/Rolling";
import { Table } from "../components/Table";
import { formatUsd, TIER } from "../data/labels";
import { company } from "../data/snapshot";

type Filter = "department" | "capability" | "tier";

const systemColumns = [
  "System",
  "Capability",
  "Owner",
  "Owning department",
  "Tier",
  "Vendor",
  "Annual cost",
] as const;

export function Systems() {
  usePageTitle("Systems");
  const { params, field, clear } = useDirectoryFilters<Filter>();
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
        <DirectorySelect label="Owning department" {...field("department", "filter-owning-department")}>
          <option value="">All departments</option>
          {owningDepartments.map((d) => (
            <option key={d.departmentId} value={d.departmentId}>
              {d.name}
            </option>
          ))}
        </DirectorySelect>{" "}
        <DirectorySelect label="Capability" {...field("capability")}>
          <option value="">All capabilities</option>
          {capabilities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </DirectorySelect>{" "}
        <DirectorySelect label="Tier" {...field("tier")}>
          <option value="">All tiers</option>
          {([1, 2, 3] as const).map((t) => (
            <option key={t} value={t}>
              {TIER[t]}
            </option>
          ))}
        </DirectorySelect>{" "}
        {(department || capability || tier) && (
          <button type="button" onClick={clear}>
            Clear filters
          </button>
        )}
      </form>

      <Table columns={systemColumns} alignRight={[6]}>
        <tbody>
          {rows.map((system) => (
            <tr key={system.systemId} {...settle(system.systemId)}>
              <td>
                <SystemLink id={system.systemId} />
              </td>
              <td data-label={systemColumns[1]}>{system.capability}</td>
              <td data-label={systemColumns[2]}>
                <PersonLink id={system.ownerEmployeeId} />
              </td>
              <td data-label={systemColumns[3]}>
                <DepartmentLink id={system.ownerDepartmentId} />
              </td>
              <td data-label={systemColumns[4]}>{TIER[system.tier]}</td>
              <td data-label={systemColumns[5]}>{system.vendor}</td>
              <td data-label={systemColumns[6]} align="right">{formatUsd(system.annualCostUsd)}</td>
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  );
}

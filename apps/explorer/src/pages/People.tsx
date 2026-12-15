import { useEffect, useRef, useState, type RefObject } from "react";
import { useSearchParams } from "react-router";
import { DepartmentLink, EngagementLink, OfficeName, PersonLink } from "../components/links";
import { useSettling } from "../components/motion";
import { usePageTitle } from "../components/Page";
import { Rolling } from "../components/Rolling";
import { CellText, Table } from "../components/Table";
import { formatCount, JOB_LEVEL, STAFFING_STATUS } from "../data/labels";
import type { Employee, StaffingStatus } from "../data/model";
import { hasLeft, sortByName, statusLabel } from "../data/queries";
import { company } from "../data/snapshot";

/** Filters live in the URL, so a filtered list can be linked to, e.g. /people?department=TECH. */
type Filter = "department" | "office" | "status";

const LEFT = "left";

/** Rows shown at first, and added by each "See more". */
const BATCH = 100;

function matches(employee: Employee, params: URLSearchParams): boolean {
  const department = params.get("department");
  const office = params.get("office");
  const status = params.get("status");
  if (department && employee.departmentId !== department) return false;
  if (office && employee.officeId !== office) return false;
  if (status === LEFT) return hasLeft(employee);
  if (!company.isEmployed(employee)) return false;
  return !status || employee.staffingStatus === status;
}

export function People() {
  usePageTitle("People");
  const [params, setParams] = useSearchParams();
  const rows = sortByName(company.employees.filter((employee) => matches(employee, params)));
  // The people the list showed last, kept here because a change of filter builds the list afresh.
  const shown = useRef(new Set<string>());

  function setFilter(name: Filter, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true });
  }

  return (
    <>
      <div className="directory-title on-field bleed">
        <h1>People</h1>
        <div aria-live="polite">
          <p>
            <Rolling>{formatCount(rows.length)}</Rolling> {rows.length === 1 ? "person" : "people"}
          </p>
        </div>
      </div>
      <form className="filters" onSubmit={(event) => event.preventDefault()}>
        <div className="filter">
          <label htmlFor="filter-department">Department</label>
          <div className="select-wrap" data-default="All">
            <select
              id="filter-department"
              value={params.get("department") ?? ""}
              onChange={(e) => setFilter("department", e.target.value)}
            >
              <option value="">All departments</option>
              {company.departments.map((d) => (
                <option key={d.departmentId} value={d.departmentId}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        </div>{" "}
        <div className="filter">
          <label htmlFor="filter-office">Office</label>
          <div className="select-wrap" data-default="All">
            <select
              id="filter-office"
              value={params.get("office") ?? ""}
              onChange={(e) => setFilter("office", e.target.value)}
            >
              <option value="">All offices</option>
              {company.offices.map((o) => (
                <option key={o.officeId} value={o.officeId}>
                  {o.name}
                </option>
              ))}
            </select>
          </div>
        </div>{" "}
        <div className="filter">
          <label htmlFor="filter-status">Status</label>
          <div className="select-wrap" data-default="Employed">
            <select
              id="filter-status"
              value={params.get("status") ?? ""}
              onChange={(e) => setFilter("status", e.target.value)}
            >
              <option value="">Everyone employed</option>
              {(Object.keys(STAFFING_STATUS) as StaffingStatus[]).map((status) => (
                <option key={status} value={status}>
                  {STAFFING_STATUS[status]}
                </option>
              ))}
              <option value={LEFT}>Left this quarter</option>
            </select>
          </div>
        </div>{" "}
        {["department", "office", "status"].some((key) => params.has(key)) && (
          <button type="button" onClick={() => setParams({}, { replace: true })}>
            Clear filters
          </button>
        )}
      </form>

      <PeopleTable
        key={JSON.stringify(["department", "office", "status"].map((key) => params.get(key)))}
        rows={rows}
        shown={shown}
      />
    </>
  );
}

/** The first batch of rows, with "See more" adding the next batch in place. */
function PeopleTable({ rows, shown }: { rows: Employee[]; shown: RefObject<Set<string>> }) {
  const [limit, setLimit] = useState(BATCH);
  const visible = rows.slice(0, limit);
  // Rows new to the list settle in; those it already showed stay still.
  const settle = useSettling(visible.map((employee) => employee.employeeId), shown);
  const body = useRef<HTMLTableSectionElement>(null);
  // The first row a "See more" added, which takes keyboard focus once it is drawn.
  const firstAdded = useRef<number | null>(null);

  useEffect(() => {
    if (firstAdded.current === null) return;
    // Focus moves to the first new row, so keyboard and screen reader users carry on from there; once the last batch
    // is in, the button is gone and focus would otherwise fall back to the start of the page.
    body.current?.rows[firstAdded.current]?.querySelector("a")?.focus();
    firstAdded.current = null;
  }, [limit]);

  return (
    <>
      <Table>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Job title</th>
            <th scope="col">Department</th>
            <th scope="col">Level</th>
            <th scope="col">Office</th>
            <th scope="col">Status</th>
            <th scope="col">Engagement</th>
          </tr>
        </thead>
        <tbody ref={body}>
          {visible.map((employee) => {
            const assignment = company.currentAssignmentByEmployee.get(employee.employeeId);
            return (
              <tr key={employee.employeeId} {...settle(employee.employeeId)}>
                <td>
                  <PersonLink id={employee.employeeId} />
                </td>
                <td>
                  <CellText value={employee.jobTitle} />
                </td>
                <td>
                  <DepartmentLink id={employee.departmentId} />
                </td>
                <td>{JOB_LEVEL[employee.jobLevel]}</td>
                <td>
                  <OfficeName id={employee.officeId} />
                </td>
                <td>{statusLabel(employee)}</td>
                <td>{assignment ? <EngagementLink id={assignment.engagementId} /> : "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </Table>
      {limit < rows.length && (
        <div className="more">
          <button
            type="button"
            onClick={() => {
              firstAdded.current = limit;
              setLimit(limit + BATCH);
            }}
          >
            See more ↓
          </button>
        </div>
      )}
    </>
  );
}

import { useEffect, useRef, useState } from "react";
import { DirectorySelect, useDirectoryFilters } from "../components/DirectorySelect";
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

function matches(employee: Employee, filters: Record<Filter, string | null>): boolean {
  const { department, office, status } = filters;
  if (department && employee.departmentId !== department) return false;
  if (office && employee.officeId !== office) return false;
  if (status === LEFT) return hasLeft(employee);
  if (!company.isEmployed(employee)) return false;
  return !status || employee.staffingStatus === status;
}

const peopleColumns = ["Name", "Job title", "Department", "Level", "Office", "Status", "Engagement"] as const;

export function People() {
  usePageTitle("People");
  const { params, field, clear } = useDirectoryFilters<Filter>();
  const filters = {
    department: params.get("department"),
    office: params.get("office"),
    status: params.get("status"),
  };
  const rows = sortByName(company.employees.filter((employee) => matches(employee, filters)));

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
        <DirectorySelect label="Department" {...field("department")}>
          <option value="">All departments</option>
          {company.departments.map((d) => (
            <option key={d.departmentId} value={d.departmentId}>
              {d.name}
            </option>
          ))}
        </DirectorySelect>{" "}
        <DirectorySelect label="Office" {...field("office")}>
          <option value="">All offices</option>
          {company.offices.map((o) => (
            <option key={o.officeId} value={o.officeId}>
              {o.name}
            </option>
          ))}
        </DirectorySelect>{" "}
        <DirectorySelect label="Status" {...field("status")}>
          <option value="">Everyone employed</option>
          {(Object.keys(STAFFING_STATUS) as StaffingStatus[]).map((status) => (
            <option key={status} value={status}>
              {STAFFING_STATUS[status]}
            </option>
          ))}
          <option value={LEFT}>Left this quarter</option>
        </DirectorySelect>{" "}
        {Object.values(filters).some((value) => value !== null) && (
          <button type="button" onClick={clear}>
            Clear filters
          </button>
        )}
      </form>

      <PeopleTable filter={JSON.stringify(filters)} rows={rows} />
    </>
  );
}

/** The first batch of rows, with "See more" adding the next batch in place. */
function PeopleTable({ rows, filter }: { rows: Employee[]; filter: string }) {
  // Reset pagination on filter changes, keeping the previous list for the row animation.
  const [page, setPage] = useState({ filter, limit: BATCH });
  const limit = page.filter === filter ? page.limit : BATCH;
  if (page.filter !== filter) setPage({ filter, limit });
  const visible = rows.slice(0, limit);
  // Rows new to the list settle in; those it already showed stay still.
  const settle = useSettling(visible.map((employee) => employee.employeeId));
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
      <Table columns={peopleColumns}>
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
              setPage({ filter, limit: limit + BATCH });
            }}
          >
            See more ↓
          </button>
        </div>
      )}
    </>
  );
}

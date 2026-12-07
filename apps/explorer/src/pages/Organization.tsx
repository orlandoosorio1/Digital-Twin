import { useEffect, useState } from "react";
import { DepartmentLink, PersonLink } from "../components/links";
import { usePageTitle } from "../components/Page";
import type { Employee } from "../data/model";
import { sortByName } from "../data/queries";
import { company } from "../data/snapshot";

export function Organization() {
  usePageTitle("Organization");
  const roots = company.employed.filter((e) => e.managerId === null);

  return (
    <>
      <h1>Organization</h1>
      <p>
        Line reporting from the managing partner down. Expand a manager’s direct reports to follow their reporting line.
        Delivery reporting on client work is shown on each engagement and person page.
      </p>
      <ul className="tree">
        {roots.map((root) => (
          <ReportingLine key={root.employeeId} employee={root} initiallyOpen />
        ))}
      </ul>
    </>
  );
}

/** One person and, once opened, their direct reports. Reports render only when opened, keeping the page light. */
function ReportingLine({ employee, initiallyOpen = false }: { employee: Employee; initiallyOpen?: boolean }) {
  const [open, setOpen] = useState(initiallyOpen);
  const [mounted, setMounted] = useState(initiallyOpen);
  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    if (!mounted) return;
    // Keep descendants during the native close transition, then reset their state.
    const timer = setTimeout(() => setMounted(false), 250);
    return () => clearTimeout(timer);
  }, [open, mounted]);
  const reports = company.reportsByManager.get(employee.employeeId) ?? [];
  const label = (
    <>
      <PersonLink id={employee.employeeId} />, {employee.jobTitle}, <DepartmentLink id={employee.departmentId} />
    </>
  );

  if (reports.length === 0) return <li>{label}</li>;

  return (
    <li>
      <div className="tree-person">{label}</div>
      <details open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
        <summary>
          {reports.length} direct {reports.length === 1 ? "report" : "reports"}
          <span className="visually-hidden"> of {employee.displayName}</span>
        </summary>
        <div className="tree-children" inert={!open}>
          {(open || mounted) && (
            <ul>
              {sortReports(reports).map((report) => (
                <ReportingLine key={report.employeeId} employee={report} />
              ))}
            </ul>
          )}
        </div>
      </details>
    </li>
  );
}

/** Managers first, by team size, then individual contributors by name. */
function sortReports(reports: Employee[]): Employee[] {
  const teamSize = (e: Employee) => company.reportsByManager.get(e.employeeId)?.length ?? 0;
  return sortByName(reports).sort((a, b) => teamSize(b) - teamSize(a));
}

import { useState } from "react";
import { DepartmentGlobes } from "../components/DepartmentGlobes";
import { shelve } from "../components/departmentGlobe";
import { OnThisPage } from "../components/OnThisPage";
import { Link, useParams } from "react-router";
import { DepartmentLink, EngagementLink, PersonLink, SystemLink, WorkstreamLink } from "../components/links";
import { RecordLead, Breadcrumbs, Facts, None, NotFound, usePageTitle } from "../components/Page";
import { Table } from "../components/Table";
import { formatUsd, JOB_LEVEL, JOB_LEVELS, STAFFING_STATUS, TIER } from "../data/labels";
import type { StaffingStatus } from "../data/model";
import { hasLeft, sortByName } from "../data/queries";
import { departmentStyle } from "../data/departmentColors";
import { byId } from "../data/order";
import { company } from "../data/snapshot";

const kindLabel = (kind: "practice" | "internal") => (kind === "practice" ? "Client practice" : "Internal department");

function Headcount({ count, scale }: { count: number; scale: number }) {
  return (
    <div className="headcount">
      <i aria-hidden="true" style={{ width: (100 * count) / Math.max(1, scale) + "%" }} />
      <b>{count}</b>
    </div>
  );
}

export function Departments() {
  usePageTitle("Departments");
  const size = (departmentId: string) =>
    company.employeesByDepartment.get(departmentId)?.filter(company.isEmployed).length ?? 0;
  // In the globes' order: client practices, then internal departments, each largest first.
  const listed = shelve(company.departments, (d) => size(d.departmentId)).flatMap((shelf) => shelf.departments);
  const largest = Math.max(...listed.map((d) => size(d.departmentId)));
  // The department pointed at, on its globe or its row: the two light each other.
  const [active, setActive] = useState<string | null>(null);
  return (
    <>
      <header className="index-lead on-field bleed">
        <h1>Departments</h1>
        <p>{company.departments.length} departments across client practices and internal operations.</p>
        <DepartmentGlobes active={active} onActive={setActive} />
      </header>
      <Table>
        <thead>
          <tr>
            <th scope="col">Department</th>
            <th scope="col">Kind</th>
            <th scope="col">Head</th>
            <th scope="col" align="right">
              Headcount
            </th>
          </tr>
        </thead>
        <tbody>
          {listed.map((department) => (
            <tr
              key={department.departmentId}
              className="globe-row"
              data-lit={active === department.departmentId ? "" : undefined}
              style={departmentStyle(department.departmentId)}
              onMouseEnter={() => setActive(department.departmentId)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(department.departmentId)}
              onBlur={() => setActive(null)}
            >
              <td>
                <DepartmentLink id={department.departmentId} />
              </td>
              <td>{kindLabel(department.kind)}</td>
              <td>
                <PersonLink id={department.headEmployeeId} />
              </td>
              <td align="right">
                <Headcount count={size(department.departmentId)} scale={largest} />
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  );
}

export function Department() {
  const { departmentId = "" } = useParams();
  const department = company.departmentById.get(departmentId);
  usePageTitle(department?.name ?? "Not found");
  if (!department) return <NotFound what="department" />;

  const everyone = company.employeesByDepartment.get(department.departmentId) ?? [];
  const members = everyone.filter(company.isEmployed);
  const leftCount = everyone.filter(hasLeft).length;
  const managers = sortByName(members.filter((e) => company.reportsByManager.has(e.employeeId))).sort(
    (a, b) =>
      (company.reportsByManager.get(b.employeeId)?.length ?? 0) -
      (company.reportsByManager.get(a.employeeId)?.length ?? 0),
  );
  const systems = company.systemsByDepartment.get(department.departmentId) ?? [];

  const byLevel = JOB_LEVELS.map(
    (level) => [level, members.filter((e) => e.jobLevel === level).length] as const,
  ).filter(([, count]) => count > 0);
  const byStatus = (Object.keys(STAFFING_STATUS) as StaffingStatus[])
    .map((status) => [status, members.filter((e) => e.staffingStatus === status).length] as const)
    .filter(([, count]) => count > 0);

  // Where this practice's people work: active assignments grouped by engagement and workstream.
  const memberIds = new Set(members.map((e) => e.employeeId));
  const placements = new Map<string, { engagementId: string; workstreamId: string | null; count: number }>();
  for (const assignment of company.activeAssignments) {
    if (!memberIds.has(assignment.employeeId)) continue;
    const key = `${assignment.engagementId}/${assignment.workstreamId ?? ""}`;
    const entry = placements.get(key) ?? {
      engagementId: assignment.engagementId,
      workstreamId: assignment.workstreamId,
      count: 0,
    };
    entry.count++;
    placements.set(key, entry);
  }
  const placementRows = [...placements.values()].sort(
    (a, b) =>
      byId(a.engagementId, b.engagementId) || byId(a.workstreamId ?? "", b.workstreamId ?? ""),
  );

  return (
    <>
      <Breadcrumbs trail={[{ label: "Departments", to: "/departments" }, { label: department.name }]} />
      <RecordLead
        title={department.name}
        department={department.departmentId}
        count={members.length}
        label={members.length === 1 ? "employee" : "employees"}
        to={"/people?department=" + department.departmentId}
      >
        {kindLabel(department.kind)} · {department.departmentId}
      </RecordLead>
      <Facts
        rows={[
          ["Head", <PersonLink id={department.headEmployeeId} />],
          [
            "Left this quarter",
            leftCount > 0 ? (
              <Link to={`/people?department=${department.departmentId}&status=left`}>{leftCount}</Link>
            ) : (
              "None"
            ),
          ],
        ]}
      />
      <OnThisPage />

      <h2 className="detail-heading">Headcount</h2>
      <Table>
        <caption>By level</caption>
        <tbody>
          {byLevel.map(([level, count]) => (
            <tr key={level}>
              <th scope="row" align="left">
                {JOB_LEVEL[level]}
              </th>
              <td align="right" className="member-share" style={departmentStyle(departmentId)}>
                <Headcount count={count} scale={members.length} />
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
      <Table>
        <caption>By staffing status</caption>
        <tbody>
          {byStatus.map(([status, count]) => (
            <tr key={status}>
              <th scope="row" align="left">
                <Link to={`/people?department=${department.departmentId}&status=${status}`}>
                  {STAFFING_STATUS[status]}
                </Link>
              </th>
              <td align="right" className="member-share" style={departmentStyle(departmentId)}>
                <Headcount count={count} scale={members.length} />
              </td>
            </tr>
          ))}
        </tbody>
      </Table>

      <h2 className="detail-heading">Managers</h2>
      <Table>
        <thead>
          <tr>
            <th scope="col">Manager</th>
            <th scope="col">Job title</th>
            <th scope="col" align="right">
              Direct reports
            </th>
          </tr>
        </thead>
        <tbody>
          {managers.map((manager) => (
            <tr key={manager.employeeId}>
              <td>
                <PersonLink id={manager.employeeId} />
              </td>
              <td>{manager.jobTitle}</td>
              <td align="right">{company.reportsByManager.get(manager.employeeId)?.length}</td>
            </tr>
          ))}
        </tbody>
      </Table>

      <h2 className="detail-heading">Systems it owns</h2>
      {systems.length === 0 ? (
        <None>Owns no systems.</None>
      ) : (
        <Table>
          <thead>
            <tr>
              <th scope="col">System</th>
              <th scope="col">Owner</th>
              <th scope="col">Tier</th>
              <th scope="col" align="right">
                Annual cost
              </th>
            </tr>
          </thead>
          <tbody>
            {systems.map((system) => (
              <tr key={system.systemId}>
                <td>
                  <SystemLink id={system.systemId} />
                </td>
                <td>
                  <PersonLink id={system.ownerEmployeeId} />
                </td>
                <td>{TIER[system.tier]}</td>
                <td align="right">{formatUsd(system.annualCostUsd)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      {department.kind === "practice" && (
        <>
          <h2 className="detail-heading">Client work</h2>
          {placementRows.length === 0 ? (
            <None>No one from this practice is on client work.</None>
          ) : (
            <Table>
              <thead>
                <tr>
                  <th scope="col">Engagement</th>
                  <th scope="col">Workstream</th>
                  <th scope="col" align="right">
                    People from this practice
                  </th>
                </tr>
              </thead>
              <tbody>
                {placementRows.map((row) => (
                  <tr key={`${row.engagementId}/${row.workstreamId}`}>
                    <td>
                      <EngagementLink id={row.engagementId} />
                    </td>
                    <td>{row.workstreamId ? <WorkstreamLink id={row.workstreamId} /> : "Engagement leadership"}</td>
                    <td align="right">{row.count}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </>
      )}
    </>
  );
}

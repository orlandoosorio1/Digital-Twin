import { useParams } from "react-router";
import { departmentStyle } from "../data/departmentColors";
import { Avatar } from "../components/Avatar";
import {
  DepartmentLink,
  EngagementLink,
  OfficeName,
  PersonLink,
  SystemLink,
  WorkstreamLink,
} from "../components/links";
import { Breadcrumbs, Facts, None, NotFound, usePageTitle } from "../components/Page";
import { ReportingLines } from "../components/ReportingLines";
import { CellText, Table } from "../components/Table";
import { duration, formatDate, lastDay } from "../data/dates";
import { EFFECT, JOB_LEVEL } from "../data/labels";
import type { Employee } from "../data/model";
import { deliveryReports, hasLeft, sortByName, statusLabel } from "../data/queries";
import { company } from "../data/snapshot";

export function Person() {
  const { employeeId = "" } = useParams();
  const employee = company.employeeById.get(employeeId);
  usePageTitle(employee?.displayName ?? "Not found");
  if (!employee) return <NotFound what="person" />;

  const manager = employee.managerId ? company.employeeById.get(employee.managerId) : undefined;
  const reports = sortByName(company.reportsByManager.get(employee.employeeId) ?? []);
  const assignments = company.assignmentsByEmployee.get(employee.employeeId) ?? [];
  const current = company.currentAssignmentByEmployee.get(employee.employeeId);
  const delivery = deliveryReports(employee.employeeId);
  const owned = company.systemsByOwner.get(employee.employeeId) ?? [];
  const accounts = [...(company.accountsByEmployee.get(employee.employeeId) ?? [])].sort((a, b) =>
    (company.systemById.get(a.systemId)?.name ?? "").localeCompare(company.systemById.get(b.systemId)?.name ?? ""),
  );
  const needs = current
    ? (company.needsByEngagement.get(current.engagementId) ?? []).filter(
        (need) => need.workstreamId === null || need.workstreamId === current.workstreamId,
      )
    : [];
  const left = hasLeft(employee);
  const tenureEnd = left && employee.employmentEnd ? employee.employmentEnd : company.snapshotDate;

  return (
    <>
      <Breadcrumbs trail={[{ label: "People", to: "/people" }, { label: employee.displayName }]} />
      <div className="profile bleed on-field" style={departmentStyle(employee.departmentId)}>
        <Avatar employee={employee} />
        <div>
          <span className="profile-department">{company.departmentById.get(employee.departmentId)?.name}</span>
          <h1>{employee.displayName}</h1>
          <p>
            {employee.jobTitle}{" "}
            <span className="profile-meta">
              {employee.employeeId} · {statusLabel(employee)}
            </span>
          </p>
        </div>
      </div>

      <Facts
        rows={[
          ["Department", <DepartmentLink id={employee.departmentId} />],
          ["Level", JOB_LEVEL[employee.jobLevel]],
          ["Specialty", employee.specialty],
          ["Office", <OfficeName id={employee.officeId} />],
          ["Started", `${formatDate(employee.employmentStart)} (${duration(employee.employmentStart, tenureEnd)})`],
          ["Last day", employee.employmentEnd ? formatDate(lastDay(employee.employmentEnd)) : undefined],
        ]}
      />

      <section className="record-section">
        <h2 className="detail-heading">Reporting</h2>
        <ReportingLines employee={employee} />
        <h3>Line management</h3>
        <Facts
          rows={[
            ["Manager", employee.managerId ? <PersonLink id={employee.managerId} /> : "None: heads the firm"],
            ["Manager's manager", manager?.managerId ? <PersonLink id={manager.managerId} /> : undefined],
          ]}
        />
        <p>{reports.length === 0 ? "No direct reports." : `${reports.length} direct reports:`}</p>
        {reports.length > 0 && <PeopleList people={reports} />}

        <h3>Delivery</h3>
        {assignments.length === 0 ? (
          <None>No client assignments.</None>
        ) : (
          <Table>
            <thead>
              <tr>
                <th scope="col">Engagement</th>
                <th scope="col">Workstream</th>
                <th scope="col">Role</th>
                <th scope="col">Delivery manager</th>
                <th scope="col">Started</th>
                <th scope="col">Ends</th>
              </tr>
            </thead>
            <tbody>
              {assignments.map((assignment) => (
                <tr key={assignment.assignmentId}>
                  <td>
                    <EngagementLink id={assignment.engagementId} />
                  </td>
                  <td>
                    {assignment.workstreamId ? <WorkstreamLink id={assignment.workstreamId} /> : "Whole engagement"}
                  </td>
                  <td>
                    <CellText value={assignment.projectRole} />
                  </td>
                  <td>
                    <PersonLink id={assignment.deliveryManagerId} />
                  </td>
                  <td>{formatDate(assignment.startDate)}</td>
                  <td>{assignment.endDate ? `Last day ${formatDate(lastDay(assignment.endDate))}` : "Open-ended"}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        {delivery.length > 0 && (
          <>
            <p>{delivery.length} people name them as delivery manager:</p>
            <PeopleList people={sortByName(delivery.flatMap((a) => company.employeeById.get(a.employeeId) ?? []))} />
          </>
        )}
      </section>

      <section className="record-section">
        <h2 className="detail-heading">Systems</h2>
        <h3>Owns</h3>
        {owned.length === 0 ? (
          <None>Owns no systems.</None>
        ) : (
          <ul>
            {owned.map((system) => (
              <li key={system.systemId}>
                <SystemLink id={system.systemId} />
              </li>
            ))}
          </ul>
        )}

        <h3>Has an account on</h3>
        {accounts.length === 0 ? (
          <None>No accounts.</None>
        ) : (
          <Table>
            <thead>
              <tr>
                <th scope="col">System</th>
                <th scope="col">Last used</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((account) => (
                <tr key={account.systemId}>
                  <td>
                    <SystemLink id={account.systemId} />
                  </td>
                  <td>{account.lastActiveDate ? formatDate(account.lastActiveDate) : "Never"}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}

        <h3>Their client work needs</h3>
        {needs.length === 0 ? (
          <None>{current ? "No systems recorded for this work." : "Not on client work."}</None>
        ) : (
          <Table>
            <thead>
              <tr>
                <th scope="col">System</th>
                <th scope="col">Needed by</th>
                <th scope="col">If it is down</th>
                <th scope="col">Why</th>
              </tr>
            </thead>
            <tbody>
              {needs.map((need) => (
                <tr key={`${need.systemId}-${need.workstreamId}`}>
                  <td>
                    <SystemLink id={need.systemId} />
                  </td>
                  <td>{need.workstreamId ? <WorkstreamLink id={need.workstreamId} /> : "Whole engagement"}</td>
                  <td>{EFFECT[need.effect]}</td>
                  <td>
                    <CellText value={need.reason} />
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </section>
    </>
  );
}

function PeopleList({ people }: { people: Employee[] }) {
  return (
    <ul>
      {people.map((person) => (
        <li key={person.employeeId}>
          <PersonLink id={person.employeeId} />, {person.jobTitle}
        </li>
      ))}
    </ul>
  );
}

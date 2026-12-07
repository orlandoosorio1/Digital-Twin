import { Link } from "react-router";
import { DepartmentLink, EngagementLink, PersonLink } from "../components/links";
import { Facts, usePageTitle } from "../components/Page";
import { formatLongDate } from "../data/dates";
import { formatCount, formatUsd } from "../data/labels";
import { activeTeam, practiceMix } from "../data/queries";
import { company } from "../data/snapshot";

export function Overview() {
  const { manifest, employed, leavers, departments, engagements, systems, offices } = company;
  usePageTitle("Overview");

  const practices = departments.filter((d) => d.kind === "practice");
  const contractValue = engagements.reduce((sum, e) => sum + e.contractValueUsd, 0);
  const softwareCost = systems.reduce((sum, s) => sum + s.annualCostUsd, 0);
  const onClientWork = new Set(company.activeAssignments.map((a) => a.employeeId)).size;
  const headcount = (departmentId: string) =>
    (company.employeesByDepartment.get(departmentId) ?? []).filter(company.isEmployed).length;

  return (
    <>
      <h1>{manifest.companyName}</h1>
      <p>
        A {formatCount(employed.length)}-person consulting firm with {practices.length} client practices and{" "}
        {departments.length - practices.length} internal departments, working from {offices.length - 1} offices and
        remotely. This explorer shows the firm as it stood on {formatLongDate(company.snapshotDate)}: who works
        here and for whom, the client engagements they deliver, and the systems the work runs on.
      </p>

      <h2>At a glance</h2>
      <Facts
        variant="tiles"
        rows={[
          [
            "Employees",
            <>
              {formatCount(employed.length)}, of whom {formatCount(onClientWork)} are on client work.{" "}
              <Link to="/people?status=left">{leavers.length} left this quarter</Link>.
            </>,
          ],
          [
            "Departments",
            <>
              <Link to="/departments">{departments.length}</Link>: {practices.length} client practices and{" "}
              {departments.length - practices.length} internal
            </>,
          ],
          [
            "Client engagements",
            <>
              <Link to="/engagements">{engagements.length}</Link>, worth {formatUsd(contractValue)} in contract value
            </>,
          ],
          [
            "Systems",
            <>
              <Link to="/systems">{systems.length}</Link>, costing {formatUsd(softwareCost)} a year
            </>,
          ],
        ]}
      />

      <h2>Client engagements</h2>
      <table>
        <thead>
          <tr>
            <th>Engagement</th>
            <th>Client</th>
            <th>Partner</th>
            <th align="right">Team</th>
            <th>People by practice</th>
          </tr>
        </thead>
        <tbody>
          {engagements.map((engagement) => {
            const mix = [...practiceMix(engagement.engagementId)].sort((a, b) => b[1] - a[1]);
            return (
              <tr key={engagement.engagementId}>
                <td>
                  <EngagementLink id={engagement.engagementId} />
                </td>
                <td>{company.clientById.get(engagement.clientId)?.name}</td>
                <td>
                  <PersonLink id={engagement.partnerEmployeeId} />
                </td>
                <td align="right">{activeTeam(engagement.engagementId).length}</td>
                <td>
                  {mix.map(([departmentId, count], index) => (
                    <span key={departmentId}>
                      {index > 0 && ", "}
                      <DepartmentLink id={departmentId} /> {count}
                    </span>
                  ))}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <h2>Departments</h2>
      <table>
        <thead>
          <tr>
            <th>Department</th>
            <th>Kind</th>
            <th>Head</th>
            <th align="right">Headcount</th>
          </tr>
        </thead>
        <tbody>
          {departments.map((department) => (
            <tr key={department.departmentId}>
              <td>
                <DepartmentLink id={department.departmentId} />
              </td>
              <td>{department.kind === "practice" ? "Client practice" : "Internal"}</td>
              <td>
                <PersonLink id={department.headEmployeeId} />
              </td>
              <td align="right">{headcount(department.departmentId)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

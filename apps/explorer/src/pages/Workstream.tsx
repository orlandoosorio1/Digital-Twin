import { useParams } from "react-router";
import { DepartmentLink, EngagementLink, PersonLink, SystemLink } from "../components/links";
import { Breadcrumbs, Facts, None, NotFound, usePageTitle } from "../components/Page";
import { formatDate, lastDay } from "../data/dates";
import { EFFECT } from "../data/labels";
import type { Assignment } from "../data/model";
import { activeTeam, hasLeft } from "../data/queries";
import { company } from "../data/snapshot";

export function Workstream() {
  const { workstreamId = "" } = useParams();
  const workstream = company.workstreamById.get(workstreamId);
  usePageTitle(workstream?.name ?? "Not found");
  if (!workstream) return <NotFound what="workstream" />;

  const engagement = company.engagementById.get(workstream.engagementId);
  const name = (a: Assignment) => company.employeeById.get(a.employeeId)?.displayName ?? "";
  // The lead first, then everyone else by name.
  const roster = activeTeam(workstream.engagementId, workstream.workstreamId).sort(
    (a, b) =>
      Number(b.employeeId === workstream.leadEmployeeId) - Number(a.employeeId === workstream.leadEmployeeId) ||
      name(a).localeCompare(name(b)),
  );
  const departed = (company.assignmentsByWorkstream.get(workstream.workstreamId) ?? []).filter((a) => {
    const employee = company.employeeById.get(a.employeeId);
    return employee !== undefined && hasLeft(employee);
  });
  const needs = (company.needsByEngagement.get(workstream.engagementId) ?? []).filter(
    (need) => need.workstreamId === null || need.workstreamId === workstream.workstreamId,
  );

  return (
    <>
      <Breadcrumbs
        trail={[
          { label: "Engagements", to: "/engagements" },
          { label: engagement?.name ?? workstream.engagementId, to: `/engagements/${workstream.engagementId}` },
          { label: workstream.name },
        ]}
      />
      <h1>{workstream.name}</h1>
      <p>{workstream.purpose}</p>
      <Facts
        rows={[
          ["Engagement", <EngagementLink id={workstream.engagementId} />],
          ["Practice", <DepartmentLink id={workstream.departmentId} />],
          ["Lead", <PersonLink id={workstream.leadEmployeeId} />],
          ["Contributor role", workstream.contributorRole],
          ["Specialties it accepts", workstream.eligibleSpecialties.join(", ")],
        ]}
      />

      <h2>Team</h2>
      <p>{roster.length} people on December 31.</p>
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Role</th>
            <th>Delivery manager</th>
            <th>Started</th>
          </tr>
        </thead>
        <tbody>
          {roster.map((assignment) => (
            <tr key={assignment.assignmentId}>
              <td>
                <PersonLink id={assignment.employeeId} />
              </td>
              <td>{assignment.projectRole}</td>
              <td>
                <PersonLink id={assignment.deliveryManagerId} />
              </td>
              <td>{formatDate(assignment.startDate)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Left the firm while on this workstream</h2>
      {departed.length === 0 ? (
        <None />
      ) : (
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Role</th>
              <th>Last day</th>
            </tr>
          </thead>
          <tbody>
            {departed.map((assignment) => (
              <tr key={assignment.assignmentId}>
                <td>
                  <PersonLink id={assignment.employeeId} />
                </td>
                <td>{assignment.projectRole}</td>
                <td>{assignment.endDate ? formatDate(lastDay(assignment.endDate)) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2>Systems the work needs</h2>
      {needs.length === 0 ? (
        <None>No systems recorded.</None>
      ) : (
        <table>
          <thead>
            <tr>
              <th>System</th>
              <th>Recorded for</th>
              <th>If it is down</th>
              <th>Why</th>
            </tr>
          </thead>
          <tbody>
            {needs.map((need) => (
              <tr key={`${need.systemId}-${need.workstreamId}`}>
                <td>
                  <SystemLink id={need.systemId} />
                </td>
                <td>{need.workstreamId ? "This workstream" : "The whole engagement team"}</td>
                <td>{EFFECT[need.effect]}</td>
                <td>{need.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}

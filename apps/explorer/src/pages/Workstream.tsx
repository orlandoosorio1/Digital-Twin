import { Avatar } from "../components/Avatar";
import { OnThisPage } from "../components/OnThisPage";
import { useParams } from "react-router";
import { DepartmentLink, EngagementLink, PersonLink, SystemLink } from "../components/links";
import { RecordLead, Breadcrumbs, Facts, None, NotFound, usePageTitle } from "../components/Page";
import { CellText, Table } from "../components/Table";
import { formatDate, lastDay } from "../data/dates";
import { EFFECT } from "../data/labels";
import type { Assignment } from "../data/model";
import { byName } from "../data/order";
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
      byName(name(a), name(b), a.employeeId, b.employeeId),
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
      <RecordLead
        title={workstream.name}
        department={workstream.departmentId}
        count={roster.length}
        label="on the team on December 31"
      >
        {workstream.purpose}
      </RecordLead>
      <Facts
        rows={[
          ["Engagement", <EngagementLink id={workstream.engagementId} />],
          ["Practice", <DepartmentLink id={workstream.departmentId} />],
          ["Lead", <PersonLink id={workstream.leadEmployeeId} />],
          ["Contributor role", workstream.contributorRole],
          ["Specialties it accepts", workstream.eligibleSpecialties.join(", ")],
        ]}
      />
      <OnThisPage />

      <section className="record-section">
        <h2 className="detail-heading">Team</h2>
        <Table>
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Role</th>
              <th scope="col">Delivery manager</th>
              <th scope="col">Started</th>
            </tr>
          </thead>
          <tbody>
            {roster.map((assignment) => (
              <tr key={assignment.assignmentId}>
                <td>
                  <div className="roster-person">
                    <Avatar employee={company.employeeById.get(assignment.employeeId)!} />
                    <PersonLink id={assignment.employeeId} />
                  </div>
                </td>
                <td>
                  <CellText value={assignment.projectRole} />
                </td>
                <td>
                  <PersonLink id={assignment.deliveryManagerId} />
                </td>
                <td>{formatDate(assignment.startDate)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </section>

      <section className="record-section">
        <h2 className="detail-heading">Left the firm while on this workstream</h2>
        {departed.length === 0 ? (
          <None />
        ) : (
          <Table>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Role</th>
                <th scope="col">Last day</th>
              </tr>
            </thead>
            <tbody>
              {departed.map((assignment) => (
                <tr key={assignment.assignmentId}>
                  <td>
                    <PersonLink id={assignment.employeeId} />
                  </td>
                  <td>
                    <CellText value={assignment.projectRole} />
                  </td>
                  <td>{assignment.endDate ? formatDate(lastDay(assignment.endDate)) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </section>

      <section className="record-section">
        <h2 className="detail-heading">Systems the work needs</h2>
        {needs.length === 0 ? (
          <None>No systems recorded.</None>
        ) : (
          <Table>
            <thead>
              <tr>
                <th scope="col">System</th>
                <th scope="col">Recorded for</th>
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
                  <td>{need.workstreamId ? "This workstream" : "The whole engagement team"}</td>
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

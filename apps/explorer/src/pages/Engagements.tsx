import type { CSSProperties } from "react";
import { DepartmentLink, EngagementLink } from "../components/links";
import { usePageTitle } from "../components/Page";
import { Table } from "../components/Table";
import { BILLING_TYPE, formatUsd } from "../data/labels";
import { activeTeam, deliveryPeriod, progress } from "../data/queries";
import { departmentStyle } from "../data/departmentColors";
import { company } from "../data/snapshot";

export function Engagements() {
  usePageTitle("Engagements");
  return (
    <>
      <header className="index-lead on-field bleed" data-rise="">
        <h1>Engagements</h1>
        <p>{company.engagements.length} client engagements and their delivery teams, commercial terms and progress.</p>
        <div className="distribution" role="img" aria-label="Team sizes in table order, coloured by lead practice">
          {company.engagements.map((e, index) => {
            const size = activeTeam(e.engagementId).length;
            return (
              <span
                key={e.engagementId}
                title={e.name + " · " + size}
                style={{ ...departmentStyle(e.leadDepartmentId), flexGrow: size, "--segment": index } as CSSProperties}
              />
            );
          })}
        </div>
      </header>
      <Table>
        <thead>
          <tr>
            <th scope="col">Engagement</th>
            <th scope="col">Code</th>
            <th scope="col">Client</th>
            <th scope="col">Industry</th>
            <th scope="col">Lead practice</th>
            <th scope="col">Delivery period</th>
            <th scope="col" align="right">
              Team
            </th>
            <th scope="col">Billing</th>
            <th scope="col" align="right">
              Contract value
            </th>
            <th scope="col">Progress</th>
          </tr>
        </thead>
        <tbody>
          {company.engagements.map((engagement) => {
            const client = company.clientById.get(engagement.clientId);
            return (
              <tr key={engagement.engagementId} style={departmentStyle(engagement.leadDepartmentId)}>
                <td>
                  <EngagementLink id={engagement.engagementId} />
                </td>
                <td>{engagement.engagementCode}</td>
                <td>{client?.name}</td>
                <td>{client?.industry}</td>
                <td>
                  <DepartmentLink id={engagement.leadDepartmentId} />
                </td>
                <td>{deliveryPeriod(engagement)}</td>
                <td className="team-size" align="right">
                  {activeTeam(engagement.engagementId).length}
                </td>
                <td>{BILLING_TYPE[engagement.billingType]}</td>
                <td align="right">{formatUsd(engagement.contractValueUsd)}</td>
                <td>{progress(engagement) ?? "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </Table>
    </>
  );
}

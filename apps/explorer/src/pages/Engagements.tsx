import type { CSSProperties } from "react";
import { DepartmentLink, EngagementLink } from "../components/links";
import { usePageTitle } from "../components/Page";
import { Table } from "../components/Table";
import { BILLING_TYPE, formatUsd } from "../data/labels";
import { activeTeam, deliveryPeriod, progress } from "../data/queries";
import { departmentStyle } from "../data/departmentColors";
import { company } from "../data/snapshot";

const engagementColumns = [
  "Engagement",
  "Code",
  "Client",
  "Industry",
  "Lead practice",
  "Delivery period",
  "Team",
  "Billing",
  "Contract value",
  "Progress",
] as const;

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
      <Table columns={engagementColumns} alignRight={[6, 8]}>
        <tbody>
          {company.engagements.map((engagement) => {
            const client = company.clientById.get(engagement.clientId);
            return (
              <tr key={engagement.engagementId} style={departmentStyle(engagement.leadDepartmentId)}>
                <td>
                  <EngagementLink id={engagement.engagementId} />
                </td>
                <td data-label={engagementColumns[1]}>{engagement.engagementCode}</td>
                <td data-label={engagementColumns[2]}>{client?.name}</td>
                <td data-label={engagementColumns[3]}>{client?.industry}</td>
                <td data-label={engagementColumns[4]}>
                  <DepartmentLink id={engagement.leadDepartmentId} />
                </td>
                <td data-label={engagementColumns[5]}>{deliveryPeriod(engagement)}</td>
                <td data-label={engagementColumns[6]} className="team-size" align="right">
                  {activeTeam(engagement.engagementId).length}
                </td>
                <td data-label={engagementColumns[7]}>{BILLING_TYPE[engagement.billingType]}</td>
                <td data-label={engagementColumns[8]} align="right">{formatUsd(engagement.contractValueUsd)}</td>
                <td data-label={engagementColumns[9]}>{progress(engagement) ?? "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </Table>
    </>
  );
}

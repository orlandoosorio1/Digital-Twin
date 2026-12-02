import { DepartmentLink, EngagementLink } from "../components/links";
import { usePageTitle } from "../components/Page";
import { BILLING_TYPE, formatUsd } from "../data/labels";
import { activeTeam, deliveryPeriod, progress } from "../data/queries";
import { company } from "../data/snapshot";

export function Engagements() {
  usePageTitle("Engagements");
  return (
    <>
      <h1>Engagements</h1>
      <table>
        <thead>
          <tr>
            <th>Engagement</th>
            <th>Code</th>
            <th>Client</th>
            <th>Industry</th>
            <th>Lead practice</th>
            <th>Delivery period</th>
            <th align="right">Team</th>
            <th>Billing</th>
            <th align="right">Contract value</th>
            <th>Progress</th>
          </tr>
        </thead>
        <tbody>
          {company.engagements.map((engagement) => {
            const client = company.clientById.get(engagement.clientId);
            return (
              <tr key={engagement.engagementId}>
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
                <td align="right">{activeTeam(engagement.engagementId).length}</td>
                <td>{BILLING_TYPE[engagement.billingType]}</td>
                <td align="right">{formatUsd(engagement.contractValueUsd)}</td>
                <td>{progress(engagement) ?? "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}

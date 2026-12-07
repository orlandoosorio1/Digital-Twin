import { DepartmentLink, EngagementLink } from "../components/links";
import { usePageTitle } from "../components/Page";
import { Table } from "../components/Table";
import { BILLING_TYPE, formatUsd } from "../data/labels";
import { activeTeam, deliveryPeriod, progress } from "../data/queries";
import { company } from "../data/snapshot";

export function Engagements() {
  usePageTitle("Engagements");
  return (
    <>
      <h1>Engagements</h1>
      <p>{company.engagements.length} client engagements and their delivery teams, commercial terms and progress.</p>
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
      </Table>
    </>
  );
}

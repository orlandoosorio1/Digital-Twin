import { OnThisPage } from "../components/OnThisPage";
import { useParams } from "react-router";
import { DepartmentLink, EngagementLink, PersonLink, SystemLink, WorkstreamLink } from "../components/links";
import { RecordLead, Breadcrumbs, Facts, None, NotFound, usePageTitle } from "../components/Page";
import { CellText, Table } from "../components/Table";
import { formatDate } from "../data/dates";
import { EFFECT, formatCount, formatPercent, formatUsd, PRICING_MODEL, TIER } from "../data/labels";
import type { Dependency } from "../data/model";
import { recentSince } from "../data/queries";
import { company } from "../data/snapshot";

export function System() {
  const { systemId = "" } = useParams();
  const system = company.systemById.get(systemId);
  usePageTitle(system?.name ?? "Not found");
  if (!system) return <NotFound what="system" />;

  const name = (id: string) => company.employeeById.get(id)?.displayName ?? id;
  const accounts = [...(company.accountsBySystem.get(system.systemId) ?? [])].sort((a, b) =>
    name(a.employeeId).localeCompare(name(b.employeeId)),
  );
  const recentlyUsed = accounts.filter((a) => a.lastActiveDate !== null && a.lastActiveDate >= recentSince).length;
  const neverUsed = accounts.filter((a) => a.lastActiveDate === null).length;
  const neededBy = company.needsBySystem.get(system.systemId) ?? [];
  const dependsOn = company.dependenciesOf.get(system.systemId) ?? [];
  const dependents = company.dependentsOf.get(system.systemId) ?? [];

  return (
    <>
      <Breadcrumbs trail={[{ label: "Systems", to: "/systems" }, { label: system.name }]} />
      <RecordLead
        title={system.name}
        department={system.ownerDepartmentId}
        count={accounts.length}
        label="account holders"
      >
        {system.purpose}
      </RecordLead>
      <Facts
        rows={[
          ["ID", system.systemId],
          ["Capability", system.capability],
          ["Tier", TIER[system.tier]],
        ]}
      />
      <OnThisPage />

      <section className="record-section">
        <h2 className="detail-heading">Owner</h2>
        <Facts
          rows={[
            ["Business owner", <PersonLink id={system.ownerEmployeeId} />],
            ["Owning department", <DepartmentLink id={system.ownerDepartmentId} />],
          ]}
        />
      </section>

      <section className="record-section account-use">
        <h2 className="detail-heading">Accounts</h2>
        <Facts
          rows={[
            ["Account holders", formatCount(accounts.length)],
            [`Used since ${formatDate(recentSince)}`, formatCount(recentlyUsed)],
            ["Never used", formatCount(neverUsed)],
          ]}
        />
        {accounts.length > 0 && (
          <div className="usage">
            <div>
              <i style={{ width: (100 * recentlyUsed) / accounts.length + "%" }} />
            </div>
            {formatPercent(recentlyUsed / accounts.length)} used since {formatDate(recentSince)}
          </div>
        )}
      </section>

      <section className="record-section">
        <h2 className="detail-heading">Client work that needs it</h2>
        {neededBy.length === 0 ? (
          <None>No engagement records a need for it.</None>
        ) : (
          <Table>
            <thead>
              <tr>
                <th scope="col">Engagement</th>
                <th scope="col">Workstream</th>
                <th scope="col">If it is down</th>
                <th scope="col">Why</th>
              </tr>
            </thead>
            <tbody>
              {neededBy.map((need) => (
                <tr key={`${need.engagementId}-${need.workstreamId}`}>
                  <td>
                    <EngagementLink id={need.engagementId} />
                  </td>
                  <td>{need.workstreamId ? <WorkstreamLink id={need.workstreamId} /> : "Whole team"}</td>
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

      <section className="record-section">
        <h2 className="detail-heading">Contract</h2>
        <Facts
          rows={[
            ["Vendor", system.vendor],
            ["Pricing", PRICING_MODEL[system.pricingModel]],
            ["Annual cost", formatUsd(system.annualCostUsd)],
            ["Seats bought", system.seatsPurchased === null ? "Not sold by seat" : formatCount(system.seatsPurchased)],
            ["Renews", system.renewalDate ? formatDate(system.renewalDate) : "No contract to renew"],
            ["Cancellation notice", system.noticeDays === null ? undefined : `${system.noticeDays} days`],
            ["Last day to give notice", system.cancelByDate ? formatDate(system.cancelByDate) : undefined],
          ]}
        />
      </section>

      <section className="record-section">
        <h2 className="detail-heading">Dependencies</h2>
        <h3>It depends on</h3>
        <DependencyTable rows={dependsOn} show="dependsOnSystemId" empty="Depends on no other system." />
        <h3>Systems that depend on it</h3>
        <DependencyTable rows={dependents} show="systemId" empty="No system depends on it." />
      </section>

      <section className="record-section">
        <h2 className="detail-heading">Account holders</h2>
        {accounts.length === 0 ? (
          <None>No accounts.</None>
        ) : (
          <Table>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Department</th>
                <th scope="col">Last used</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((account) => {
                const holder = company.employeeById.get(account.employeeId);
                return (
                  <tr key={account.employeeId}>
                    <td>
                      <PersonLink id={account.employeeId} />
                    </td>
                    <td>{holder ? <DepartmentLink id={holder.departmentId} /> : "—"}</td>
                    <td>{account.lastActiveDate ? formatDate(account.lastActiveDate) : "Never"}</td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </section>
    </>
  );
}

function DependencyTable({
  rows,
  show,
  empty,
}: {
  rows: Dependency[];
  show: "systemId" | "dependsOnSystemId";
  empty: string;
}) {
  if (rows.length === 0) return <None>{empty}</None>;
  return (
    <Table>
      <thead>
        <tr>
          <th scope="col">System</th>
          <th scope="col">If the dependency is down</th>
          <th scope="col">Why</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={`${row.systemId}-${row.dependsOnSystemId}`}>
            <td>
              <SystemLink id={row[show]} />
            </td>
            <td>{row.effect === "stops" ? "Stops the dependent system" : "Slows the dependent system"}</td>
            <td>
              <CellText value={row.note} />
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

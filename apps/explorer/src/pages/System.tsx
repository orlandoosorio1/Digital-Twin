import { useParams } from "react-router";
import { DepartmentLink, EngagementLink, PersonLink, SystemLink, WorkstreamLink } from "../components/links";
import { Breadcrumbs, Facts, None, NotFound, usePageTitle } from "../components/Page";
import { formatDate } from "../data/dates";
import { EFFECT, formatCount, formatUsd, PRICING_MODEL, TIER } from "../data/labels";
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
      <h1>{system.name}</h1>
      <p>{system.purpose}</p>
      <Facts
        rows={[
          ["ID", system.systemId],
          ["Capability", system.capability],
          ["Tier", TIER[system.tier]],
        ]}
      />

      <h2>Owner</h2>
      <Facts
        rows={[
          ["Business owner", <PersonLink id={system.ownerEmployeeId} />],
          ["Owning department", <DepartmentLink id={system.ownerDepartmentId} />],
        ]}
      />

      <h2>Accounts</h2>
      <Facts
        rows={[
          ["Account holders", formatCount(accounts.length)],
          [`Used since ${formatDate(recentSince)}`, formatCount(recentlyUsed)],
          ["Never used", formatCount(neverUsed)],
        ]}
      />

      <h2>Client work that needs it</h2>
      {neededBy.length === 0 ? (
        <None>No engagement records a need for it.</None>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Engagement</th>
              <th>Workstream</th>
              <th>If it is down</th>
              <th>Why</th>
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
                <td>{need.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2>Contract</h2>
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

      <h2>Dependencies</h2>
      <h3>It depends on</h3>
      <DependencyTable rows={dependsOn} show="dependsOnSystemId" empty="Depends on no other system." />
      <h3>Systems that depend on it</h3>
      <DependencyTable rows={dependents} show="systemId" empty="No system depends on it." />

      <h2>Account holders</h2>
      {accounts.length === 0 ? (
        <None>No accounts.</None>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Department</th>
              <th>Last used</th>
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
        </table>
      )}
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
    <table>
      <thead>
        <tr>
          <th>System</th>
          <th>If the dependency is down</th>
          <th>Why</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={`${row.systemId}-${row.dependsOnSystemId}`}>
            <td>
              <SystemLink id={row[show]} />
            </td>
            <td>{row.effect === "stops" ? "Stops the dependent system" : "Slows the dependent system"}</td>
            <td>{row.note}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

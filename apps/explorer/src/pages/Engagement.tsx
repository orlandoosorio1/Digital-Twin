import { Link, useParams } from "react-router";
import { DepartmentLink, PersonLink, SystemLink, WorkstreamLink } from "../components/links";
import { Breadcrumbs, Facts, None, NotFound, usePageTitle } from "../components/Page";
import { daysBetween, formatDate, formatMonth } from "../data/dates";
import {
  BILLING_TYPE,
  EFFECT,
  formatPercent,
  formatUsd,
  formatUsdCents,
  INVOICE_STATUS,
  MILESTONE_STATUS,
  WORK_ENVIRONMENT,
} from "../data/labels";
import type { Invoice } from "../data/model";
import { activeTeam, deliveryPeriod, practiceMix, progress } from "../data/queries";
import { company } from "../data/snapshot";

export function Engagement() {
  const { engagementId = "" } = useParams();
  const engagement = company.engagementById.get(engagementId);
  usePageTitle(engagement?.name ?? "Not found");
  if (!engagement) return <NotFound what="engagement" />;

  const client = company.clientById.get(engagement.clientId);
  const sponsor = company.sponsorById.get(engagement.sponsorId);
  const workstreams = company.workstreamsByEngagement.get(engagement.engagementId) ?? [];
  const team = activeTeam(engagement.engagementId);
  const mix = practiceMix(engagement.engagementId);
  const planned = (company.plannedByEngagement.get(engagement.engagementId) ?? []).filter(
    (row) => row.plannedCount > 0 || mix.has(row.departmentId),
  );
  const milestones = company.milestonesByEngagement.get(engagement.engagementId) ?? [];
  const invoices = company.invoicesByEngagement.get(engagement.engagementId) ?? [];
  const needs = company.needsByEngagement.get(engagement.engagementId) ?? [];
  const elapsed =
    daysBetween(engagement.startDate, company.snapshotDate) / daysBetween(engagement.startDate, engagement.endDate);
  const isFixedFee = engagement.billingType === "fixed_fee";
  const issued = invoices.filter((invoice) => invoice.status !== "scheduled");

  return (
    <>
      <Breadcrumbs trail={[{ label: "Engagements", to: "/engagements" }, { label: engagement.name }]} />
      <h1>{engagement.name}</h1>
      <p>
        {engagement.engagementId} · {engagement.engagementCode} · {deliveryPeriod(engagement)}
      </p>

      <h2>Client</h2>
      <Facts
        rows={[
          ["Client", client?.name],
          ["Industry", client?.industry],
          ["Sponsor", sponsor ? `${sponsor.displayName}, ${sponsor.jobTitle}` : undefined],
          ["Working environment", WORK_ENVIRONMENT[engagement.workEnvironment]],
        ]}
      />

      <h2>Leadership</h2>
      <Facts
        rows={[
          ["Accountable partner", <PersonLink id={engagement.partnerEmployeeId} />],
          ["Delivery lead", <PersonLink id={engagement.deliveryLeadEmployeeId} />],
          ["Lead practice", <DepartmentLink id={engagement.leadDepartmentId} />],
        ]}
      />

      <h2>Scope</h2>
      <p>{engagement.scope}</p>
      <p>
        <Link to={`/documents/${engagement.engagementId}`}>Read the statement of work</Link>
      </p>

      <h2>Status</h2>
      <Facts
        rows={[
          [`Position at ${formatDate(engagement.statusDate)}`, engagement.decemberPosition],
          ["Progress", progress(engagement) ?? undefined],
          ["Next milestone", `${engagement.nextMilestone} (${formatDate(engagement.nextMilestoneDate)})`],
          ["Schedule elapsed", formatPercent(Math.min(Math.max(elapsed, 0), 1))],
        ]}
      />

      <h2>Workstreams</h2>
      <table>
        <thead>
          <tr>
            <th>Workstream</th>
            <th>Practice</th>
            <th>Lead</th>
            <th align="right">Team</th>
          </tr>
        </thead>
        <tbody>
          {workstreams.map((workstream) => (
            <tr key={workstream.workstreamId}>
              <td>
                <WorkstreamLink id={workstream.workstreamId} />
              </td>
              <td>
                <DepartmentLink id={workstream.departmentId} />
              </td>
              <td>
                <PersonLink id={workstream.leadEmployeeId} />
              </td>
              <td align="right">{activeTeam(engagement.engagementId, workstream.workstreamId).length}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Staffing</h2>
      <p>{team.length} people on the engagement, counted by home practice, against the staffing plan.</p>
      <table>
        <thead>
          <tr>
            <th>Practice</th>
            <th align="right">Planned</th>
            <th align="right">On the team</th>
          </tr>
        </thead>
        <tbody>
          {planned.map((row) => (
            <tr key={row.departmentId}>
              <td>
                <DepartmentLink id={row.departmentId} />
              </td>
              <td align="right">{row.plannedCount}</td>
              <td align="right">{mix.get(row.departmentId) ?? 0}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Commercial terms</h2>
      <Facts
        rows={[
          ["Billing", BILLING_TYPE[engagement.billingType]],
          [isFixedFee ? "Fixed fee" : "Not-to-exceed value", formatUsd(engagement.contractValueUsd)],
          [
            "Rate discount",
            engagement.rateDiscountPct === null ? undefined : `${engagement.rateDiscountPct}% off the standard rate card`,
          ],
          ["Payment terms", `Net ${engagement.paymentTermsDays} days`],
          [
            "Invoiced in 2026",
            `${formatUsdCents(issued.reduce((sum, i) => sum + i.amountUsd, 0))} across ${issued.length} invoices`,
          ],
        ]}
      />

      {milestones.length > 0 && (
        <>
          <h3>Milestones</h3>
          <table>
            <thead>
              <tr>
                <th>Milestone</th>
                <th>Planned</th>
                <th align="right">Amount</th>
                <th>Status</th>
                <th>Accepted</th>
              </tr>
            </thead>
            <tbody>
              {milestones.map((milestone) => (
                <tr key={milestone.milestoneId}>
                  <td>{milestone.name}</td>
                  <td>{formatDate(milestone.plannedDate)}</td>
                  <td align="right">{formatUsd(milestone.amountUsd)}</td>
                  <td>{MILESTONE_STATUS[milestone.status]}</td>
                  <td>{formatDate(milestone.achievedDate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <h3>Invoices</h3>
      {invoices.length === 0 ? (
        <None>No invoices yet.</None>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Invoice</th>
              <th>For</th>
              <th align="right">Hours</th>
              <th align="right">Amount</th>
              <th>Issued</th>
              <th>Due</th>
              <th>Paid</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((invoice) => (
              <tr key={invoice.invoiceId}>
                <td>{invoice.invoiceId}</td>
                <td>{invoiceBasis(invoice)}</td>
                <td align="right">{invoice.billedHours?.toLocaleString("en-US") ?? "—"}</td>
                <td align="right">{formatUsdCents(invoice.amountUsd)}</td>
                <td>{formatDate(invoice.issueDate)}</td>
                <td>{formatDate(invoice.dueDate)}</td>
                <td>{formatDate(invoice.paidDate)}</td>
                <td>{INVOICE_STATUS[invoice.status]}</td>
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
              <th>Needed by</th>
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
                <td>{need.workstreamId ? <WorkstreamLink id={need.workstreamId} /> : "Whole team"}</td>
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

/** "Time in March 2026" or the milestone's name. */
function invoiceBasis(invoice: Invoice): string {
  if (invoice.basis === "time" && invoice.periodStart) return `Time in ${formatMonth(invoice.periodStart)}`;
  const milestone = invoice.milestoneId ? company.milestoneById.get(invoice.milestoneId) : undefined;
  return milestone ? `Milestone: ${milestone.name}` : "Milestone";
}

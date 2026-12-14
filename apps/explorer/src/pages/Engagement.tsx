import { TeamPlate } from "../components/EngagementConstellations";
import { OnThisPage } from "../components/OnThisPage";
import { Link, useParams } from "react-router";
import { DepartmentLink, PersonLink, SystemLink, WorkstreamLink } from "../components/links";
import { Breadcrumbs, Facts, None, NotFound, usePageTitle } from "../components/Page";
import { CellText, Table } from "../components/Table";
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
import { departmentStyle } from "../data/departmentColors";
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
      <div className="engagement-lead on-field bleed" style={departmentStyle(engagement.leadDepartmentId)}>
        <div>
          <h1>{engagement.name}</h1>
          <p>
            {engagement.engagementId} · {engagement.engagementCode} <span>{deliveryPeriod(engagement)}</span>
          </p>
          <p className="lead-practice">Led by {company.departmentById.get(engagement.leadDepartmentId)?.name}</p>
        </div>
        <TeamPlate id={engagement.engagementId} />
      </div>
      <OnThisPage />

      <section className="record-section">
        <h2 className="detail-heading">Client</h2>
        <Facts
          rows={[
            ["Client", client?.name],
            ["Industry", client?.industry],
            ["Sponsor", sponsor ? `${sponsor.displayName}, ${sponsor.jobTitle}` : undefined],
            ["Working environment", WORK_ENVIRONMENT[engagement.workEnvironment]],
          ]}
        />
      </section>

      <section className="record-section">
        <h2 className="detail-heading">Leadership</h2>
        <Facts
          rows={[
            ["Accountable partner", <PersonLink id={engagement.partnerEmployeeId} />],
            ["Delivery lead", <PersonLink id={engagement.deliveryLeadEmployeeId} />],
            ["Lead practice", <DepartmentLink id={engagement.leadDepartmentId} />],
          ]}
        />
      </section>

      <section className="record-section">
        <h2 className="detail-heading">Scope</h2>
        <p>{engagement.scope}</p>
        <p>
          <Link to={`/documents/${engagement.engagementId}`}>Read the statement of work</Link>
        </p>
      </section>

      <section className="record-section">
        <h2 className="detail-heading">Status</h2>
        <Facts
          rows={[
            [`Position at ${formatDate(engagement.statusDate)}`, engagement.decemberPosition],
            ["Progress", progress(engagement) ?? undefined],
            ["Next milestone", `${engagement.nextMilestone} (${formatDate(engagement.nextMilestoneDate)})`],
            ["Schedule elapsed", formatPercent(Math.min(Math.max(elapsed, 0), 1))],
          ]}
        />
      </section>

      <section className="record-section">
        <h2 className="detail-heading">Workstreams</h2>
        <Table>
          <thead>
            <tr>
              <th scope="col">Workstream</th>
              <th scope="col">Practice</th>
              <th scope="col">Lead</th>
              <th scope="col" align="right">
                Team
              </th>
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
        </Table>
      </section>

      <section className="record-section">
        <h2 className="detail-heading">Staffing</h2>
        <p>{team.length} people on the engagement, counted by home practice, against the staffing plan.</p>
        <Table>
          <thead>
            <tr>
              <th scope="col">Practice</th>
              <th scope="col" align="right">
                Planned
              </th>
              <th scope="col" align="right">
                On the team
              </th>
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
        </Table>
      </section>

      <section className="record-section">
        <h2 className="detail-heading">Commercial terms</h2>
        <Facts
          rows={[
            ["Billing", BILLING_TYPE[engagement.billingType]],
            [isFixedFee ? "Fixed fee" : "Not-to-exceed value", formatUsd(engagement.contractValueUsd)],
            [
              "Rate discount",
              engagement.rateDiscountPct === null
                ? undefined
                : `${engagement.rateDiscountPct}% off the standard rate card`,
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
            <Table>
              <thead>
                <tr>
                  <th scope="col">Milestone</th>
                  <th scope="col">Planned</th>
                  <th scope="col" align="right">
                    Amount
                  </th>
                  <th scope="col">Status</th>
                  <th scope="col">Accepted</th>
                </tr>
              </thead>
              <tbody>
                {milestones.map((milestone) => (
                  <tr key={milestone.milestoneId}>
                    <td>
                      <CellText value={milestone.name} />
                    </td>
                    <td>{formatDate(milestone.plannedDate)}</td>
                    <td align="right">{formatUsd(milestone.amountUsd)}</td>
                    <td>{MILESTONE_STATUS[milestone.status]}</td>
                    <td>{formatDate(milestone.achievedDate)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </>
        )}

        <h3>Invoices</h3>
        {invoices.length === 0 ? (
          <None>No invoices yet.</None>
        ) : (
          <Table>
            <thead>
              <tr>
                <th scope="col">Invoice</th>
                <th scope="col">For</th>
                <th scope="col" align="right">
                  Hours
                </th>
                <th scope="col" align="right">
                  Amount
                </th>
                <th scope="col">Issued</th>
                <th scope="col">Due</th>
                <th scope="col">Paid</th>
                <th scope="col">Status</th>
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
                <th scope="col">Needed by</th>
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
    </>
  );
}

/** "Time in March 2026" or the milestone's name. */
function invoiceBasis(invoice: Invoice): string {
  if (invoice.basis === "time" && invoice.periodStart) return `Time in ${formatMonth(invoice.periodStart)}`;
  const milestone = invoice.milestoneId ? company.milestoneById.get(invoice.milestoneId) : undefined;
  return milestone ? `Milestone: ${milestone.name}` : "Milestone";
}

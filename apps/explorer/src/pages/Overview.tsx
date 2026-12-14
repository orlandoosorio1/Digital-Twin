import { type ReactNode } from "react";
import { Link } from "react-router";
import { EmployeeField } from "../components/EmployeeField";
import { EngagementConstellations } from "../components/EngagementConstellations";
import { OnThisPage } from "../components/OnThisPage";
import { usePageTitle } from "../components/Page";
import { formatCount, formatUsd } from "../data/labels";
import { statementOfWork } from "../data/queries";
import { company } from "../data/snapshot";

function Figure({ label, value, children, to }: { label: string; value: string; children: ReactNode; to: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        <Link to={to}>{value}</Link>
        <p>{children}</p>
      </dd>
    </div>
  );
}

export function Overview() {
  const { employed, leavers, departments, engagements, systems, offices } = company;
  usePageTitle("Overview");
  const practices = departments.filter((d) => d.kind === "practice");
  const contractValue = engagements.reduce((sum, e) => sum + e.contractValueUsd, 0);
  const softwareCost = systems.reduce((sum, s) => sum + s.annualCostUsd, 0);
  const onClientWork = new Set(company.activeAssignments.map((a) => a.employeeId)).size;

  return (
    <>
      <EmployeeField />
      <OnThisPage />
      <section className="home-section">
        <h2 className="section-label">Firm figures</h2>
        <dl className="figures">
          <Figure label="Employees" value={formatCount(employed.length)} to="/people">
            {formatCount(onClientWork)} on client work across the firm.{" "}
            {offices.filter((o) => o.kind !== "remote").length} offices and remote staff.{" "}
            <Link to="/people?status=left">{leavers.length} left this quarter</Link>.
          </Figure>
          <Figure label="Departments" value={String(departments.length)} to="/departments">
            {practices.length} client practices and {departments.length - practices.length} internal departments.
          </Figure>
          <Figure label="Client engagements" value={String(engagements.length)} to="/engagements">
            {formatUsd(contractValue)} in contract value.
          </Figure>
          <Figure label="Systems" value={String(systems.length)} to="/systems">
            {formatUsd(softwareCost)} in annual software costs.
          </Figure>
        </dl>
      </section>
      <EngagementConstellations />
    </>
  );
}

export function ClosingBand() {
  return (
    <section className="closing-band on-field" aria-labelledby="closing-title">
      <div className="frame">
        <h2 className="visually-hidden" id="closing-title">
          Company records
        </h2>
        <nav aria-label="Explore the data">
          {Object.entries({
            People: company.employed.length,
            Engagements: company.engagements.length,
            Systems: company.systems.length,
            Documents: company.engagements.filter((e) => statementOfWork(e.engagementId)).length,
          }).map(([name, count]) => (
            <Link key={name} to={"/" + name.toLowerCase()}>
              <span>{formatCount(count)}</span> {name}
            </Link>
          ))}
        </nav>
      </div>
    </section>
  );
}

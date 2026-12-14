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
  const { leavers, departments, engagements, systems, offices } = company;
  usePageTitle("Overview");
  const practices = departments.filter((d) => d.kind === "practice");
  const contractValue = engagements.reduce((sum, e) => sum + e.contractValueUsd, 0);
  const softwareCost = systems.reduce((sum, s) => sum + s.annualCostUsd, 0);

  return (
    <>
      <EmployeeField />
      <OnThisPage />
      <section className="home-section">
        <h2 className="section-label">Firm figures</h2>
        <dl className="figures">
          <Figure label="Offices" value={formatCount(offices.filter((o) => o.kind !== "remote").length)} to="/people">
            Staff work in offices and remotely. <Link to="/people?status=left">{leavers.length} left this quarter</Link>
            .
          </Figure>
          <Figure label="Client practices" value={String(practices.length)} to="/departments">
            Supported by {departments.length - practices.length} internal departments.
          </Figure>
          <Figure label="Client engagements" value={String(engagements.length)} to="/engagements">
            {formatUsd(contractValue)} in contract value across{" "}
            {engagements.filter((e) => statementOfWork(e.engagementId)).length} statements of work.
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
          {["People", "Engagements", "Systems", "Documents"].map((name) => (
            <Link key={name} to={"/" + name.toLowerCase()}>
              {name}
            </Link>
          ))}
        </nav>
      </div>
    </section>
  );
}

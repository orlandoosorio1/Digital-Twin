import { type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router";
import { EmployeeField } from "../components/EmployeeField";
import { DepartmentLink, EngagementLink, PersonLink } from "../components/links";
import { OnThisPage } from "../components/OnThisPage";
import { usePageTitle } from "../components/Page";
import { Table } from "../components/Table";
import { formatLongDate } from "../data/dates";
import { formatCount, formatUsd } from "../data/labels";
import { activeTeam, deliveryPeriod, practiceMix } from "../data/queries";
import { company } from "../data/snapshot";

function Figure({ label, value, children, to }: { label: string; value: string; children: ReactNode; to: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        <Link to={to}>
          {value}
          <span className="arrow" aria-hidden="true">
            →
          </span>
        </Link>
        <p>{children}</p>
      </dd>
    </div>
  );
}

export function Overview() {
  const { manifest, employed, leavers, departments, engagements, systems, offices } = company;
  usePageTitle("Overview");
  const practices = departments.filter((d) => d.kind === "practice");
  const contractValue = engagements.reduce((sum, e) => sum + e.contractValueUsd, 0);
  const softwareCost = systems.reduce((sum, s) => sum + s.annualCostUsd, 0);
  const onClientWork = new Set(company.activeAssignments.map((a) => a.employeeId)).size;

  return (
    <>
      <div className="hero">
        <div className="hero-lead">
          <h1>{manifest.companyName}</h1>{" "}
          <p>Explore the people, client engagements and systems of a consulting firm.</p>
        </div>
        <p className="snapshot-date">As of {formatLongDate(company.snapshotDate)}</p>
      </div>
      <EmployeeField />
      <OnThisPage />
      <section className="home-section">
        <h2 className="section-label" data-reveal>
          At a glance
        </h2>
        <dl className="figures" data-reveal>
          <Figure label="Employees" value={formatCount(employed.length)} to="/people">
            {formatCount(onClientWork)} on client work across the firm. {offices.length - 1} offices and remote staff.{" "}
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
      <section className="home-section">
        <h2 className="section-label" data-reveal>
          Client engagements
        </h2>
        <div className="card-grid">
          {engagements.map((e, index) => {
            const mix = [...practiceMix(e.engagementId)].sort((a, b) => b[1] - a[1]);
            return (
              <article
                key={e.engagementId}
                className="engagement-card"
                data-reveal
                style={{ "--delay": Math.min(index, 5) * 60 + "ms" } as CSSProperties}
              >
                <div className="card-meta">
                  <span>{e.engagementCode}</span>
                  {company.clientById.get(e.clientId)?.name}
                </div>
                <small>{deliveryPeriod(e)}</small>
                <h3>
                  <EngagementLink id={e.engagementId} />
                </h3>
                <p>{e.scope}</p>
                <dl>
                  <div>
                    <dt>Lead partner</dt>
                    <dd>
                      <PersonLink id={e.partnerEmployeeId} arrow />
                    </dd>
                  </div>
                  <div>
                    <dt>Team</dt>
                    <dd>{activeTeam(e.engagementId).length}</dd>
                  </div>
                </dl>
                <details>
                  <summary>People by practice</summary>
                  <ul>
                    {mix.map(([id, count]) => (
                      <li key={id}>
                        <DepartmentLink id={id} />
                        <strong>{count}</strong>
                      </li>
                    ))}
                  </ul>
                </details>
                <Link className="button" to={"/engagements/" + e.engagementId}>
                  Open engagement{" "}
                  <span className="arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
              </article>
            );
          })}
        </div>
      </section>
      <section className="home-section">
        <h2 className="section-label" data-reveal>
          Departments
        </h2>
        <Table>
          <thead>
            <tr>
              <th scope="col">Department</th>
              <th scope="col">Kind</th>
              <th scope="col">Head</th>
              <th scope="col" align="right">
                Headcount
              </th>
            </tr>
          </thead>
          <tbody>
            {departments.map((d) => (
              <tr key={d.departmentId}>
                <td>
                  <DepartmentLink id={d.departmentId} />
                </td>
                <td>{d.kind === "practice" ? "Client practice" : "Internal"}</td>
                <td>
                  <PersonLink id={d.headEmployeeId} />
                </td>
                <td align="right">
                  {(company.employeesByDepartment.get(d.departmentId) ?? []).filter(company.isEmployed).length}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </section>
    </>
  );
}

export function ClosingBand() {
  return (
    <section className="closing-band" aria-labelledby="closing-title">
      <div className="frame">
        <h2 id="closing-title">Explore the data</h2>
        <nav aria-label="Explore the data">
          {["People", "Engagements", "Systems", "Documents"].map((name) => (
            <Link key={name} to={"/" + name.toLowerCase()}>
              {name}
              <span className="arrow" aria-hidden="true">
                →
              </span>
            </Link>
          ))}
        </nav>
      </div>
    </section>
  );
}

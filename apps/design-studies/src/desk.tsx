import { formatCount, formatUsdCents } from "@explorer/data/labels";
import { formatMonth } from "@explorer/data/dates";
import * as d from "./content";
import { Globe, Team, globeNote, teamNote } from "./drawings";
import { Key } from "./elements";
import { Figures, Closing } from "./elements";

function BandLabels() {
  let soFar = 0;
  return (
    <svg aria-hidden="true" className="leaders" viewBox="0 0 550 472" preserveAspectRatio="none">
      {d.groups.map((g, i) => {
        const share = (soFar + g.members.length / 2) / d.c.employed.length;
        soFar += g.members.length;
        const latitude = 1 - 2 * share;
        const x = 236 + 225 * Math.sqrt(1 - latitude ** 2),
          y = 236 - 214 * latitude;
        const end = ((i + 0.5) * 472) / d.groups.length;
        return (
          <g key={g.departmentId} stroke="currentColor" strokeWidth=".8">
            <path fill="none" d={"M" + x + " " + y + "H474L536 " + end + "H550"} />
            <circle fill="currentColor" r="2" cx={x} cy={y} />
          </g>
        );
      })}
    </svg>
  );
}
export function DataHome() {
  return (
    <>
      <div className="openingLine">
        <h1>{d.firm}</h1>
        <p>
          {d.working} of {d.headcount} employees work on client engagements.
        </p>
        <time>{d.asOf}</time>
      </div>
      <div className="deskLead">
        <figure>
          <h2>Employees by department</h2>
          <div className="bandPlot">
            <div>
              <Globe />
              <BandLabels />
              <div className="narrowLabels">
                {d.groups.map((g) => (
                  <span key={g.departmentId}>
                    {g.departmentId} {g.members.length}
                  </span>
                ))}
              </div>
            </div>
            <Key />
          </div>
          <figcaption>{globeNote} One dot represents one employee.</figcaption>
        </figure>
        <section>
          <h2>Company totals</h2>
          <Figures />
        </section>
      </div>
      <section>
        <h2>Staffing by engagement</h2>
        <figure className="comparison">
          <figcaption>{teamNote} Practices are listed clockwise from the top, one point per person.</figcaption>
          <div className="discs">
            {d.teams.map((t) => (
              <Team key={t.engagementId} t={t} />
            ))}
          </div>
          <h3>On client teams by practice</h3>
          <Key practice />
        </figure>
      </section>
      <Closing />
    </>
  );
}
export function Billing() {
  const scheduled = d.bills.filter((b) => b.status === "scheduled");
  const peak = Math.max(...d.bills.map((b) => b.amountUsd));
  return (
    <figure className="billing">
      <h2>Billing by service month</h2>
      {d.bills.map((b) => (
        <div key={b.invoiceId}>
          <span>{formatMonth(b.periodStart!)}</span>
          <svg width="100%" height="15" aria-hidden="true">
            <rect
              height="14"
              width={(100 * b.amountUsd) / peak + "%"}
              fill={b.status === "scheduled" ? "none" : "currentColor"}
              stroke="currentColor"
              strokeDasharray={b.status === "scheduled" ? "4 2" : undefined}
              strokeWidth="2"
            />
          </svg>
          <b>{formatUsdCents(b.amountUsd)}</b>
          <span>{b.status === "scheduled" ? "Scheduled" : "Issued"}</span>
        </div>
      ))}
      <figcaption>
        {d.issued.length} invoices cover {formatCount(d.issued.reduce((a, b) => a + (b.billedHours ?? 0), 0))}{" "}
        billed hours.{" "}
        {scheduled.length === 1
          ? "One further invoice is scheduled."
          : scheduled.length + " further invoices are scheduled."}
      </figcaption>
    </figure>
  );
}
export function Levels() {
  const counts = d.orbit.rings.map((_, i) => d.orbit.nodes.filter((n) => n.depth === i).length);
  const peak = Math.max(...counts);
  return (
    <figure className="levels">
      <h3>Employees by ring</h3>
      {counts.map((v, i) => (
        <div key={i}>
          <span>{i ? "Ring " + i : "Centre"}</span>
          <svg width="100%" height="10" aria-hidden="true">
            <rect height="10" width={(100 * v) / peak + "%"} fill="currentColor" />
          </svg>
          <b>{v}</b>
        </div>
      ))}
      <figcaption>
        Ring {counts.indexOf(peak)} is the largest, with {peak} employees.
      </figcaption>
    </figure>
  );
}

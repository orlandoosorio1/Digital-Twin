import type { Fact, ScenarioResult } from "@/lib/api";
import type { RenewalContext } from "@/lib/workspace";

const percent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 });

function count(fact: Fact | undefined) {
  if (!fact || fact.value === null) return "Unavailable";
  if (typeof fact.value === "number") return String(fact.value);
  const { numerator, denominator } = fact.value;
  if (denominator <= 0) return "Unavailable";
  return <>{numerator} / {denominator} <small className="metric-percent">({percent.format(numerator / denominator)})</small></>;
}

export function CaseOverview({ renewal, signed }: {
  renewal: RenewalContext;
  signed: ScenarioResult | undefined;
}) {
  const facts = signed?.facts;
  const metrics = [
    ["Assigned licenses", facts?.assignedSeats, "Named-host seats"],
    ["Confirmed active", facts?.confirmedActivePerAssigned, "Hosts with recorded activity"],
    ["Usage coverage", facts?.completeCoverage, "Seats with complete records"],
    ["Cleared for release", facts?.clearedCount, "Seats with owner clearance"],
  ] as const;
  const renewalDate = new Intl.DateTimeFormat("en-US", {
    month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
  }).format(new Date(renewal.renewalOn));

  return <>
    <div className="case-heading">
      <div><p className="section-label">Software portfolio / Renewals</p><h1>Conferencing renewal</h1></div>
      <div className="renewal-date"><span>Contract renewal</span><time dateTime={renewal.renewalOn}>{renewalDate}</time></div>
    </div>
    {signed && <dl className="overview-metrics" aria-label="Conferencing case facts">
      {metrics.map(([label, fact, description]) => <div key={label}>
        <dt>{label}</dt><dd>{count(fact)}</dd><dd className="metric-detail">{description}</dd>
      </div>)}
    </dl>}
  </>;
}

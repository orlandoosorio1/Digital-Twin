import type { Fact, ScenarioResult } from "@/lib/api";
import type { RenewalContext } from "@/lib/workspace";
import { formatMoney } from "@/features/comparison/compare";

const percent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 });
const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

export function CaseHeading({ renewal }: { renewal: RenewalContext }) {
  return <header className="case-heading">
    <div>
      <p className="section-label">Technology procurement</p>
      <h1>Conferencing <em>renewal</em></h1>
    </div>
    <dl className="case-dates">
      <div><dt>Evidence as of</dt><dd><time dateTime={renewal.asOf}>{date.format(new Date(renewal.asOf))}</time></dd></div>
      <div><dt>Renews</dt><dd><time dateTime={renewal.renewalOn}>{date.format(new Date(renewal.renewalOn))}</time></dd></div>
    </dl>
  </header>;
}

export function CaseOverview({ signed }: { signed: ScenarioResult }) {
  const { facts } = signed;
  const requested = signed.inputs.requestedSeats;
  const recommended = signed.status === "supported" && requested === facts.supportedSeats?.value;
  const cost = facts.proposedCostCents?.value;
  const savings = facts.proposedDeltaCents?.value;
  const groups = [
    { label: "Protected", value: facts.protectedCount?.value, color: "var(--ink)" },
    { label: "Pending", value: facts.pendingCount?.value, color: "var(--ochre)" },
    { label: "Cleared", value: facts.clearedCount?.value, color: "var(--teal)" },
  ];

  return <section className="case-summary" aria-label="Signed renewal proposal">
    <div className="seat-verdict">
      <p className="summary-label">{recommended ? "Supported recommendation" : "Signed proposal"}</p>
      <p className="verdict-value">{requested} <span>seats</span></p>
    </div>
    <dl className="financial-summary">
      <div><dt>Annual cost</dt><dd>{typeof cost === "number" ? formatMoney(cost) : "Unavailable"}</dd></div>
      <div><dt>{recommended ? "Supported annual savings" : "Projected annual savings"}</dt>
        <dd>{typeof savings === "number" ? formatMoney(savings) : "Unavailable"}</dd></div>
    </dl>
    {groups.every(group => typeof group.value === "number") && <figure className="seat-register">
      <figcaption>Assignment disposition</figcaption>
      <div className="disposition-bar" aria-hidden="true">{groups.map(group =>
        <i key={group.label} style={{ flexGrow: Number(group.value), backgroundColor: group.color }} />)}</div>
      <ul>{groups.map(group => <li key={group.label}>
        <i aria-hidden="true" style={{ backgroundColor: group.color }} /><strong>{String(group.value)}</strong> {group.label}
      </li>)}</ul>
    </figure>}
  </section>;
}

function count(fact?: Fact) {
  if (!fact || fact.value === null) return "Unavailable";
  if (typeof fact.value === "number") return String(fact.value);
  const { numerator, denominator } = fact.value;
  if (denominator <= 0) return "Unavailable";
  return <>{numerator} / {denominator} <small>({percent.format(numerator / denominator)})</small></>;
}

export function EvidenceInventory({ signed }: { signed: ScenarioResult }) {
  const metrics = [
    ["Assigned licenses", signed.facts.assignedSeats],
    ["Confirmed active", signed.facts.confirmedActivePerAssigned],
    ["Usage coverage", signed.facts.completeCoverage],
    ["Cleared for release", signed.facts.clearedCount],
  ] as const;
  return <section className="evidence-inventory" aria-labelledby="inventory-title">
    <h2 id="inventory-title">License evidence</h2>
    <dl className="overview-metrics" aria-label="Conferencing case facts">
      {metrics.map(([label, fact]) => <div key={label}><dt>{label}</dt><dd>{count(fact)}</dd></div>)}
    </dl>
  </section>;
}

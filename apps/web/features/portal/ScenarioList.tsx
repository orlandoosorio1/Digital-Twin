import Link from "next/link";

const scenarios = [
  {
    key: "outage", kind: "Operational impact",
    title: "What if Meridian Meet goes offline?",
    detail: "Trace the training workflow, its hosts and its owner.",
  },
  {
    key: "renewal", kind: "Software spend",
    title: "How many Meet seats should we renew?",
    detail: "Compare annual cost and review seats that need clearance.",
  },
] as const;

type ScenarioKey = typeof scenarios[number]["key"];

export function ScenarioList({ include }: { include?: readonly ScenarioKey[] }) {
  return <ul className="portal-choices">
    {scenarios.filter(scenario => !include || include.includes(scenario.key)).map(scenario =>
      <li key={scenario.key}>
        <Link className="portal-choice" href={`/scenarios/${scenario.key}`} prefetch={false}
          aria-labelledby={`scenario-${scenario.key}`} aria-describedby={`scenario-${scenario.key}-summary`}>
          <span className="portal-choice-kind">{scenario.kind}</span>
          <strong id={`scenario-${scenario.key}`}>{scenario.title}</strong>
          <span id={`scenario-${scenario.key}-summary`} className="portal-choice-detail">{scenario.detail}</span>
          <span className="portal-arrow" aria-hidden="true">→</span>
        </Link>
      </li>)}
  </ul>;
}

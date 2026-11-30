import { ScenarioList } from "@/features/portal/ScenarioList";

export const metadata = { title: "Scenarios" };

export default function ScenarioCatalog() {
  return <main id="portal-main" tabIndex={-1} className="portal-page">
    <header className="portal-page-heading">
      <h1>Scenarios</h1>
      <p className="portal-intro">Choose the question you want to investigate.</p>
    </header>
    <div className="portal-scenario-catalog"><ScenarioList /></div>
  </main>;
}

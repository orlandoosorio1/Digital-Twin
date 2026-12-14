import { usePageTitle } from "../components/Page";
import { ReportingOrbit, largestRing } from "../components/ReportingOrbit";

export function Organization() {
  usePageTitle("Organization");
  return (
    <>
      <header className="organization-head">
        <h1>Organization</h1>
        <div className="ring-intro">
          <p>
            <strong>{largestRing.count}</strong> people sit on ring {largestRing.depth}, the largest in the firm.
          </p>
          <p>
            Line reporting from the managing partner at the centre, one ring for each level below. Delivery reporting on
            client work is shown on each engagement and person page.
          </p>
        </div>
      </header>
      <ReportingOrbit />
    </>
  );
}

import { usePageTitle } from "../components/Page";
import { ReportingOrbit } from "../components/ReportingOrbit";

export function Organization() {
  usePageTitle("Organization");
  return (
    <>
      <h1>Organization</h1>
      <p>
        Line reporting from the managing partner at the centre, one ring for each level below. Delivery reporting on
        client work is shown on each engagement and person page.
      </p>
      <ReportingOrbit />
    </>
  );
}

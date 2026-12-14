import { DataHome } from "./desk";
import * as d from "./content";
import { useDesign } from "./design";
import { Caption, Key, Opener, Figures, Closing } from "./elements";
import { Globe, Teams, globeNote } from "./drawings";
function CounselHome() {
  return (
    <>
      <div className="counselIntro">
        <h1>{d.firm}</h1>
        <p>
          Of the {d.headcount} people employed at year’s end, {d.working} serve on client teams across{" "}
          {d.teams.length} engagements.
        </p>
      </div>
      <figure className="opening">
        <div className="plate">
          <Globe />
        </div>
        <div className="departmentList">
          <Opener i={1} title="The people of Osorio" />
          <Key />
        </div>
        <Caption i={1}>
          {globeNote} Each point represents an employee. The departments run from the north pole down.
        </Caption>
      </figure>
      <section className="balance">
        <Opener i={2} title="The firm at year’s end" />
        <Figures />
      </section>
      <section>
        <Opener i={3} title="Client engagements" />
        <Teams />
      </section>
      <Closing />
    </>
  );
}
export function Home() {
  const k = useDesign();
  if (k === "dispatch") return <DataHome />;
  if (k === "counsel") return <CounselHome />;
  return (
    <>
      <figure className="opening">
        <div className="dateline">
          <h1>{d.firm}</h1>
          <time>{d.asOf}</time>
        </div>
        <div className="lead">
          <b className="display">{d.headcount}</b>
          <p>people across {d.groups.length} departments.</p>
        </div>
        <Globe />
        <Caption i={1}>
          {globeNote} Each dot represents one employee. Read the departments from the top down.
        </Caption>
      </figure>
      <section className="departmentList">
        <Opener i={1} title="Departments" />
        <Key />
      </section>
      <section>
        <Opener i={2} title="Firm figures" />
        <Figures />
      </section>
      <section>
        <Opener i={3} title="Client engagements" />
        <Teams />
      </section>
      <Closing />
    </>
  );
}

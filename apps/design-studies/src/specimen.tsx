import * as d from "./content";
import { designs, pairs, useDesign, href } from "./design";
import { Mast, Title, Opener, Caption, Facts, Code, Key, Grid } from "./elements";
import { Disc } from "./drawings";
export function Specimen() {
  const k = useDesign(),
    design = designs[k],
    team = d.teams.find((t) => t.engagementId === d.id)!;
  return (
    <main className="frame specimen">
      <Title page="specimen">
        <p>
          {design.name} · {design.family}
        </p>
      </Title>
      <section>
        <Opener i={1} title="Type scale" />
        <div className="samples">
          {design.scale.map((s, i) => (
            <div key={s}>
              <span>{s} px</span>
              <span style={{ fontSize: s }} className={i > 2 ? "display" : ""}>
                {
                  [
                    d.asOf,
                    d.firm,
                    d.p.displayName,
                    "People",
                    d.headcount,
                    String(d.groups.length),
                    String(d.teams.length),
                  ][i]
                }
              </span>
            </div>
          ))}
        </div>
      </section>
      <section>
        <Opener i={2} title="Colour & contrast" />
        <div className="split">
          <div>
            {Object.entries(design.tokens).map(([n, v]) => (
              <p className="swatch" key={n}>
                <i style={{ background: v }} />
                {n} {v}
              </p>
            ))}
          </div>
          <div>
            {pairs(k).map(({ fg, bg, ratio }) => (
              <p key={fg + bg} style={{ background: design.tokens[bg], color: design.tokens[fg] }}>
                {fg} on {bg} · {ratio.toFixed(2)}∶1
              </p>
            ))}
            <p>Reverse type uses the same ratios. Rules divide the page.</p>
          </div>
        </div>
      </section>
      <section>
        <Opener i={3} title="Department colours" />
        <Key swatches />
      </section>
      <section>
        <Opener i={4} title="Navigation" />
        {k === "register" && (
          <div className="identity">
            <img src="./osorio.svg" alt="Osorio" width="446" height="96" />
            <p>
              The O takes its rings from the reporting orbit. A vermilion point locates the current page and marks
              the end of each caption rule.
            </p>
          </div>
        )}
        <Mast page="home" />
        <Mast page="home" phone />
      </section>
      <section>
        <Opener i={5} title="Records & controls" />
        <p>
          <Code text={d.id} /> · <Code text={d.teams[0]!.engagementCode} /> ·{" "}
          <a href={href(k, "statement")}>Read the statement of work</a>
        </p>
        <div className="controls">
          <label>
            Office
            <select>
              {d.filters[1]!.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <a className="button" href={href(k, "people")}>
            People
          </a>
          <a className="button focused" href={href(k, "person")}>
            Focus
          </a>
        </div>
        <Facts rows={d.leadership} />
        <Grid
          example
          data={d.table(
            "Engagement|Team",
            [
              [team.name, String(team.size)],
              [d.teams[0]!.name, String(d.teams[0]!.size)],
            ],
            [1],
          )}
        />
        <p>The second row shows hover.</p>
      </section>
      <section>
        <Opener i={6} title="Figure & caption" />
        <figure className="plate">
          <Disc team={team} />
          <Caption i={1}>
            {team.name} brings together {team.size} people from {team.order.length} practices.
          </Caption>
        </figure>
      </section>
    </main>
  );
}

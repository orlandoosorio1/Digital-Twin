import { type CSSProperties, useState } from "react";
import { Link } from "react-router";
import { departmentColor } from "../data/departmentColors";
import { formatCount, people } from "../data/labels";
import { activeTeam, practiceMix, progress } from "../data/queries";
import { company } from "../data/snapshot";
import { discBox, dotsPath, wedges } from "./constellation";

/** The narrowest column a small team's name and figures sit in, in drawing units, beside the larger discs. */
const LABEL_UNITS = 132;

const departmentOrder = new Map(company.departments.map((department, index) => [department.departmentId, index]));

/** "18 of 80 branches live", or the first sentence of the December position where the scope has no units. */
function standing(engagementId: string): string {
  const engagement = company.engagementById.get(engagementId)!;
  return progress(engagement) ?? engagement.decemberPosition.split(/(?<=\.)\s/)[0]!.replace(/\.$/, "");
}

const teams = company.engagements.map((engagement) => {
  const id = engagement.engagementId;
  const mix = practiceMix(id);
  // The lead practice opens the disc at twelve o'clock; the others follow by size.
  const order = [...mix].sort(([a, countA], [b, countB]) => {
    if (a === engagement.leadDepartmentId) return -1;
    if (b === engagement.leadDepartmentId) return 1;
    return countB - countA || departmentOrder.get(a)! - departmentOrder.get(b)!;
  });
  const size = activeTeam(id).length;
  const box = discBox(size);
  const label = order.map(([department, count]) => `${count} ${company.departmentById.get(department)?.name}`);
  return { engagement, mix, size, box, wedges: wedges(order), label: `${people(size)}: ${label.join(", ")}` };
});

/** The largest disc's box, which sets the height of a row of discs, so their names line up beneath. */
const HEIGHT = Math.max(...teams.map((team) => team.box));
const drawn = teams.map((team) => ({
  ...team,
  wedges: team.wedges.map((wedge) => ({
    departmentId: wedge.departmentId,
    color: departmentColor(wedge.departmentId),
    d: dotsPath(wedge.dots, team.box / 2, team.box / 2),
  })),
}));

const totals = new Map<string, number>();
for (const team of teams) {
  for (const [department, count] of team.mix) totals.set(department, (totals.get(department) ?? 0) + count);
}
const staffed = teams.reduce((sum, team) => sum + team.size, 0);
const keyed = company.departments.filter((department) => totals.has(department.departmentId));

const rowStyle = {
  "--units": teams.reduce((sum, team) => sum + Math.max(team.box, LABEL_UNITS), 0),
  "--count": teams.length,
  "--max-box": HEIGHT,
} as CSSProperties;

/**
 * The home page's client engagements: each engagement drawn as its team, one dot per person in the colour of their
 * home practice, so the firm's people on the globe above can be found again in the teams they work on. Pointing at a
 * team, or focusing its name, fades the others and turns the key to that team's practices; pointing at a practice in
 * the key fades everyone else.
 */
export function EngagementConstellations() {
  const [engagement, setEngagement] = useState<string | null>(null);
  const [practice, setPractice] = useState<string | null>(null);
  const focused = teams.find((team) => team.engagement.engagementId === engagement);

  return (
    <section className="home-section">
      <h2 className="section-label" data-reveal>
        Client engagements
      </h2>
      <div className="constellations" data-reveal>
        <div className="constellation-intro">
          <div>
            <strong>People on client work</strong>
            <p className="field-number">{formatCount(staffed)}</p>
            <p>Each dot is one person on a client team, in the colour of their home practice.</p>
          </div>
          <div className="constellation-key">
            <p>{focused ? focused.engagement.name : `All ${teams.length} teams`}</p>
            <ul aria-label="Practice colours">
              {keyed.map(({ departmentId, name }) => {
                const count = focused ? (focused.mix.get(departmentId) ?? 0) : totals.get(departmentId)!;
                return (
                  <li
                    key={departmentId}
                    data-active={practice === departmentId ? "" : undefined}
                    data-empty={count === 0 ? "" : undefined}
                  >
                    <Link
                      to={"/departments/" + departmentId}
                      onMouseEnter={() => setPractice(departmentId)}
                      onMouseLeave={() => setPractice(null)}
                      onFocus={() => setPractice(departmentId)}
                      onBlur={() => setPractice(null)}
                    >
                      <i style={{ background: departmentColor(departmentId).strong }} />
                      {name}
                    </Link>
                    <span>{formatCount(count)}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
        <div className="constellation-frame">
          <ol className="constellation-row" style={rowStyle}>
            {drawn.map((team, index) => {
              const id = team.engagement.engagementId;
              const dim = (engagement !== null && engagement !== id) || (practice !== null && !team.mix.has(practice));
              return (
                <li
                  key={id}
                  className="constellation"
                  data-dim={dim ? "" : undefined}
                  data-wide={team.box >= HEIGHT * 0.6 ? "" : undefined}
                  style={{ "--box": team.box, "--col": Math.max(team.box, LABEL_UNITS), "--i": index } as CSSProperties}
                  onMouseEnter={() => setEngagement(id)}
                  onMouseLeave={() => setEngagement(null)}
                >
                  <svg viewBox={`0 0 ${team.box} ${team.box}`} role="img" aria-label={team.label}>
                    {team.wedges.map((wedge) => (
                      <path
                        key={wedge.departmentId}
                        d={wedge.d}
                        fill={wedge.color.tint}
                        stroke={wedge.color.strong}
                        strokeWidth="1.2"
                        data-practice={wedge.departmentId}
                        data-dim={practice !== null && practice !== wedge.departmentId ? "" : undefined}
                      />
                    ))}
                  </svg>
                  <div className="constellation-text">
                    <span className="constellation-code">{team.engagement.engagementCode}</span>
                    <h3>
                      <Link
                        to={"/engagements/" + id}
                        onFocus={() => setEngagement(id)}
                        onBlur={() => setEngagement(null)}
                      >
                        {team.engagement.name}
                      </Link>
                    </h3>
                    <p>{company.clientById.get(team.engagement.clientId)?.name}</p>
                    <p>
                      <strong>{people(team.size)}</strong> · {standing(id)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

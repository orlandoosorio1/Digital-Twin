import { useState } from "react";
import { Link } from "react-router";
import { departmentColor } from "../data/departmentColors";
import { formatCount, people } from "../data/labels";
import { activeTeam, practiceMix, progress } from "../data/queries";
import { company } from "../data/snapshot";
import { discBox, dotsPath, wedges } from "./constellation";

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
const staffed = new Set(company.activeAssignments.map((a) => a.employeeId)).size;
const keyed = company.departments.filter((department) => totals.has(department.departmentId));

const largest = [...teams].sort((a, b) => b.size - a.size).slice(0, 3);
const topIds = new Set(largest.map((t) => t.engagement.engagementId));
const topCount = new Set(company.activeAssignments.filter((a) => topIds.has(a.engagementId)).map((a) => a.employeeId))
  .size;

function Disc({ team, practice }: { team: (typeof drawn)[number]; practice?: string | null }) {
  const side = HEIGHT;
  const edge = (team.box - side) / 2;
  return (
    <svg viewBox={`${edge} ${edge} ${side} ${side}`} role="img" aria-label={team.label}>
      {team.wedges.map((wedge) => (
        <path
          key={wedge.departmentId}
          d={wedge.d}
          fill={wedge.color.light}
          data-practice={wedge.departmentId}
          data-dim={practice && practice !== wedge.departmentId ? "" : undefined}
        />
      ))}
    </svg>
  );
}

export function TeamPlate({ id }: { id: string }) {
  const team = drawn.find((t) => t.engagement.engagementId === id);
  if (!team) return null;
  return (
    <figure className="team-plate">
      <Disc team={team} />
      <figcaption className="plate-caption">
        <b>Plate 04</b>
        <span>
          {people(team.size)} from {team.mix.size} {team.mix.size === 1 ? "practice" : "practices"} work on this
          engagement.
        </span>
      </figcaption>
    </figure>
  );
}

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
    <section className="home-section teams on-field bleed">
      <h2 className="section-label">Client engagements</h2>
      <div className="constellations">
        <div className="constellation-intro">
          <p className="client-total">
            <strong>
              {formatCount(topCount)} <span>of</span> {formatCount(staffed)}
            </strong>{" "}
            people on client work belong to just three teams.
          </p>
          <div className="constellation-key">
            <p>{focused ? focused.engagement.name : "All teams"}</p>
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
                      <i style={{ background: departmentColor(departmentId).light }} />
                      <span>
                        {departmentId} · {name}
                      </span>
                    </Link>
                    <span>{formatCount(count)}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
        <div className="constellation-frame">
          <ol className="constellation-row">
            {drawn.map((team) => {
              const id = team.engagement.engagementId;
              const dim = (engagement !== null && engagement !== id) || (practice !== null && !team.mix.has(practice));
              return (
                <li
                  key={id}
                  className="constellation"
                  data-dim={dim ? "" : undefined}
                  onMouseEnter={() => setEngagement(id)}
                  onMouseLeave={() => setEngagement(null)}
                >
                  <div className="team-drawing">
                    {topIds.has(id) && <strong>{people(team.size)}</strong>}
                    <Disc team={team} practice={practice} />
                  </div>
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
                      {!topIds.has(id) && (
                        <>
                          <strong>{people(team.size)}</strong>
                          <br />
                        </>
                      )}
                      {standing(id)}
                    </p>
                  </div>
                  <div className="practice-counts">
                    {team.wedges.map((w) => (
                      <span key={w.departmentId}>
                        <i style={{ background: w.color.light }} />
                        {w.departmentId} {team.mix.get(w.departmentId)}
                      </span>
                    ))}
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="plate-caption">
            <b>Plate 02</b>
            <span>
              The remaining {teams.length - largest.length} teams account for {people(staffed - topCount)}. Each point
              represents one person. Read practices clockwise from the top.
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { Link } from "react-router";
import { departmentColor } from "../data/departmentColors";
import { formatCount, people } from "../data/labels";
import { activeTeam, practiceMix, progress } from "../data/queries";
import { company } from "../data/snapshot";
import { DOT_RADIUS, bloomOffset, discBox, dotsPath, growDelay, growSeconds, wedges } from "../geometry/constellation";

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
const LARGEST = Math.max(...teams.map((team) => team.size));
const drawn = teams.map((team, index) => ({
  ...team,
  wedges: team.wedges.map((wedge) => ({
    departmentId: wedge.departmentId,
    color: departmentColor(wedge.departmentId),
    d: dotsPath(wedge.dots, team.box / 2, team.box / 2),
    // For the arrival only: each dot on its own, with the moment it starts to show and where it sets out from.
    dots: wedge.dots.map((dot) => {
      const { dx, dy } = bloomOffset(dot.x, dot.y);
      return {
        cx: team.box / 2 + dot.x,
        cy: team.box / 2 + dot.y,
        at: { "--at": growDelay(dot.order, index, LARGEST) + "s", "--dx": dx + "px", "--dy": dy + "px" } as CSSProperties,
      };
    }),
  })),
}));
/** How long the arrival lasts, in milliseconds, from the moment the discs come into view. */
const GROW_MS = Math.ceil(growSeconds(teams.length) * 1000);

/**
 * The overview's arrival, as the section carries it in data-arrival. Without scripts there is none, and the discs show
 * as drawn. `waiting`: the dots are held back until the discs come into view. `growing`: each dot is drawn on its own
 * and blooms out from the centre (constellation.ts). `done`: the discs are drawn as at rest. `still`: no arrival,
 * because motion is unwelcome or the dots were already showing when scripts arrived.
 */
type Arrival = "waiting" | "growing" | "done" | "still";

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

/**
 * One team's disc. At rest each practice's wedge is a single path of dots. While `growing`, the dots are drawn one by
 * one instead, each starting to show at its own moment, and the paths return once the arrival is over.
 */
function Disc({
  team,
  practice,
  growing = false,
}: {
  team: (typeof drawn)[number];
  practice?: string | null;
  growing?: boolean;
}) {
  const side = HEIGHT;
  const edge = (team.box - side) / 2;
  return (
    <svg viewBox={`${edge} ${edge} ${side} ${side}`} role="img" aria-label={team.label}>
      {team.wedges.map((wedge) => {
        const dim = practice && practice !== wedge.departmentId ? "" : undefined;
        return growing ? (
          <g key={wedge.departmentId} fill={wedge.color.light} data-practice={wedge.departmentId} data-dim={dim}>
            {wedge.dots.map((dot, index) => (
              <circle key={index} cx={dot.cx} cy={dot.cy} r={DOT_RADIUS} style={dot.at} />
            ))}
          </g>
        ) : (
          <path
            key={wedge.departmentId}
            d={wedge.d}
            fill={wedge.color.light}
            data-practice={wedge.departmentId}
            data-dim={dim}
          />
        );
      })}
    </svg>
  );
}

/**
 * The section's arrival. The page holds the still dots back while an arrival may yet play (overview.css); if they
 * already show, because motion is unwelcome or scripts came late, they stay as they are. Otherwise the dots wait until
 * a fair share of the discs is in view, grow, and settle back into the drawing at rest.
 */
function useArrival(row: RefObject<HTMLOListElement | null>) {
  const [arrival, setArrival] = useState<Arrival | undefined>(undefined);
  useLayoutEffect(() => {
    const discs = row.current;
    const still = discs?.querySelector("path");
    const motion = window.matchMedia?.("(prefers-reduced-motion: no-preference)").matches ?? false;
    if (!discs || !still || !motion || typeof IntersectionObserver === "undefined") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- The mounted drawing and its computed visibility determine the first frame.
      setArrival("still");
      return;
    }
    if (getComputedStyle(still).visibility !== "hidden") {
      setArrival("still");
      return;
    }
    setArrival("waiting");
    // About a third of the discs in view, or, where the row is taller than the screen, a third of the screen.
    const seen = new IntersectionObserver(
      (entries) => {
        const entry = entries.find((e) => e.isIntersecting);
        if (!entry) return;
        const enough =
          entry.intersectionRatio >= 0.3 || entry.intersectionRect.height >= 0.3 * (entry.rootBounds?.height ?? Infinity);
        if (!enough) return;
        seen.disconnect();
        setArrival("growing");
      },
      { threshold: [0, 0.1, 0.2, 0.3] },
    );
    seen.observe(discs);
    return () => seen.disconnect();
  }, [row]);
  useEffect(() => {
    if (arrival !== "growing") return;
    const timer = window.setTimeout(() => setArrival("done"), GROW_MS + 50);
    return () => window.clearTimeout(timer);
  }, [arrival]);
  return arrival;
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
 *
 * The first time the discs come into view, each team grows from its centre out, one team after another (useArrival).
 */
export function EngagementConstellations() {
  const [engagement, setEngagement] = useState<string | null>(null);
  const [practice, setPractice] = useState<string | null>(null);
  const focused = teams.find((team) => team.engagement.engagementId === engagement);
  const row = useRef<HTMLOListElement>(null);
  const arrival = useArrival(row);

  return (
    <section className="home-section teams on-field bleed" data-arrival={arrival}>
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
        <div>
          <ol className="constellation-row" ref={row}>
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
                    <Disc team={team} practice={practice} growing={arrival === "growing"} />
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

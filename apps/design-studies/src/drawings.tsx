import * as d from "./content";
import { GLOBE, placeOnGlobe, projectGlobe, dotOpacity, dotRadius } from "@explorer/components/globe";
import { linkCurve } from "@explorer/components/orbit";
import type { Point } from "@explorer/components/lines";
import { paint, useDesign, href } from "./design";
import { Caption, Key, Code } from "./elements";
import { wedges, dotsPath } from "@explorer/components/constellation";

export function Disc({ team }: { team: (typeof d.teams)[number] }) {
  const k = useDesign();
  return (
    <svg
      className="disc"
      viewBox="0 0 210 210"
      role="img"
      aria-label={team.order.map(([id, n]) => d.dept(id) + " " + n).join(", ")}
    >
      {wedges(team.order).map((w) => (
        <path key={w.departmentId} fill={paint(k, w.departmentId)} d={dotsPath(w.dots, 105, 105)} />
      ))}
    </svg>
  );
}

import { people } from "@explorer/data/labels";

const dots = projectGlobe(placeOnGlobe(d.groups.map((g) => g.members)), { yaw: 0, pitch: GLOBE.tilt, zoom: 1 });
const largest = [...d.groups].sort((a, b) => b.members.length - a.members.length)[0]!;
export const globeNote = largest.name + " is the largest department, with " + people(largest.members.length) + ".";
const largestTeams = d.teams.slice(0, 3).reduce((sum, team) => sum + team.size, 0);
export const teamNote =
  "The three largest teams account for " + largestTeams + " of the " + d.working + " people on client work.";
export function Globe() {
  const k = useDesign();
  return (
    <svg
      className="globe"
      viewBox="44 24 472 472"
      role="img"
      aria-label={d.headcount + " employees, one point each. The department list runs from the north pole down."}
    >
      {dots.map(({ point, x, y, depth }) => (
        <circle
          key={point.employeeId}
          cx={x}
          cy={y}
          r={dotRadius(depth) * 1.58}
          opacity={dotOpacity(depth)}
          fill={paint(k, d.groups[point.group]!.departmentId)}
        />
      ))}
    </svg>
  );
}
export function Team({ t }: { t: (typeof d.teams)[number] }) {
  const k = useDesign();
  return (
    <div className="team">
      <Disc team={t} />
      <div className="teamText">
        <Code text={t.engagementCode} />
        <h3>{d.id === t.engagementId ? <a href={href(k, "engagement")}>{t.name}</a> : t.name}</h3>
        <p>{t.client}</p>
        <b className="teamSize">{people(t.size)}</b>
        <p>{t.standing}</p>
      </div>
      <div className="mix">
        {t.order.map(([id, n]) => (
          <span key={id}>
            <i style={{ background: paint(k, id) }} />
            <Code text={id} /> {n}
          </span>
        ))}
      </div>
    </div>
  );
}
export function Teams() {
  const register = useDesign() === "register";
  return (
    <figure className="teams">
      <div className="plate">
        <div className="teamHead">
          {register ? (
            <p>
              <b className="display">
                {largestTeams} <span>of</span> {d.working}
              </b>
              people on client work belong to just three teams.
            </p>
          ) : (
            <p>
              <b className="display">{d.working}</b> People on client work
            </p>
          )}
          <Key practice />
        </div>
        <div className="discs">
          {d.teams.map((t) => (
            <Team key={t.engagementId} t={t} />
          ))}
        </div>
      </div>
      <Caption i={2}>
        {register
          ? `The remaining ${d.teams.length - 3} teams account for ${people(d.working - largestTeams)}.`
          : teamNote}{" "}
        Each point represents one person. Read practices clockwise from the top.
      </Caption>
    </figure>
  );
}
export function Orbit() {
  const k = useDesign();
  return (
    <svg
      className="orbit"
      viewBox={k === "dispatch" ? "-410 -385 820 770" : "-312 -312 624 624"}
      role="img"
      aria-label={
        d.root.person.displayName + " at the centre of " + (d.orbit.rings.length - 1) + " levels of reporting."
      }
    >
      {d.orbit.rings.slice(1).map((r) => (
        <circle key={r} fill="none" stroke="currentColor" opacity=".28" strokeDasharray="1 4" r={r} />
      ))}
      {d.orbit.nodes.map(
        (n) =>
          n.parent && (
            <path
              key={n.person.employeeId}
              fill="none"
              strokeWidth={n.depth < 3 ? 1.6 : 0.84}
              stroke={paint(k, n.person.departmentId)}
              opacity=".74"
              d={
                "M" +
                linkCurve(n.parent, n)
                  .join(" ")
                  .replace(/^(\S+ \S+) /, "$1 C")
              }
            />
          ),
      )}
      {d.orbit.nodes.map((n) => (
        <circle
          key={n.person.employeeId}
          cx={n.x}
          cy={n.y}
          r={n.size * 1.13}
          fill={n.parent ? paint(k, n.person.departmentId) : "currentColor"}
        />
      ))}
      {k === "dispatch" && <OrbitLabels />}
    </svg>
  );
}
function OrbitLabels() {
  // Place each label at its department's busiest manager and spread out neighbouring labels.
  const entries = d.groups.map((g) => {
    const members = d.orbit.nodes.filter((n) => n.person.departmentId === g.departmentId && n.depth > 0);
    const target = members.sort((a, b) => b.children.length - a.children.length || b.depth - a.depth)[0]!;
    return { target, code: g.departmentId };
  });
  return (
    <g fontSize="21" fontWeight="600" fill="currentColor">
      {[-1, 1].flatMap((side) => {
        let previous = -363;
        return entries
          .filter(({ target: n }) => Math.sign(n.x) === side)
          .sort((a, b) => a.target.y / a.target.distance - b.target.y / b.target.distance)
          .map(({ target: n, code }) => {
            const y = Math.max(previous + 38, (320 * n.y) / n.distance);
            previous = y;
            const x = Math.min(code.length > 6 ? 286 : 305, Math.sqrt(Math.max(0, 328 ** 2 - y ** 2))) * side;
            return (
              <g key={code}>
                <path
                  d={"M" + n.x + " " + n.y + " L" + x + " " + y}
                  stroke="currentColor"
                  fill="none"
                  strokeWidth=".9"
                />
                <text x={x + side * 4} y={y + 6} textAnchor={side < 0 ? "end" : "start"}>
                  {code}
                </text>
              </g>
            );
          });
      })}
    </g>
  );
}
const x = (pt: Point) => 200 + pt.column * 100 + pt.offset;
const y = (pt: Point) => pt.row * 100 + (pt.at === "bottom" ? 68 : pt.at === "gap" ? -16 : 0);
export function Lines() {
  return (
    <figure className="lines">
      <div className="plate">
        <div className="lineKey">
          <b>Line management</b>
          <b>Client work</b>
        </div>
        <div
          className="tree"
          role="img"
          aria-label={[d.reporting, d.delivery.people]
            .map(
              (line, i) =>
                (i ? "Client work. " : "Line management. ") +
                line
                  .map((id) => {
                    const n = d.roles.find((r) => r.employeeId === id)!;
                    return n.name + ", " + n.role;
                  })
                  .join(". "),
            )
            .join(". ")}
          style={{ height: d.lines.rows * 100 - 32 }}
        >
          <svg
            aria-hidden="true"
            width="100%"
            height="100%"
            viewBox={"0 0 400 " + (d.lines.rows * 100 - 32)}
            preserveAspectRatio="none"
          >
            {d.lines.segments.map(({ from, to, kind }, i) => (
              <line
                className={kind}
                key={i}
                x1={x(from)}
                y1={y(from)}
                x2={x(to)}
                y2={y(to)}
                stroke="currentColor"
                strokeDasharray={kind === "delivery" ? "5 3" : undefined}
                vectorEffect="non-scaling-stroke"
                strokeWidth="2"
              />
            ))}
          </svg>
          {d.roles.map((n) => (
            <div className="node" key={n.employeeId} style={{ top: n.row * 100, left: 50 + n.column * 25 + "%" }}>
              <b>{n.name}</b>
              <span>{n.role}</span>
            </div>
          ))}
        </div>
      </div>
      <Caption i={3}>
        {d.p.displayName}’s reporting and delivery lines for {d.e.name} both run through {d.shared}.
      </Caption>
    </figure>
  );
}

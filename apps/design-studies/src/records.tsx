import { Billing, Levels } from "./desk";
import { useState, useRef, type ReactNode } from "react";
import * as d from "./content";
import { hasLeft, sortByName, statusLabel } from "@explorer/data/queries";
import { people } from "@explorer/data/labels";
import { href, useDesign } from "./design";
import { Title, Grid, Code, Opener, Facts, Caption, Key } from "./elements";
import { Disc, Lines, Orbit } from "./drawings";

export function Directory() {
  const [limit, show] = useState(25),
    [active, filter] = useState([0, 0, 0]);
  const [department, office, status] = active;
  const list = !(department || office || status)
    ? d.roster
    : sortByName(d.c.employees).filter(
        (r) =>
          (!department || r.departmentId === d.groups[department - 1]!.departmentId) &&
          (!office || r.officeId === d.c.offices[office - 1]!.officeId) &&
          (status === d.filters[2]!.length - 1
            ? hasLeft(r)
            : d.c.isEmployed(r) && (!status || statusLabel(r) === d.filters[2]![status])),
      );
  const host = useRef<HTMLDivElement>(null);
  return (
    <>
      <div className="directoryHead">
        <Title page="people" />
        <div aria-live="polite">
          <p>{people(list.length)}</p>
        </div>
      </div>
      <div className="controls">
        {["Department", "Office", "Status"].map((f, i) => (
          <label key={f}>
            {f}
            <select
              value={active[i]}
              onChange={(ev) => {
                filter(active.map((n, j) => (i === j ? ev.target.selectedIndex : n)));
                show(25);
              }}
            >
              {d.filters[i]!.map((v, j) => (
                <option value={j} key={v}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        ))}
        {active.some(Boolean) && (
          <button
            onClick={() => {
              filter([0, 0, 0]);
              show(25);
            }}
          >
            Clear filters
          </button>
        )}
      </div>
      <div ref={host}>
        <Grid kind="directory" data={d.directory(list.slice(0, limit))} />
      </div>
      {limit < list.length && (
        <button
          onClick={() => {
            show(limit + 25);
            requestAnimationFrame(() =>
              host.current?.querySelectorAll<HTMLTableRowElement>("tbody tr")[limit]?.focus(),
            );
          }}
        >
          See more
        </button>
      )}
    </>
  );
}
export function Part({ i, title, children }: { i: number; title: string; children: ReactNode }) {
  const k = useDesign();
  const notes = [
    d.id,
    d.e.engagementCode,
    d.e.name,
    d.status[0]![0],
    d.streams.rows.length + " workstreams",
    d.staffCount,
    d.terms[0]![1],
    d.workNeeds.rows.length + " systems",
  ];
  return (
    <section className="part" id={"part" + i}>
      <div>
        <Opener i={i} title={title} />
        {k === "counsel" && d.sections.includes(title) && <p className="marginal">{notes[i - 1]}</p>}
      </div>
      <div>{children}</div>
    </section>
  );
}
export function Profile() {
  return (
    <>
      <Title page="person" photo>
        <p>
          {d.profile[0]} · <Code text={d.p.employeeId} />
          <span className="divider"> · </span>
          <span>{d.profile[2]}</span>
        </p>
      </Title>
      <div className="bio">
        <Facts rows={d.bio} />
      </div>
      <Part i={1} title="Reporting">
        <div className="relations">
          <Lines />
          <aside>
            <h3>Line management</h3>
            <Facts rows={d.management} />
            <p>{d.reports}</p>
          </aside>
        </div>
        <h3>Delivery</h3>
        <Grid data={d.assignment} />
        {d.deliveryStaff.join(", ")}
      </Part>
      <Part i={2} title="Systems">
        <div className="ownership">
          <h3>Ownership</h3>
          <p>{d.owned}</p>
        </div>
        <h3>Accounts</h3>
        <Grid data={d.accounts} />
        <h3>Systems for client work</h3>
        <Grid data={d.personNeeds} />
      </Part>
    </>
  );
}
export function Engagement() {
  const k = useDesign();
  const team = d.teams.find((t) => t.engagementId === d.id)!;
  const parts = [
    <Facts rows={d.client} />,
    <Facts rows={d.leadership} />,
    <>
      <p>{d.e.scope}</p>
      <p>
        <a href={href(k, "statement")}>Read the statement of work</a>
      </p>
    </>,
    <Facts rows={d.status} />,
    <Grid data={d.streams} />,
    <>
      <p>{d.staffCount} on the engagement, by home practice.</p>
      <Grid data={d.staff} />
    </>,
    <>
      <Facts rows={d.terms} />
      <h3>Milestones</h3>
      {d.milestones.rows.length ? (
        <Grid data={d.milestones} />
      ) : (
        <p>No billing milestones are recorded for this engagement.</p>
      )}
      {k === "dispatch" && <Billing />}
      <h3>Invoices</h3>
      <Grid kind="invoices" data={d.invoices} />
    </>,
    <Grid data={d.workNeeds} />,
  ];
  return (
    <>
      <div className="engagementLead">
        <Title page="engagement">
          <p>
            <Code text={d.id} /> · <Code text={d.e.engagementCode} />
            <span className="divider"> · </span>
            <span>{d.meta[2]}</span>
          </p>
        </Title>
        {k === "register" && (
          <figure>
            <Disc team={team} />
            <Caption i={4}>
              {d.staffCount} from {team.order.length} practices work on this engagement.
            </Caption>
          </figure>
        )}
      </div>
      <nav className="contents" aria-label="On this page">
        {d.sections.map((v, i) => (
          <a key={v} href={"#part" + (i + 1)}>
            {v}
          </a>
        ))}
      </nav>
      <div className="parts">
        {parts.map((children, i) => (
          <Part key={i} title={d.sections[i]!} i={i + 1}>
            {children}
          </Part>
        ))}
      </div>
    </>
  );
}
function Preamble() {
  const labels = ["Consulting firm", "Engagement", "Agreement date", "Delivery period", "Client sponsor"];
  const block = d.sow.blocks[2]!;
  if (block.kind !== "paragraph") throw Error("Missing preamble");
  return (
    <dl className="preamble">
      {block.lines.map((line, i) => {
        const label = labels[i]!,
          v = line.slice(label.length + 1);
        return (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{i === 1 ? <Code text={v} /> : v}</dd>
          </div>
        );
      })}
    </dl>
  );
}
export function Statement() {
  let n = 0;
  const k = useDesign();
  return (
    <>
      {k === "counsel" && (
        <div className="letterhead">
          <span>Statement of work</span>
          <Code text={d.id} />
        </div>
      )}
      <Title page="statement" />
      <div className="agreement">
        <article>
          {d.sow.blocks.map((b, i) => {
            if (i === 0) return null;
            if (i === 2) return <Preamble key={i} />;
            switch (b.kind) {
              case "heading":
                return <Opener key={i} i={++n} title={b.text} />;
              case "paragraph":
                return <p key={i}>{b.lines.join(" ")}</p>;
              case "list":
                return (
                  <ul key={i}>
                    {b.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                );
              case "table":
                return (
                  <Grid
                    key={i}
                    data={{
                      heads: b.header,
                      rows: b.rows,
                      numeric: b.align.flatMap((v, j) => (v === "right" ? [j] : [])),
                    }}
                  />
                );
            }
          })}
          {k === "counsel" && (
            <div className="colophon">
              <span>{d.firm}</span>
              <span>Agreed {d.sow.agreementDate}</span>
            </div>
          )}
        </article>
        <aside>
          <h2>Related</h2>
          <Facts rows={d.related} />
        </aside>
      </div>
    </>
  );
}
export function Organization() {
  const k = useDesign(),
    leader = d.root.person;
  const peak = Math.max(...d.ringCounts);
  return (
    <>
      <Title page="organization" />
      {k === "register" ? (
        <div className="ringLead">
          <p>
            <b className="display">{peak}</b> people sit on ring {d.ringCounts.indexOf(peak)}, the largest in the
            firm.
          </p>
          <p className="orgIntro">{d.orgIntro}</p>
        </div>
      ) : (
        <p className="orgIntro">{d.orgIntro}</p>
      )}
      <div className="organization">
        <figure>
          <div className="plate">
            <Orbit />
          </div>
          <Caption i={k === "register" ? 5 : 4}>
            {leader.displayName} heads {d.orbit.rings.length - 1} levels of reporting across {d.groups.length}{" "}
            departments.
          </Caption>
        </figure>
        <aside>
          <h2>{leader.displayName}</h2>
          <p>
            {leader.jobTitle}
            <br />
            {d.dept(leader.departmentId)}
          </p>
          <p>
            {d.direct} · {d.below}
          </p>
          {k === "dispatch" && <Levels />}
          <Key />
        </aside>
      </div>
    </>
  );
}

import { useRef, useState, type ReactNode } from "react";
import { type View, views, href, labels, folio, useDesign, num, paint, designs } from "./design";
import * as d from "./content";
import { SNAPSHOT_RELEASE } from "@explorer/data/snapshot";
import { portrait } from "./contract";
export function Mark() {
  const k = useDesign();
  if (k === "dispatch")
    return (
      <svg aria-hidden="true" width="34" height="36" viewBox="0 0 34 36">
        <path
          fill="currentColor"
          fillRule="evenodd"
          d="M0 18A17 17 0 1 0 34 18A17 17 0 1 0 0 18M8 18A9 9 0 1 0 26 18A9 9 0 1 0 8 18"
        />
        <path stroke="currentColor" strokeWidth="3" d="M13 5V31M21 5V31" />
      </svg>
    );
  if (k === "counsel")
    return (
      <svg width="50" height="52" viewBox="0 0 50 52" aria-hidden="true" stroke="currentColor" fill="none">
        <ellipse cx="25" cy="26" rx="20" ry="24" />
        <ellipse cx="25" cy="26" rx="17" ry="21" strokeWidth="2" />
        <path d="M34 20C29 8 14 16 15 27S29 43 34 33M34 14V21M26 27H37M32 27V36" strokeWidth="2" />
      </svg>
    );
  return (
    <svg aria-hidden="true" width="40" height="40" viewBox="0 0 48 48" fill="currentColor">
      <g fill="none" stroke="currentColor" strokeWidth="5.5">
        <circle cx="24" cy="24" r="20" />
        <path d="M37 24a13 13 0 1 1-13-13" />
      </g>
      <circle cx="24" cy="24" r="6" />
      <circle cx="33.2" cy="14.8" r="4" fill="var(--accent)" />
    </svg>
  );
}
export function Running({ page }: { page: View }) {
  return (
    <div className="running frame">
      <span>{d.firm}</span>
      <span>
        {labels[page]} · {folio(page)}
      </span>
      <time>{d.asOf}</time>
    </div>
  );
}
export function Mast({ page, phone = false }: { page: View; phone?: boolean }) {
  const k = useDesign();
  const [open, set] = useState(phone);
  const button = useRef<HTMLButtonElement>(null);
  return (
    <header
      className={"mast" + (phone ? " phone" : "") + (open ? " expanded" : "")}
      onKeyDown={(ev) => {
        if (ev.key === "Escape") {
          set(false);
          button.current?.focus();
        }
      }}
    >
      <div className="frame">
        <a className="mark" href={href(k, "home")}>
          {k === "register" ? (
            <img src="./osorio.svg" width="167" height="36" alt="Osorio" />
          ) : (
            <>
              <Mark />
              Osorio
            </>
          )}
        </a>
        <button ref={button} aria-expanded={open} onClick={() => set(!open)}>
          {open ? "Close" : "Menu"}
        </button>
        <nav aria-label="Pages">
          {views.map((v) => (
            <a key={v} href={href(k, v)} aria-current={v === page ? "page" : undefined}>
              <span>{folio(v)}</span>
              {labels[v]}
            </a>
          ))}
        </nav>
        {k === "dispatch" && <time>{d.asOf}</time>}
        <a className="compare" href="index.html">
          All studies
        </a>
      </div>
    </header>
  );
}
export function End({ page }: { page: View }) {
  const k = useDesign();
  return (
    <footer>
      <div className="frame">
        <a className="mark" href={href(k, "home")}>
          <Mark />
          {d.firm}
        </a>
        <div>
          All names and figures are fictional.
          <br />
          {d.asOf} · {SNAPSHOT_RELEASE}
        </div>
        <a href="index.html">{designs[k].name} / All studies</a>
        <b>{folio(page)}</b>
      </div>
    </footer>
  );
}
export function Title({ page, children, photo = false }: { page: View; children?: ReactNode; photo?: boolean }) {
  const k = useDesign();
  return (
    <div className="title">
      {photo ? (
        <img src={portrait(d.p.employeeId)} alt="" />
      ) : (
        <b className="locator">
          {k === "counsel" ? ["I", "II", "III", "IV", "V", "VI", "VII"][views.indexOf(page)] : folio(page)}
        </b>
      )}
      <div>
        <h1>{page === "specimen" ? "Specimen" : d.titles[page]}</h1>
        {children}
      </div>
    </div>
  );
}
export function Opener({ i, title }: { i: number; title: string }) {
  return (
    <h2>
      <span className="sectionNo">{num(i)}</span>
      {title}
    </h2>
  );
}
export function Caption({ i, children }: { i: number; children: ReactNode }) {
  const k = useDesign();
  return (
    <figcaption>
      {k !== "dispatch" && <b>Plate {num(i)}</b>} <span>{children}</span>
    </figcaption>
  );
}
function Linked({ value }: { value: string }) {
  const k = useDesign();
  const v = value === d.e.name ? "engagement" : value === d.p.displayName ? "person" : null;
  return v ? <a href={href(k, v)}>{value}</a> : value;
}
export function Facts({ rows }: { rows: d.Facts }) {
  return (
    <dl className="facts">
      {rows.map(([l, v]) => (
        <div key={l}>
          <dt>{l}</dt>
          <dd>
            <Linked value={v} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
export function Code({ text }: { text: string }) {
  return <span className="code">{text}</span>;
}
export function Grid({ data, example = false, kind = "" }: { data: d.Grid; example?: boolean; kind?: string }) {
  const { heads, rows, numeric } = data;
  const wide = heads.length > 3;
  const align = (i: number) => (numeric.includes(i) ? "numeric" : "");
  return (
    <table className={kind + (wide ? " wide" : "")}>
      <thead>
        <tr>
          {heads.map((h, i) => (
            <th scope="col" key={h} className={align(i)}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, n) => (
          <tr
            key={n}
            tabIndex={kind === "directory" ? -1 : undefined}
            className={example && n === 1 ? "hover" : ""}
          >
            {r.map((x, i) => (
              <td key={i} className={align(i)}>
                {wide && (
                  <span className="cellLabel" aria-hidden="true">
                    {heads[i]}
                  </span>
                )}
                <span>
                  {x === "—" ? (
                    <span className="empty">—</span>
                  ) : /^INV-/.test(x) ? (
                    <Code text={x} />
                  ) : (
                    <Linked value={x} />
                  )}
                </span>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
export function Key({ practice = false, swatches = false }: { practice?: boolean; swatches?: boolean }) {
  const k = useDesign();
  const entries = practice ? d.practices : d.groups;
  return (
    <ol className={"key" + (practice ? " practice" : "")}>
      {entries.map((g, i) => {
        const color = paint(k, g.departmentId);
        return (
          <li key={g.departmentId}>
            <i style={{ background: color }} />
            <span>
              {(practice || (k === "dispatch" && !swatches)) && (
                <span className="keyCode">
                  <Code text={g.departmentId} /> ·{" "}
                </span>
              )}
              {g.name}
            </span>
            <b>{swatches ? color : practice ? d.practices[i]!.total : g.members.length}</b>
          </li>
        );
      })}
    </ol>
  );
}

export function Figures() {
  return (
    <dl className="figures">
      {d.figures.map(([label, value, ...notes]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>
            <b className="display">{value}</b>
            {notes.map((note) => (
              <p key={note}>{note}</p>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}
export function Closing() {
  const k = useDesign();
  return (
    <nav aria-label="Records" className="closing">
      <a href={href(k, "people")}>People</a>
      <a href={href(k, "engagement")}>Engagements</a>
      <a href={href(k, "person") + "#part2"}>Systems</a>
      <a href={href(k, "statement")}>Documents</a>
    </nav>
  );
}

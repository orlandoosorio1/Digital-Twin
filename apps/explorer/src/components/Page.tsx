import { useEffect, type ReactNode } from "react";
import { departmentStyle } from "../data/departmentColors";
import { formatCount } from "../data/labels";
import { Link } from "react-router";

/** The browser tab title for a page title. */
export function documentTitle(title?: string) {
  return title ? `${title} · Osorio Explorer` : "Osorio Explorer";
}

/** The title the last server render asked for, taken by the pre-renderer (src/prerender.tsx). */
let serverTitle: string | undefined;
export function takeServerTitle() {
  const title = serverTitle;
  serverTitle = undefined;
  return title;
}

/** Sets the browser tab title for the current page. */
export function usePageTitle(title: string) {
  // Effects never run on the server, so a server render notes the title for the pre-rendered page's <title>.
  if (import.meta.env.SSR) serverTitle = title;
  useEffect(() => {
    document.title = documentTitle(title);
  }, [title]);
}

export interface Crumb {
  label: string;
  to?: string;
}

export function Breadcrumbs({ trail }: { trail: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb">
      {trail.map((crumb, index) => (
        <span key={`${crumb.label}-${index}`}>
          {index > 0 && " › "}
          {crumb.to ? <Link to={crumb.to}>{crumb.label}</Link> : crumb.label}
        </span>
      ))}
    </nav>
  );
}

/** A labelled list of facts, omitting missing values. */
export function Facts({ rows }: { rows: [label: string, value: ReactNode][] }) {
  return (
    <dl className="facts">
      {rows
        .filter(([, value]) => value !== undefined)
        .map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
    </dl>
  );
}

export function NotFound({ what = "page" }: { what?: string }) {
  return (
    <Recovery title="Not found" missing>
      There is no {what} at this address.
    </Recovery>
  );
}

export function Recovery({ title, missing, children }: { title: string; missing?: boolean; children: ReactNode }) {
  usePageTitle(title);
  return (
    <div className="not-found on-field bleed">
      {missing && <span aria-hidden="true">404</span>}
      <h1>{title}</h1>
      <p>{children}</p>
      <Link className="button primary" to="/">
        Back to the overview{" "}
        <span className="arrow" aria-hidden="true">
          →
        </span>
      </Link>{" "}
      <Link className="button" to="/search">
        Search the explorer
      </Link>
    </div>
  );
}

/** Shown in place of an empty table. */
export function None({ children = "None." }: { children?: ReactNode }) {
  return <p>{children}</p>;
}
/** The record total may link directly to its filtered directory. */
export function RecordLead({
  title,
  children,
  department,
  count,
  label,
  to,
}: {
  title: string;
  children: ReactNode;
  department: string;
  count: number;
  label: string;
  to?: string;
}) {
  const total = (
    <>
      <strong>{formatCount(count)}</strong>
      {label}
    </>
  );
  return (
    <header className="record-lead on-field bleed" style={departmentStyle(department)}>
      <div>
        <h1>{title}</h1>
        <p>{children}</p>
      </div>
      {to ? (
        <Link className="record-count" to={to}>
          {total}
        </Link>
      ) : (
        <div className="record-count">{total}</div>
      )}
    </header>
  );
}

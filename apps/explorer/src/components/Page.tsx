import { useEffect, type ReactNode } from "react";
import { Link } from "react-router";

/** Sets the browser tab title for the current page. */
export function usePageTitle(title: string) {
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.title = `${title} · Osorio Explorer`;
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

/**
 * A labelled list of key facts. Rows with an undefined value are left out.
 * The "tiles" variant lays the facts out side by side as cards, for a page's headline figures.
 */
export function Facts({ rows, variant }: { rows: [label: string, value: ReactNode][]; variant?: "tiles" }) {
  return (
    <dl className={variant}>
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
  usePageTitle("Not found");
  return (
    <>
      <h1>Not found</h1>
      <p>
        There is no {what} at this address. <Link to="/">Back to the overview</Link>.
      </p>
    </>
  );
}

/** Shown in place of an empty table. */
export function None({ children = "None." }: { children?: ReactNode }) {
  return <p>{children}</p>;
}

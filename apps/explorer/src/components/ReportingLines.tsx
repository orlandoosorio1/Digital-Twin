import type { CSSProperties } from "react";
import { Link } from "react-router";
import type { Employee } from "../data/model";
import { company } from "../data/snapshot";
import { Avatar } from "./Avatar";
import { deliveryLine, reportingLine } from "../data/peopleLines";
import { layOutLines, type Point, type Segment } from "../geometry/lines";
import { EngagementLink } from "./links";

/** Each column's centre, as a percentage of the drawing's width. */
const COLUMN_X = { [-1]: 25, 0: 50, 1: 75 } as const;
const ANCHOR_ORDER = { gap: 0, top: 1, bottom: 2 } as const;

/** A point's distance down the drawing, from the row heights the stylesheet sets for the screen size. */
function top(p: Point): string {
  if (p.at === "top") return `calc(${p.row} * var(--lines-step))`;
  if (p.at === "bottom") return `calc(${p.row} * var(--lines-step) + var(--lines-card))`;
  return `calc(${p.row} * var(--lines-step) - var(--lines-gap) / 2)`;
}

/** Lines are 2 px thick, centred on their points. */
function segmentStyle({ from, to }: Segment): CSSProperties {
  if (from.column === to.column && from.offset === to.offset) {
    const down = (p: Point) => p.row * 3 + ANCHOR_ORDER[p.at];
    const [upper, lower] = down(from) <= down(to) ? [from, to] : [to, from];
    return {
      left: `calc(${COLUMN_X[from.column]}% + ${from.offset - 1}px)`,
      top: top(upper),
      height: `calc(${top(lower)} - ${top(upper)})`,
    };
  }
  const across = (p: Point) => COLUMN_X[p.column] * 100 + p.offset;
  const [left, right] = across(from) <= across(to) ? [from, to] : [to, from];
  return {
    left: `calc(${COLUMN_X[left.column]}% + ${left.offset - 1}px)`,
    width: `calc(${COLUMN_X[right.column] - COLUMN_X[left.column]}% + ${right.offset - left.offset + 2}px)`,
    top: `calc(${top(from)} - 1px)`,
  };
}

/** "A", "A and B", "A, B and C". */
function listNames(names: string[]): string {
  return names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

const nameOf = (id: string) => company.employeeById.get(id)?.displayName ?? id;

/**
 * The person's reporting line from the head of the firm down to them, and, when they are on client work, the line of
 * people directing that work, drawn side by side and joined where they share people. Nothing is drawn for the head
 * of the firm, who reports to no one.
 */
export function ReportingLines({ employee }: { employee: Employee }) {
  const reporting = reportingLine(employee.employeeId);
  if (reporting.length < 2) return null;
  const delivery = deliveryLine(employee.employeeId);
  const layout = layOutLines(reporting, delivery?.people ?? null);
  const lineManager = reporting[reporting.length - 2];
  const engagement = delivery ? company.engagementById.get(delivery.engagementId) : undefined;

  function role(id: string): string {
    if (id === employee.employeeId) return employee.jobTitle;
    const roles: string[] = id === lineManager ? ["Line manager"] : [];
    roles.push(...(delivery?.roles.get(id) ?? []));
    return roles.length ? roles.join(" · ") : (company.employeeById.get(id)?.jobTitle ?? "");
  }

  const others = layout.shared.filter((id) => id !== employee.employeeId).map(nameOf);
  const described = (people: string[]) =>
    people.map((id) => (id === employee.employeeId ? nameOf(id) : `${nameOf(id)}, ${role(id)}`)).join("; ");

  return (
    <figure className="lines">
      <figcaption className="plate-caption">
        <b>Plate 03</b>
        {delivery && engagement ? (
          <>
            <p>
              Two lines lead to {employee.displayName}: line management, and client work on{" "}
              <EngagementLink id={engagement.engagementId} />.{" "}
              {others.length
                ? `Both run through ${listNames(others)}.`
                : `They share no one above ${employee.displayName}.`}
            </p>
            <p className="lines-key" aria-hidden="true">
              <span>Line management</span>
              <span className="is-delivery">Client work</span>
            </p>
          </>
        ) : (
          <p>The line of managers from the head of the firm down to {employee.displayName}.</p>
        )}
      </figcaption>
      <p className="visually-hidden">
        Line management, from the top: {described(reporting)}.
        {delivery && engagement && ` Client work on ${engagement.name}, from the top: ${described(delivery.people)}.`}
      </p>
      <div className="lines-drawing" style={{ "--lines-rows": layout.rows } as CSSProperties}>
        {layout.segments.map((segment, index) => (
          <i
            key={index}
            className={`line-segment${segment.kind === "delivery" ? " is-delivery" : ""}`}
            style={segmentStyle(segment)}
            data-across={
              segment.from.column !== segment.to.column || segment.from.offset !== segment.to.offset ? "" : undefined
            }
            aria-hidden="true"
          />
        ))}
        {layout.nodes.map(({ employeeId, row, column }) => {
          const person = company.employeeById.get(employeeId);
          if (!person) return null;
          const style = {
            top: `calc(${row} * var(--lines-step))`,
            left: `calc(${COLUMN_X[column]}% - var(--lines-card-width) / 2)`,
          };
          const content = (
            <>
              <Avatar employee={person} />
              <span className="line-card-text">
                <span className="line-card-name">{person.displayName}</span>
                <span className="line-card-role">{role(employeeId)}</span>
              </span>
            </>
          );
          return employeeId === employee.employeeId ? (
            <div key={employeeId} className="line-card is-subject" style={style}>
              {content}
            </div>
          ) : (
            <Link key={employeeId} className="line-card" to={`/people/${employeeId}`} style={style}>
              {content}
            </Link>
          );
        })}
      </div>
    </figure>
  );
}

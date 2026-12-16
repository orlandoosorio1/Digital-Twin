import type { RefObject } from "react";
import { Link } from "react-router";
import { departmentColor } from "../data/departmentColors";
import { company } from "../data/snapshot";
import type { Circle } from "../geometry/globe";
import { cardPosition } from "../geometry/globeCard";
import { Avatar } from "./Avatar";

/** The card about one person, laid beside their face once the view is close enough. The globe places it each frame. */
export function PersonCard({ id, ref }: { id: string; ref: RefObject<HTMLDivElement | null> }) {
  const person = company.employeeById.get(id);
  if (!person) return null;
  const color = departmentColor(person.departmentId);
  const office = company.officeById.get(person.officeId);
  return (
    <div className="globe-card" ref={ref}>
      <span className="globe-card-face">
        <Avatar employee={person} />
      </span>
      <div>
        <p className="globe-card-name">{person.displayName}</p>
        <p>{person.jobTitle}</p>
        <p className="globe-card-place">
          <i style={{ background: color.light }} />
          {company.departmentById.get(person.departmentId)?.name ?? person.departmentId}
        </p>
        {office && (
          <p className="globe-card-place">{office.kind === "remote" ? "Works remotely" : office.name + " office"}</p>
        )}
        <Link to={"/people/" + id}>
          View profile<span className="visually-hidden">: {person.displayName}</span>
        </Link>
      </div>
    </div>
  );
}

/** The canvas bounds the card both in the page and in full screen. */
export function placeCard(panel: HTMLElement, surface: HTMLCanvasElement, art: HTMLElement, face: Circle) {
  const frame = surface.getBoundingClientRect();
  const controls = [...art.querySelectorAll<HTMLElement>(".globe-controls button, .globe-close")]
    .map((control) => control.getBoundingClientRect())
    .filter((b) => b.width > 0)
    .map((b) => ({
      left: b.left - frame.left - 6,
      top: b.top - frame.top - 6,
      right: b.right - frame.left + 6,
      bottom: b.bottom - frame.top + 6,
    }));
  const [x, y] = cardPosition(
    { width: surface.clientWidth, height: surface.clientHeight },
    { width: panel.offsetWidth, height: panel.offsetHeight },
    face,
    controls,
  );
  panel.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
}

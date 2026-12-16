import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { formatCount } from "../data/labels";
import type { Employee } from "../data/model";
import { company } from "../data/snapshot";
import { peopleFinder, type OrbitLayout, type OrbitNode } from "../geometry/orbit";
import { DepartmentLink, PersonLink } from "./links";
import { useReducedMotion } from "./motion";

/** Up to eight people matching a search, those whose name starts with it first. */
const findPeople = peopleFinder(company.employed);

/** A search field with a list of matching people: arrow keys move through it, Enter or a click chooses. */
export function PersonSearch({ onChoose }: { onChoose: (id: string) => void }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const id = useId();
  const field = id + "-field";
  const list = id + "-list";
  const matches = useMemo(() => findPeople(query), [query]);
  const showing = open && matches.length > 0;

  function choose(person: Employee) {
    onChoose(person.employeeId);
    setQuery("");
    setOpen(false);
  }
  function keys(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!matches.length) return;
      event.preventDefault();
      setOpen(true);
      const by = event.key === "ArrowDown" ? 1 : -1;
      setActive((index) => (showing ? (index + by + matches.length) % matches.length : 0));
    } else if (event.key === "Enter" && showing) {
      event.preventDefault();
      choose(matches[active] ?? matches[0]!);
    } else if (event.key === "Escape" && (open || query)) {
      event.preventDefault();
      event.stopPropagation();
      if (showing) setOpen(false);
      else setQuery("");
    }
  }

  return (
    <div className="orbit-search">
      <label htmlFor={field}>Find a person</label>
      <input
        id={field}
        type="search"
        role="combobox"
        autoComplete="off"
        spellCheck={false}
        placeholder="Name or title"
        aria-autocomplete="list"
        aria-expanded={showing}
        aria-controls={list}
        aria-activedescendant={showing ? `${list}-${active}` : undefined}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={keys}
      />
      <ul id={list} role="listbox" aria-label="Matching people" hidden={!showing}>
        {showing &&
          matches.map((person, index) => (
            <li
              key={person.employeeId}
              id={`${list}-${index}`}
              role="option"
              aria-selected={index === active}
              onMouseDown={(event) => {
                event.preventDefault();
                choose(person);
              }}
              onMouseEnter={() => setActive(index)}
            >
              <span>{person.displayName}</span>
              <span>{person.jobTitle}</span>
            </li>
          ))}
      </ul>
      {open && query.trim() && !matches.length && <p className="orbit-search-none">No one matches that.</p>}
    </div>
  );
}

type PanelProps = {
  id: string | null;
  onClear: () => void;
  layout: OrbitLayout;
  colorOf: (node: OrbitNode) => string;
};

/** The person chosen, or the managing partner at the centre: who they are, their team, and who they report to. */
function PersonDetails({ id, onClear, layout, colorOf }: PanelProps) {
  const node = (id ? layout.byId.get(id) : null) ?? layout.root;
  const person = node.person;
  const managers: OrbitNode[] = [];
  for (let manager = node.parent; manager; manager = manager.parent) managers.push(manager);
  const reports = node.children.length;
  return (
    <div className="orbit-person">
      <p className="orbit-location">{id ? "Chosen" : "At the centre"}</p>
      <h2>
        <PersonLink id={person.employeeId} />
      </h2>
      <p className="orbit-role">{person.jobTitle}</p>
      <p className="orbit-department">
        <DepartmentLink id={person.departmentId} onField />
      </p>
      <p className="orbit-team">
        {reports ? `${formatCount(reports)} direct ${reports === 1 ? "report" : "reports"}` : "No direct reports"}
        {node.descendants > reports && ` · ${formatCount(node.descendants)} in their reporting line`}
      </p>
      {managers.length > 0 && (
        <>
          <h3>Reports to</h3>
          <ol className="orbit-chain">
            {managers.map((manager) => (
              <li key={manager.person.employeeId} style={{ "--department": colorOf(manager) } as CSSProperties}>
                <PersonLink id={manager.person.employeeId} />
                <span>{manager.person.jobTitle}</span>
              </li>
            ))}
          </ol>
        </>
      )}
      {id ? (
        <button type="button" className="orbit-clear" onClick={onClear}>
          Clear choice
        </button>
      ) : (
        <p className="orbit-note">Each ring is one level of reporting. Choose anyone to trace their line back here.</p>
      )}
    </div>
  );
}

/** How long the panel takes to let the person shown go, and then to bring the next in, in milliseconds. */
const PANEL_OUT = 90;
const PANEL_IN = 200;

/**
 * The panel's person, changing smoothly: whoever is shown fades out, the next fades in with their name rising into
 * place, and the panel's height glides between theirs, so the key beneath it never jumps. The first person shown, and
 * every change with reduced motion, simply appears.
 */
export function PersonPanel({ id, ...details }: PanelProps) {
  const reduced = useReducedMotion();
  const frame = useRef<HTMLDivElement>(null);
  const wanted = useRef(id);
  const timer = useRef(0);
  const [shown, setShown] = useState(id);
  const [leaving, setLeaving] = useState(false);
  /** How many times the person shown has changed: each change replays the entrance and the glide. */
  const [swaps, setSwaps] = useState(0);

  useEffect(() => {
    wanted.current = id;
    // A change while the person shown is still fading out joins that change, which shows whoever is wanted by then.
    if (timer.current || id === shown) return;
    const box = frame.current;
    if (reduced || !box) {
      setShown(id);
      return;
    }
    // The panel holds its height while the person shown fades out.
    delete box.dataset.gliding;
    box.style.height = box.offsetHeight + "px";
    setLeaving(true);
    timer.current = window.setTimeout(() => {
      timer.current = 0;
      setLeaving(false);
      setShown(wanted.current);
      setSwaps((count) => count + 1);
    }, PANEL_OUT);
  }, [id, shown, reduced]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // With the next person in place, the panel glides from the height it held to theirs.
  useLayoutEffect(() => {
    const box = frame.current;
    if (!swaps || !box) return;
    const from = box.getBoundingClientRect().height;
    box.style.height = "";
    const to = box.getBoundingClientRect().height;
    if (Math.abs(to - from) < 1) return;
    box.style.height = from + "px";
    box.dataset.gliding = "";
    void box.offsetHeight;
    box.style.height = to + "px";
    const done = () => {
      box.style.height = "";
      delete box.dataset.gliding;
    };
    const ended = (event: TransitionEvent) => {
      if (event.target === box && event.propertyName === "height") done();
    };
    const fallback = window.setTimeout(done, PANEL_IN + 150);
    box.addEventListener("transitionend", ended);
    return () => {
      window.clearTimeout(fallback);
      box.removeEventListener("transitionend", ended);
    };
  }, [swaps]);

  return (
    <div
      className="orbit-person-frame"
      ref={frame}
      data-leaving={leaving ? "" : undefined}
      data-entering={swaps ? "" : undefined}
    >
      <PersonDetails key={swaps} id={shown} {...details} />
    </div>
  );
}

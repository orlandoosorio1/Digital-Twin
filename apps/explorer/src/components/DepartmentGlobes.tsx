import { memo, useEffect, useId, useRef, type CSSProperties } from "react";
import { Link } from "react-router";
import { departmentColor, departmentStyle } from "../data/departmentColors";
import { formatCount, JOB_LEVEL, JOB_LEVELS } from "../data/labels";
import { company } from "../data/snapshot";
import {
  arrivalSeconds,
  arrivalShown,
  dotRadius,
  GLOBES,
  latitude,
  layOutGlobe,
  shelfUnits,
  shelve,
  turn,
  type DepartmentGlobe,
  type TurnedDot,
} from "../geometry/departmentGlobe";
import { dotOpacity, springStep } from "../geometry/globe";

const members = (departmentId: string) =>
  company.employeesByDepartment.get(departmentId)?.filter(company.isEmployed) ?? [];

/** The shelves, client practices then internal departments, each largest first, as the table below lists them. */
const shelves = shelve(company.departments, (department) => members(department.departmentId).length);

/** Each department in shelf order, its current people counted by level and spread over a globe. */
const drawn = shelves.flatMap((shelf) => shelf.departments).map((department, index) => {
  const id = department.departmentId;
  const people = members(id);
  const counts = JOB_LEVELS.map((level) => people.filter((e) => e.jobLevel === level).length);
  const described = JOB_LEVELS.flatMap((level, i) => {
    const count = counts[i]!;
    return count ? [`${formatCount(count)} ${JOB_LEVEL[level].toLowerCase()}${count === 1 ? "" : "s"}`] : [];
  }).join(", ");
  return {
    id,
    kind: department.kind,
    size: people.length,
    globe: layOutGlobe(counts),
    color: departmentColor(id).light,
    // Each globe rests turned a little differently from the one before, so the thirteen do not turn as one.
    yaw: index * 0.9,
    label: `${id} ${formatCount(people.length)} people in ${department.name}. ${described}.`,
  };
});

const shelved = shelves.map((shelf) => {
  const globes = drawn.filter((d) => d.kind === shelf.kind);
  return {
    ...shelf,
    globes,
    people: globes.reduce((sum, d) => sum + d.size, 0),
    units: shelfUnits(globes.map((d) => d.globe.radius)),
  };
});

/** In units: both shelves across, side by side, and the longer alone, for when they stand one above the other. */
const ROW_UNITS = shelved.reduce((sum, shelf) => sum + shelf.units, 0);
const SHELF_UNITS = Math.max(...shelved.map((shelf) => shelf.units));
/** How strongly the lines between levels are drawn. */
const SEAM = 0.28;
/** The other globes fade to this while one is pointed at. */
const FADED = 0.3;

const hundredth = (value: number) => Math.round(value * 100) / 100;

/**
 * A globe at rest as the server draws it, shown until scripts run and the canvas takes over: its dots, back to front, as
 * one path for each shade, and the near half of each line between levels.
 */
const GlobeStill = memo(function GlobeStill({ globe, yaw }: { globe: DepartmentGlobe; yaw: number }) {
  const r = globe.radius;
  const shades = new Map<number, string[]>();
  globe.dots
    .map((dot) => turn(dot, yaw, GLOBES.tilt))
    .sort((a, b) => a.depth - b.depth)
    .forEach((dot) => {
      const size = hundredth(dotRadius(dot.depth));
      const x = hundredth(dot.x * r - size);
      const y = hundredth(dot.y * r);
      const shade = dotOpacity(dot.depth);
      const arcs = shades.get(shade) ?? [];
      arcs.push(`M${x} ${y}a${size} ${size} 0 1 0 ${2 * size} 0a${size} ${size} 0 1 0 ${-2 * size} 0`);
      shades.set(shade, arcs);
    });
  const seams = globe.seams.flatMap((height) => {
    const line = latitude(height, GLOBES.tilt);
    if (!line.near) return [];
    const at = (t: number) => `${hundredth(r * line.across * Math.cos(t))} ${hundredth(r * (line.cy + line.down * Math.sin(t)))}`;
    const half = (line.near.from + line.near.to) / 2;
    // In two arcs, so that a line wholly in front still draws.
    const rx = hundredth(r * line.across);
    const ry = hundredth(r * line.down);
    return [`M${at(line.near.from)}A${rx} ${ry} 0 0 1 ${at(half)}A${rx} ${ry} 0 0 1 ${at(line.near.to)}`];
  });
  return (
    <svg className="globe-still" viewBox={`${-r} ${-r} ${2 * r} ${2 * r}`} aria-hidden="true">
      {seams.length > 0 && <path className="globe-seams" d={seams.join("")} />}
      {[...shades].map(([shade, arcs]) => (
        <path key={shade} d={arcs.join("")} opacity={shade} />
      ))}
    </svg>
  );
});

/**
 * The Departments page's plate: each department as a small globe of its people, one dot per person in its colour,
 * spread from its executives and partners at the north pole to its most junior level at the south, with a faint line
 * where one level meets the next. Every globe has the same spacing between dots, so its size shows its headcount. The
 * globes stand on two shelves, client practices and internal departments, each running from the largest down.
 *
 * The globes turn slowly. On arrival each knits itself together from the pole down, a beat after the one before it.
 * Pointing at a globe, or focusing its link, tips its pole toward the viewer while the others pause and fade, and marks
 * the department's row in the table below; pointing at a row does the same for its globe.
 */
export function DepartmentGlobes({
  active,
  onActive,
}: {
  active: string | null;
  onActive: (departmentId: string | null) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLCanvasElement>(null);
  const pointed = useRef(active);
  const wake = useRef(() => {});

  useEffect(() => {
    pointed.current = active;
    wake.current();
  }, [active]);

  useEffect(() => {
    const frame = box.current;
    const canvas = surface.current;
    const ctx = canvas?.getContext("2d");
    if (!frame || !canvas || !ctx) return;
    const media = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let reduced = media?.matches ?? false;
    const stills = [...frame.querySelectorAll<SVGSVGElement>(".globe-still")];
    // The page holds the still globes back while an arrival may yet play (department-globes.css). If they already
    // show, because motion is unwelcome or scripts came late, the globes stay whole rather than knitting over them.
    const waiting = stills[0] ? getComputedStyle(stills[0]).visibility === "hidden" : false;
    let arriving = !reduced && waiting;
    let elapsed = 0;
    let seen = typeof IntersectionObserver === "undefined";
    let onScreen = true;
    const ending = arrivalSeconds(drawn.length);
    const state = drawn.map((d) => ({ yaw: d.yaw, pitch: GLOBES.tilt as number, tipping: 0, spin: reduced ? 0 : 1, strength: 1 }));
    // Each globe's dots as drawn, kept from frame to frame, with their places in the layout for the arrival.
    const turned = drawn.map((d) => d.globe.dots.map((_, index) => ({ x: 0, y: 0, depth: 0, index })));
    let places: { x: number; y: number; unit: number }[] = [];
    let measured = false;
    let request = 0;
    let last = 0;

    function measure() {
      const outer = frame!.getBoundingClientRect();
      places = stills.map((svg, i) => {
        const r = svg.getBoundingClientRect();
        return {
          x: r.left - outer.left + r.width / 2,
          y: r.top - outer.top + r.height / 2,
          unit: r.width / (2 * drawn[i]!.globe.radius),
        };
      });
      const ratio = window.devicePixelRatio || 1;
      const width = Math.round(outer.width * ratio);
      const height = Math.round(outer.height * ratio);
      if (canvas!.width !== width || canvas!.height !== height) {
        canvas!.width = width;
        canvas!.height = height;
      }
      measured = true;
    }

    function paint(now: number) {
      request = 0;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      if (!measured) measure();
      const aim = pointed.current;
      let moving = false;
      drawn.forEach((d, i) => {
        const s = state[i]!;
        const other = aim !== null && aim !== d.id;
        const tilt = aim === d.id ? GLOBES.tipped : GLOBES.tilt;
        if (reduced) {
          s.pitch = tilt;
          s.tipping = 0;
        } else {
          const step = springStep(s.pitch, s.tipping, tilt, dt);
          s.pitch = step.value;
          s.tipping = step.speed;
        }
        const spin = reduced || other ? 0 : 1;
        s.spin += (spin - s.spin) * (1 - Math.exp(-5 * dt));
        s.yaw += (s.spin * dt * 2 * Math.PI) / GLOBES.spin;
        const strength = other ? FADED : 1;
        s.strength += (strength - s.strength) * (1 - Math.exp(-14 * dt));
        if (
          spin > 0 || // After a wake, dt = 0. Schedule the second frame even when starting at rest.
          s.spin > 1e-3 ||
          Math.abs(s.pitch - tilt) + Math.abs(s.tipping) > 1e-4 ||
          Math.abs(s.strength - strength) > 1e-3
        ) {
          moving = true;
        }
      });
      if (arriving && seen) {
        elapsed += dt;
        if (elapsed >= ending) arriving = false;
        moving = true;
      }

      const ratio = window.devicePixelRatio || 1;
      ctx!.setTransform(1, 0, 0, 1, 0, 0);
      ctx!.clearRect(0, 0, canvas!.width, canvas!.height);
      ctx!.lineWidth = 1;
      drawn.forEach((d, i) => {
        const s = state[i]!;
        const at = places[i];
        if (!at) return;
        const r = d.globe.radius * at.unit;
        const count = d.globe.dots.length;
        ctx!.setTransform(ratio, 0, 0, ratio, ratio * at.x, ratio * at.y);
        ctx!.fillStyle = d.color;
        ctx!.strokeStyle = d.color;

        // The near half of each line between levels, arriving with the globe's last dots.
        const whole = arriving ? arrivalShown(i, count - 1, count, elapsed) : 1;
        for (const height of d.globe.seams) {
          const line = latitude(height, s.pitch);
          if (!line.near) continue;
          ctx!.globalAlpha = SEAM * s.strength * whole;
          ctx!.beginPath();
          ctx!.ellipse(0, r * line.cy, r * line.across, r * line.down, 0, line.near.from, line.near.to);
          ctx!.stroke();
        }

        const dots = turned[i]!;
        for (const dot of dots) turn(d.globe.dots[dot.index]!, s.yaw, s.pitch, dot as TurnedDot);
        dots.sort((a, b) => a.depth - b.depth);
        for (const dot of dots) {
          const shown = arriving ? arrivalShown(i, dot.index, count, elapsed) : 1;
          if (shown <= 0) continue;
          ctx!.globalAlpha = dotOpacity(dot.depth) * s.strength * shown;
          ctx!.beginPath();
          ctx!.arc(dot.x * r, dot.y * r, dotRadius(dot.depth) * at.unit * (0.4 + 0.6 * shown), 0, 2 * Math.PI);
          ctx!.fill();
        }
      });
      ctx!.globalAlpha = 1;
      frame!.dataset.live = "";
      if (onScreen && moving) request = requestAnimationFrame(paint);
    }

    function start() {
      if (request || !onScreen) return;
      last = 0;
      request = requestAnimationFrame(paint);
    }
    wake.current = start;

    function motion() {
      reduced = media?.matches ?? false;
      if (reduced) arriving = false;
      start();
    }

    const visibility =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            onScreen = entry?.isIntersecting ?? true;
            start();
          });
    // The arrival waits until a fair share of the globes is in view, so on a phone, should they sit below the fold, it
    // plays when scrolled to rather than unseen.
    const arrival =
      seen || !arriving
        ? null
        : new IntersectionObserver(
            (entries) => {
              if (!entries.some((entry) => entry.intersectionRatio >= 0.3)) return;
              seen = true;
              arrival?.disconnect();
              start();
            },
            { threshold: 0.3 },
          );
    const resize =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            measured = false;
            start();
          });
    visibility?.observe(frame);
    arrival?.observe(frame);
    resize?.observe(frame);
    for (const still of stills) resize?.observe(still);
    media?.addEventListener("change", motion);
    document.fonts?.ready.then(() => {
      measured = false;
      start();
    });
    start();

    return () => {
      cancelAnimationFrame(request);
      request = 0;
      visibility?.disconnect();
      arrival?.disconnect();
      resize?.disconnect();
      media?.removeEventListener("change", motion);
      wake.current = () => {};
      onScreen = false;
      delete frame.dataset.live;
    };
  }, []);

  const named = useId();
  return (
    <div className="globe-plate">
      <div
        className="department-globes"
        ref={box}
        style={{ "--row-units": hundredth(ROW_UNITS), "--shelf-units": hundredth(SHELF_UNITS) } as CSSProperties}
      >
        <canvas ref={surface} aria-hidden="true" />
        <div className="shelves" data-active={active !== null ? "" : undefined}>
          {shelved.map((shelf) => (
            <div className="shelf" key={shelf.kind}>
              <p className="shelf-heading" id={named + shelf.kind}>
                {shelf.label} <span>{formatCount(shelf.people)} people</span>
              </p>
              <ul className="globes" aria-labelledby={named + shelf.kind}>
                {shelf.globes.map(({ id, size, globe, yaw, label }) => (
                  <li
                    key={id}
                    data-active={active === id ? "" : undefined}
                    style={{ ...departmentStyle(id), "--radius": globe.radius } as CSSProperties}
                    onMouseEnter={() => onActive(id)}
                    onMouseLeave={() => onActive(null)}
                  >
                    <Link
                      to={"/departments/" + id}
                      aria-label={label}
                      onFocus={() => onActive(id)}
                      onBlur={() => onActive(null)}
                    >
                      <GlobeStill globe={globe} yaw={yaw} />
                      <span className="globe-label" aria-hidden="true">
                        <b>{id}</b>{" "}
                        <span>{formatCount(size)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <p className="plate-caption globe-caption">
        <b>Plate 06</b>
        <span>
          Each dot is one employee, at the same spacing on every globe, so a globe's size shows its headcount. Executives
          and partners sit at the north pole and each department's most junior level at the south, with a line where
          one level meets the next.
        </span>
      </p>
    </div>
  );
}

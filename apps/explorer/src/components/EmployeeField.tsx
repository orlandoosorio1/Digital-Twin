import { useEffect, useRef, useState, type RefObject } from "react";
import { Link } from "react-router";
import { departmentColor } from "../data/departmentColors";
import { formatCount } from "../data/labels";
import { company } from "../data/snapshot";
import {
  dotOpacity,
  dotRadius,
  GLOBE,
  OPACITY_STEPS,
  placeOnGlobe,
  projectGlobe,
  SPIN_SECONDS,
  type DrawnPoint,
} from "./globe";

const groups = company.departments.map((department) => ({
  ...department,
  color: departmentColor(department.departmentId),
  members: (company.employeesByDepartment.get(department.departmentId) ?? []).filter(company.isEmployed),
}));
const points = placeOnGlobe(groups.map((group) => group.members));
/** The globe at rest: what the server draws, and where the spin starts. */
const atRest = projectGlobe(points, 0, GLOBE.tilt);
/** Departments other than the highlighted one fade to this strength. */
const DIMMED = 0.14;
const tenth = (n: number) => Math.round(n * 10) / 10;

/**
 * Takes over the globe once scripts run: draws its dots on a canvas laid over the server's SVG, turning once every
 * SPIN_SECONDS, and reports the department of the dot under the pointer. The spin eases to a stop while the pointer is
 * on the globe, pauses while the globe is off screen, and never starts with reduced motion. It is the overview's one
 * animation drawn frame by frame (DESIGN.md).
 */
function useSpinningGlobe(
  box: RefObject<HTMLDivElement | null>,
  canvas: RefObject<HTMLCanvasElement | null>,
  highlighted: number | null,
  onPoint: (group: number | null) => void,
) {
  const highlight = useRef(highlighted);
  const wake = useRef(() => {});
  useEffect(() => {
    highlight.current = highlighted;
    wake.current();
  }, [highlighted]);

  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!box.current || !canvas.current || !context || typeof window === "undefined") return;
    const art = box.current;
    const surface = canvas.current;
    const ctx = context;
    const media = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let reduced = media?.matches ?? false;
    let yaw = 0;
    let spin = 0;
    let last = 0;
    let frame = 0;
    let onScreen = true;
    let pointerOn = false;
    let pointed: number | null = null;
    let view = { scale: 1, left: 0, top: 0 };
    const strength = groups.map(() => 1);
    const drawn: DrawnPoint[] = [];
    const batches = Array.from({ length: (OPACITY_STEPS + 1) * groups.length }, (): DrawnPoint[] => []);

    function paint(now: number) {
      frame = 0;
      // The spin moves the nearest dots about half a pixel in a thirtieth of a second, so it draws at most that often.
      if (last && now - last < 1000 / 30 - 4) {
        frame = requestAnimationFrame(paint);
        return;
      }
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const speed = reduced || pointerOn ? 0 : (2 * Math.PI) / SPIN_SECONDS;
      // Ease to the new speed over about 0.7 s; the last crawl, under half a pixel a second, stops outright.
      spin = reduced ? speed : spin + (speed - spin) * Math.min(1, dt * 5);
      if (speed === 0 && spin < 0.002) spin = 0;
      yaw -= spin * dt;
      let settling = false;
      strength.forEach((value, group) => {
        const goal = highlight.current === null || highlight.current === group ? 1 : DIMMED;
        const next = reduced ? goal : value + (goal - value) * Math.min(1, dt * 10);
        strength[group] = Math.abs(goal - next) < 0.005 ? goal : next;
        if (strength[group] !== goal) settling = true;
      });

      const width = surface.clientWidth;
      const height = surface.clientHeight;
      if (!width || !height) return;
      const ratio = window.devicePixelRatio || 1;
      if (surface.width !== Math.round(width * ratio) || surface.height !== Math.round(height * ratio)) {
        surface.width = Math.round(width * ratio);
        surface.height = Math.round(height * ratio);
      }
      // Fit the drawing box as the SVG does: whole, and centred.
      const scale = Math.min(width / GLOBE.width, height / GLOBE.height);
      view = { scale, left: (width - GLOBE.width * scale) / 2, top: (height - GLOBE.height * scale) / 2 };
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, surface.width, surface.height);
      ctx.setTransform(ratio * scale, 0, 0, ratio * scale, ratio * view.left, ratio * view.top);
      // One path per shade and department, faintest (farthest) first: about 150 fills a frame instead of 1,000.
      for (const batch of batches) batch.length = 0;
      for (const dot of projectGlobe(points, yaw, GLOBE.tilt, drawn)) {
        batches[Math.round(dotOpacity(dot.depth) * OPACITY_STEPS) * groups.length + dot.point.group]!.push(dot);
      }
      ctx.lineWidth = 1.3;
      batches.forEach((batch, key) => {
        if (!batch.length) return;
        const group = key % groups.length;
        const color = groups[group]!.color;
        ctx.globalAlpha = (Math.floor(key / groups.length) / OPACITY_STEPS) * strength[group]!;
        ctx.beginPath();
        for (const dot of batch) {
          const r = dotRadius(dot.depth);
          ctx.moveTo(dot.x + r, dot.y);
          ctx.arc(dot.x, dot.y, r, 0, 2 * Math.PI);
        }
        ctx.fillStyle = color.tint;
        ctx.fill();
        ctx.strokeStyle = color.strong;
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
      art.dataset.live = "";
      if (onScreen && (speed > 0 || spin > 0 || settling)) frame = requestAnimationFrame(paint);
      else last = 0;
    }
    function start() {
      if (!frame && onScreen) frame = requestAnimationFrame(paint);
    }
    wake.current = start;

    // The department under a mouse or pen. Touch scrolls the page, so it neither points nor stops the spin.
    function point(event: PointerEvent) {
      if (event.pointerType === "touch") return;
      const rect = surface.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = (((event.clientX - rect.left) / rect.width) * surface.clientWidth - view.left) / view.scale;
      const y = (((event.clientY - rect.top) / rect.height) * surface.clientHeight - view.top) / view.scale;
      pointerOn = Math.hypot(x - GLOBE.cx, y - GLOBE.cy) <= GLOBE.radius + 4;
      let nearest: number | null = null;
      let reach = 9;
      if (pointerOn) {
        for (const dot of drawn) {
          const distance = Math.hypot(dot.x - x, dot.y - y);
          if (dot.depth > 0 && distance < reach) {
            reach = distance;
            nearest = dot.point.group;
          }
        }
      }
      if (nearest !== pointed) {
        pointed = nearest;
        onPoint(nearest);
      }
      start();
    }
    function leave() {
      pointerOn = false;
      if (pointed !== null) {
        pointed = null;
        onPoint(null);
      }
      start();
    }
    function motion() {
      reduced = media?.matches ?? false;
      start();
    }

    const visibility =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            onScreen = entry?.isIntersecting ?? true;
            start();
          });
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => start());
    visibility?.observe(art);
    resize?.observe(art);
    media?.addEventListener("change", motion);
    art.addEventListener("pointermove", point);
    art.addEventListener("pointerleave", leave);
    start();
    return () => {
      cancelAnimationFrame(frame);
      visibility?.disconnect();
      resize?.disconnect();
      media?.removeEventListener("change", motion);
      art.removeEventListener("pointermove", point);
      art.removeEventListener("pointerleave", leave);
      delete art.dataset.live;
      wake.current = () => {};
    };
  }, [box, canvas, onPoint]);
}

export function EmployeeField() {
  const panel = useRef<HTMLDivElement>(null);
  const art = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [listed, setListed] = useState<number | null>(null);
  const [pointed, setPointed] = useState<number | null>(null);
  const highlighted = listed ?? pointed;
  useSpinningGlobe(art, canvas, highlighted, setPointed);

  useEffect(() => {
    if (typeof window === "undefined" || window.CSS?.supports("animation-timeline: view()")) return;
    const figure = panel.current;
    const media = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!figure || !media) return;
    let frame = 0;
    function update() {
      frame = 0;
      if (!figure || media?.matches) return;
      const top = figure.getBoundingClientRect().top;
      const progress = Math.max(0, Math.min(1, (window.innerHeight * 0.75 - top) / (window.innerHeight * 0.65)));
      figure.style.setProperty("--growth", String(progress));
    }
    const schedule = () => {
      if (!frame && !media.matches) frame = requestAnimationFrame(update);
    };
    schedule();
    media.addEventListener("change", schedule);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      media.removeEventListener("change", schedule);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <div className="employee-field" ref={panel}>
      <figure className="figure-inner">
        <div className="field-art" ref={art}>
          <svg
            viewBox={`0 0 ${GLOBE.width} ${GLOBE.height}`}
            role="img"
            aria-label={formatCount(points.length) + " employee dots on a globe, in one band per department"}
          >
            <g fill="none" stroke="#cfcbc0" strokeWidth=".7" aria-hidden="true">
              <path d="M18 260H542 M280 14V506" strokeDasharray="2 6" />
              <path d="M20 22h14m-7 -7v14 M526 22h14m-7 -7v14 M20 498h14m-7 -7v14 M526 498h14m-7 -7v14" />
            </g>
            <g className="globe-dots">
              {atRest.map((dot) => {
                const color = groups[dot.point.group]!.color;
                return (
                  <circle
                    key={dot.point.employeeId}
                    cx={tenth(dot.x)}
                    cy={tenth(dot.y)}
                    r={tenth(dotRadius(dot.depth))}
                    opacity={dotOpacity(dot.depth)}
                    fill={color.tint}
                    stroke={color.strong}
                    strokeWidth={1.3}
                  />
                );
              })}
            </g>
          </svg>
          <canvas ref={canvas} aria-hidden="true" />
        </div>
        <figcaption>
          <strong>Department headcount</strong>
          <p className="field-number">{formatCount(points.length)}</p>
          <p>Each dot is one employee, and each band’s height is its department’s share.</p>
          <ul>
            {groups.map((group, index) => (
              <li key={group.departmentId} data-active={highlighted === index ? "" : undefined}>
                <Link
                  to={"/departments/" + group.departmentId}
                  onMouseEnter={() => setListed(index)}
                  onMouseLeave={() => setListed(null)}
                  onFocus={() => setListed(index)}
                  onBlur={() => setListed(null)}
                >
                  <i style={{ background: group.color.strong }} />
                  {group.name}
                </Link>
                <span>{group.members.length}</span>
              </li>
            ))}
          </ul>
        </figcaption>
      </figure>
    </div>
  );
}

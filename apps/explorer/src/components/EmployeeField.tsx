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
  pointerReach,
  projectGlobe,
  SPIN_SECONDS,
  toGlobe,
  turnToward,
  viewDirection,
  ZOOM,
  type Camera,
  type DrawnPoint,
  type Vector,
} from "./globe";
import { GlobeIcon, MinusIcon, PlusIcon } from "./Icons";

const groups = company.departments.map((department) => ({
  ...department,
  color: departmentColor(department.departmentId),
  members: (company.employeesByDepartment.get(department.departmentId) ?? []).filter(company.isEmployed),
}));
const points = placeOnGlobe(groups.map((group) => group.members));
/** The camera at rest: the whole globe, tipped toward the viewer. */
const REST: Camera = { yaw: 0, pitch: GLOBE.tilt, zoom: 1 };
/** The globe at rest: what the server draws, and where the spin starts. */
const atRest = projectGlobe(points, REST);
/** Departments other than the highlighted one fade to this strength. */
const DIMMED = 0.14;
/** Beyond this zoom, the pointer stops highlighting departments: the view is about people now. */
const DEPARTMENT_ZOOM = 1.5;
const REACH = pointerReach(points.length);
const TURN = 2 * Math.PI;
const tenth = (n: number) => Math.round(n * 10) / 10;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
/** Rises smoothly from 0 at `from` to 1 at `to`. */
function smoothstep(from: number, to: number, value: number) {
  const t = clamp((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
}
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const isWhole = (zoom: number) => zoom < 1.0001;

/** What the controls show: whether the view is zoomed in at all, and whether it can come any closer. */
interface Stage {
  zoomed: boolean;
  closest: boolean;
}

interface Controls {
  zoomIn(): void;
  zoomOut(): void;
  reset(): void;
}

interface Spot {
  x: number;
  y: number;
}

/**
 * Takes over the globe once scripts run: draws its dots on a canvas laid over the server's SVG, turning once every
 * SPIN_SECONDS, and reports the department of the dot under the pointer. The spin eases to a stop while the pointer is
 * on the globe, pauses while the globe is off screen, and never starts with reduced motion. It is the overview's one
 * animation drawn frame by frame (DESIGN.md).
 *
 * The view zooms inside the globe's own circle, which never grows on the page: the wheel zooms toward the cursor, a
 * click comes one stop closer to the spot clicked, and a drag turns the globe under the pointer. Once zoomed, a finger
 * turns and pinches it too; at rest a finger scrolls the page.
 */
function useGlobe(
  box: RefObject<HTMLDivElement | null>,
  canvas: RefObject<HTMLCanvasElement | null>,
  highlighted: number | null,
  onPoint: (group: number | null) => void,
) {
  const highlight = useRef(highlighted);
  const wake = useRef(() => {});
  const controls = useRef<Controls>({ zoomIn() {}, zoomOut() {}, reset() {} });
  const [stage, setStage] = useState<Stage | null>(null);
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
    const tokens = getComputedStyle(art);
    const lensColor = tokens.getPropertyValue("--surface").trim() || "#f4f2ec";
    const ringColor = tokens.getPropertyValue("--rule-strong").trim() || "#d4d0c4";
    let reduced = media?.matches ?? false;
    const camera: Camera = { ...REST };
    /** The zoom the wheel is heading for. */
    let goal = 1;
    /** While the wheel zooms: the spot it zooms toward, and the point of the globe kept under it. */
    let anchor: (Spot & { held: Vector }) | null = null;
    /** A glide after a click, button or key: brings `held` from view direction `from` to the centre, between two zooms. */
    let flight: { held: Vector; from: Vector; start: number; end: number; seconds: number; t: number } | null = null;
    const pressed = new Map<number, Spot>();
    let drag: (Spot & { held: Vector; moved: boolean }) | null = null;
    let pinch: (Spot & { held: Vector; distance: number; zoom: number }) | null = null;
    /** A mouse or pen over the art, in drawing units. Touch never points. */
    let pointer: Spot | null = null;
    let keyboard = false;
    let spin = 0;
    let last = 0;
    let frame = 0;
    let onScreen = true;
    let pointed: number | null = null;
    let shown: Stage = { zoomed: false, closest: false };
    let cursor = "";
    let view = { scale: 1, left: 0, top: 0 };
    const strength = groups.map(() => 1);
    const drawn: DrawnPoint[] = [];
    const batches = Array.from({ length: (OPACITY_STEPS + 1) * groups.length }, (): DrawnPoint[] => []);
    const inside = (spot: Spot | null): spot is Spot =>
      !!spot && Math.hypot(spot.x - GLOBE.cx, spot.y - GLOBE.cy) <= GLOBE.radius + 4;
    const heldAt = (spot: Spot) => toGlobe(viewDirection(spot.x, spot.y, camera.zoom), camera.yaw, camera.pitch);

    function paint(now: number) {
      frame = 0;
      const guided = flight !== null || anchor !== null || drag !== null || pinch !== null;
      // The spin moves the nearest dots about half a pixel in a thirtieth of a second, so it draws at most that often.
      // Zooming and turning by hand draw every frame.
      if (!guided && last && now - last < 1000 / 30 - 4) {
        frame = requestAnimationFrame(paint);
        return;
      }
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;

      if (flight) {
        flight.t = reduced ? 1 : Math.min(1, flight.t + dt / flight.seconds);
        const e = easeInOut(flight.t);
        camera.zoom = goal = flight.t === 1 ? flight.end : flight.start * (flight.end / flight.start) ** e;
        const along: Vector = [flight.from[0] * (1 - e), flight.from[1] * (1 - e), flight.from[2] * (1 - e) + e];
        const length = Math.hypot(...along) || 1;
        Object.assign(
          camera,
          turnToward(flight.held, [along[0] / length, along[1] / length, along[2] / length], camera.pitch),
        );
        if (flight.t === 1) flight = null;
      } else if (anchor) {
        camera.zoom = reduced ? goal : camera.zoom + (goal - camera.zoom) * Math.min(1, dt * 14);
        if (Math.abs(goal - camera.zoom) < 0.002) camera.zoom = goal;
        Object.assign(camera, turnToward(anchor.held, viewDirection(anchor.x, anchor.y, camera.zoom), camera.pitch));
        if (camera.zoom === goal) anchor = null;
      }

      const over = inside(pointer);
      const alone = !over && !keyboard && !guided && isWhole(camera.zoom);
      const speed = reduced || !alone ? 0 : TURN / SPIN_SECONDS;
      // Ease to the new speed over about 0.7 s; the last crawl, under half a pixel a second, stops outright.
      spin = reduced ? speed : spin + (speed - spin) * Math.min(1, dt * 5);
      if (speed === 0 && spin < 0.002) spin = 0;
      camera.yaw -= spin * dt;
      // Left alone with the whole globe in view, it tips back to its resting tilt.
      let tipping = false;
      if (alone && camera.pitch !== GLOBE.tilt) {
        const next = reduced ? GLOBE.tilt : camera.pitch + (GLOBE.tilt - camera.pitch) * Math.min(1, dt * 4);
        camera.pitch = Math.abs(GLOBE.tilt - next) < 1e-4 ? GLOBE.tilt : next;
        tipping = camera.pitch !== GLOBE.tilt;
      }
      let settling = false;
      strength.forEach((value, group) => {
        const full = highlight.current === null || highlight.current === group ? 1 : DIMMED;
        const next = reduced ? full : value + (full - value) * Math.min(1, dt * 10);
        strength[group] = Math.abs(full - next) < 0.005 ? full : next;
        if (strength[group] !== full) settling = true;
      });

      const width = surface.clientWidth;
      const height = surface.clientHeight;
      if (!width || !height) return;
      const ratio = window.devicePixelRatio || 1;
      if (surface.width !== Math.round(width * ratio) || surface.height !== Math.round(height * ratio)) {
        surface.width = Math.round(width * ratio);
        surface.height = Math.round(height * ratio);
      }
      // Fit the drawing box as the SVG does: whole, and centred. The controls sit in its corner.
      const scale = Math.min(width / GLOBE.width, height / GLOBE.height);
      const fitted = { scale, left: (width - GLOBE.width * scale) / 2, top: (height - GLOBE.height * scale) / 2 };
      if (fitted.left !== view.left || fitted.top !== view.top) {
        art.style.setProperty("--globe-inset-x", fitted.left + "px");
        art.style.setProperty("--globe-inset-y", fitted.top + "px");
      }
      view = fitted;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, surface.width, surface.height);
      ctx.setTransform(ratio * scale, 0, 0, ratio * scale, ratio * view.left, ratio * view.top);

      // Zoomed in, everything stays inside the globe's circle, now a lens: the far side fades out, and the dots grow.
      const zoom = camera.zoom;
      const zoomed = !isWhole(zoom);
      const back = 1 - smoothstep(1, 1.5, zoom);
      const lens = smoothstep(1, 1.6, zoom);
      const grow = Math.min(2.4, 1 + 0.4 * (zoom - 1));
      const rim = GLOBE.radius + 4;
      if (zoomed) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(GLOBE.cx, GLOBE.cy, rim, 0, TURN);
        ctx.clip();
      }
      if (lens > 0) {
        ctx.globalAlpha = lens;
        ctx.fillStyle = lensColor;
        ctx.fillRect(GLOBE.cx - rim, GLOBE.cy - rim, 2 * rim, 2 * rim);
      }
      // One path per shade and department, faintest (farthest) first: about 150 fills a frame instead of 1,000.
      for (const batch of batches) batch.length = 0;
      for (const dot of projectGlobe(points, camera, drawn)) {
        const shade = Math.round(dotOpacity(dot.depth) * (dot.depth < 0 ? back : 1) * OPACITY_STEPS);
        if (!shade || (zoomed && Math.hypot(dot.x - GLOBE.cx, dot.y - GLOBE.cy) > rim + 8)) continue;
        batches[shade * groups.length + dot.point.group]!.push(dot);
      }
      ctx.lineWidth = 1.3;
      batches.forEach((batch, key) => {
        if (!batch.length) return;
        const group = key % groups.length;
        const color = groups[group]!.color;
        ctx.globalAlpha = (Math.floor(key / groups.length) / OPACITY_STEPS) * strength[group]!;
        ctx.beginPath();
        for (const dot of batch) {
          const r = dotRadius(dot.depth) * grow;
          ctx.moveTo(dot.x + r, dot.y);
          ctx.arc(dot.x, dot.y, r, 0, TURN);
        }
        ctx.fillStyle = color.tint;
        ctx.fill();
        ctx.strokeStyle = color.strong;
        ctx.stroke();
      });
      if (lens > 0) {
        // A soft shadow inside the rim, in the ink colour, keeps the lens reading as a globe.
        const shadow = ctx.createRadialGradient(GLOBE.cx, GLOBE.cy, GLOBE.radius * 0.78, GLOBE.cx, GLOBE.cy, rim);
        shadow.addColorStop(0, "rgba(22, 22, 20, 0)");
        shadow.addColorStop(1, "rgba(22, 22, 20, 0.08)");
        ctx.globalAlpha = lens;
        ctx.fillStyle = shadow;
        ctx.fillRect(GLOBE.cx - rim, GLOBE.cy - rim, 2 * rim, 2 * rim);
      }
      if (zoomed) ctx.restore();
      if (lens > 0) {
        ctx.globalAlpha = lens;
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(GLOBE.cx, GLOBE.cy, rim - 0.5, 0, TURN);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      art.dataset.live = "";

      // The department of the front dot nearest the pointer. Within reach of one from anywhere on the front.
      let nearest: number | null = null;
      if (over && zoom < DEPARTMENT_ZOOM && !drag?.moved && !pinch) {
        let reach = REACH * zoom;
        for (const dot of drawn) {
          const distance = Math.hypot(dot.x - pointer!.x, dot.y - pointer!.y);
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
      const look = !over ? "" : drag?.moved || pinch ? "grabbing" : zoomed ? "grab" : "zoom-in";
      if (look !== cursor) {
        cursor = look;
        surface.style.cursor = look;
      }
      const closest = zoom >= ZOOM.max - 0.001;
      if (zoomed !== shown.zoomed || closest !== shown.closest) {
        shown = { zoomed, closest };
        setStage(shown);
      }

      if (onScreen && (speed > 0 || spin > 0 || settling || tipping || flight !== null || anchor !== null)) {
        frame = requestAnimationFrame(paint);
      } else last = 0;
    }
    function start() {
      if (!frame && onScreen) frame = requestAnimationFrame(paint);
    }
    wake.current = start;

    /** Glides to `end`, bringing the globe's point drawn at `at` to the centre. */
    function flyTo(end: number, at: Spot = { x: GLOBE.cx, y: GLOBE.cy }, seconds = 0.8) {
      const from = viewDirection(at.x, at.y, camera.zoom);
      anchor = null;
      flight = { held: heldAt(at), from, start: camera.zoom, end: clamp(end, 1, ZOOM.max), seconds, t: 0 };
      start();
    }
    function step(direction: 1 | -1) {
      const from = flight ? flight.end : camera.zoom;
      const next =
        direction > 0
          ? ZOOM.stops.find((stop) => stop > from + 0.05)
          : [...ZOOM.stops].reverse().find((stop) => stop < from - 0.05);
      if (next !== undefined) flyTo(next);
    }
    function reset() {
      if (!isWhole(camera.zoom) || flight) flyTo(1);
    }
    controls.current = { zoomIn: () => step(1), zoomOut: () => step(-1), reset };

    function local(event: { clientX: number; clientY: number }): Spot | null {
      const rect = surface.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      return {
        x: (((event.clientX - rect.left) / rect.width) * surface.clientWidth - view.left) / view.scale,
        y: (((event.clientY - rect.top) / rect.height) * surface.clientHeight - view.top) / view.scale,
      };
    }

    // Over the globe the wheel zooms toward the cursor. With the whole globe in view, scrolling down is the page's.
    function wheel(event: WheelEvent) {
      const spot = event.target === surface ? local(event) : null;
      if (!inside(spot)) return;
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1);
      if (!delta || (isWhole(goal) && delta > 0 && !flight)) return;
      event.preventDefault();
      if (flight) {
        goal = camera.zoom;
        flight = null;
      }
      goal = clamp(goal * Math.exp(-delta * 0.0018), 1, ZOOM.max);
      anchor = { ...spot, held: heldAt(spot) };
      start();
    }
    function down(event: PointerEvent) {
      if (event.target !== surface || (event.pointerType !== "touch" && event.button !== 0)) return;
      if (event.pointerType === "touch" && !shown.zoomed) return;
      const spot = local(event);
      if (!inside(spot)) return;
      surface.setPointerCapture(event.pointerId);
      pressed.set(event.pointerId, spot);
      flight = null;
      anchor = null;
      goal = camera.zoom;
      if (pressed.size === 1) drag = { ...spot, held: heldAt(spot), moved: false };
      else if (pressed.size === 2) {
        const [a, b] = [...pressed.values()] as [Spot, Spot];
        const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        pinch = { ...middle, held: heldAt(middle), distance: Math.hypot(a.x - b.x, a.y - b.y) || 1, zoom: camera.zoom };
        drag = null;
      }
      start();
    }
    function move(event: PointerEvent) {
      const held = pressed.has(event.pointerId);
      if (event.pointerType === "touch" && !held) return;
      const spot = local(event);
      if (event.pointerType !== "touch") pointer = event.target === surface || held ? spot : null;
      if (held && spot) {
        pressed.set(event.pointerId, spot);
        if (pinch && pressed.size >= 2) {
          const [a, b] = [...pressed.values()] as [Spot, Spot];
          camera.zoom = goal = clamp((pinch.zoom * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.distance, 1, ZOOM.max);
          Object.assign(camera, turnToward(pinch.held, viewDirection(pinch.x, pinch.y, camera.zoom), camera.pitch));
        } else if (drag) {
          if (!drag.moved && Math.hypot(spot.x - drag.x, spot.y - drag.y) > 4 / view.scale) drag.moved = true;
          if (drag.moved)
            Object.assign(camera, turnToward(drag.held, viewDirection(spot.x, spot.y, camera.zoom), camera.pitch));
        }
      }
      start();
    }
    function release(event: PointerEvent) {
      if (!pressed.delete(event.pointerId)) return;
      const ended = drag;
      if (pressed.size < 2) pinch = null;
      if (pressed.size === 0) drag = null;
      // A click without a drag comes one stop closer, bringing the spot clicked to the centre.
      const spot = local(event);
      if (event.type === "pointerup" && ended && !ended.moved && inside(spot)) {
        const next = ZOOM.stops.find((stop) => stop > camera.zoom + 0.05);
        if (next !== undefined) flyTo(next, spot);
      }
      start();
    }
    function leave(event: PointerEvent) {
      if (event.pointerType === "touch") return;
      pointer = null;
      start();
    }
    function key(event: KeyboardEvent) {
      keyboard = true;
      const nudge = 0.35 * GLOBE.radius;
      const turns: Record<string, Spot> = {
        ArrowLeft: { x: GLOBE.cx - nudge, y: GLOBE.cy },
        ArrowRight: { x: GLOBE.cx + nudge, y: GLOBE.cy },
        ArrowUp: { x: GLOBE.cx, y: GLOBE.cy - nudge },
        ArrowDown: { x: GLOBE.cx, y: GLOBE.cy + nudge },
      };
      if (event.key === "+" || event.key === "=") step(1);
      else if (event.key === "-" || event.key === "_") step(-1);
      else if (event.key === "Escape" && (!isWhole(camera.zoom) || flight)) flyTo(1);
      else if (turns[event.key]) flyTo(flight ? flight.end : camera.zoom, turns[event.key], 0.3);
      else return;
      event.preventDefault();
    }
    function focus() {
      keyboard = surface.matches(":focus-visible");
      start();
    }
    function blur() {
      keyboard = false;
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
    art.addEventListener("wheel", wheel, { passive: false });
    art.addEventListener("pointerdown", down);
    art.addEventListener("pointermove", move);
    art.addEventListener("pointerup", release);
    art.addEventListener("pointercancel", release);
    art.addEventListener("pointerleave", leave);
    surface.addEventListener("keydown", key);
    surface.addEventListener("focus", focus);
    surface.addEventListener("blur", blur);
    setStage(shown);
    start();
    return () => {
      cancelAnimationFrame(frame);
      visibility?.disconnect();
      resize?.disconnect();
      media?.removeEventListener("change", motion);
      art.removeEventListener("wheel", wheel);
      art.removeEventListener("pointerdown", down);
      art.removeEventListener("pointermove", move);
      art.removeEventListener("pointerup", release);
      art.removeEventListener("pointercancel", release);
      art.removeEventListener("pointerleave", leave);
      surface.removeEventListener("keydown", key);
      surface.removeEventListener("focus", focus);
      surface.removeEventListener("blur", blur);
      delete art.dataset.live;
      art.style.removeProperty("--globe-inset-x");
      art.style.removeProperty("--globe-inset-y");
      surface.style.cursor = "";
      wake.current = () => {};
      controls.current = { zoomIn() {}, zoomOut() {}, reset() {} };
    };
  }, [box, canvas, onPoint]);

  return { stage, controls };
}

export function EmployeeField() {
  const panel = useRef<HTMLDivElement>(null);
  const art = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [listed, setListed] = useState<number | null>(null);
  const [pointed, setPointed] = useState<number | null>(null);
  const highlighted = listed ?? pointed;
  const { stage, controls } = useGlobe(art, canvas, highlighted, setPointed);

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

  // Until scripts run the canvas is a blank layer; after, it is the globe itself, which takes keyboard focus.
  const surface = stage
    ? {
        tabIndex: 0,
        role: "application",
        "aria-roledescription": "globe",
        "aria-label":
          "Employee globe. Plus and minus zoom in and out, the arrow keys turn it, and Escape shows all of it.",
      }
    : { "aria-hidden": true };

  return (
    <div className="employee-field" ref={panel}>
      <figure className="figure-inner">
        <div className="field-art" ref={art} data-zoomed={stage?.zoomed ? "" : undefined}>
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
          <canvas ref={canvas} {...surface} />
          {stage && (
            <>
              <p className="globe-hint" aria-hidden="true">
                <span data-pointer="">
                  {stage.zoomed ? "Drag to turn · scroll down to zoom out" : "Scroll to zoom in · drag to turn"}
                </span>
                <span data-keys="">+ and − zoom · arrows turn · Esc shows all</span>
              </p>
              <div className="globe-controls" role="group" aria-label="Globe zoom">
                <button
                  type="button"
                  aria-label="Zoom in"
                  aria-disabled={stage.closest}
                  onClick={() => controls.current.zoomIn()}
                >
                  <PlusIcon />
                </button>
                <button
                  type="button"
                  aria-label="Zoom out"
                  aria-disabled={!stage.zoomed}
                  onClick={() => controls.current.zoomOut()}
                >
                  <MinusIcon />
                </button>
                <button
                  type="button"
                  aria-label="Show the whole globe"
                  aria-disabled={!stage.zoomed}
                  onClick={() => controls.current.reset()}
                >
                  <GlobeIcon />
                </button>
              </div>
            </>
          )}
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

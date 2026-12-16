import { memo, useEffect, useRef, useState, type RefObject } from "react";
import { Link, useNavigate } from "react-router";
import { sizeCanvas } from "./canvas/canvasSize";
import { drawingFrames, type FrameResult } from "./canvas/drawingFrames";
import { departmentColor } from "../data/departmentColors";
import { formatCount } from "../data/labels";
import { drawingPaint, ORBIT_RING } from "./canvas/drawingPaint";
import { describeEmployee } from "../data/queries";
import { company } from "../data/snapshot";
import { clamp, easeInOut, isWhole, tenth } from "../geometry/drawing";
import { canvasPoint, listenToDrawing, pinchPair, releaseContact, wheelPixels, type Spot } from "./contacts";
import { ZoomControls } from "./ZoomControls";
import { PersonPanel, PersonSearch } from "./OrbitPanel";
import { createOrbitPainter, dotRadius, LINE_ALPHA, MARK_SCALE, orbitDrawing } from "./canvas/orbitPainter";
import {
  ARRIVAL,
  closestZoom,
  fitOrbit,
  holding,
  keepInView,
  layOutOrbit,
  ORBIT_EXTENT,
  toDrawing,
  toScreen,
  zoomStops,
  type OrbitCamera,
  type OrbitFit,
  type OrbitNode,
} from "../geometry/orbit";

const departments = company.departments.map((department, index) => ({
  ...department,
  index,
  color: departmentColor(department.departmentId),
  count: company.employed.filter((person) => person.departmentId === department.departmentId).length,
}));
const layout = layOutOrbit(
  company.employed,
  departments.map((department) => department.departmentId),
);
const ringCounts = layout.rings.map((_, depth) => ({
  depth,
  count: layout.nodes.filter((node) => node.depth === depth).length,
}));
export const largestRing = ringCounts.reduce((a, b) => (a.count >= b.count ? a : b));
const colorOf = (node: OrbitNode) => departments[node.group]?.color.light ?? departmentColor("").light;
const model = orbitDrawing(layout, departments, colorOf);
const { rings } = model;
const busyRadius = layout.rings[largestRing.depth]!;
const diagonal = -busyRadius / Math.SQRT2;

/** Each department's reporting lines as one path, in drawing units: the server's copy of what the canvas draws. */
const linePaths = model.drawn.map((group) =>
  group
    .map(({ curve }) => {
      if (!curve) return "";
      const [x0, y0, x1, y1, x2, y2, x3, y3] = curve.map(tenth);
      return `M${x0} ${y0}C${x1} ${y1} ${x2} ${y2} ${x3} ${y3}`;
    })
    .join(""),
);

/**
 * The orbit as the server draws it, and as it stays until scripts run: the canvas then draws the same over it. Where
 * the arrival may play, the page holds it back until then (orbit.css).
 */
const OrbitStill = memo(function OrbitStill() {
  return (
    <svg
      viewBox={`${-ORBIT_EXTENT} ${-ORBIT_EXTENT} ${2 * ORBIT_EXTENT} ${2 * ORBIT_EXTENT}`}
      role="img"
      aria-label={`Reporting lines of ${formatCount(layout.nodes.length)} people, from the managing partner at the centre out across ${layout.rings.length - 1} levels`}
    >
      <g className="orbit-marks">
        <g fill="none" stroke={ORBIT_RING} strokeWidth={0.7} strokeDasharray="2 5" aria-hidden="true">
          {rings.map((radius) => (
            <circle key={radius} r={tenth(radius)} vectorEffect="non-scaling-stroke" />
          ))}
        </g>
        <g fill="none" strokeWidth={0.9} strokeOpacity={LINE_ALPHA} aria-hidden="true">
          {departments.map((department) =>
            linePaths[department.index] ? (
              <path
                key={department.departmentId}
                d={linePaths[department.index]}
                stroke={department.color.light}
                vectorEffect="non-scaling-stroke"
              />
            ) : null,
          )}
        </g>
        <g>
          {layout.nodes.map((node) => (
            <circle
              key={node.person.employeeId}
              data-person={node.person.employeeId}
              cx={tenth(node.x)}
              cy={tenth(node.y)}
              r={Math.round(node.size * MARK_SCALE * 100) / 100}
              fill={colorOf(node)}
            >
              <title>{node.person.displayName + ", " + node.person.jobTitle}</title>
            </circle>
          ))}
        </g>
      </g>
    </svg>
  );
});

/** What the controls show: whether the view is zoomed in, and whether it can come any closer. */
interface Stage {
  zoomed: boolean;
  closest: boolean;
}

interface Controls {
  zoomIn(): void;
  zoomOut(): void;
  reset(): void;
  /** Glides to a person, close enough to tell them from their neighbours. */
  show(id: string): void;
}

const NO_CONTROLS: Controls = { zoomIn() {}, zoomOut() {}, reset() {}, show() {} };

/**
 * Takes over the orbit once scripts run: draws it on a canvas laid over the server's SVG, the same at the whole view,
 * and lets the view zoom and move. The wheel zooms toward the cursor, a drag moves the view, and a click on a person
 * chooses them, or elsewhere comes one stop closer to the spot clicked. Once zoomed, a finger moves and pinches it too;
 * at the whole view a finger scrolls the page.
 *
 * Choosing someone dims everything else over DIM_SECONDS while their line of managers draws out from the centre to
 * them, each manager lighting up as the line passes (TRACE); everyone reporting up to them comes back once it lands.
 * Pointing at a department in the key dims the others the same way. Nothing is drawn for a person merely pointed at.
 *
 * Where motion is welcome, the orbit arrives as a cone of levels seen from the side, which swings round to face the
 * viewer and settles into the drawing (see ARRIVAL). A wheel, a press or a key during the swing ends it at once.
 */
function useOrbit(
  box: RefObject<HTMLDivElement | null>,
  canvas: RefObject<HTMLCanvasElement | null>,
  chosen: string | null,
  department: number | null,
  onChoose: (id: string | null) => void,
  onOpen: (id: string) => void,
) {
  const choice = useRef(chosen);
  const highlight = useRef(department);
  const open = useRef(onOpen);
  const pick = useRef(onChoose);
  const wake = useRef(() => {});
  const controls = useRef<Controls>(NO_CONTROLS);
  const [stage, setStage] = useState<Stage | null>(null);
  useEffect(() => {
    choice.current = chosen;
    highlight.current = department;
    wake.current();
  }, [chosen, department]);
  useEffect(() => {
    open.current = onOpen;
    pick.current = onChoose;
  }, [onOpen, onChoose]);

  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!box.current || !canvas.current || !context || typeof window === "undefined") return;
    const art = box.current;
    const surface = canvas.current;
    const ctx = context;
    const paintStyle = drawingPaint(art);
    const painter = createOrbitPainter(ctx, model, paintStyle);
    const frames = drawingFrames(surface, paint, motion);
    const start = frames.wake;
    let reduced = frames.reduced;
    let camera: OrbitCamera = { x: 0, y: 0, zoom: 1 };
    /** The zoom the wheel is heading for. */
    let goal = 1;
    /** While the wheel zooms: the spot it zooms toward, and the drawing point kept under it. */
    let anchor: (Spot & { held: Spot }) | null = null;
    /** A glide after a click, button, key or search, from one view to another. */
    let flight: { from: OrbitCamera; to: OrbitCamera; seconds: number; t: number } | null = null;
    const pressed = new Map<number, Spot>();
    /** A finger on the resting orbit, which the page may yet take for a scroll. Let go quickly and still, it is a tap. */
    let tap: (Spot & { id: number; time: number }) | null = null;
    let drag: (Spot & { start: OrbitCamera; moved: boolean }) | null = null;
    let pinch: { held: Spot; distance: number; zoom: number } | null = null;
    /** A mouse or pen over the orbit, in CSS pixels on the canvas. Touch never points. */
    let pointer: Spot | null = null;
    let hovered: OrbitNode | null = null;
    let fontsAsked = false;
    let cursor = "";
    let fit: OrbitFit = fitOrbit(1, 1);
    let closest = 8;
    let stops = zoomStops(closest);
    let shown: Stage = { zoomed: false, closest: false };
    // The page holds the still drawing back while an arrival may yet play (orbit.css). If it already shows, because
    // motion is unwelcome or scripts came late, the orbit stays as it is rather than swinging in over it again.
    const still = art.querySelector(".orbit-marks");
    const waiting = still ? getComputedStyle(still).opacity === "0" : false;
    /** The arrival's progress from 0 to 1 while it plays, or null once the orbit is at rest. */
    let arrival: number | null = !reduced && waiting ? 0 : null;
    if (arrival !== null) art.dataset.arriving = "";
    /** Ends the arrival, leaving the orbit at rest, and lets the controls and notes in. */
    function settle() {
      if (arrival === null) return;
      arrival = null;
      delete art.dataset.arriving;
      art.dataset.arrived = "";
    }

    /** The person whose dot is at canvas spot `spot`, within reach of a pointer or a finger. */
    function nodeAt(spot: Spot, reach: number) {
      let found: OrbitNode | null = null;
      let best = Infinity;
      for (const node of layout.nodes) {
        const at = toScreen(node.x, node.y, camera, fit);
        const distance = Math.hypot(at.x - spot.x, at.y - spot.y);
        if (distance < Math.max(reach, dotRadius(node, fit, camera.zoom) + 3) && distance < best) {
          best = distance;
          found = node;
        }
      }
      return found;
    }

    function paint(now: number, last: number): FrameResult {
      const { inkColor, fontFamily, fieldColor: haloColor } = paintStyle;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;

      const width = surface.clientWidth;
      const height = surface.clientHeight;
      const ratio = window.devicePixelRatio || 1;
      if (!sizeCanvas(surface, width, height, ratio)) return;
      fit = fitOrbit(width, height);
      closest = closestZoom(layout.spacing, fit);
      stops = zoomStops(closest);

      if (arrival !== null) {
        arrival = reduced ? 1 : Math.min(1, arrival + dt / ARRIVAL.seconds);
        if (arrival < 1) {
          painter.drawArrival(arrival, fit, ratio);
          art.toggleAttribute("data-live", true);
          return true;
        }
        // The swing's last frame is the resting orbit itself, drawn below.
        settle();
      }

      if (flight) {
        flight.t = reduced ? 1 : Math.min(1, flight.t + dt / flight.seconds);
        const e = easeInOut(flight.t);
        const { from, to } = flight;
        const zoom = from.zoom * (to.zoom / from.zoom) ** e;
        // Moving while zooming, the view travels evenly across the screen rather than across the drawing.
        const w = Math.abs(to.zoom - from.zoom) < 1e-6 ? e : (1 / zoom - 1 / from.zoom) / (1 / to.zoom - 1 / from.zoom);
        camera = { x: from.x + (to.x - from.x) * w, y: from.y + (to.y - from.y) * w, zoom };
        if (flight.t === 1) {
          camera = { ...to };
          flight = null;
        }
        goal = camera.zoom;
      } else if (anchor) {
        let zoom = reduced ? goal : camera.zoom + (goal - camera.zoom) * Math.min(1, dt * 14);
        if (Math.abs(goal - zoom) < 0.002) zoom = goal;
        camera = keepInView(holding(anchor.held, anchor.x, anchor.y, zoom, fit));
        if (zoom === goal) anchor = null;
      }
      if (camera.zoom > closest) camera = keepInView({ ...camera, zoom: closest });

      const zoom = camera.zoom;
      const picked = choice.current ? (layout.byId.get(choice.current) ?? null) : null;
      const travel = flight ? (1 - flight.t) * flight.seconds : 0;
      const changing = painter.advance(picked, highlight.current, dt, reduced, travel);
      const px = painter.draw(camera, { fit, width, height, ratio, closest });

      // The person under the pointer: a ring, and their name beside it.
      const steady = pointer && !drag?.moved && !pinch;
      hovered = steady ? nodeAt(pointer!, 8) : null;
      if (hovered) {
        const r = dotRadius(hovered, fit, zoom);
        ctx.beginPath();
        ctx.arc(hovered.x, hovered.y, (Math.max(3, r) + 3) * px, 0, 2 * Math.PI);
        ctx.lineWidth = 1.5 * px;
        ctx.strokeStyle = inkColor;
        ctx.stroke();
        const at = toScreen(hovered.x, hovered.y, camera, fit);
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.font = `600 13px ${fontFamily}`;
        const name = hovered.person.displayName;
        const room = ctx.measureText(name).width;
        const rightward = at.x + room + Math.max(3, r) + 12 < width;
        const x = rightward ? at.x + Math.max(3, r) + 7 : at.x - Math.max(3, r) - 7;
        ctx.textAlign = rightward ? "left" : "right";
        ctx.textBaseline = "middle";
        ctx.lineJoin = "round";
        ctx.lineWidth = 4;
        ctx.strokeStyle = haloColor;
        ctx.strokeText(name, x, at.y);
        ctx.fillStyle = inkColor;
        ctx.fillText(name, x, at.y);
        if (!fontsAsked) {
          fontsAsked = true;
          document.fonts?.load(`600 13px ${fontFamily}`).then(
            () => start(),
            () => {},
          );
        }
      }
      art.toggleAttribute("data-live", true);

      const look = !pointer
        ? ""
        : drag?.moved || pinch
          ? "grabbing"
          : hovered
            ? "pointer"
            : isWhole(zoom)
              ? "zoom-in"
              : "grab";
      if (look !== cursor) {
        cursor = look;
        surface.style.cursor = look;
      }
      const zoomed = !isWhole(zoom);
      const nearest = zoom >= closest - 0.001;
      if (zoomed !== shown.zoomed || nearest !== shown.closest) {
        shown = { zoomed, closest: nearest };
        setStage(shown);
      }

      return !!(flight || anchor || changing);
    }

    wake.current = start;

    function flyTo(to: OrbitCamera, seconds = 0.8) {
      settle();
      anchor = null;
      flight = { from: { ...camera }, to: keepInView({ ...to, zoom: clamp(to.zoom, 1, closest) }), seconds, t: 0 };
      start();
    }
    function step(direction: 1 | -1, about: Spot = { x: fit.cx, y: fit.cy }) {
      const from = flight ? flight.to.zoom : camera.zoom;
      const next =
        direction > 0
          ? stops.find((stop) => stop > from * 1.02)
          : [...stops].reverse().find((stop) => stop < from / 1.02);
      if (next === undefined) return;
      const held = toDrawing(about.x, about.y, camera, fit);
      // Closer in, the spot comes to the middle; farther out, the middle stays.
      flyTo(direction > 0 ? { ...held, zoom: next } : { x: camera.x, y: camera.y, zoom: next });
    }
    function reset() {
      if (!isWhole(camera.zoom) || flight) flyTo({ x: 0, y: 0, zoom: 1 });
    }
    function show(id: string) {
      const node = layout.byId.get(id);
      if (!node) return;
      flyTo({ x: node.x, y: node.y, zoom: Math.max(camera.zoom, stops[2]!) });
    }
    controls.current = { zoomIn: () => step(1), zoomOut: () => step(-1), reset, show };

    const local = (event: Pick<PointerEvent, "clientX" | "clientY">) => canvasPoint(surface, event);

    // Over the orbit the wheel zooms toward the cursor. At the whole view, scrolling down is the page's.
    function wheel(event: WheelEvent) {
      if (event.target !== surface) return;
      if (arrival !== null) {
        settle();
        start();
      }
      const spot = local(event);
      if (!spot) return;
      const delta = wheelPixels(event);
      if (!delta || (isWhole(goal) && delta > 0 && !flight)) return;
      event.preventDefault();
      if (flight) {
        goal = camera.zoom;
        flight = null;
      }
      goal = clamp(goal * Math.exp(-delta * 0.0018), 1, closest);
      anchor = { ...spot, held: toDrawing(spot.x, spot.y, camera, fit) };
      start();
    }
    function down(event: PointerEvent) {
      if (event.target !== surface || (event.pointerType !== "touch" && event.button !== 0)) return;
      // A press during the arrival only ends it: it neither chooses anyone nor zooms.
      if (arrival !== null) {
        settle();
        start();
        return;
      }
      const spot = local(event);
      if (!spot) return;
      // At the whole view a finger scrolls the page, and a tap comes one stop closer; zoomed in, it moves and pinches.
      if (event.pointerType === "touch" && !shown.zoomed) {
        // A second finger while the first is still down is a pinch of the page, not a tap.
        const second = tap && tap.id !== event.pointerId && event.timeStamp - tap.time < 600;
        tap = second ? null : { ...spot, id: event.pointerId, time: event.timeStamp };
        return;
      }
      surface.setPointerCapture(event.pointerId);
      pressed.set(event.pointerId, spot);
      flight = null;
      anchor = null;
      goal = camera.zoom;
      if (pressed.size === 1) drag = { ...spot, start: { ...camera }, moved: false };
      else if (pressed.size === 2) {
        const { middle, distance } = pinchPair(pressed);
        pinch = {
          held: toDrawing(middle.x, middle.y, camera, fit),
          distance: distance || 1,
          zoom: camera.zoom,
        };
        drag = null;
      }
      start();
    }
    function move(event: PointerEvent) {
      if (tap?.id === event.pointerId) {
        const spot = local(event);
        if (!spot || Math.hypot(spot.x - tap.x, spot.y - tap.y) > 8) tap = null;
        return;
      }
      const held = pressed.has(event.pointerId);
      if (event.pointerType === "touch" && !held) return;
      const spot = local(event);
      if (event.pointerType !== "touch") pointer = event.target === surface || held ? spot : null;
      if (held && spot) {
        pressed.set(event.pointerId, spot);
        if (pinch && pressed.size >= 2) {
          const { middle, distance } = pinchPair(pressed);
          const zoom = clamp((pinch.zoom * distance) / pinch.distance, 1, closest);
          camera = keepInView(holding(pinch.held, middle.x, middle.y, zoom, fit));
          goal = zoom;
        } else if (drag) {
          if (!drag.moved && Math.hypot(spot.x - drag.x, spot.y - drag.y) > 4) drag.moved = true;
          if (drag.moved) {
            const scale = fit.scale * drag.start.zoom;
            camera = keepInView({
              x: drag.start.x - (spot.x - drag.x) / scale,
              y: drag.start.y - (spot.y - drag.y) / scale,
              zoom: drag.start.zoom,
            });
          }
        }
      }
      start();
    }
    function release(event: PointerEvent) {
      if (tap?.id === event.pointerId) {
        const spot = local(event);
        if (event.type === "pointerup" && spot && event.timeStamp - tap.time < 600) step(1, spot);
        tap = null;
        return;
      }
      const released = releaseContact(pressed, event);
      if (!released) return;
      const ended = drag;
      const { remaining, resume } = released;
      if (resume && pinch) drag = { ...resume, start: { ...camera }, moved: true };
      if (remaining < 2) pinch = null;
      if (remaining === 0) drag = null;
      const spot = local(event);
      // A click without a drag chooses the person under it, or elsewhere comes one stop closer to the spot.
      if (event.type === "pointerup" && ended && !ended.moved && spot) {
        const node = nodeAt(spot, event.pointerType === "touch" ? 16 : 8);
        if (node) pick.current(node.person.employeeId);
        else step(1, spot);
      }
      start();
    }
    function leave(event: PointerEvent) {
      if (event.pointerType === "touch") return;
      pointer = null;
      start();
    }
    function key(event: KeyboardEvent) {
      if (arrival !== null) {
        settle();
        start();
      }
      const nudge = 0.3 * Math.min(fit.cx, fit.cy);
      const moves: Record<string, Spot> = {
        ArrowLeft: { x: -nudge, y: 0 },
        ArrowRight: { x: nudge, y: 0 },
        ArrowUp: { x: 0, y: -nudge },
        ArrowDown: { x: 0, y: nudge },
      };
      const target = flight ? flight.to : camera;
      if (event.key === "+" || event.key === "=") step(1);
      else if (event.key === "-" || event.key === "_") step(-1);
      else if (event.key === "Escape" && choice.current) pick.current(null);
      else if (event.key === "Escape" && (!isWhole(camera.zoom) || flight)) reset();
      else if (event.key === "Enter" && choice.current) open.current(choice.current);
      else if (moves[event.key] && !isWhole(target.zoom)) {
        const by = moves[event.key]!;
        const scale = fit.scale * target.zoom;
        flyTo({ x: target.x + by.x / scale, y: target.y + by.y / scale, zoom: target.zoom }, 0.3);
      } else return;
      event.preventDefault();
    }
    function motion(matches: boolean) {
      reduced = matches;
    }

    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => start());
    resize?.observe(surface);
    const stopInput = listenToDrawing(art, surface, { wheel, down, move, release, leave, key });
    setStage(shown);
    start();
    return () => {
      frames.dispose();
      resize?.disconnect();
      stopInput();
      delete art.dataset.live;
      delete art.dataset.arriving;
      delete art.dataset.arrived;
      surface.style.cursor = "";
      wake.current = () => {};
      controls.current = NO_CONTROLS;
    };
  }, [box, canvas]);

  return { stage, controls };
}

/**
 * The reporting orbit: everyone on rings around the managing partner, one ring per level, with a slim panel beside it
 * for finding and following one person, and a key of department colours beneath.
 */
export function ReportingOrbit() {
  const art = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const navigate = useNavigate();
  const [chosen, setChosen] = useState<string | null>(null);
  const [department, setDepartment] = useState<number | null>(null);
  const { stage, controls } = useOrbit(art, canvas, chosen, department, setChosen, (id) => navigate("/people/" + id));
  // The ring's note steps aside, fading as the drawing dims, whenever anything is highlighted or the view zoomed.
  const quiet = Boolean(chosen) || department !== null || Boolean(stage?.zoomed);

  // Until scripts run the canvas is a blank layer; after, it is the orbit itself, which takes keyboard focus.
  const surface = stage
    ? {
        tabIndex: 0,
        role: "application",
        "aria-roledescription": "orbit",
        "aria-label":
          "Reporting orbit. Plus and minus zoom in and out, the arrow keys move the view, Enter opens the person chosen, and Escape clears the choice or shows all of it.",
      }
    : { "aria-hidden": true };

  return (
    <section className="reporting-orbit on-field bleed" aria-label="Reporting orbit">
      <div className="orbit-view">
        <div className="orbit-art" ref={art} data-zoomed={stage?.zoomed ? "" : undefined}>
          <OrbitStill />
          {/* Keep this layer mounted so returning to the whole orbit never repeats its entrance. */}
          <div
            className="ring-note"
            aria-hidden="true"
            style={{ visibility: quiet ? "hidden" : "visible", opacity: quiet ? 0 : undefined }}
          >
            <svg
              viewBox={`-${ORBIT_EXTENT} -${ORBIT_EXTENT} ${2 * ORBIT_EXTENT} ${2 * ORBIT_EXTENT}`}
              fill="none"
              stroke="currentColor"
            >
              <circle r={busyRadius} strokeWidth="1.5" />
              <path d={`M-308 -277 H-277 L${diagonal} ${diagonal}`} />
            </svg>
            <b>
              Ring {largestRing.depth} · {largestRing.count}
            </b>
          </div>
          <canvas ref={canvas} {...surface} />
          {stage && (
            <>
              <p className="orbit-hint" aria-hidden="true">
                <span data-pointer="">Scroll to zoom · drag to move · click a person to trace their line</span>
                <span data-touch="">Tap to zoom · drag to move · tap a person</span>
                <span data-keys="">+ and − zoom · arrows move · Enter opens · Esc clears</span>
              </p>
              <ZoomControls
                drawing="orbit"
                zoomed={stage.zoomed}
                closest={stage.closest}
                zoomIn={() => controls.current.zoomIn()}
                zoomOut={() => controls.current.zoomOut()}
                reset={() => controls.current.reset()}
              />
            </>
          )}
        </div>
        <p className="plate-caption">
          <b>Plate 05</b>
          <span>
            {layout.root.person.displayName} heads {layout.rings.length - 1} levels of reporting across{" "}
            {departments.length} departments.
          </span>
        </p>
      </div>
      <aside className="orbit-panel" aria-label="Person in the orbit">
        <PersonSearch
          onChoose={(id) => {
            setChosen(id);
            controls.current.show(id);
          }}
        />
        <PersonPanel id={chosen} layout={layout} colorOf={colorOf} onClear={() => setChosen(null)} />
        <p className="visually-hidden" aria-live="polite">
          {chosen ? describeEmployee(chosen) : ""}
        </p>
      </aside>
      <ul className="orbit-key" aria-label="Department colours">
        {departments
          .filter((group) => group.count > 0)
          .map((group) => (
            <li key={group.departmentId} data-active={department === group.index ? "" : undefined}>
              <Link
                to={"/departments/" + group.departmentId}
                onMouseEnter={() => setDepartment(group.index)}
                onMouseLeave={() => setDepartment(null)}
                onFocus={() => setDepartment(group.index)}
                onBlur={() => setDepartment(null)}
              >
                <i style={{ background: group.color.light }} />
                {group.name}
              </Link>
              <span>{formatCount(group.count)}</span>
            </li>
          ))}
      </ul>
    </section>
  );
}

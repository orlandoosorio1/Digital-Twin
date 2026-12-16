import {
  memo,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type RefObject,
} from "react";
import { Link, useNavigate } from "react-router";
import { departmentColor } from "../data/departmentColors";
import { formatCount } from "../data/labels";
import type { Employee } from "../data/model";
import { company } from "../data/snapshot";
import { releaseContact } from "./contacts";
import { MinusIcon, OrbitIcon, PlusIcon } from "./Icons";
import { DepartmentLink, PersonLink } from "./links";
import { useReducedMotion } from "./motion";
import {
  ARRIVAL,
  arrivalPoint,
  arrivalPose,
  closestZoom,
  DIM_SECONDS,
  fades,
  fitOrbit,
  holding,
  keepInView,
  layOutOrbit,
  linkCurve,
  ORBIT_EXTENT,
  peopleFinder,
  toDrawing,
  toScreen,
  TRACE,
  traceCut,
  traceLine,
  traceShare,
  traceTime,
  zoomStops,
  type ArrivalPoint,
  type Curve,
  type OrbitCamera,
  type OrbitFit,
  type OrbitNode,
  type Trace,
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
/** Each person's place in the layout's order, by which the canvas keeps their strength. */
const indexOf = new Map(layout.nodes.map((node, index) => [node, index]));
/** Each department's people, with the curve from their manager, worked out once for the canvas to draw. */
const drawn = departments.map((department) =>
  layout.nodes
    .filter((node) => node.group === department.index)
    .map((node) => ({
      node,
      index: indexOf.get(node)!,
      curve: node.parent ? (linkCurve(node.parent, node) as Curve) : null,
    })),
);
/** Everyone in someone's reporting line: them, their reports, their reports' reports and so on. */
function reportingLine(node: OrbitNode, into = new Set<OrbitNode>()) {
  into.add(node);
  for (const child of node.children) reportingLine(child, into);
  return into;
}
const colorOf = (node: OrbitNode) => departments[node.group]?.color.light ?? departmentColor("").light;
/** Reporting lines are drawn this strong, in their report's department colour. */
const LINE_ALPHA = 0.74;
const MARK_SCALE = 1.13;
/** What is not highlighted fades to this strength at the whole view, and less as the view comes closer. */
const DIMMED = 0.16;
const DIMMED_CLOSEST = 0.4;
/** Strengths between dimmed and full come in this many steps, so the canvas draws each step's people in one pass. */
const SHADES = 20;
const RING_COLOR = "rgba(27,28,30,.3)";
/** Straight steps in each ring the arrival draws, which perspective turns from a circle into an ellipse. */
const RING_STEPS = 180;
/** In the arrival, the farthest dots fade by up to this much while the levels still stand apart. */
const HAZE = 0.5;
const busyRadius = layout.rings[largestRing.depth]!;
const diagonal = -busyRadius / Math.SQRT2;
const tenth = (n: number) => Math.round(n * 10) / 10;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const isWhole = (zoom: number) => zoom < 1.0001;

/**
 * A dot's radius in CSS pixels: as the server draws it at the whole view, growing more slowly than the view as it
 * zooms in, and never past a few pixels more than it started.
 */
const dotRadius = (node: OrbitNode, fit: OrbitFit, zoom: number) => {
  const whole = node.size * MARK_SCALE * fit.scale;
  return Math.min(whole * zoom ** 0.8, Math.max(whole, 4 + 2.5 * Math.sqrt(whole)));
};

/** Who someone is, in one line, as the orbit announces the person chosen. */
function describe(id: string) {
  const person = company.employeeById.get(id);
  if (!person) return "";
  return [person.displayName, person.jobTitle, company.departmentById.get(person.departmentId)?.name]
    .filter(Boolean)
    .join(", ");
}

/** Each department's reporting lines as one path, in drawing units: the server's copy of what the canvas draws. */
const linePaths = departments.map((department) =>
  layout.nodes
    .filter((node) => node.parent && node.group === department.index)
    .map((node) => {
      const [x0, y0, x1, y1, x2, y2, x3, y3] = linkCurve(node.parent!, node).map(tenth);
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
        <g fill="none" stroke={RING_COLOR} strokeWidth={0.7} strokeDasharray="2 5" aria-hidden="true">
          {layout.rings.slice(1).map((radius) => (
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

interface Spot {
  x: number;
  y: number;
}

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
    const media = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    function readPaint() {
      const style = getComputedStyle(art);
      const token = (key: string, fallback: string) => style.getPropertyValue(key).trim() || fallback;
      return {
        inkColor: token("--ink", "#1b1c1e"),
        accentColor: token("--accent", "#1b1c1e"),
        haloColor: token("--field", "#f1efea"),
        fontFamily: token("--font", "Arial, sans-serif"),
      };
    }
    const paintStyle = readPaint();
    let reduced = media?.matches ?? false;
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
    /** The reporting line of the person chosen, kept between frames. */
    let line: { of: OrbitNode | null; people: Set<OrbitNode> | null } = { of: null, people: null };
    let last = 0;
    let frame = 0;
    let onScreen = true;
    let disposed = false;
    let fontsAsked = false;
    let cursor = "";
    let fit: OrbitFit = fitOrbit(1, 1);
    let closest = 8;
    let stops = zoomStops(closest);
    let shown: Stage = { zoomed: false, closest: false };
    const levels = layout.rings.length - 1;
    // The page holds the still drawing back while an arrival may yet play (orbit.css). If it already shows, because
    // motion is unwelcome or scripts came late, the orbit stays as it is rather than swinging in over it again.
    const still = art.querySelector(".orbit-marks");
    const waiting = still ? getComputedStyle(still).opacity === "0" : false;
    /** The arrival's progress from 0 to 1 while it plays, or null once the orbit is at rest. */
    let arrival: number | null = !reduced && waiting ? 0 : null;
    if (arrival !== null) art.dataset.arriving = "";
    /** Each person as the arrival draws them, reused from frame to frame and drawn far to near. */
    const placed = layout.nodes.map((node) => ({ node, color: colorOf(node), x: 0, y: 0, r: 0, near: 0 }));
    const spare = [0, 1, 2, 3].map(() => ({ x: 0, y: 0, scale: 1, near: 0 }));
    /** Everyone's strength, which eases whenever what is highlighted changes. */
    const strength = fades(layout.nodes.length);
    /** What the strengths were last aimed at: the person chosen, the department pointed at, and whether the line to
     *  the person chosen has reached them. */
    let aimed: { picked: OrbitNode | null; lit: number | null; arrived: boolean } = {
      picked: null,
      lit: null,
      arrived: true,
    };
    /**
     * The line drawing out to the person chosen, last, after any lines to people chosen before, which fade where they
     * stand. `seconds` is how long the line takes, which a glide to the person may stretch.
     */
    const traces: { trace: Trace; seconds: number; elapsed: number; fading: number | null }[] = [];
    /** Each step of strength's people, a department at a time, refilled every frame. */
    const batches = Array.from({ length: (SHADES + 1) * departments.length }, () => [] as (typeof drawn)[number]);

    /** Ends the arrival, leaving the orbit at rest, and lets the controls and notes in. */
    function settle() {
      if (arrival === null) return;
      arrival = null;
      delete art.dataset.arriving;
      art.dataset.arrived = "";
    }

    /** One frame of the arrival at progress `t`: the rings, the reporting lines and then the dots, far to near. */
    function drawArrival(t: number, ratio: number) {
      const pose = arrivalPose(t, levels);
      const px = 1 / fit.scale;
      const [a, b, c, d] = spare as [ArrivalPoint, ArrivalPoint, ArrivalPoint, ArrivalPoint];
      // The cone fades in over the swing's first tenth, rather than appearing at once on the empty frame.
      const appear = Math.min(1, t / 0.1);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, surface.width, surface.height);
      ctx.setTransform(ratio * fit.scale, 0, 0, ratio * fit.scale, ratio * fit.cx, ratio * fit.cy);

      ctx.globalAlpha = appear;
      ctx.lineWidth = 0.7 * px;
      ctx.strokeStyle = RING_COLOR;
      ctx.setLineDash([2 * px, 5 * px]);
      ctx.beginPath();
      for (let depth = 1; depth <= levels; depth++) {
        const radius = layout.rings[depth]!;
        // From three o'clock round, as the resting orbit draws its rings, so the dashes land where they will stay.
        for (let i = 0; i <= RING_STEPS; i++) {
          const angle = (i / RING_STEPS) * 2 * Math.PI;
          arrivalPoint(radius * Math.cos(angle), radius * Math.sin(angle), depth, pose, a);
          if (i) ctx.lineTo(a.x, a.y);
          else ctx.moveTo(a.x, a.y);
        }
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Each line falls evenly from its manager's level to its report's.
      ctx.lineWidth = 0.95 * px;
      ctx.globalAlpha = LINE_ALPHA * appear;
      for (const group of departments) {
        ctx.strokeStyle = group.color.light;
        ctx.beginPath();
        for (const { node, curve } of drawn[group.index]!) {
          if (!curve) continue;
          const from = node.depth - 1;
          arrivalPoint(curve[0], curve[1], from, pose, a);
          arrivalPoint(curve[2], curve[3], from + 1 / 3, pose, b);
          arrivalPoint(curve[4], curve[5], from + 2 / 3, pose, c);
          arrivalPoint(curve[6], curve[7], node.depth, pose, d);
          ctx.moveTo(a.x, a.y);
          ctx.bezierCurveTo(b.x, b.y, c.x, c.y, d.x, d.y);
        }
        ctx.stroke();
      }

      for (const dot of placed) {
        arrivalPoint(dot.node.x, dot.node.y, dot.node.depth, pose, a);
        dot.x = a.x;
        dot.y = a.y;
        dot.near = a.near;
        dot.r = dotRadius(dot.node, fit, 1) * a.scale * px;
      }
      placed.sort((p, q) => p.near - q.near);
      const haze = HAZE * pose.lift;
      for (const dot of placed) {
        ctx.globalAlpha = (1 - haze * clamp((1 - dot.near) / 2, 0, 1)) * appear;
        ctx.fillStyle = dot.color;
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, dot.r, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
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

    function paint(now: number) {
      const { inkColor, fontFamily, haloColor } = paintStyle;
      frame = 0;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;

      const width = surface.clientWidth;
      const height = surface.clientHeight;
      if (!width || !height) return;
      const ratio = window.devicePixelRatio || 1;
      if (surface.width !== Math.round(width * ratio) || surface.height !== Math.round(height * ratio)) {
        surface.width = Math.round(width * ratio);
        surface.height = Math.round(height * ratio);
      }
      fit = fitOrbit(width, height);
      closest = closestZoom(layout.spacing, fit);
      stops = zoomStops(closest);

      if (arrival !== null) {
        arrival = reduced ? 1 : Math.min(1, arrival + dt / ARRIVAL.seconds);
        if (arrival < 1) {
          drawArrival(arrival, ratio);
          art.dataset.live = "";
          if (onScreen) frame = requestAnimationFrame(paint);
          else last = 0;
          return;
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
      const scale = fit.scale * zoom;
      const px = 1 / scale;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, surface.width, surface.height);
      ctx.setTransform(
        ratio * scale,
        0,
        0,
        ratio * scale,
        ratio * (fit.cx - camera.x * scale),
        ratio * (fit.cy - camera.y * scale),
      );
      // What is in view, in drawing units, with room for a dot or a curve's bow reaching in from outside.
      const reachIn = 40 * px + layout.spacing * 4;
      const left = camera.x - fit.cx / scale - reachIn;
      const right = camera.x + (width - fit.cx) / scale + reachIn;
      const top = camera.y - fit.cy / scale - reachIn;
      const bottom = camera.y + (height - fit.cy) / scale + reachIn;
      const inView = (x: number, y: number) => x > left && x < right && y > top && y < bottom;

      const picked = choice.current ? (layout.byId.get(choice.current) ?? null) : null;
      if (picked !== line.of) {
        line = { of: picked, people: picked ? reportingLine(picked) : null };
        // The line to whoever was chosen before fades where it stands, and a new one sets off from the centre.
        for (const tracing of traces) tracing.fading ??= 1;
        if (picked) {
          const trace = traceLine(picked);
          // Chosen from the search, the view glides to the person: the line takes as long and lands with it.
          const seconds = flight ? Math.max(trace.seconds, (1 - flight.t) * flight.seconds) : trace.seconds;
          traces.push({ trace, seconds, elapsed: 0, fading: null });
        }
      }
      for (let i = traces.length - 1; i >= 0; i--) {
        const tracing = traces[i]!;
        if (tracing.fading === null) tracing.elapsed = reduced ? Infinity : tracing.elapsed + dt;
        else tracing.fading = reduced ? 0 : Math.max(0, tracing.fading - dt / DIM_SECONDS);
        if (tracing.fading === 0) traces.splice(i, 1);
      }
      const drawing = traces.at(-1)?.fading === null ? traces.at(-1)! : null;
      const arrived = !drawing || drawing.elapsed >= drawing.seconds;
      const lit = highlight.current;
      if (picked !== aimed.picked || lit !== aimed.lit || arrived !== aimed.arrived) {
        aimed = { picked, lit, arrived };
        // The person chosen and everyone reporting up to them stay, once the line has reached them; otherwise a
        // department pointed at in the key stays. Everything else dims.
        for (const node of layout.nodes) {
          const full = line.people ? arrived && line.people.has(node) : lit === null || lit === node.group;
          strength.aim(indexOf.get(node)!, full ? 1 : 0, reduced);
        }
      }
      const easing = strength.advance(dt);
      const dim = DIMMED + (DIMMED_CLOSEST - DIMMED) * (Math.log(zoom) / Math.log(closest));
      for (const batch of batches) batch.length = 0;
      for (const group of departments) {
        for (const item of drawn[group.index]!) {
          const shade = Math.round(strength.shown[item.index]! * SHADES);
          batches[shade * departments.length + group.index]!.push(item);
        }
      }

      ctx.lineWidth = 0.7 * px;
      ctx.strokeStyle = RING_COLOR;
      ctx.setLineDash([2 * px, 5 * px]);
      ctx.beginPath();
      for (const radius of layout.rings.slice(1)) {
        ctx.moveTo(radius, 0);
        ctx.arc(0, 0, radius, 0, 2 * Math.PI);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Reporting lines, faintest first and a department at a time, then the dots over them.
      ctx.lineWidth = 0.95 * px;
      for (let shade = 0; shade <= SHADES; shade++) {
        for (const group of departments) {
          const batch = batches[shade * departments.length + group.index]!;
          if (!batch.length) continue;
          ctx.globalAlpha = LINE_ALPHA * (dim + (1 - dim) * (shade / SHADES));
          ctx.strokeStyle = group.color.light;
          ctx.beginPath();
          for (const { curve } of batch) {
            if (!curve) continue;
            const [x0, y0, x1, y1, x2, y2, x3, y3] = curve;
            if (!inView(x0, y0) && !inView(x3, y3) && !inView(x1, y1) && !inView(x2, y2)) continue;
            ctx.moveTo(x0, y0);
            ctx.bezierCurveTo(x1, y1, x2, y2, x3, y3);
          }
          ctx.stroke();
        }
      }
      for (let shade = 0; shade <= SHADES; shade++) {
        for (const group of departments) {
          const batch = batches[shade * departments.length + group.index]!;
          if (!batch.length) continue;
          ctx.globalAlpha = dim + (1 - dim) * (shade / SHADES);
          ctx.fillStyle = group.color.light;
          ctx.beginPath();
          for (const { node } of batch) {
            if (!inView(node.x, node.y)) continue;
            const r = dotRadius(node, fit, zoom) * px;
            ctx.moveTo(node.x + r, node.y);
            ctx.arc(node.x, node.y, r, 0, 2 * Math.PI);
          }
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      // The person chosen and their line of managers back to the centre, over any line still fading from before.
      for (const tracing of traces) drawTrace(tracing, zoom, px);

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
      art.dataset.live = "";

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

      // A line is still drawing until its person's ring has settled, and a line from before until it has faded.
      const tracing = traces.some(
        (tracing) => tracing.fading !== null || tracing.elapsed < tracing.seconds + Math.max(TRACE.light, DIM_SECONDS),
      );
      if (onScreen && (flight || anchor || easing || tracing)) frame = requestAnimationFrame(paint);
      else last = 0;
    }

    /**
     * One person's line of managers: drawn from the centre out as far as it has come, each manager lighting up as the
     * line reaches them, and the person's own ring settling in as it lands. A line from a choice since changed fades.
     */
    function drawTrace(
      { trace, seconds, elapsed, fading }: (typeof traces)[number],
      zoom: number,
      px: number,
    ) {
      const { inkColor, accentColor } = paintStyle;
      const strong = fading ?? 1;
      const { whole, part } = traceCut(trace, traceShare(elapsed, seconds) * trace.total);
      ctx.globalAlpha = strong;
      ctx.lineWidth = 2.4 * px;
      ctx.strokeStyle = inkColor;
      ctx.beginPath();
      for (const curve of part ? [...trace.curves.slice(0, whole), part] : trace.curves.slice(0, whole)) {
        const [x0, y0, x1, y1, x2, y2, x3, y3] = curve;
        ctx.moveTo(x0, y0);
        ctx.bezierCurveTo(x1, y1, x2, y2, x3, y3);
      }
      ctx.stroke();
      trace.nodes.forEach((node, i) => {
        const since = elapsed - traceTime(trace.total ? trace.reached[i]! / trace.total : 0, seconds);
        const lit = since >= TRACE.light ? 1 : since > 0 ? 1 - (1 - since / TRACE.light) ** 2 : 0;
        if (!lit) return;
        const r = Math.max(3.5, dotRadius(node, fit, zoom) + 1) * px * (0.6 + 0.4 * lit);
        ctx.globalAlpha = strong * lit;
        ctx.beginPath();
        ctx.arc(node.x, node.y, r, 0, 2 * Math.PI);
        ctx.fillStyle = colorOf(node);
        ctx.fill();
        ctx.lineWidth = 1.6 * px;
        ctx.strokeStyle = inkColor;
        ctx.stroke();
      });
      const landing = clamp((elapsed - seconds) / DIM_SECONDS, 0, 1);
      if (landing > 0) {
        const settled = 1 - (1 - landing) ** 3;
        const person = trace.nodes[trace.nodes.length - 1]!;
        const r = Math.max(3.5, dotRadius(person, fit, zoom) + 1) + 4 + 4 * (1 - settled);
        ctx.globalAlpha = strong * settled;
        ctx.beginPath();
        ctx.arc(person.x, person.y, r * px, 0, 2 * Math.PI);
        ctx.lineWidth = 2 * px;
        ctx.strokeStyle = accentColor;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    function start() {
      // A requested font may finish loading after a route change.
      if (!disposed && !frame && onScreen) frame = requestAnimationFrame(paint);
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

    function local(event: { clientX: number; clientY: number }): Spot | null {
      const rect = surface.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      return {
        x: ((event.clientX - rect.left) / rect.width) * surface.clientWidth,
        y: ((event.clientY - rect.top) / rect.height) * surface.clientHeight,
      };
    }

    // Over the orbit the wheel zooms toward the cursor. At the whole view, scrolling down is the page's.
    function wheel(event: WheelEvent) {
      if (event.target !== surface) return;
      if (arrival !== null) {
        settle();
        start();
      }
      const spot = local(event);
      if (!spot) return;
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1);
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
        const [a, b] = [...pressed.values()] as [Spot, Spot];
        const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        pinch = {
          held: toDrawing(middle.x, middle.y, camera, fit),
          distance: Math.hypot(a.x - b.x, a.y - b.y) || 1,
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
          const [a, b] = [...pressed.values()] as [Spot, Spot];
          const zoom = clamp((pinch.zoom * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.distance, 1, closest);
          camera = keepInView(holding(pinch.held, (a.x + b.x) / 2, (a.y + b.y) / 2, zoom, fit));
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
    function key(event: globalThis.KeyboardEvent) {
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
    visibility?.observe(surface);
    resize?.observe(surface);
    media?.addEventListener("change", motion);
    art.addEventListener("wheel", wheel, { passive: false });
    art.addEventListener("pointerdown", down);
    art.addEventListener("pointermove", move);
    art.addEventListener("pointerup", release);
    art.addEventListener("pointercancel", release);
    art.addEventListener("lostpointercapture", release);
    art.addEventListener("pointerleave", leave);
    surface.addEventListener("keydown", key);
    setStage(shown);
    start();
    return () => {
      disposed = true;
      onScreen = false;
      cancelAnimationFrame(frame);
      visibility?.disconnect();
      resize?.disconnect();
      media?.removeEventListener("change", motion);
      art.removeEventListener("wheel", wheel);
      art.removeEventListener("pointerdown", down);
      art.removeEventListener("pointermove", move);
      art.removeEventListener("pointerup", release);
      art.removeEventListener("pointercancel", release);
      art.removeEventListener("lostpointercapture", release);
      art.removeEventListener("pointerleave", leave);
      surface.removeEventListener("keydown", key);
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

/** Up to eight people matching a search, those whose name starts with it first. */
const findPeople = peopleFinder(company.employed);

/** A search field with a list of matching people: arrow keys move through it, Enter or a click chooses. */
function PersonSearch({ onChoose }: { onChoose: (id: string) => void }) {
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

/** The person chosen, or the managing partner at the centre: who they are, their team, and who they report to. */
function PersonDetails({ id, onClear }: { id: string | null; onClear: () => void }) {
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
function PersonPanel({ id, onClear }: { id: string | null; onClear: () => void }) {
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
      <PersonDetails key={swaps} id={shown} onClear={onClear} />
    </div>
  );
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
              <div className="orbit-controls" role="group" aria-label="Orbit zoom">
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
                  aria-label="Show the whole orbit"
                  aria-disabled={!stage.zoomed}
                  onClick={() => controls.current.reset()}
                >
                  <OrbitIcon />
                </button>
              </div>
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
        <PersonPanel id={chosen} onClear={() => setChosen(null)} />
        <p className="visually-hidden" aria-live="polite">
          {chosen ? describe(chosen) : ""}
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

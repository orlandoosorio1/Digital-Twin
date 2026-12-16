import { clamp } from "../../geometry/drawing";
import {
  arrivalPoint,
  arrivalPose,
  DIM_SECONDS,
  fades,
  linkCurve,
  TRACE,
  traceCut,
  traceLine,
  traceShare,
  traceTime,
  type ArrivalPoint,
  type Curve,
  type OrbitCamera,
  type OrbitFit,
  type OrbitLayout,
  type OrbitNode,
  type Trace,
} from "../../geometry/orbit";
import type { drawingPaint } from "./drawingPaint";

/** Reporting lines are drawn this strong, in their report's department colour. */
export const LINE_ALPHA = 0.74;
export const MARK_SCALE = 1.13;
/** What is not highlighted fades to this strength at the whole view, and less as the view comes closer. */
const DIMMED = 0.16;
const DIMMED_CLOSEST = 0.4;
/** Strengths between dimmed and full come in this many steps, so the canvas draws each step's people in one pass. */
const SHADES = 20;
/** Straight steps in each ring the arrival draws, which perspective turns from a circle into an ellipse. */
const RING_STEPS = 180;
/** In the arrival, the farthest dots fade by up to this much while the levels still stand apart. */
const HAZE = 0.5;

/**
 * A dot's radius in CSS pixels: as the server draws it at the whole view, growing more slowly than the view as it
 * zooms in, and never past a few pixels more than it started.
 */
export const dotRadius = (node: OrbitNode, fit: OrbitFit, zoom: number) => {
  const whole = node.size * MARK_SCALE * fit.scale;
  return Math.min(whole * zoom ** 0.8, Math.max(whole, 4 + 2.5 * Math.sqrt(whole)));
};

/** Everyone in someone's reporting line: them, their reports, their reports' reports and so on. */
function reportingLine(node: OrbitNode, into = new Set<OrbitNode>()) {
  into.add(node);
  for (const child of node.children) reportingLine(child, into);
  return into;
}

/** The static drawing and each mounted canvas share one set of curves. */
export function orbitDrawing(
  layout: OrbitLayout,
  departments: readonly { index: number; color: { light: string } }[],
  colorOf: (node: OrbitNode) => string,
) {
  /** Each person's place in the layout's order, by which the canvas keeps their strength. */
  const indexOf = new Map(layout.nodes.map((node, index) => [node, index]));
  /** Each department's people, with the curve from their manager, in layout order. */
  const drawn = departments.map((department) =>
    layout.nodes
      .filter((node) => node.group === department.index)
      .map((node) => ({
        node,
        index: indexOf.get(node)!,
        curve: node.parent ? (linkCurve(node.parent, node) as Curve) : null,
      })),
  );
  return { layout, departments, colorOf, drawn, indexOf, rings: layout.rings.slice(1) };
}

type View = { fit: OrbitFit; width: number; height: number; ratio: number; closest: number };

/** Arrival, fading and trace buffers belong to one canvas. Its owner sets
 * the view and advances the clock, including the choice to reduce motion. */
export function createOrbitPainter(
  ctx: CanvasRenderingContext2D,
  model: ReturnType<typeof orbitDrawing>,
  paintStyle: ReturnType<typeof drawingPaint>,
) {
  const { layout, departments, colorOf, drawn, indexOf, rings } = model;
  const levels = layout.rings.length - 1;
  /** The reporting line of the person chosen, kept between frames. */
  let line: { of: OrbitNode | null; people: Set<OrbitNode> | null } = { of: null, people: null };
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

  /** One frame of the arrival at progress `t`: the rings, the reporting lines and then the dots, far to near. */
  function drawArrival(t: number, fit: OrbitFit, ratio: number) {
    const pose = arrivalPose(t, levels);
    const px = 1 / fit.scale;
    const [a, b, c, d] = spare as [ArrivalPoint, ArrivalPoint, ArrivalPoint, ArrivalPoint];
    // The cone fades in over the swing's first tenth, rather than appearing at once on the empty frame.
    const appear = Math.min(1, t / 0.1);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.setTransform(ratio * fit.scale, 0, 0, ratio * fit.scale, ratio * fit.cx, ratio * fit.cy);

    ctx.globalAlpha = appear;
    ctx.lineWidth = 0.7 * px;
    ctx.strokeStyle = paintStyle.orbitRing;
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

  /** Returns true while another frame is needed for the trace or fades. */
  function advance(picked: OrbitNode | null, lit: number | null, dt: number, reduced: boolean, travel: number) {
    if (picked !== line.of) {
      line = { of: picked, people: picked ? reportingLine(picked) : null };
      // The line to whoever was chosen before fades where it stands, and a new one sets off from the centre.
      for (const tracing of traces) tracing.fading ??= 1;
      if (picked) {
        const trace = traceLine(picked);
        // Chosen from the search, the view glides to the person: the line takes as long and lands with it.
        const seconds = Math.max(trace.seconds, travel);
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
    // A line is still drawing until its person's ring has settled, and a line from before until it has faded.
    const tracing = traces.some(
      (tracing) => tracing.fading !== null || tracing.elapsed < tracing.seconds + Math.max(TRACE.light, DIM_SECONDS),
    );
    return easing || tracing;
  }

  function draw(camera: OrbitCamera, { fit, width, height, ratio, closest }: View) {
    const zoom = camera.zoom;
    const scale = fit.scale * zoom;
    const px = 1 / scale;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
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
    const dim = DIMMED + (DIMMED_CLOSEST - DIMMED) * (Math.log(zoom) / Math.log(closest));
    for (const batch of batches) batch.length = 0;
    for (const group of departments) {
      for (const item of drawn[group.index]!) {
        const shade = Math.round(strength.shown[item.index]! * SHADES);
        batches[shade * departments.length + group.index]!.push(item);
      }
    }

    ctx.lineWidth = 0.7 * px;
    ctx.strokeStyle = paintStyle.orbitRing;
    ctx.setLineDash([2 * px, 5 * px]);
    ctx.beginPath();
    for (const radius of rings) {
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
    for (const tracing of traces) drawTrace(tracing, fit, zoom, px);
    return px;
  }

  /**
   * One person's line of managers: drawn from the centre out as far as it has come, each manager lighting up as the
   * line reaches them, and the person's own ring settling in as it lands. A line from a choice since changed fades.
   */
  function drawTrace(
    { trace, seconds, elapsed, fading }: (typeof traces)[number],
    fit: OrbitFit,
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

  return { drawArrival, advance, draw };
}

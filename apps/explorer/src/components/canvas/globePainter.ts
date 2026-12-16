import { company } from "../../data/snapshot";
import { isWhole } from "../../geometry/drawing";
import {
  DETAIL,
  detailShown,
  dotOpacity,
  dotRadius,
  dotSpacing,
  type fitGlobe,
  GLOBE,
  knitShown,
  OPACITY_STEPS,
  projectGlobe,
  smoothstep,
  type Camera,
  type DrawnPoint,
} from "../../geometry/globe";
import type { drawingPaint } from "./drawingPaint";
import { createFaceTiles, tileResolution } from "./faceTiles";
import { globeGroups as groups, globePlacement } from "../globeInputs";

const { points } = globePlacement();
/** Each dot's place in the order the globe was laid out, from the north pole down: the order it arrives in. */
const placed = new Map(points.map((point, index) => [point, index]));
export const MARK_SCALE = 1.58;
const SPACING = dotSpacing(points.length);
/** The largest a face grows, in drawing units. */
const FACE_MAX = 40;
/** Faces start loading a little before they appear. */
const FACES_FROM = DETAIL.face.at - DETAIL.face.fade - 0.15;
const TURN = 2 * Math.PI;
/**
 * A face's radius in drawing units: at most 0.3 of the gap to its neighbours, so faces never touch, smaller toward the
 * rim, and growing as faces fade in.
 */
export const faceRadius = (zoom: number, depth: number, shown: number) =>
  Math.min(0.3 * SPACING * zoom, FACE_MAX) * (0.55 + 0.45 * Math.max(0, depth)) * (0.6 + 0.4 * shown);

/** Own one canvas's projection and labels. Hit testing reads the same projected
 * dots and front faces the user can see, in their last painted order. */
export function createGlobePainter(
  ctx: CanvasRenderingContext2D,
  palette: ReturnType<typeof drawingPaint>,
  wake: () => void,
) {
  const { inkColor, accentColor, fontFamily, fieldColor: lensColor, ringColor } = palette;
  /** How fully each dot shows during the arrival, by its place in the layout. */
  const arrived = new Float32Array(points.length);
  const drawn: DrawnPoint[] = [];
  const front: DrawnPoint[] = [];
  const faces = createFaceTiles(wake);
  const batches = Array.from({ length: (OPACITY_STEPS + 1) * groups.length }, (): DrawnPoint[] => []);
  const labels = new Map<string, string>();
  let fontsAsked = false;
  let labelScale = 1;
  let alive = true;

  /** A person's name, cut short with an ellipsis to fit `room` drawing units in the current font. */
  function label(id: string, room: number) {
    const key = id + ":" + Math.round((room * labelScale) / 8);
    let text = labels.get(key);
    if (text === undefined) {
      text = company.employeeById.get(id)?.displayName ?? id;
      if (ctx.measureText(text).width > room) {
        while (text.length > 1 && ctx.measureText(text + "…").width > room) text = text.slice(0, -1);
        text = text.trimEnd() + "…";
      }
      labels.set(key, text);
    }
    return text;
  }

  function draw(
    camera: Camera,
    view: ReturnType<typeof fitGlobe>,
    ratio: number,
    strength: readonly number[],
    featured: string | null,
    knitted: number | null,
  ) {
    const { scale } = view;
    const knitting = knitted !== null;
    if (scale !== labelScale) {
      labels.clear();
      labelScale = scale;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.setTransform(ratio * scale, 0, 0, ratio * scale, ratio * view.left, ratio * view.top);

    // Zoomed in, everything stays inside the globe's circle, now a lens: the far side fades out, and the dots grow
    // and then give way to faces.
    const zoom = camera.zoom;
    const zoomed = !isWhole(zoom);
    const back = 1 - smoothstep(1, 1.5, zoom);
    const lens = smoothstep(1, 1.6, zoom);
    const grow = Math.min(2.4, 1 + 0.4 * (zoom - 1));
    const facesShown = detailShown(DETAIL.face, zoom);
    const namesShown = detailShown(DETAIL.name, zoom);
    const cardShown = detailShown(DETAIL.card, zoom);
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
    // One path per shade and department, faintest (farthest) first: about 150 fills a frame instead of 1,000. While
    // the globe arrives, each dot's share of its arrival scales its shade, so arriving dots join the same batches.
    for (const batch of batches) batch.length = 0;
    for (const dot of projectGlobe(points, camera, drawn)) {
      let strong = dotOpacity(dot.depth) * (dot.depth < 0 ? back : 1 - facesShown);
      if (knitting) {
        const index = placed.get(dot.point)!;
        arrived[index] = knitShown(index, points.length, knitted);
        strong *= arrived[index]!;
      }
      const shade = Math.round(strong * OPACITY_STEPS);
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
        // An arriving dot grows from half its size as it appears.
        const size = knitting ? 0.5 + 0.5 * arrived[placed.get(dot.point)!]! : 1;
        const r = dotRadius(dot.depth) * MARK_SCALE * grow * size;
        ctx.moveTo(dot.x + r, dot.y);
        ctx.arc(dot.x, dot.y, r, 0, TURN);
      }
      ctx.fillStyle = color.light;
      ctx.fill();
    });

    // The people in view, back to front: those whose faces reach into the lens. Faces load a little before they
    // appear.
    front.length = 0;
    if (zoom >= FACES_FROM) {
      const reach = rim + faceRadius(zoom, 0, 1);
      for (const dot of drawn) {
        if (dot.depth > 0 && Math.hypot(dot.x - GLOBE.cx, dot.y - GLOBE.cy) < reach) front.push(dot);
      }
    }
    const need = 2 * faceRadius(zoom, 1, 1) * scale * ratio;
    // All faces use the same resolution. Above the cap, keep using the largest tile.
    const tileSize = tileResolution(need);
    for (const dot of front) {
      const color = groups[dot.point.group]!.color;
      const tile = faces.tileFor(dot.point.employeeId, color.tint, tileSize);
      if (!facesShown) continue;
      const r = faceRadius(zoom, dot.depth, facesShown);
      ctx.globalAlpha = facesShown * strength[dot.point.group]! * smoothstep(0, 0.2, dot.depth);
      if (tile) ctx.drawImage(tile, dot.x - r, dot.y - r, 2 * r, 2 * r);
      else {
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, r, 0, TURN);
        ctx.fillStyle = color.tint;
        ctx.fill();
      }
      const chosen = dot.point.employeeId === featured && cardShown > 0.05;
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, r, 0, TURN);
      ctx.lineWidth = chosen ? 2.5 : 1.5;
      ctx.strokeStyle = chosen ? accentColor : color.light;
      ctx.stroke();
    }
    faces.requestFaces();
    // Names under the faces, cut short to the gap between neighbours, on a halo of the lens colour.
    if (namesShown > 0) {
      if (!fontsAsked) {
        fontsAsked = true;
        document.fonts?.load(`600 13px ${fontFamily}`).then(
          () => {
            labels.clear();
            if (alive) wake();
          },
          () => {},
        );
      }
      ctx.font = `600 ${13 / scale}px ${fontFamily}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.lineJoin = "round";
      const room = 0.95 * SPACING * zoom;
      for (const dot of front) {
        const id = dot.point.employeeId;
        const alpha =
          namesShown *
          smoothstep(0.3, 0.55, dot.depth) *
          strength[dot.point.group]! *
          (id === featured ? 1 - cardShown : 1);
        if (alpha < 0.02) continue;
        const text = label(id, room);
        const y = dot.y + faceRadius(zoom, dot.depth, facesShown) + 5 / scale;
        // A face can meet the rim. Show its name only if the full label fits inside the lens.
        const edgeX = Math.abs(dot.x - GLOBE.cx) + ctx.measureText(text).width / 2;
        const edgeY = Math.max(Math.abs(y - GLOBE.cy), Math.abs(y + 14 / scale - GLOBE.cy));
        if (Math.hypot(edgeX, edgeY) > rim - 2 / scale) continue;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 4 / scale;
        ctx.strokeStyle = lensColor;
        ctx.strokeText(text, dot.x, y);
        ctx.fillStyle = inkColor;
        ctx.fillText(text, dot.x, y);
      }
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
    return { zoom, zoomed, facesShown, cardShown };
  }

  return {
    draw,
    drawn: drawn as readonly DrawnPoint[],
    front: front as readonly DrawnPoint[],
    dispose() {
      alive = false;
      faces.dispose();
    },
  };
}

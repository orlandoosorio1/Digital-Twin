import { memo, useEffect, useRef, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import { Link, useNavigate } from "react-router";
import { avatarBase } from "virtual:avatars";
import { departmentColor } from "../data/departmentColors";
import { formatLongDate } from "../data/dates";
import { formatCount } from "../data/labels";
import { Avatar } from "./Avatar";
import { releaseContact } from "./contacts";
import { useExpandedGlobe } from "./expandedGlobe";
import { company } from "../data/snapshot";
import {
  bandPitches,
  DETAIL,
  detailShown,
  dotOpacity,
  dotRadius,
  dotSpacing,
  fitGlobe,
  GLOBE,
  KNIT,
  knitShown,
  layCircle,
  OPACITY_STEPS,
  placeOnGlobe,
  pointerReach,
  projectGlobe,
  smoothstep,
  SPIN_SECONDS,
  springStep,
  toGlobe,
  turnToward,
  viewDirection,
  ZOOM,
  type Camera,
  type Circle,
  type DrawnPoint,
  type Vector,
} from "../geometry/globe";
import { GlobeIcon, MinusIcon, PlusIcon } from "./Icons";

const groups = company.departments.map((department) => ({
  ...department,
  color: departmentColor(department.departmentId),
  members: (company.employeesByDepartment.get(department.departmentId) ?? []).filter(company.isEmployed),
}));
const largest = groups.reduce((a, b) => (a.members.length >= b.members.length ? a : b));
const points = placeOnGlobe(groups.map((group) => group.members));
/** Each dot's place in the order the globe was laid out, from the north pole down: the order it arrives in. */
const placed = new Map(points.map((point, index) => [point, index]));
/** The share of the globe's canvas that must be in view before its arrival starts. */
const ARRIVE_IN_VIEW = 0.3;
/** The tilt that turns each department's band to face the viewer, for when it is pointed at in the key. */
const BAND_PITCH = bandPitches(groups.map((group) => group.members.length));
/** Explored full screen, the globe grows out of its place in the page over this long, and shrinks back on Close. */
const EXPLORE_SECONDS = 0.4;
/** The card about a newly chosen person rises this many CSS pixels into place as it fades in, over CARD_SECONDS. */
const CARD_RISE = 6;
const CARD_SECONDS = 0.2;
/** The camera at rest: the whole globe, tipped toward the viewer. */
const REST: Camera = { yaw: 0, pitch: GLOBE.tilt, zoom: 1 };
/** The globe at rest: what the server draws, and where the spin starts. */
const atRest = projectGlobe(points, REST);
// Leave eight drawing units beyond the rim for the dots on the silhouette.
const extent = 2 * (GLOBE.radius + 8);
const cover = { width: extent, height: extent };
const MARK_SCALE = 1.58;
/** Departments other than the highlighted one fade to this strength. */
const DIMMED = 0.14;
/** Beyond this zoom, the pointer stops highlighting departments: the view is about people now. */
const DEPARTMENT_ZOOM = 1.5;
const REACH = pointerReach(points.length);
const SPACING = dotSpacing(points.length);
/** The largest a face grows, in drawing units. */
const FACE_MAX = 40;
/** Faces start loading a little before they appear. */
const FACES_FROM = DETAIL.face.at - DETAIL.face.fade - 0.15;
/** How many faces stay loaded and drawn; the least recently seen are let go beyond this. */
const FACES_KEPT = 300;
const TILE_LIMIT = 256;
/** The avatars' own drawing size, from their viewBox. */
const AVATAR_SIZE = 280;
const TURN = 2 * Math.PI;
const tenth = (n: number) => Math.round(n * 10) / 10;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const isWhole = (zoom: number) => zoom < 1.0001;
/**
 * A face's radius in drawing units: at most 0.3 of the gap to its neighbours, so faces never touch, smaller toward the
 * rim, and growing as faces fade in.
 */
const faceRadius = (zoom: number, depth: number, shown: number) =>
  Math.min(0.3 * SPACING * zoom, FACE_MAX) * (0.55 + 0.45 * Math.max(0, depth)) * (0.6 + 0.4 * shown);

/** Who someone is, in one line, as the globe announces the person its card is about. */
function describe(id: string) {
  const person = company.employeeById.get(id);
  if (!person) return "";
  return [person.displayName, person.jobTitle, company.departmentById.get(person.departmentId)?.name]
    .filter(Boolean)
    .join(", ");
}

/** What the controls and hint show: whether the view is zoomed in, can come any closer, and has reached the card. */
interface Stage {
  zoomed: boolean;
  closest: boolean;
  people: boolean;
  /** Opened full screen by a tap, to explore by finger: a finger turns and pinches it rather than scrolling. */
  exploring: boolean;
}

interface Controls {
  zoomIn(): void;
  zoomOut(): void;
  reset(): void;
  close(): void;
}

const NO_CONTROLS: Controls = { zoomIn() {}, zoomOut() {}, reset() {}, close() {} };

interface Spot {
  x: number;
  y: number;
}

/** A person's face for the canvas: the avatar once it arrives, and a round tile of it drawn on their colour. */
interface Face {
  image: HTMLImageElement | null;
  tile: HTMLCanvasElement | null;
  size: number;
}

/**
 * Faces stay loaded for the whole visit, shared by every return to the overview, most recently seen last. Beyond
 * FACES_KEPT the least recently seen are let go.
 */
const faceCache = new Map<string, Face>();
/** Tells the globe on screen, if any, that a face has arrived. */
let faceArrived = () => {};

function loadFace(id: string, face: Face) {
  fetch(`${avatarBase}${id}.svg`)
    .then((response) => (response.ok ? response.text() : Promise.reject(new Error(response.statusText))))
    .then((svg) => {
      // The file has a viewBox but no size, and some browsers will not draw an image without one on a canvas.
      const sized = svg.replace(/<svg\b([^>]*)>/, (tag, rest: string) =>
        /\swidth=/.test(rest) ? tag : `<svg width="${AVATAR_SIZE}" height="${AVATAR_SIZE}"${rest}>`,
      );
      const url = URL.createObjectURL(new Blob([sized], { type: "image/svg+xml" }));
      const image = new Image();
      image.onload = () => {
        URL.revokeObjectURL(url);
        face.image = image;
        faceArrived();
      };
      image.onerror = () => URL.revokeObjectURL(url);
      image.src = url;
    })
    // A face that does not arrive stays a circle in the person's colour.
    .catch(() => {});
}

interface GlobeParts {
  box: RefObject<HTMLDivElement | null>;
  canvas: RefObject<HTMLCanvasElement | null>;
  card: RefObject<HTMLDivElement | null>;
}

/**
 * Takes over the globe once scripts run: draws its dots on a canvas laid over the server's SVG, turning once every
 * SPIN_SECONDS, and reports the department of the dot under the pointer. The spin eases to a stop while the pointer is
 * on the globe, pauses while the globe is off screen, and never starts with reduced motion. It is the overview's one
 * animation drawn frame by frame (DESIGN.md).
 *
 * The first time the globe comes into view it arrives: its dots knit together from the north pole down, one
 * department's band after another (KNIT), while it turns. Anything that zooms, turns or opens it finishes the arrival
 * at once. With reduced motion it is whole from the start.
 *
 * The view zooms inside the globe's own circle, which never grows on the page: the wheel zooms toward the cursor, a
 * click comes one stop closer to the spot clicked, and a drag turns the globe under the pointer. Once zoomed, a finger
 * turns and pinches it too; at rest a finger scrolls the page.
 *
 * Closer in, the dots become people (DETAIL): their faces, then their names, then a card about one of them, which
 * follows the pointer, or the middle of the view when the keyboard moves it. Clicking a person there opens them. Each
 * new person's card rises a few pixels into place as it fades in.
 *
 * Pointing at a department in the key, or focusing it, tips the whole globe until that department's band faces the
 * viewer, while it keeps turning; leaving the key tips it back. A tap that opens the globe full screen grows it out of
 * its place in the page, and Close shrinks it back there.
 */
function useGlobe(
  { box, canvas, card }: GlobeParts,
  highlighted: number | null,
  facing: number | null,
  onPoint: (group: number | null) => void,
  onFeature: (id: string | null) => void,
  onOpen: (id: string) => void,
) {
  const highlight = useRef(highlighted);
  const face = useRef(facing);
  const open = useRef(onOpen);
  const wake = useRef(() => {});
  const controls = useRef<Controls>(NO_CONTROLS);
  const [stage, setStage] = useState<Stage | null>(null);
  useEffect(() => {
    highlight.current = highlighted;
    wake.current();
  }, [highlighted]);
  useEffect(() => {
    face.current = facing;
    wake.current();
  }, [facing]);
  useEffect(() => {
    open.current = onOpen;
  }, [onOpen]);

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
        lensColor: token("--field", "#f1efea"),
        ringColor: token("--signal", "#1b1c1e"),
        fontFamily: token("--font", "Arial, sans-serif"),
      };
    }
    const paintStyle = readPaint();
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
    /** The globe has keyboard focus: it holds still. */
    let keyboard = false;
    /** The keyboard moved the view last: the card follows the middle of the view rather than the pointer. */
    let keyed = false;
    let spin = 0;
    /** How fast the globe is tipping toward its resting tilt or a band's, in radians a second. */
    let tipSpeed = 0;
    /** The tilt was still easing at the last frame, so the next one draws at the full rate. */
    let tipping = false;
    /** When the card last changed person, for its rise into place. */
    let cardSince = 0;
    /** The explored globe growing out of the page or shrinking back into it, while it does. */
    let growth: Animation | null = null;
    /** Close was pressed: the globe is shrinking back into the page, and holds still for it. */
    let closing = false;
    let last = 0;
    let frame = 0;
    let onScreen = true;
    let alive = true;
    let pointed: number | null = null;
    /** The person whose face is under the pointer, and the person the card is about. */
    let hovered: string | null = null;
    let featured: string | null = null;
    /** The card's person was just chosen by a click or tap: one more frame lays out the new card. */
    let relayout = false;
    /** A tap on the resting globe opens it full screen, to explore by finger until its Close button. */
    let exploring = false;
    /** A finger down on the resting globe that may yet be a tap rather than the start of a scroll. */
    let tap: (Spot & { id: number; time: number }) | null = null;
    let shown: Stage = { zoomed: false, closest: false, people: false, exploring: false };
    // The page holds the still dots back while an arrival may yet play (overview.css). If they already show, because
    // motion is unwelcome or scripts came late, the globe stays whole rather than knitting itself again over them.
    const still = art.querySelector(".globe-dots");
    const waiting = still ? getComputedStyle(still).visibility === "hidden" : false;
    /** The arrival is still to finish: how many seconds into it the globe is, counted only while it is in view. */
    let knitting = !reduced && waiting;
    let knitted = 0;
    /** Enough of the globe has come into view for its arrival to start. */
    let seen = typeof IntersectionObserver === "undefined";
    /** How fully each dot shows during the arrival, by its place in the layout. */
    const arrived = new Float32Array(points.length);
    let cursor = "";
    let fontsAsked = false;
    let view = { scale: 1, left: 0, top: 0 };
    const strength = groups.map(() => 1);
    const drawn: DrawnPoint[] = [];
    const front: DrawnPoint[] = [];
    const requested: [id: string, face: Face][] = [];
    const batches = Array.from({ length: (OPACITY_STEPS + 1) * groups.length }, (): DrawnPoint[] => []);
    const labels = new Map<string, string>();
    const inside = (spot: Spot | null): spot is Spot =>
      !!spot && Math.hypot(spot.x - GLOBE.cx, spot.y - GLOBE.cy) <= GLOBE.radius + 4;
    const heldAt = (spot: Spot) => toGlobe(viewDirection(spot.x, spot.y, camera.zoom), camera.yaw, camera.pitch);

    /** The face's tile at the requested size or larger, once its avatar has arrived. */
    function faceTile(dot: DrawnPoint, size: number) {
      const id = dot.point.employeeId;
      let face = faceCache.get(id);
      if (!face) {
        face = { image: null, tile: null, size: 0 };
        requested.push([id, face]);
      }
      faceCache.delete(id);
      faceCache.set(id, face);
      if (faceCache.size > FACES_KEPT) faceCache.delete(faceCache.keys().next().value!);
      if (!face.image) return null;
      if (!face.tile || face.size < size) {
        const tile = document.createElement("canvas");
        tile.width = tile.height = size;
        const draw = tile.getContext("2d");
        if (!draw) return null;
        draw.beginPath();
        draw.arc(size / 2, size / 2, size / 2, 0, TURN);
        draw.clip();
        draw.fillStyle = groups[dot.point.group]!.color.tint;
        draw.fillRect(0, 0, size, size);
        draw.drawImage(face.image, 0, 0, size, size);
        face.tile = tile;
        face.size = size;
      }
      return face.tile;
    }
    /** A person's name, cut short with an ellipsis to fit `room` drawing units in the current font. */
    function label(id: string, room: number) {
      const key = id + ":" + Math.round((room * view.scale) / 8);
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

    function paint(now: number) {
      const { inkColor, accentColor, fontFamily, lensColor, ringColor } = paintStyle;
      frame = 0;
      const arriving = knitting && seen;
      const guided =
        arriving ||
        tipping ||
        now - cardSince < 1000 * CARD_SECONDS ||
        flight !== null ||
        anchor !== null ||
        drag !== null ||
        pinch !== null;
      // The spin moves the nearest dots about half a pixel in a thirtieth of a second, so it draws at most that often.
      // The arrival, tipping, a card rising, zooming and turning by hand draw every frame.
      if (!guided && last && now - last < 1000 / 30 - 4) {
        frame = requestAnimationFrame(paint);
        return;
      }
      const passed = last ? (now - last) / 1000 : 0;
      const dt = Math.min(0.05, passed);
      last = now;
      // The arrival keeps its own clock from the frames it draws: a long frame while the page settles moves it on by
      // at most a tenth of a second, so none of it is skipped, yet a slow phone still finishes it on time. The frame
      // it ends on shows the whole globe, as it rests.
      if (arriving) {
        knitted += Math.min(0.1, passed);
        if (knitted >= KNIT.seconds) knitting = false;
      }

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
      // Whether it is left alone counts from after this frame's glide: the frame a glide lands on may start the spin, or
      // with nothing else moving no frame would follow to start it.
      const held = flight !== null || anchor !== null || drag !== null || pinch !== null;
      // Explored full screen, it holds still even when whole, so it never drifts from what a finger was looking at.
      const alone = !over && !keyboard && !held && !exploring && isWhole(camera.zoom);
      const speed = reduced || !alone ? 0 : TURN / SPIN_SECONDS;
      // Ease to the new speed over about 0.7 s; the last crawl, under half a pixel a second, stops outright.
      spin = reduced ? speed : spin + (speed - spin) * Math.min(1, dt * 5);
      if (speed === 0 && spin < 0.002) spin = 0;
      camera.yaw -= spin * dt;
      // Left alone with the whole globe in view, it tips back to its resting tilt or, while a department in the key is
      // pointed at, toward the tilt that turns that department's band to face the viewer, as a spring that bends to a
      // new aim rather than starting over. In a reader's hands, zoomed in or still arriving, it keeps the tilt it has.
      const facing = face.current;
      const aim = facing !== null && !reduced && !knitting ? BAND_PITCH[facing]! : GLOBE.tilt;
      tipping = false;
      if (!alone) tipSpeed = 0;
      else if (camera.pitch !== aim || tipSpeed !== 0) {
        const next = reduced ? { value: aim, speed: 0 } : springStep(camera.pitch, tipSpeed, aim, dt);
        const settled = Math.abs(next.value - aim) < 1e-4 && Math.abs(next.speed) < 1e-3;
        camera.pitch = settled ? aim : next.value;
        tipSpeed = settled ? 0 : next.speed;
        tipping = !settled;
      }
      art.toggleAttribute("data-tilted", Math.abs(camera.pitch - GLOBE.tilt) > 0.04 || highlight.current !== null);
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
      // In the page the drawing fits as the SVG does, with the controls in its corner; explored, the globe fills the
      // screen.
      const fitted = fitGlobe(width, height, shown.exploring, cover);
      const scale = fitted.scale;
      if (fitted.left !== view.left || fitted.top !== view.top) {
        art.style.setProperty("--globe-inset-x", Math.max(0, fitted.left) + "px");
        art.style.setProperty("--globe-inset-y", Math.max(0, fitted.top) + "px");
      }
      if (fitted.scale !== view.scale) labels.clear();
      view = fitted;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, surface.width, surface.height);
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
      const tileSize = clamp(2 ** Math.ceil(Math.log2(need)), 32, TILE_LIMIT);
      for (const dot of front) {
        const tile = faceTile(dot, tileSize);
        if (!facesShown) continue;
        const color = groups[dot.point.group]!.color;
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
      // Paint and update recency back to front, then fetch from the centre
      // out. Those portraits stay in view longest as the lens closes in.
      while (requested.length) loadFace(...requested.pop()!);
      // Names under the faces, cut short to the gap between neighbours, on a halo of the lens colour.
      if (namesShown > 0) {
        if (!fontsAsked) {
          fontsAsked = true;
          document.fonts?.load(`600 13px ${fontFamily}`).then(
            () => {
              labels.clear();
              if (alive) start();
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
      art.dataset.live = "";
      art.toggleAttribute("data-arriving", knitting);

      const steady = over && !drag?.moved && !pinch;
      // Zoomed out, the department of the front dot nearest the pointer, within reach of one from anywhere on the front.
      // The pointer starts picking departments once the globe has arrived.
      let nearest: number | null = null;
      if (steady && zoom < DEPARTMENT_ZOOM && !knitting) {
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
      // Closer in, the person whose face is under the pointer.
      hovered = steady ? faceAt(pointer!) : null;
      // The card's person: the one under the pointer, else the last one while still well in view, else the one
      // nearest the middle.
      let chosen: DrawnPoint | null = null;
      if (cardShown > 0.01) {
        if (!keyed) {
          chosen =
            front.find((dot) => dot.point.employeeId === hovered) ??
            front.find((dot) => dot.point.employeeId === featured && dot.depth > 0.35) ??
            null;
        }
        if (!chosen) {
          let best = Infinity;
          for (const dot of front) {
            const distance = Math.hypot(dot.x - GLOBE.cx, dot.y - GLOBE.cy);
            if (dot.depth > 0.35 && distance < best) {
              best = distance;
              chosen = dot;
            }
          }
        }
      }
      const pick = chosen?.point.employeeId ?? null;
      const changed = pick !== featured;
      if (changed) {
        // Focus inside a card that is going away returns to the globe.
        if (!pick && card.current?.contains(document.activeElement)) surface.focus({ preventScroll: true });
        featured = pick;
        onFeature(pick);
        cardSince = now;
      }
      const panel = card.current;
      let rising = false;
      if (panel) {
        if (chosen) {
          // A new person's card rises into place as it fades in, quickly at first and settling gently, so it never
          // flashes up whole where the last one stood.
          const rise = reduced ? 1 : 1 - (1 - clamp((now - cardSince) / (1000 * CARD_SECONDS), 0, 1)) ** 3;
          rising = rise < 1;
          placeCard(panel, chosen, faceRadius(zoom, chosen.depth, facesShown));
          panel.style.opacity = String(cardShown * rise);
          panel.style.translate = rising ? `0 ${((1 - rise) * CARD_RISE).toFixed(2)}px` : "";
          panel.style.pointerEvents = cardShown > 0.5 ? "auto" : "none";
        } else {
          panel.style.opacity = "0";
          panel.style.pointerEvents = "none";
        }
      }

      const look = !over
        ? ""
        : drag?.moved || pinch
          ? "grabbing"
          : hovered && cardShown > 0.5
            ? "pointer"
            : zoomed
              ? "grab"
              : "zoom-in";
      if (look !== cursor) {
        cursor = look;
        surface.style.cursor = look;
      }
      const closest = zoom >= ZOOM.max - 0.001;
      const people = cardShown > 0.5;
      if (
        zoomed !== shown.zoomed ||
        closest !== shown.closest ||
        people !== shown.people ||
        exploring !== shown.exploring
      ) {
        shown = { zoomed, closest, people, exploring };
        setStage(shown);
      }

      // A new card is laid out after this frame, so one more frame places it.
      const moving =
        (knitting && seen) ||
        speed > 0 ||
        spin > 0 ||
        settling ||
        tipping ||
        rising ||
        flight !== null ||
        anchor !== null;
      const again = changed || relayout;
      relayout = false;
      if (onScreen && (moving || again)) frame = requestAnimationFrame(paint);
      else last = 0;
    }
    /** The person whose face is drawn at `spot`, once faces show; from the last frame drawn. */
    function faceAt(spot: Spot) {
      const shownFaces = detailShown(DETAIL.face, camera.zoom);
      if (shownFaces <= 0.5) return null;
      let found: string | null = null;
      let best = Infinity;
      for (const dot of front) {
        const distance = Math.hypot(dot.x - spot.x, dot.y - spot.y);
        if (distance < faceRadius(camera.zoom, dot.depth, shownFaces) + 3 / view.scale && distance < best) {
          best = distance;
          found = dot.point.employeeId;
        }
      }
      return found;
    }
    /**
     * Lays the card beside its person's face: to the right, else the left, else below, else above, taking the first
     * place inside the picture that covers neither the face nor a control. Where none is clear, the least covered.
     */
    function placeCard(panel: HTMLElement, dot: DrawnPoint, radius: number) {
      const w = panel.offsetWidth;
      const h = panel.offsetHeight;
      const x0 = view.left + dot.x * view.scale;
      const y0 = view.top + dot.y * view.scale;
      const r = radius * view.scale;
      // The canvas is the card's frame: the art in the page, the screen when explored.
      const frame = surface.getBoundingClientRect();
      const blocked = [...art.querySelectorAll<HTMLElement>(".globe-controls button, .globe-close")]
        .map((control) => control.getBoundingClientRect())
        .filter((b) => b.width > 0)
        .map((b) => ({
          left: b.left - frame.left - 6,
          top: b.top - frame.top - 6,
          right: b.right - frame.left + 6,
          bottom: b.bottom - frame.top + 6,
        }));
      blocked.push({ left: x0 - r, top: y0 - r, right: x0 + r, bottom: y0 + r });
      const places: [number, number][] = [
        [x0 + r + 14, y0 - h / 2],
        [x0 - r - 14 - w, y0 - h / 2],
        [x0 - w / 2, y0 + r + 10],
        [x0 - w / 2, y0 - r - 10 - h],
      ];
      let best = places[0]!;
      let least = Infinity;
      for (const [px, py] of places) {
        const x = clamp(px, 4, surface.clientWidth - w - 4);
        const y = clamp(py, 4, surface.clientHeight - h - 4);
        let covered = 0;
        for (const b of blocked) {
          covered +=
            Math.max(0, Math.min(x + w, b.right) - Math.max(x, b.left)) *
            Math.max(0, Math.min(y + h, b.bottom) - Math.max(y, b.top));
        }
        if (covered < least) {
          least = covered;
          best = [x, y];
          if (!covered) break;
        }
      }
      panel.style.transform = `translate(${best[0].toFixed(1)}px, ${best[1].toFixed(1)}px)`;
    }
    function start() {
      if (!frame && onScreen) frame = requestAnimationFrame(paint);
    }
    wake.current = start;
    faceArrived = start;
    /** Someone reached for the globe while it was still arriving: it is whole at once. */
    function arrive() {
      knitting = false;
    }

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
    /** The globe's circle as last drawn, measured from the canvas's own top left corner. */
    function drawnCircle(): Circle {
      const { left, top, scale } = view;
      return { x: left + GLOBE.cx * scale, y: top + GLOBE.cy * scale, r: GLOBE.radius * scale };
    }
    /**
     * Commits whether the globe is explored, and draws a frame for its new layout straight away, before the screen
     * shows it, so the switch never shows a stale or stretched frame.
     */
    function relayOut() {
      shown = { ...shown, exploring };
      flushSync(() => setStage(shown));
      cancelAnimationFrame(frame);
      frame = 0;
      paint(performance.now());
    }
    /** Eases the canvas between where its globe is drawn and circle `onto`, in either direction. */
    function grow(drawn: Circle, onto: Circle, outward: boolean) {
      const { scale, x, y } = layCircle(drawn, onto);
      const placed = { transformOrigin: "0 0", transform: `translate(${x}px, ${y}px) scale(${scale})` };
      const whole = { transformOrigin: "0 0", transform: "none" };
      growth?.cancel();
      growth = surface.animate(outward ? [placed, whole] : [whole, placed], {
        duration: 1000 * EXPLORE_SECONDS,
        easing: outward ? "cubic-bezier(0.2, 0.7, 0.2, 1)" : "cubic-bezier(0.4, 0, 0.2, 1)",
        fill: outward ? "none" : "forwards",
      });
      return growth;
    }
    /**
     * Opens the globe full screen. It grows out of its circle in the page: the canvas takes the whole screen at once
     * and is drawn there, then eases from a transform that lays its globe over the old circle to none.
     */
    function explore() {
      const smooth = !reduced && typeof surface.animate === "function";
      const before = surface.getBoundingClientRect();
      const was = drawnCircle();
      exploring = true;
      if (!smooth) return start();
      relayOut();
      const after = surface.getBoundingClientRect();
      const opened = grow(
        drawnCircle(),
        { x: before.left + was.x - after.left, y: before.top + was.y - after.top, r: was.r },
        true,
      );
      opened.onfinish = () => {
        if (growth === opened) growth = null;
      };
      start();
    }
    /**
     * Ends exploring, so its controls go, and glides back to the whole globe. With motion welcome, the globe first
     * shrinks back onto its circle in the page while the screen behind it fades; the page then takes it back in the
     * same frame, where it is already drawn the same.
     */
    function close() {
      if (!exploring || closing) return;
      if (document.activeElement !== surface && art.contains(document.activeElement)) {
        surface.focus({ preventScroll: true });
      }
      reset();
      if (reduced || typeof surface.animate !== "function") {
        exploring = false;
        return start();
      }
      closing = true;
      art.toggleAttribute("data-closing", true);
      const page = art.getBoundingClientRect();
      const rest = fitGlobe(art.clientWidth, art.clientHeight, false, cover);
      const here = surface.getBoundingClientRect();
      const shrunk = grow(
        drawnCircle(),
        {
          x: page.left + rest.left + GLOBE.cx * rest.scale - here.left,
          y: page.top + rest.top + GLOBE.cy * rest.scale - here.top,
          r: GLOBE.radius * rest.scale,
        },
        false,
      );
      shrunk.onfinish = () => {
        if (growth !== shrunk || !alive) return;
        growth = null;
        closing = false;
        exploring = false;
        art.removeAttribute("data-closing");
        relayOut();
        shrunk.cancel();
      };
      start();
    }
    controls.current = { zoomIn: () => step(1), zoomOut: () => step(-1), reset, close };

    /**
     * A click or tap without a drag. Once the card shows, on a face it shows that person, or opens them when the card
     * already shows them, as it does under a mouse; anywhere else it comes one stop closer, bringing the spot to the
     * centre.
     */
    function clickAt(spot: Spot) {
      const person = faceAt(spot);
      if (person && detailShown(DETAIL.card, camera.zoom) > 0.5) {
        if (person === featured) open.current(person);
        else {
          featured = person;
          onFeature(person);
          cardSince = performance.now();
          relayout = true;
          start();
        }
        return;
      }
      const next = ZOOM.stops.find((stop) => stop > camera.zoom + 0.05);
      if (next !== undefined) flyTo(next, spot);
    }

    function local(event: { clientX: number; clientY: number }): Spot | null {
      const rect = surface.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      return {
        x: (((event.clientX - rect.left) / rect.width) * surface.clientWidth - view.left) / view.scale,
        y: (((event.clientY - rect.top) / rect.height) * surface.clientHeight - view.top) / view.scale,
      };
    }

    // Over the globe, or its card, the wheel zooms toward the cursor. With the whole globe in view, scrolling down is
    // the page's.
    function wheel(event: WheelEvent) {
      // Explored full screen, the page beneath never scrolls.
      if (exploring) event.preventDefault();
      const spot = local(event);
      const onCard = !!card.current?.contains(event.target as Node);
      if (!spot || !((event.target === surface && inside(spot)) || onCard)) return;
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1);
      if (!delta || (isWhole(goal) && delta > 0 && !flight)) return;
      event.preventDefault();
      arrive();
      keyed = false;
      if (flight) {
        goal = camera.zoom;
        flight = null;
      }
      goal = clamp(goal * Math.exp(-delta * 0.0018), 1, ZOOM.max);
      anchor = { ...spot, held: heldAt(spot) };
      start();
    }
    function down(event: PointerEvent) {
      if (closing || event.target !== surface || (event.pointerType !== "touch" && event.button !== 0)) return;
      const spot = local(event);
      if (!spot) return;
      // A drag starts on the globe; a pinch's second finger may land beside it.
      const second = event.pointerType === "touch" && pressed.size === 1;
      if (!inside(spot) && !second) return;
      // On the resting globe a finger scrolls the page, and only a tap opens it to explore. Explored, or already
      // zoomed in the page, a finger turns and pinches it.
      if (event.pointerType === "touch" && !exploring && !shown.zoomed) {
        // A second finger makes it a pinch of the page, not a tap.
        tap = tap ? null : { ...spot, id: event.pointerId, time: event.timeStamp };
        return;
      }
      surface.setPointerCapture(event.pointerId);
      pressed.set(event.pointerId, spot);
      arrive();
      keyed = false;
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
      if (tap && tap.id === event.pointerId) {
        const spot = local(event);
        if (!spot || Math.hypot(spot.x - tap.x, spot.y - tap.y) > 8 / view.scale) tap = null;
        return;
      }
      const held = pressed.has(event.pointerId);
      if (event.pointerType === "touch" && !held) return;
      const spot = local(event);
      if (event.pointerType !== "touch") {
        pointer = event.target === surface || held ? spot : null;
        if (pointer) keyed = false;
      }
      if (held && spot) {
        pressed.set(event.pointerId, spot);
        if (pinch && pressed.size >= 2) {
          const [a, b] = [...pressed.values()] as [Spot, Spot];
          camera.zoom = goal = clamp((pinch.zoom * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.distance, 1, ZOOM.max);
          Object.assign(camera, turnToward(pinch.held, viewDirection(pinch.x, pinch.y, camera.zoom), camera.pitch));
        } else if (drag) {
          if (!drag.moved && Math.hypot(spot.x - drag.x, spot.y - drag.y) > 4 / view.scale) drag.moved = true;
          if (drag.moved) {
            Object.assign(camera, turnToward(drag.held, viewDirection(spot.x, spot.y, camera.zoom), camera.pitch));
          }
        }
      }
      start();
    }
    function release(event: PointerEvent) {
      if (tap && tap.id === event.pointerId) {
        // A quick tap that did not become a scroll opens the globe to explore, one stop closer to where it landed.
        const spot = tap;
        tap = null;
        if (event.type === "pointerup" && event.timeStamp - spot.time < 600) {
          arrive();
          keyed = false;
          clickAt(spot);
          explore();
        }
        return;
      }
      const released = releaseContact(pressed, event);
      if (!released) return;
      const ended = drag;
      const { remaining, resume } = released;
      if (resume && pinch) drag = { ...resume, held: heldAt(resume), moved: true };
      if (remaining < 2) pinch = null;
      if (remaining === 0) drag = null;
      const spot = local(event);
      if (event.type === "pointerup" && ended && !ended.moved && inside(spot)) clickAt(spot);
      start();
    }
    function leave(event: PointerEvent) {
      if (event.pointerType === "touch") return;
      pointer = null;
      start();
    }
    function key(event: KeyboardEvent) {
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
      else if (event.key === "Enter" && featured && detailShown(DETAIL.card, camera.zoom) > 0.5) {
        open.current(featured);
      } else if (turns[event.key]) flyTo(flight ? flight.end : camera.zoom, turns[event.key], 0.3);
      else return;
      event.preventDefault();
      arrive();
      keyboard = true;
      keyed = true;
      start();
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
      if (reduced) arrive();
      start();
    }

    const visibility =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            onScreen = entry?.isIntersecting ?? true;
            start();
          });
    // The arrival waits until a fair share of the globe is in view, so on a phone, where it sits below the fold, it
    // plays when scrolled to rather than unseen.
    const arrival =
      seen || !knitting
        ? null
        : new IntersectionObserver(
            (entries) => {
              if (!entries.some((entry) => entry.intersectionRatio >= ARRIVE_IN_VIEW)) return;
              seen = true;
              arrival?.disconnect();
              start();
            },
            { threshold: ARRIVE_IN_VIEW },
          );
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => start());
    // The canvas, not the art: explored, the canvas fills the screen while the art keeps its place in the page.
    visibility?.observe(surface);
    arrival?.observe(surface);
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
    surface.addEventListener("focus", focus);
    surface.addEventListener("blur", blur);
    setStage(shown);
    start();
    return () => {
      alive = false;
      faceArrived = () => {};
      cancelAnimationFrame(frame);
      growth?.cancel();
      art.removeAttribute("data-closing");
      visibility?.disconnect();
      arrival?.disconnect();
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
      surface.removeEventListener("focus", focus);
      surface.removeEventListener("blur", blur);
      delete art.dataset.live;
      art.removeAttribute("data-arriving");
      art.style.removeProperty("--globe-inset-x");
      art.style.removeProperty("--globe-inset-y");
      surface.style.cursor = "";
      wake.current = () => {};
      controls.current = NO_CONTROLS;
      onFeature(null);
    };
  }, [box, canvas, card, onPoint, onFeature]);

  return { stage, controls };
}

/** The globe at rest as the server draws it: shown until scripts run, then replaced by the interactive canvas. */
export const GlobeStill = memo(function GlobeStill() {
  return (
    <svg
      viewBox={`${GLOBE.cx - cover.width / 2} ${GLOBE.cy - cover.height / 2} ${cover.width} ${cover.height}`}
      role="img"
      aria-label={formatCount(points.length) + " employee dots on a globe, in one band per department"}
    >
      <g className="globe-dots">
        {atRest.map((dot) => {
          const color = groups[dot.point.group]!.color;
          return (
            <circle
              key={dot.point.employeeId}
              cx={tenth(dot.x)}
              cy={tenth(dot.y)}
              r={tenth(dotRadius(dot.depth) * MARK_SCALE)}
              opacity={dotOpacity(dot.depth)}
              fill={color.light}
            />
          );
        })}
      </g>
    </svg>
  );
});

/** The card about one person, laid beside their face once the view is close enough. The globe places it each frame. */
function PersonCard({ id, ref }: { id: string; ref: RefObject<HTMLDivElement | null> }) {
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

export function EmployeeField() {
  const art = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const [listed, setListed] = useState<number | null>(null);
  const [pointed, setPointed] = useState<number | null>(null);
  const [person, setPerson] = useState<string | null>(null);
  const highlighted = listed ?? pointed;
  const { stage, controls } = useGlobe({ box: art, canvas, card }, highlighted, listed, setPointed, setPerson, (id) =>
    navigate("/people/" + id),
  );

  const expanded = Boolean(stage?.exploring);
  useExpandedGlobe(expanded, art, canvas, controls);

  // Until scripts run the canvas is a blank layer; after, it is the globe itself, which takes keyboard focus.
  const surface = stage
    ? {
        tabIndex: 0,
        role: "application",
        "aria-roledescription": "globe",
        "aria-label":
          "Employee globe. Plus and minus zoom in and out, the arrow keys turn it, Enter opens the person in the card, " +
          (expanded ? "and Escape closes the globe." : "and Escape shows all of it."),
      }
    : { "aria-hidden": true };
  const hint = !stage?.zoomed
    ? "Scroll to zoom in · drag to turn"
    : stage.people
      ? "Click a person to open their profile"
      : "Drag to turn · scroll down to zoom out";
  const touchHint = !stage?.exploring
    ? "Tap the globe to explore"
    : stage.people
      ? "Tap a person for their card, and again to open it"
      : "Pinch or tap to zoom in · drag to turn";

  return (
    <div className="employee-field" data-exploring={stage?.exploring ? "" : undefined}>
      <figure className="workforce">
        <div className="figure-inner on-field bleed">
          <div className="dateline">
            <h1>{company.manifest.companyName}</h1>
            <p>As of {formatLongDate(company.snapshotDate)}</p>
          </div>
          <p className="cover-total">
            <strong>{formatCount(points.length)}</strong> <span>people across {groups.length} departments.</span>
          </p>
          <div
            className="field-art"
            ref={art}
            data-zoomed={stage?.zoomed ? "" : undefined}
            role={expanded ? "dialog" : undefined}
            aria-modal={expanded || undefined}
            aria-label={expanded ? "Employee globe" : undefined}
          >
            <GlobeStill />
            <span className="band-note" aria-hidden="true">
              {largest.departmentId} · {largest.members.length}
            </span>
            <canvas ref={canvas} {...surface} />
            {stage && (
              <>
                {person && <PersonCard id={person} ref={card} />}
                <p className="visually-hidden" aria-live="polite">
                  {person ? describe(person) : ""}
                </p>
                {stage.exploring && (
                  <button type="button" className="globe-close" onClick={() => controls.current.close()}>
                    Close<span className="visually-hidden"> the globe</span>
                  </button>
                )}
                <p className="globe-hint" aria-hidden="true">
                  <span data-pointer="">{hint}</span>
                  <span data-touch="">{touchHint}</span>
                  <span data-keys="">+ and − zoom · arrows turn · Enter opens · Esc {expanded ? "closes" : "shows all"}</span>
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
          <p className="plate-caption">
            <b>Plate 01</b>
            <span>
              {largest.name} is the largest department. Each dot represents one employee. Read the departments from the
              top down.
            </span>
          </p>
          {/* The key shares the plate with the globe: on wide screens it stands beside it (overview.css), so pointing
              at a department shows its band turning to face the reader. */}
          <div className="department-register">
            <h2 className="section-label">Departments</h2>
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
          </div>
        </div>
      </figure>
    </div>
  );
}

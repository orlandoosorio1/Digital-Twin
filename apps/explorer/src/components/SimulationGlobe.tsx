import { useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { globeGroups, globePlacement } from "./globeInputs";
import type { Employee } from "../data/model";
import { company } from "../data/snapshot";
import { Avatar } from "./Avatar";
import { drawingPaint } from "./canvas/drawingPaint";
import { MinusIcon, PlusIcon } from "./Icons";
import { GLOBE, PITCH_LIMIT, dotOpacity, dotRadius, projectGlobe, type Camera } from "../geometry/globe";
import { useReducedMotion } from "./motion";

const { points: positions, pointFor } = globePlacement();
const size = 2 * (GLOBE.radius + 12);
const rest: Camera = { yaw: 0, pitch: GLOBE.tilt, zoom: 1 };
const pitch = (value: number) => Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, value));

type GlobeProps = {
  scope: string;
  previewingGroup: boolean;
  members: Employee[];
  selected: Employee | null;
  onSelect: (employee: Employee) => void;
  disconnected: boolean;
};

export function SimulationGlobe({ scope, previewingGroup, members, selected, onSelect, disconnected }: GlobeProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const palette = useRef<ReturnType<typeof drawingPaint> | null>(null);
  const [savedCamera, setCamera] = useState(rest);
  // Hovering or tabbing through teams shows each full group. Keep the
  // visitor's zoom until they actually open a different group.
  const camera = useMemo(
    () => previewingGroup && savedCamera.zoom !== 1 ? { ...savedCamera, zoom: 1 } : savedCamera,
    [previewingGroup, savedCamera],
  );
  const [hovered, setHovered] = useState<string | null>(null);
  const drag = useRef<{ id: number; x: number; y: number; camera: Camera; moved: boolean } | null>(null);
  const reduced = useReducedMotion();
  const ids = useMemo(() => new Set(members.map((person) => person.employeeId)), [members]);
  const dots = useMemo(() => projectGlobe(positions, camera), [camera]);
  const hover = hovered && ids.has(hovered) ? company.employeeById.get(hovered) : null;
  const focus = selected && dots.find((dot) => dot.point.employeeId === selected.employeeId);
  const showPortrait = focus && focus.depth > 0.2 && Math.hypot(focus.x - GLOBE.cx, focus.y - GLOBE.cy) < size * 0.46;
  const turn = useRef(0);

  // A new group may be outside the zoomed viewport. Fit it before
  // committing the drawing and keep the camera's current orientation.
  const [shownScope, setShownScope] = useState(scope);
  if (scope !== shownScope) {
    setShownScope(scope);
    if (savedCamera.zoom !== 1) setCamera({ ...savedCamera, zoom: 1 });
  }

  // Take one reading per turn. Each frame updates the camera and must
  // leave the original starting position intact.
  const turnOrigin = useEffectEvent(() => camera);

  // Bring a person chosen from either the list or the drawing to the front.
  useLayoutEffect(() => {
    if (!selected) return;
    const point = pointFor(selected.employeeId)!;
    const from = turnOrigin();
    const delta = Math.atan2(-point.x, point.z) - from.yaw;
    const yaw = Math.atan2(Math.sin(delta), Math.cos(delta));
    const to = Math.asin(point.y);
    const start = performance.now();
    function face(now: number) {
      const t = reduced ? 1 : Math.min(1, Math.max(0, now - start) / 320);
      const move = t * t * (3 - 2 * t);
      setCamera({ yaw: from.yaw + yaw * move, pitch: from.pitch + (to - from.pitch) * move, zoom: from.zoom });
      if (t < 1) turn.current = requestAnimationFrame(face);
    }
    face(start);
    return () => cancelAnimationFrame(turn.current);
  }, [selected, reduced]);

  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    const { inactiveColor, inkColor } = (palette.current ??= drawingPaint(ctx.canvas));
    const scale = ctx.canvas.width / size;
    ctx.setTransform(scale, 0, 0, scale, scale * (size / 2 - GLOBE.cx), scale * (size / 2 - GLOBE.cy));
    ctx.clearRect(GLOBE.cx - size / 2, GLOBE.cy - size / 2, size, size);
    const radiusScale = 1.55 * Math.sqrt(camera.zoom);
    for (const { x, y, depth, point } of dots) {
      const active = ids.has(point.employeeId);
      const color = globeGroups[point.group]!.color;
      const sparse = active && ids.size <= 12;
      ctx.globalAlpha = sparse ? 1 : dotOpacity(depth) * (active ? 1 : 0.19);
      ctx.fillStyle = sparse ? color.strong : active ? color.light : inactiveColor;
      const radius = dotRadius(depth) * radiusScale;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, 2 * Math.PI);
      ctx.fill();
      if (active && disconnected) {
        ctx.strokeStyle = color.strong;
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        ctx.arc(x, y, radius + (ids.size > 500 ? 1.8 : 2.8), 0, 2 * Math.PI);
        ctx.stroke();
      }
      if (sparse) {
        ctx.beginPath();
        ctx.arc(x, y, 11 * Math.sqrt(camera.zoom), 0, 2 * Math.PI);
        ctx.strokeStyle = color.strong;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    // Draw the selection last so it can still be found at the rim of the globe.
    ctx.globalAlpha = 1;
    for (const dot of dots) {
      if (dot.point.employeeId !== selected?.employeeId && dot.point.employeeId !== hover?.employeeId) continue;
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = inkColor;
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, 11 * Math.sqrt(camera.zoom), 0, 2 * Math.PI);
      ctx.stroke();
    }
  }, [dots, ids, selected, hover, disconnected, camera.zoom]);

  function nearest(x: number, y: number, limit: number) {
    let match: Employee | undefined;
    for (const dot of dots) {
      if (!ids.has(dot.point.employeeId)) continue;
      const distance = Math.hypot(x - dot.x, y - dot.y);
      if (distance <= limit) {
        limit = distance;
        match = company.employeeById.get(dot.point.employeeId);
      }
    }
    return match;
  }

  function atPointer(event: PointerEvent<HTMLCanvasElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const units = size / box.width;
    return nearest(
      GLOBE.cx + (event.clientX - box.left - box.width / 2) * units,
      GLOBE.cy + (event.clientY - box.top - box.height / 2) * units,
      units * (event.pointerType === "touch" ? 24 : 15),
    );
  }

  function zoom(step: number) {
    cancelAnimationFrame(turn.current);
    setHovered(null);
    setCamera((c) => ({ ...c, zoom: Math.min(3, Math.max(1, c.zoom + step)) }));
  }

  return (
    <div className="simulation-globe">
      <canvas
        ref={canvas}
        width={size * 2}
        height={size * 2}
        tabIndex={0}
        aria-label="Employee globe"
        aria-describedby="globe-directions"
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          cancelAnimationFrame(turn.current);
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, camera, moved: false };
          setHovered(null);
        }}
        onPointerMove={(event) => {
          const start = drag.current;
          if (!start) {
            if (event.pointerType === "mouse") setHovered(atPointer(event)?.employeeId ?? null);
            return;
          }
          if (start.id !== event.pointerId) return;
          const x = event.clientX - start.x;
          const y = event.clientY - start.y;
          if (!start.moved && Math.hypot(x, y) < 5) return;
          start.moved = true;
          const speed = 3 / (event.currentTarget.clientWidth * start.camera.zoom);
          setCamera({
            yaw: start.camera.yaw + x * speed,
            pitch: pitch(start.camera.pitch + y * speed),
            zoom: start.camera.zoom,
          });
        }}
        onPointerUp={(event) => {
          if (drag.current?.id !== event.pointerId) return;
          if (!drag.current.moved) {
            const person = atPointer(event);
            if (person) onSelect(person);
          }
          drag.current = null;
        }}
        onLostPointerCapture={(event) => {
          if (drag.current?.id === event.pointerId) drag.current = null;
        }}
        onPointerLeave={() => setHovered(null)}
        onKeyDown={(event) => {
          const step = 0.24 / camera.zoom;
          const x = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
          const y = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
          if (x || y) {
            cancelAnimationFrame(turn.current);
            setCamera({ ...camera, yaw: camera.yaw + x * step, pitch: pitch(camera.pitch + y * step) });
          } else if (event.key === "+" || event.key === "=") zoom(1);
          else if (event.key === "-") zoom(-1);
          else if (event.key === "Enter" || event.key === " ") {
            const person = nearest(GLOBE.cx, GLOBE.cy, size / 2);
            if (person) onSelect(person);
          } else return;
          setHovered(null);
          event.preventDefault();
        }}
      />
      {showPortrait && selected && (
        <span
          className="simulation-pin"
          aria-hidden="true"
          style={{
            left: 50 + (100 * (focus.x - GLOBE.cx)) / size + "%",
            top: 50 + (100 * (focus.y - GLOBE.cy)) / size + "%",
          }}
        >
          <Avatar employee={selected} />
        </span>
      )}
      {hover && (
        <span className="globe-name" aria-hidden="true">
          {hover.displayName}
        </span>
      )}
      <span id="globe-directions" className="visually-hidden">
        Arrow keys turn the globe. Enter selects a highlighted person near the center. You can also choose a name from
        the people list.
      </span>
      <div className="simulation-zoom">
        <button type="button" aria-label="Zoom out" disabled={camera.zoom === 1} onClick={() => zoom(-1)}>
          <MinusIcon />
        </button>
        <button type="button" aria-label="Zoom in" disabled={camera.zoom === 3} onClick={() => zoom(1)}>
          <PlusIcon />
        </button>
      </div>
    </div>
  );
}

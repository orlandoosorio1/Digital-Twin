export interface Spot {
  x: number;
  y: number;
}

/** Undo any CSS transform. The globe then applies its own lens coordinates. */
export function canvasPoint(surface: HTMLCanvasElement, event: Pick<PointerEvent, "clientX" | "clientY">) {
  const rect = surface.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  return {
    x: ((event.clientX - rect.left) / rect.width) * surface.clientWidth,
    y: ((event.clientY - rect.top) / rect.height) * surface.clientHeight,
  };
}

export function wheelPixels(event: Pick<WheelEvent, "deltaMode" | "deltaY">) {
  return event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1);
}

export function pinchPair(contacts: ReadonlyMap<number, Spot>) {
  const [a, b] = contacts.values();
  if (!a || !b) throw new Error("A pinch requires two contacts.");
  return {
    middle: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    distance: Math.hypot(a.x - b.x, a.y - b.y),
  };
}

type Input = {
  wheel(event: WheelEvent): void;
  down(event: PointerEvent): void;
  move(event: PointerEvent): void;
  release(event: PointerEvent): void;
  leave(event: PointerEvent): void;
  key(event: KeyboardEvent): void;
};

/** Listen to the whole figure for pointing, and to the focused canvas for keys. */
export function listenToDrawing(art: HTMLElement, surface: HTMLCanvasElement, input: Input) {
  const events = new AbortController();
  const { signal } = events;
  art.addEventListener("wheel", input.wheel, { passive: false, signal });
  art.addEventListener("pointerdown", input.down, { signal });
  art.addEventListener("pointermove", input.move, { signal });
  art.addEventListener("pointerup", input.release, { signal });
  art.addEventListener("pointercancel", input.release, { signal });
  art.addEventListener("lostpointercapture", input.release, { signal });
  art.addEventListener("pointerleave", input.leave, { signal });
  surface.addEventListener("keydown", input.key, { signal });
  return () => events.abort();
}

/** A pinch may turn into a drag. Never let a cancelled gesture become a tap,
 * or treat the implicit capture loss after pointerup as a second release. */
export function releaseContact<T>(contacts: Map<number, T>, event: Pick<PointerEvent, "pointerId" | "type">) {
  if (!contacts.delete(event.pointerId)) return null;
  if (event.type !== "pointerup") contacts.clear();
  return {
    remaining: contacts.size,
    resume: contacts.size === 1 ? contacts.values().next().value : undefined,
  };
}

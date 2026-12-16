import { useLayoutEffect, type RefObject } from "react";

/** Keep the live drawing in place while its controls take over the viewport. */
export function useExpandedGlobe(
  expanded: boolean,
  art: RefObject<HTMLDivElement | null>,
  canvas: RefObject<HTMLCanvasElement | null>,
  controls: RefObject<{ close: () => void }>,
) {
  useLayoutEffect(() => {
    const frame = art.current;
    const surface = canvas.current;
    if (!expanded || !frame || !surface) return;
    // Restore only siblings we made inert, including when navigation unmounts the drawing.
    const hidden: HTMLElement[] = [];
    for (let node: HTMLElement | null = frame; node && node.id !== "root"; node = node.parentElement) {
      for (const sibling of node.parentElement?.children ?? []) {
        if (sibling !== node && sibling instanceof HTMLElement && !sibling.inert) {
          sibling.inert = true;
          hidden.push(sibling);
        }
      }
    }
    surface.focus({ preventScroll: true });
    const contain = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        controls.current.close();
      } else if (event.key === "Tab") {
        const stops = frame.querySelectorAll<HTMLElement>("canvas, button, a[href]");
        const first = stops[0];
        const last = stops[stops.length - 1];
        if (event.target === (event.shiftKey ? first : last)) {
          event.preventDefault();
          (event.shiftKey ? last : first)?.focus({ preventScroll: true });
        }
      }
    };
    frame.addEventListener("keydown", contain, true);
    return () => {
      frame.removeEventListener("keydown", contain, true);
      for (const element of hidden) element.inert = false;
      if (frame.contains(document.activeElement) || document.activeElement === document.body) {
        surface.focus({ preventScroll: true });
      }
    };
  }, [expanded, art, canvas, controls]);
}

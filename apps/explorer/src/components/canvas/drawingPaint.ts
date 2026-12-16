/** The SVG is available before any browser style can be read. */
export const ORBIT_RING = "rgba(27,28,30,.3)";

/** Take one palette reading per mounted drawing, outside frame callbacks. */
export function drawingPaint(art: Element) {
  const style = getComputedStyle(art);
  const token = (key: string, fallback: string) => style.getPropertyValue(key).trim() || fallback;
  return {
    inkColor: token("--ink", "#1b1c1e"),
    accentColor: token("--accent", "#1b1c1e"),
    fieldColor: token("--field", "#f1efea"),
    ringColor: token("--signal", "#1b1c1e"),
    orbitRing: token("--orbit-ring", ORBIT_RING),
    inactiveColor: token("--inactive-dot", "#85827c"),
    fontFamily: token("--font", "Arial, sans-serif"),
  };
}

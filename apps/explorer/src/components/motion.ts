import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";

const REDUCE = "(prefers-reduced-motion: reduce)";

/** Assume reduced motion until the browser has supplied a preference. */
export function useReducedMotion() {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const media = window.matchMedia(REDUCE);
    const sync = () => setReduced(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  return reduced;
}

/**
 * Keeps one hairline, `mark`, under whichever item in `box` matches `selector`, and slides and stretches it to the
 * next item whenever `current` changes (styles.css times it). It is placed at once when it first appears and when the
 * layout changes, so only a change of item moves it. Once placed, `box` carries data-marked and its items stop drawing
 * their own underline, which the server's HTML shows until then. `ready` is false while `box` is not rendered.
 */
export function useSlidingMark(
  box: RefObject<HTMLElement | null>,
  mark: RefObject<HTMLElement | null>,
  selector: string,
  current: unknown,
  ready = true,
) {
  const place = useRef<(slide: boolean) => void>(() => {});
  useLayoutEffect(() => {
    const container = box.current;
    const line = mark.current;
    if (!ready || !container || !line) return;
    let last = "";
    place.current = (slide) => {
      const item = container.querySelector<HTMLElement>(selector);
      const rect = item?.getBoundingClientRect();
      // No current item, or one hidden by the layout: the mark steps aside and appears in place next time.
      if (!item || !rect?.width) {
        line.style.opacity = "0";
        last = "";
        return;
      }
      const outer = container.getBoundingClientRect();
      // The mark sits where the item's own underline would: at the foot of its text, above any padding below it.
      const lift = parseFloat(getComputedStyle(item).paddingBottom) || 0;
      const x = rect.left - outer.left - container.clientLeft;
      const y = rect.bottom - outer.top - container.clientTop - lift - 1;
      const transform = `translate(${x}px, ${y}px) scaleX(${rect.width})`;
      if (transform === last) return;
      const appearing = !last;
      if (appearing || !slide) line.style.transition = "none";
      line.style.transform = transform;
      line.style.opacity = "1";
      if (appearing || !slide) {
        // Commit the jump before the transition returns, so it does not animate.
        void line.offsetWidth;
        line.style.transition = "";
      }
      last = transform;
    };
    container.dataset.marked = "";
    place.current(false);
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => place.current(false));
    resize?.observe(container);
    let alive = true;
    // Text widths change once the page's fonts arrive.
    document.fonts?.ready.then(() => alive && place.current(false));
    return () => {
      alive = false;
      resize?.disconnect();
      place.current = () => {};
      delete container.dataset.marked;
    };
  }, [box, mark, selector, ready]);
  useLayoutEffect(() => place.current(true), [current, ready]);
}

/** At most this many new rows settle in, a screen's worth; any further new rows, out of sight below, simply appear. */
const SETTLING_ROWS = 20;

/** The attributes that make a row settle in (directories.css), merged with any style of its own. */
export type Settle = (id: string, style?: CSSProperties) => { "data-settle"?: ""; style?: CSSProperties };

/** Give the first new rows a short stagger. The initial server and client lists
 * both start with no previous rows. Only a committed render advances the list. */
function rowChanges(ids: readonly string[], previous: readonly string[]) {
  const shown = new Set(previous);
  const order = new Map<string, number>();
  for (const id of ids) {
    if (order.size === SETTLING_ROWS) break;
    if (!shown.has(id)) order.set(id, order.size);
  }
  return { ids, order };
}

export function useSettling(ids: readonly string[]): Settle {
  const [rows, setRows] = useState(() => rowChanges(ids, []));
  if (rows.ids.length !== ids.length || ids.some((id, index) => id !== rows.ids[index])) {
    setRows(rowChanges(ids, rows.ids));
  }
  return (id, style) => {
    const place = rows.order.get(id);
    if (place === undefined) return style ? { style } : {};
    return { "data-settle": "", style: { ...style, "--settle": place } as CSSProperties };
  };
}

/** Sent on the document as the masthead starts to slide away or back, so sticky table labels can follow it. */
export const MASTHEAD_MOVE = "masthead-move";

/** Read the scroll position once per frame. CSS keeps focused controls in view. */
export function useMasthead(reduced: boolean) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined") return;
    let previous = window.scrollY;
    let frame = 0;
    function update() {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      setHidden(y > 120 && !reduced && y > previous);
      previous = y;
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      window.removeEventListener("scroll", schedule);
      cancelAnimationFrame(frame);
    };
  }, [reduced]);
  return hidden;
}

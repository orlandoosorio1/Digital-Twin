import { useEffect, useLayoutEffect, useState } from "react";

const REDUCE = "(prefers-reduced-motion: reduce)";

/** The server has no preference to read, so it renders as reduced: content visible, nothing hidden. */
function prefersReducedMotion() {
  return typeof window === "undefined" || !window.matchMedia || window.matchMedia(REDUCE).matches;
}

export function useReducedMotion() {
  // Read the preference during the first client render, so motion is set up before the first paint rather than
  // one render later, after the page has already been shown.
  const [reduced, setReduced] = useState(prefersReducedMotion);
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

/** Sent on the document as the masthead starts to slide away or back, so sticky table labels can follow it. */
export const MASTHEAD_MOVE = "masthead-move";

/** Read the scroll position once per frame. CSS keeps focused controls in view. */
export function useMasthead(reduced: boolean) {
  const [state, setState] = useState({ compact: false, hidden: false, ruled: false });
  useEffect(() => {
    if (typeof window === "undefined") return;
    let previous = window.scrollY;
    let frame = 0;
    function update() {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      const compact = y > 120;
      const hidden = compact && !reduced && y > previous;
      const ruled = y > 1;
      setState((old) =>
        old.compact === compact && old.hidden === hidden && old.ruled === ruled ? old : { compact, hidden, ruled },
      );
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
  return state;
}

/** True until the first reveal pass after the page loads. */
let arriving = true;

/**
 * Fades marked sections up as they scroll into view. It runs as a layout effect, so sections are hidden before the
 * browser paints them rather than shown, hidden and faded back in. On arrival, what is already on screen was painted
 * from the HTML (or is about to be), so it stays put; only what lies below waits to be revealed. After a page change,
 * the new page's sections all reveal, those in view at once.
 */
export function useReveal(route: string, reduced: boolean) {
  useLayoutEffect(() => {
    if (reduced || typeof IntersectionObserver === "undefined") return;
    const nodes = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]:not([data-revealed])"));
    if (arriving) {
      // Read every position before writing any attribute, so layout is computed once.
      const inView = nodes.filter((node) => {
        const box = node.getBoundingClientRect();
        return box.top < window.innerHeight && box.bottom > 0;
      });
      // Marked as arrived rather than revealed, so effects that play as a section scrolls into view skip these.
      inView.forEach((node) => node.setAttribute("data-revealed", "arrived"));
      arriving = false;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          // A very long table can never reach a 15% intersection ratio.
          const tall = entry.boundingClientRect.height > (entry.rootBounds?.height ?? window.innerHeight);
          if (entry.isIntersecting && (tall || entry.intersectionRatio >= 0.15)) {
            entry.target.setAttribute("data-revealed", "");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: [0, 0.15] },
    );
    nodes.forEach((node) => {
      if (!node.hasAttribute("data-revealed")) observer.observe(node);
    });
    document.documentElement.classList.add("motion");
    return () => {
      observer.disconnect();
      document.documentElement.classList.remove("motion");
    };
  }, [route, reduced]);
}

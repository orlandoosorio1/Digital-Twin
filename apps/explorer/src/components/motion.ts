import { useEffect, useState } from "react";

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

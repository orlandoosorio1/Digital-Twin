import { useEffect, useState } from "react";

const REDUCE = "(prefers-reduced-motion: reduce)";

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

export function useReveal(route: string, reduced: boolean) {
  useEffect(() => {
    if (reduced || typeof document === "undefined" || typeof IntersectionObserver === "undefined") return;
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
    const nodes = document.querySelectorAll<HTMLElement>("[data-reveal]");
    nodes.forEach((node) => observer.observe(node));
    document.documentElement.classList.add("motion");
    return () => {
      observer.disconnect();
      document.documentElement.classList.remove("motion");
    };
  }, [route, reduced]);
}

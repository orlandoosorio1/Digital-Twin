import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { useSlidingMark } from "./motion";

/** Pages with fewer sections than this are short enough to scan without a contents list. */
export const MIN_SECTIONS = 3;

/** How far below the top of the window a section heading must pass before that section counts as the one being read. */
const READING_LINE = 120;

/**
 * The section titles of the page being rendered on the server, which has no page to read them from. The pre-renderer
 * (src/prerender.tsx) reads them from a first render and supplies them here for the second, so the list is part of
 * the HTML and the content does not shift sideways when the browser adds it.
 */
export const ServerSections = createContext<string[] | null>(null);

/** Capture the server labels before hydration. Read live heading elements only in effects. */
let initialIndex: { path: string; labels: string[] } | null = null;
export function adoptPrerenderedSections(path: string) {
  // Some views have many h2s but no index. They must never seed a later page's first render.
  initialIndex = document.querySelector("main nav.contents")
    ? { path, labels: readHeadings().map((heading) => heading.textContent ?? "") }
    : null;
}

function readHeadings() {
  return Array.from(document.querySelectorAll<HTMLHeadingElement>("main h2"));
}

/**
 * A contents list for the page being read, built from its section headings (h2), with the current section marked.
 * It reads the rendered page rather than asking every page to declare its sections, so new pages get it for free.
 * Wide screens show it as a horizontal index; narrower ones fold it behind a toggle.
 */
export function OnThisPage() {
  const serverSections = useContext(ServerSections);
  const { pathname, search } = useLocation();
  // When adopting pre-rendered HTML, the headings are already on the page, so the first render matches the HTML.
  const [headings, setHeadings] = useState<HTMLHeadingElement[]>([]);
  const [labels, setLabels] = useState(() => {
    const path = pathname.replace(/(.)\/+$/, "$1");
    return serverSections ?? (initialIndex?.path === path ? initialIndex.labels : []);
  });
  const [expanded, setExpanded] = useState(false);
  const [current, setCurrent] = useState(0);
  const list = useRef<HTMLElement>(null);
  const mark = useRef<HTMLSpanElement>(null);
  const listed = labels.length >= MIN_SECTIONS;
  // The section being read is marked by one hairline that slides from link to link as the reader scrolls.
  useSlidingMark(list, mark, "button[aria-current]", `${pathname}|${labels.join("|")}|${current}`, listed);

  useLayoutEffect(() => {
    initialIndex = null;
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const nodes = readHeadings();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Sync with the rendered headings, including their actual focus targets.
    setHeadings(nodes);
    setLabels(nodes.map((heading) => heading.textContent ?? ""));
    setCurrent(0);
    setExpanded(false);
  }, [pathname, search]);

  useEffect(() => {
    if (headings.length < MIN_SECTIONS || typeof window === "undefined") return;
    // Heading positions are measured when the layout changes, not on every scroll, so scrolling reads no layout.
    let positions: { top: number; index: number }[] = [];
    let bottom = 0;
    let frame = 0;
    function update() {
      frame = 0;
      const y = window.scrollY;
      // Once scrolled to the very end, the last section is the one being read, even if its heading sits low.
      const reading =
        y > 0 && y >= bottom - 2 ? positions.at(-1) : positions.findLast((item) => item.top <= y + READING_LINE);
      setCurrent(reading?.index ?? 0);
    }
    function measure() {
      positions = headings
        .map((heading, index) => ({ top: heading.getBoundingClientRect().top + window.scrollY, index }))
        .sort((a, b) => a.top - b.top);
      bottom = document.documentElement.scrollHeight - window.innerHeight;
      update();
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    resize?.observe(document.body);
    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      resize?.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", measure);
    };
  }, [headings]);

  if (!listed) return null;

  function jump(heading: HTMLHeadingElement | undefined) {
    if (!heading) return;
    // Move keyboard focus with the view, so Tab continues from the chosen section.
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({
      behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  return (
    <nav className="contents" aria-label="On this page" ref={list}>
      <strong>On this page</strong>
      <button
        type="button"
        className="contents-toggle"
        aria-expanded={expanded}
        aria-controls="contents-links"
        onClick={() => setExpanded(!expanded)}
      >
        On this page <span aria-hidden="true">{expanded ? "−" : "+"}</span>
      </button>
      <ul className="contents-links" id="contents-links" data-expanded={expanded}>
        {labels.map((label, index) => (
          <li key={index}>
            <button
              type="button"
              aria-current={current === index ? "location" : undefined}
              onClick={() => jump(headings[index])}
            >
              {label}
            </button>
          </li>
        ))}
      </ul>
      <span className="slide-mark" ref={mark} aria-hidden="true" />
    </nav>
  );
}

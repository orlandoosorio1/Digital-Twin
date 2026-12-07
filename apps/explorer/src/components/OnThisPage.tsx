import { useEffect, useState } from "react";
import { useLocation } from "react-router";

export function OnThisPage() {
  const { pathname, search } = useLocation();
  const [headings, setHeadings] = useState<HTMLHeadingElement[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const found = Array.from(document.querySelectorAll<HTMLHeadingElement>("main h2"));
    setHeadings(found.length >= 3 ? found : []);
    setCurrent(0);
    setExpanded(false);
  }, [pathname, search]);

  useEffect(() => {
    if (!headings.length || typeof window === "undefined") return;
    let positions: { top: number; index: number }[] = [];
    let bottom = 0;
    let frame = 0;
    function update() {
      frame = 0;
      const y = window.scrollY;
      const reading = y > 0 && y >= bottom - 2 ? positions.at(-1) : positions.findLast((item) => item.top <= y + 120);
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

  if (!headings.length) return null;
  return (
    <nav className="contents" aria-label="On this page">
      <strong>On this page</strong>
      <button
        className="contents-toggle"
        aria-expanded={expanded}
        aria-controls="contents-links"
        onClick={() => setExpanded(!expanded)}
      >
        On this page <span aria-hidden="true">{expanded ? "−" : "+"}</span>
      </button>
      <div className="contents-links" id="contents-links" data-expanded={expanded}>
        {headings.map((heading, index) => (
          <button
            key={index}
            type="button"
            aria-current={current === index ? "location" : undefined}
            onClick={() => {
              heading.tabIndex = -1;
              heading.focus({ preventScroll: true });
              heading.scrollIntoView({
                behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
              });
            }}
          >
            {heading.textContent}
          </button>
        ))}
      </div>
    </nav>
  );
}

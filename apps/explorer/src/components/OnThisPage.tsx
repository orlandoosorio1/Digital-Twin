import { useEffect, useState } from "react";
import { useLocation } from "react-router";

export function OnThisPage() {
  const { pathname, search } = useLocation();
  const [headings, setHeadings] = useState<HTMLHeadingElement[]>([]);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const found = Array.from(document.querySelectorAll<HTMLHeadingElement>("main h2"));
    setHeadings(found.length >= 3 ? found : []);
    setCurrent(0);
  }, [pathname, search]);

  useEffect(() => {
    if (!headings.length || typeof window === "undefined") return;
    let positions: number[] = [];
    let bottom = 0;
    let frame = 0;
    function update() {
      frame = 0;
      const y = window.scrollY;
      const index = positions.findLastIndex(top => top <= y + 120);
      setCurrent(y > 0 && y >= bottom - 2 ? headings.length - 1 : Math.max(0, index));
    }
    function measure() {
      positions = headings.map(heading => heading.getBoundingClientRect().top + window.scrollY);
      bottom = document.documentElement.scrollHeight - window.innerHeight;
      update();
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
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
  return <nav className="contents" aria-label="On this page">
    <strong>On this page</strong>
    {headings.map((heading, index) => <button key={index} type="button"
      aria-current={current === index ? "location" : undefined}
      onClick={() => {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
        heading.scrollIntoView({ behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
      }}>{heading.textContent}</button>)}
  </nav>;
}

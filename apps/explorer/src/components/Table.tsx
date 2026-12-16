import { useEffect, useRef, useState, type ReactNode } from "react";
import { MASTHEAD_MOVE } from "./motion";

interface TableProps {
  children: ReactNode;
  /** Reflowing tables share these headings with their visible narrow-screen captions. */
  columns?: readonly string[];
  /** Zero-based numeric columns with right-aligned headings. */
  alignRight?: readonly number[];
}

/** Let a fitting table use the page scrollport for its sticky headings. Wide tables scroll locally. */
export function Table({ children, columns, alignRight }: TableProps) {
  const box = useRef<HTMLDivElement>(null);
  const [wide, setWide] = useState<boolean>();
  useEffect(() => {
    const container = box.current;
    const table = container?.querySelector("table");
    if (!container || !table || typeof ResizeObserver === "undefined") return;
    const measure = () => setWide(table.offsetWidth > container.clientWidth);
    const resize = new ResizeObserver(measure);
    resize.observe(container);
    resize.observe(table);
    measure();
    return () => resize.disconnect();
  }, []);

  // Sticky column labels sit below the masthead, so when it slides away or back their offset (directories.css)
  // changes at once, while the masthead takes 300 ms. Animating `top` to follow would lay the whole table out every
  // frame, so instead the labels jump and are then eased back from where they were with a transform, in step with
  // the masthead. A label that is not stuck does not move when the offset changes, so it is left alone.
  useEffect(() => {
    const container = box.current;
    const table = container?.querySelector("table");
    const cells = Array.from(table?.querySelectorAll<HTMLTableCellElement>("thead th") ?? []);
    if (!container || !table || !cells[0] || typeof document === "undefined") return;
    const first = cells[0];
    const offset = () => parseFloat(getComputedStyle(first).top);
    let previous = offset();
    // Sent by the masthead (Layout.tsx) as it starts to move, before the browser paints.
    const follow = () => {
      const current = offset();
      const before = previous;
      previous = current;
      if (container.dataset.fits !== "true" || Number.isNaN(before) || Number.isNaN(current)) return;
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
      // Where the labels would sit unstuck; stuck, they sit at the offset instead.
      const natural = table.getBoundingClientRect().top;
      const shift = Math.max(natural, before) - Math.max(natural, current);
      if (!shift) return;
      for (const cell of cells) {
        cell.animate([{ transform: `translateY(${shift}px)` }, { transform: "none" }], {
          duration: 300,
          easing: "ease",
        });
      }
    };
    document.addEventListener(MASTHEAD_MOVE, follow);
    return () => document.removeEventListener(MASTHEAD_MOVE, follow);
  }, []);

  return (
    <div
      className="table-scroll"
      ref={box}
      data-fits={wide === false}
      tabIndex={wide === false ? undefined : 0}
      role={wide ? "group" : undefined}
      aria-label={wide ? "Scrollable table" : undefined}
    >
      <table data-columns={columns?.length}>
        {columns && (
          <thead>
            <tr>
              {columns.map((label, index) => (
                <th key={label} scope="col" align={alignRight?.includes(index) ? "right" : undefined}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
        )}
        {children}
      </table>
    </div>
  );
}

const LONG_TEXT = 18;

/** Keep a title on long cell values for readers using compact displays. */
export function CellText({ value }: { value: string }) {
  const long = value.length > LONG_TEXT;
  return (
    <span className={long ? "cell-text long-text" : "cell-text"} title={long ? value : undefined}>
      {value}
    </span>
  );
}

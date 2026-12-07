import { useEffect, useRef, useState, type ReactNode } from "react";

/** Let a fitting table use the page scrollport for its sticky headings. Wide tables scroll locally. */
export function Table({ children }: { children: ReactNode }) {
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
  return (
    <div
      className="table-scroll"
      ref={box}
      data-fits={wide === false}
      tabIndex={wide === false ? undefined : 0}
      role={wide ? "group" : undefined}
      aria-label={wide ? "Scrollable table" : undefined}
    >
      <table>{children}</table>
    </div>
  );
}

export function CellText({ value }: { value: string }) {
  return (
    <span className={value.length > 18 ? "cell-text long-text" : "cell-text"} title={value}>
      {value}
    </span>
  );
}

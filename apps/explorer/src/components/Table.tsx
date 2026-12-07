import type { ReactNode } from "react";

/** The scroll container bounds wide records while the table keeps its native semantics. */
export function Table({ children }: { children: ReactNode }) {
  return <div className="table-scroll"><table>{children}</table></div>;
}

export function CellText({ value }: { value: string }) {
  return <span className="cell-text" title={value}>{value}</span>;
}

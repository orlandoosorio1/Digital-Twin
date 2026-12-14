import type { CSSProperties } from "react";

/**
 * Each department's colour: a soft tint for backgrounds, such as behind an avatar, and a strong tone for small
 * marks beside the department's name.
 *
 * The six client practices use the Register palette. Internal departments take quieter shades.
 * A colour is an accent shown beside the department’s name,
 * never the only way to tell departments apart; charts over all departments label them instead.
 */
export interface DepartmentColor {
  tint: string;
  strong: string;
  /** Marks on a deep field. */
  light: string;
}

export const DEPARTMENT_COLORS: Record<string, DepartmentColor> = {
  TECH: { tint: "#c4e6ff", strong: "#0c2e6d", light: "#61ade6" },
  FINADV: { tint: "#ffe7ad", strong: "#996b00", light: "#ffb936" },
  OPS: { tint: "#beeedf", strong: "#006164", light: "#4afa98" },
  LEGAL: { tint: "#e6e7ef", strong: "#88808f", light: "#f1efff" },
  CHANGE: { tint: "#ead6ff", strong: "#7a2cba", light: "#eebcff" },
  DATA: { tint: "#ced8ff", strong: "#3586df", light: "#9281ff" },
  IT: { tint: "#dadaff", strong: "#4a5661", light: "#99aabd" },
  RISK: { tint: "#d8e3eb", strong: "#6a6366", light: "#abb1b6" },
  SALES: { tint: "#d1edf2", strong: "#76736c", light: "#cec8bd" },
  RESOURCE: { tint: "#dde7d7", strong: "#707976", light: "#b2bdb6" },
  HR: { tint: "#eee0fc", strong: "#647074", light: "#b8c0cf" },
  FIN: { tint: "#e8e8df", strong: "#737268", light: "#cfccbf" },
  EXEC: { tint: "#d9dee6", strong: "#545454", light: "#d2d7e0" },
};

const NEUTRAL: DepartmentColor = { tint: "#e6e9ed", strong: "#5d636b", light: "#bfc6d2" };

export function departmentColor(departmentId: string): DepartmentColor {
  return DEPARTMENT_COLORS[departmentId] ?? NEUTRAL;
}
/** A record keeps the same identity across all three colourways. */
export function departmentStyle(id: string) {
  const { strong, light, tint } = departmentColor(id);
  return { "--department": strong, "--mark": light, "--tint": tint } as CSSProperties;
}

import type { CSSProperties } from "react";

/**
 * Each department's colour: a soft tint for backgrounds, such as behind an avatar, and a strong tone for small
 * marks beside the department's name.
 *
 * The six client practices take muted, earthen hues that sit on paper and stone. Internal departments take warm
 * greys, so the practices that do client work read first.
 * A colour is an accent shown beside the department’s name,
 * never the only way to tell departments apart; charts over all departments label them instead.
 */
export interface DepartmentColor {
  tint: string;
  strong: string;
  /** Marks in drawings, on the stone plate. */
  light: string;
}

export const DEPARTMENT_COLORS: Record<string, DepartmentColor> = {
  TECH: { tint: "#e1e6ec", strong: "#33506f", light: "#56728f" },
  FINADV: { tint: "#efe7d7", strong: "#80621f", light: "#a58447" },
  OPS: { tint: "#e0e9e4", strong: "#3c6556", light: "#67907e" },
  LEGAL: { tint: "#ebe5df", strong: "#6b5747", light: "#9b8570" },
  CHANGE: { tint: "#ebe3ea", strong: "#674a68", light: "#93738f" },
  DATA: { tint: "#e1e9ee", strong: "#46697d", light: "#668ea4" },
  IT: { tint: "#e7e8e8", strong: "#5c6063", light: "#848a8e" },
  RISK: { tint: "#e9e7e3", strong: "#635f59", light: "#90887d" },
  SALES: { tint: "#ebe8e2", strong: "#69645a", light: "#928776" },
  RESOURCE: { tint: "#e6e9e5", strong: "#5b615c", light: "#808b82" },
  HR: { tint: "#e9e6e9", strong: "#645e66", light: "#908590" },
  FIN: { tint: "#eae8e0", strong: "#676355", light: "#92886e" },
  EXEC: { tint: "#e4e3e0", strong: "#2a2b2d", light: "#5a5c5f" },
};

const NEUTRAL: DepartmentColor = { tint: "#e8e7e4", strong: "#66655f", light: "#8b8880" };

export function departmentColor(departmentId: string): DepartmentColor {
  return DEPARTMENT_COLORS[departmentId] ?? NEUTRAL;
}
/** Department colours for a record’s marks and portrait backgrounds. */
export function departmentStyle(id: string) {
  const { strong, light, tint } = departmentColor(id);
  return { "--department": strong, "--mark": light, "--tint": tint } as CSSProperties;
}

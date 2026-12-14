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
}

export const DEPARTMENT_COLORS: Record<string, DepartmentColor> = {
  // Client practices
  TECH: { tint: "#c9e0fe", strong: "#122c63" },
  FINADV: { tint: "#fcd4c4", strong: "#b72c0b" },
  OPS: { tint: "#bde9da", strong: "#006d71" },
  LEGAL: { tint: "#f2daba", strong: "#a78704" },
  CHANGE: { tint: "#fbd1df", strong: "#783093" },
  DATA: { tint: "#cbe7c9", strong: "#568ccd" },
  // Internal departments
  IT: { tint: "#dadaff", strong: "#4a5661" },
  RISK: { tint: "#fed2ce", strong: "#6a6366" },
  SALES: { tint: "#b9e7f3", strong: "#817f77" },
  RESOURCE: { tint: "#dde2bd", strong: "#a4a4a4" },
  HR: { tint: "#f0d3f1", strong: "#647074" },
  FIN: { tint: "#f0d9c7", strong: "#969087" },
  EXEC: { tint: "#d9dee6", strong: "#545454" },
};

const NEUTRAL: DepartmentColor = { tint: "#e6e3dc", strong: "#5d636b" };

export function departmentColor(departmentId: string): DepartmentColor {
  return DEPARTMENT_COLORS[departmentId] ?? NEUTRAL;
}

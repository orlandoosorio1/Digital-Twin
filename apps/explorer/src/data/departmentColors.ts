/**
 * Each department's colour: a soft tint for backgrounds, such as behind an avatar, and a strong tone for small
 * marks beside the department's name.
 *
 * The six client practices, which mix on engagement teams, take the first six slots of a categorical palette
 * validated for colour-blind readers, in data order. The seven internal departments take further hues. Thirteen
 * colours cannot all be told apart, so a department colour is an accent shown beside the department's name,
 * never the only way to tell departments apart; charts over all departments label them instead.
 */
export interface DepartmentColor {
  tint: string;
  strong: string;
}

export const DEPARTMENT_COLORS: Record<string, DepartmentColor> = {
  // Client practices
  TECH: { tint: "#c9e0fe", strong: "#257de0" },
  FINADV: { tint: "#fcd4c4", strong: "#f47230" },
  OPS: { tint: "#bde9da", strong: "#00b894" },
  LEGAL: { tint: "#f2daba", strong: "#f2a600" },
  CHANGE: { tint: "#fbd1df", strong: "#ee7fac" },
  DATA: { tint: "#cbe7c9", strong: "#008a17" },
  // Internal departments
  IT: { tint: "#dadaff", strong: "#6a4ce2" },
  RISK: { tint: "#fed2ce", strong: "#ec4647" },
  SALES: { tint: "#b9e7f3", strong: "#0090a8" },
  RESOURCE: { tint: "#dde2bd", strong: "#798136" },
  HR: { tint: "#f0d3f1", strong: "#9a579e" },
  FIN: { tint: "#f0d9c7", strong: "#906847" },
  EXEC: { tint: "#d9dee6", strong: "#5d646f" },
};

const NEUTRAL: DepartmentColor = { tint: "#e6e3dc", strong: "#5d636b" };

export function departmentColor(departmentId: string): DepartmentColor {
  return DEPARTMENT_COLORS[departmentId] ?? NEUTRAL;
}

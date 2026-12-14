import { departmentStyle } from "../data/departmentColors";
import type { Employee } from "../data/model";

/** First and last initials, as a firm sets them on a business card: "María Elena García" is "MG". */
export function initials(displayName: string) {
  const words = displayName.split(/\s+/).filter((word) => /^\p{L}/u.test(word));
  if (words.length === 0) return "";
  const first = words[0]![0]!;
  return words.length === 1 ? first : first + words[words.length - 1]![0]!;
}

/** Decorative monogram on the department's tint. The employee's name is always shown alongside it. */
export function Avatar({ employee }: { employee: Employee }) {
  return (
    <span className="avatar" style={departmentStyle(employee.departmentId)} aria-hidden="true">
      <span>{initials(employee.displayName)}</span>
    </span>
  );
}

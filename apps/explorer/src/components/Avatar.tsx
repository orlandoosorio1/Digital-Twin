import { avatarBase } from "virtual:avatars";
import { departmentStyle } from "../data/departmentColors";
import type { Employee } from "../data/model";

/** Decorative portrait on the department's tint. The employee's name is always shown alongside it. */
export function Avatar({ employee }: { employee: Employee }) {
  return (
    <span className="avatar" style={departmentStyle(employee.departmentId)} aria-hidden="true">
      <img src={`${avatarBase}${employee.employeeId}.svg`} alt="" width={128} height={128} decoding="async" />
    </span>
  );
}

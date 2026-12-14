import { departmentStyle } from "../data/departmentColors";
import { avatarBase } from "virtual:avatars";
import type { Employee } from "../data/model";

/** Decorative portrait. The employee’s name is always shown alongside it. */
export function Avatar({ employee }: { employee: Employee }) {
  return (
    <span className="avatar" style={departmentStyle(employee.departmentId)}>
      <img src={`${avatarBase}${employee.employeeId}.svg`} alt="" width={128} height={128} decoding="async" />
    </span>
  );
}

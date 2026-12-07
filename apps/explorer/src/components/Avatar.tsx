import type { CSSProperties } from "react";
import { avatarBase } from "virtual:avatars";
import { departmentColor } from "../data/departmentColors";
import type { Employee } from "../data/model";

/**
 * A person's illustrated avatar on their department's colour. The circle is coloured at once; the face, a small SVG
 * file made at build time (plugins/avatars.ts), is drawn over it when it arrives. It is decorative: the person's
 * name is always shown beside it.
 */
export function Avatar({ employee }: { employee: Employee }) {
  const style = { "--avatar-bg": departmentColor(employee.departmentId).tint } as CSSProperties;
  return (
    <span className="avatar" style={style}>
      <img src={`${avatarBase}${employee.employeeId}.svg`} alt="" width={128} height={128} decoding="async" />
    </span>
  );
}

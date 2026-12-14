import { Link } from "react-router";
import { departmentColor } from "../data/departmentColors";
import { company } from "../data/snapshot";
import { CellText } from "./Table";

/** Every named record links to its page, so the site can be walked without typing an ID. */
function RecordLink({ to, name, color, arrow }: { to: string; name: string; color?: string; arrow?: boolean }) {
  return (
    <Link to={to}>
      {color && <i className="department-dot" aria-hidden="true" style={{ backgroundColor: color }} />}
      <CellText value={name} />
      {arrow && (
        <span className="arrow link-arrow" aria-hidden="true">
          →
        </span>
      )}
    </Link>
  );
}

/** `arrow` ends the link with a →, for links set apart at the end of a row. */
export function PersonLink({ id, arrow }: { id: string | null; arrow?: boolean }) {
  if (id === null) return <>—</>;
  return <RecordLink to={`/people/${id}`} name={company.employeeById.get(id)?.displayName ?? id} arrow={arrow} />;
}

export function DepartmentLink({ id, onField }: { id: string; onField?: boolean }) {
  return (
    <RecordLink
      to={`/departments/${id}`}
      name={company.departmentById.get(id)?.name ?? id}
      color={onField ? departmentColor(id).light : departmentColor(id).strong}
    />
  );
}

export function EngagementLink({ id }: { id: string }) {
  return <RecordLink to={`/engagements/${id}`} name={company.engagementById.get(id)?.name ?? id} />;
}

export function WorkstreamLink({ id }: { id: string | null }) {
  if (id === null) return <>—</>;
  return <RecordLink to={`/workstreams/${id}`} name={company.workstreamById.get(id)?.name ?? id} />;
}

export function SystemLink({ id }: { id: string }) {
  return <RecordLink to={`/systems/${id}`} name={company.systemById.get(id)?.name ?? id} />;
}

export function OfficeName({ id }: { id: string }) {
  return <CellText value={company.officeById.get(id)?.name ?? id} />;
}

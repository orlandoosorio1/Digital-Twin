import { Link } from "react-router";
import { departmentColor } from "../data/departmentColors";
import { company } from "../data/snapshot";
import { CellText } from "./Table";

function RecordLink({ to, name, color }: { to: string; name: string; color?: string }) {
  return (
    <Link to={to} title={name}>
      {color && <i className="department-dot" aria-hidden="true" style={{ backgroundColor: color }} />}
      <CellText value={name} />
    </Link>
  );
}

export function PersonLink({ id }: { id: string | null }) {
  if (id === null) return <>—</>;
  return <RecordLink to={`/people/${id}`} name={company.employeeById.get(id)?.displayName ?? id} />;
}

export function DepartmentLink({ id }: { id: string }) {
  return (
    <RecordLink
      to={`/departments/${id}`}
      name={company.departmentById.get(id)?.name ?? id}
      color={departmentColor(id).strong}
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

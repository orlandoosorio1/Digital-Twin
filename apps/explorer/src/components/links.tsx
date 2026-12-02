import { Link } from "react-router";
import { company } from "../data/snapshot";

/** Every named record links to its page, so the site can be walked without typing an ID. */

export function PersonLink({ id }: { id: string | null }) {
  if (id === null) return <>—</>;
  const person = company.employeeById.get(id);
  return <Link to={`/people/${id}`}>{person?.displayName ?? id}</Link>;
}

export function DepartmentLink({ id }: { id: string }) {
  return <Link to={`/departments/${id}`}>{company.departmentById.get(id)?.name ?? id}</Link>;
}

export function EngagementLink({ id }: { id: string }) {
  return <Link to={`/engagements/${id}`}>{company.engagementById.get(id)?.name ?? id}</Link>;
}

export function WorkstreamLink({ id }: { id: string | null }) {
  if (id === null) return <>—</>;
  return <Link to={`/workstreams/${id}`}>{company.workstreamById.get(id)?.name ?? id}</Link>;
}

export function SystemLink({ id }: { id: string }) {
  return <Link to={`/systems/${id}`}>{company.systemById.get(id)?.name ?? id}</Link>;
}

export function OfficeName({ id }: { id: string }) {
  return <>{company.officeById.get(id)?.name ?? id}</>;
}

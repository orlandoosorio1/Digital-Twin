import { formatDate } from "../data/dates";
import { formatCount } from "../data/labels";
import type { Employee } from "../data/model";
import { recentSince } from "../data/queries";
import { company } from "../data/snapshot";
import { Avatar } from "./Avatar";
import { Rolling } from "./Rolling";
import { SimulationGlobe } from "./SimulationGlobe";
import type { Preview } from "../data/simulationPreview";

type CanvasProps = {
  preview: Preview;
  catalog: Preview["systems"];
  reviewing: boolean;
  applied: boolean;
  members: Employee[];
  scope: string;
  reset: number;
  employee: Employee | null;
  groupName?: string;
  previewingGroup: boolean;
  onSelect: (person: Employee | null) => void;
  onSystem: (id: string) => void;
  onToggle: () => void;
  onReset: () => void;
};

/** The cable runs from the system into the globe. Only the scenario switch changes it. */
function Connection({ broken }: { broken: boolean }) {
  return (
    <span className="simulation-connection" data-broken={broken} aria-hidden="true">
      <svg className="simulation-server" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.6">
        <rect x="4" y="7" width="40" height="13" rx="2" />
        <rect x="4" y="26" width="40" height="13" rx="2" />
        <path d="M10 13.5h3m3 0h3m-9 19h3m3 0h3M12 20v6m24-6v6" />
        <circle cx="36" cy="13.5" r="1.5" fill="currentColor" />
        <circle cx="36" cy="32.5" r="1.5" fill="currentColor" />
      </svg>
      <span className="simulation-wire">
        <span />
        <span />
        <svg viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none">
          <path d="m14 4-9 16m14-16-9 16" />
        </svg>
      </span>
    </span>
  );
}

function EmployeeDetails({ person, close }: { person: Employee; close: () => void }) {
  const assignment = company.currentAssignmentByEmployee.get(person.employeeId);
  const project = assignment && company.engagementById.get(assignment.engagementId);
  return (
    <div className="simulation-employee">
      <Avatar employee={person} />
      <div>
        <strong>{person.displayName}</strong> <span>· {person.jobTitle}</span>
        <span>
          {company.officeById.get(person.officeId)?.name} · {project?.name ?? "No client project"}
        </span>
      </div>
      <button
        type="button"
        onClick={(event) => {
          event.currentTarget.closest("figure")?.querySelector("canvas")?.focus({ preventScroll: true });
          close();
        }}
        aria-label="Close employee details"
      >
        ×
      </button>
    </div>
  );
}

export function SimulationCanvas({
  preview,
  catalog,
  reviewing,
  applied,
  members,
  scope,
  reset,
  employee,
  groupName,
  previewingGroup,
  onSelect,
  onSystem,
  onToggle,
  onReset,
}: CanvasProps) {
  const { systems, office } = preview;
  const disconnected = !reviewing && applied;
  const system = systems.length === 1 ? systems[0] : undefined;
  const location = office ? (office.kind === "remote" ? "Remote" : office.name) : "Firm-wide";
  const condition = reviewing
    ? applied
      ? "Unused since " + formatDate(recentSince)
      : "All account holders"
    : disconnected
      ? "Disconnected"
      : "Connected";
  const action = reviewing
    ? applied
      ? "Show all accounts"
      : "Show inactive only"
    : disconnected
      ? "Restore access"
      : "Disconnect";
  return (
    <figure className="simulation-stage on-field" aria-labelledby="simulation-scope">
      <div className="simulation-figure-head">
        <h2 id="simulation-scope">
          <Rolling>{formatCount(members.length)}</Rolling> {members.length === 1 ? "employee" : "employees"}
          <span>{groupName ?? (catalog.length > 1 && system ? system.name : location)}</span>
        </h2>
        <button type="button" className="simulation-reset" onClick={onReset}>
          <svg
            aria-hidden="true"
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
          >
            <path d="M4 4v6h6M4.3 10a8 8 0 1 1 .2 5" />
          </svg>
          Reset
        </button>
      </div>
      <div className="simulation-diagram">
        <div className="simulation-source">
          <div className="simulation-node">
            {catalog.length === 1 ? (
              <h3>{catalog[0]!.name}</h3>
            ) : (
              <select
                aria-label="System to inspect"
                title={system?.name}
                value={system?.systemId ?? ""}
                onChange={(e) => onSystem(e.target.value)}
              >
                <option value="">{"All " + catalog.length + " systems"}</option>
                {catalog.map((item) => (
                  <option key={item.systemId} value={item.systemId}>
                    {item.name}
                  </option>
                ))}
              </select>
            )}
            <div className="simulation-switch">
              <span className="simulation-condition" id="simulation-condition" role="status">
                {condition}
              </span>
              <button
                type="button"
                className="simulation-toggle"
                onClick={onToggle}
                aria-describedby="simulation-condition"
              >
                <Connection broken={disconnected} />
                <span>{action}</span>
              </button>
            </div>
          </div>
        </div>
        <SimulationGlobe
          key={reset}
          scope={scope}
          previewingGroup={previewingGroup}
          members={members}
          selected={employee}
          onSelect={onSelect}
          disconnected={disconnected}
        />
      </div>
      <figcaption aria-live="polite" aria-atomic="true">
        {employee ? (
          <EmployeeDetails person={employee} close={() => onSelect(null)} />
        ) : (
          <div className="simulation-hint">
            <span className="simulation-key" data-broken={disconnected} aria-hidden="true" />
            <span>
              {members.length === 0
                ? "No current employees match this filter. Try a different system."
                : disconnected
                  ? "Rings mark people with accounts in the outage."
                  : reviewing
                    ? "Colored dots mark account holders."
                    : "Access restored. Colors show account holders."}
              {members.length > 0 && " Drag to rotate. Select a dot for details."}
            </span>
          </div>
        )}
      </figcaption>
    </figure>
  );
}

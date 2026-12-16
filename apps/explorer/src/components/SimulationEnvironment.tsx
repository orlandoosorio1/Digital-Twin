import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { formatDate } from "../data/dates";
import { departmentStyle } from "../data/departmentColors";
import { formatCount, people } from "../data/labels";
import type { Employee } from "../data/model";
import { sortByName } from "../data/queries";
import { normalize } from "../data/search";
import { company } from "../data/snapshot";
import { Avatar } from "./Avatar";
import { SimulationCanvas } from "./SimulationCanvas";
import {
  buildPreview,
  staffGroups,
  type GroupBy,
  type Preview,
  type PreviewScope,
  type StaffGroup,
} from "../data/simulationPreview";

type Scenario = PreviewScope & {
  id: string;
  category: string;
  title: string;
  date: string;
  duration: string;
  scope: string;
  question: string;
};

const groupLabels = {
  projects: "Projects",
  locations: "Locations",
  departments: "Departments",
};

function GroupList({
  preview,
  by,
  groups,
  onGroup,
  onHover,
  onOpen,
}: {
  preview: Preview;
  by: GroupBy;
  groups: StaffGroup[];
  onGroup: (by: GroupBy) => void;
  onHover: (group: StaffGroup | null) => void;
  onOpen: (key: string) => void;
}) {
  const staffed = preview.staff.length - preview.unassigned.members.length;
  const count = preview.projects.length;
  const summary = !groups.length
    ? "No matching employees"
    : by === "projects"
      ? count
        ? people(staffed) + " on " + count + (count === 1 ? " client project" : " client projects")
        : "No client assignments"
      : people(preview.staff.length) + " in " + groups.length + " " + (groups.length === 1 ? by.slice(0, -1) : by);
  return (
    <>
      <div className="simulation-grouping" role="group" aria-label="Group employees by">
        {(Object.keys(groupLabels) as GroupBy[]).map((key) => (
          <button type="button" key={key} aria-pressed={by === key} onClick={() => onGroup(key)}>
            {groupLabels[key]}
          </button>
        ))}
      </div>
      <h2>{summary}</h2>
      <p>
        {!groups.length
          ? "Try another system or show all accounts."
          : by === "projects" && !count
            ? "These employees may still support client work."
            : "Choose a group to see who’s in it. Each bar shows the share with matching accounts."}
      </p>
      <ul className="simulation-groups" aria-label={groupLabels[by]}>
        {groups.map((group) => (
          <li key={group.id}>
            <button
              type="button"
              data-group={group.id}
              style={group.departmentId ? departmentStyle(group.departmentId) : undefined}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") onHover(group);
              }}
              onPointerLeave={() => onHover(null)}
              onFocus={(event) => {
                if (event.target.matches(":focus-visible")) onHover(group);
              }}
              onBlur={() => onHover(null)}
              onClick={() => onOpen(group.id)}
            >
              <span>{group.name}</span>
              <span className="simulation-group-count">
                <strong>{formatCount(group.members.length)}</strong> <span aria-hidden="true">/</span>
                <span className="visually-hidden">of</span> {formatCount(group.total)}
              </span>
              <span className="simulation-share" aria-hidden="true">
                <span style={{ width: (100 * group.members.length) / group.total + "%" }} />
              </span>
            </button>
          </li>
        ))}
      </ul>
      {preview.staff.length > 0 && (
        <button type="button" data-group="all" className="simulation-open-people" onClick={() => onOpen("all")}>
          {preview.staff.length === 1 ? "View employee" : "View all " + people(preview.staff.length)}{" "}
          <span aria-hidden="true">→</span>
        </button>
      )}
    </>
  );
}

function PeopleList({
  members,
  employee,
  title,
  onSelect,
  onBack,
}: {
  members: Employee[];
  employee: Employee | null;
  title: string;
  onSelect: (person: Employee) => void;
  onBack: () => void;
}) {
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(40);
  const firstAdded = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (limit > 40) firstAdded.current?.focus();
  }, [limit]);
  function search(value: string) {
    setQuery(value);
    setLimit(40);
  }
  const sorted = useMemo(() => sortByName(members), [members]);
  const term = normalize(query.trim());
  const results = sorted.filter((p) =>
    normalize(p.displayName + " " + p.employeeId + " " + p.jobTitle).includes(term),
  );
  return (
    <>
      <button type="button" className="simulation-back" onClick={onBack}>
        <span aria-hidden="true">←</span> Back to groups
      </button>
      <h2 className="simulation-roster-title">{title}</h2>
      <div className="simulation-find">
        <input
          type="search"
          value={query}
          placeholder="Find a name, role or ID"
          aria-label="Search employees in this group"
          onChange={(e) => search(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape" && query) {
              e.preventDefault();
              search("");
            }
          }}
        />
        <span role="status">{people(results.length)}</span>
      </div>
      <ul key={term} className="simulation-roster" aria-label="Employees in this group">
        {results.slice(0, limit).map((person, index) => (
          <li key={person.employeeId}>
            <button
              ref={index === limit - 40 ? firstAdded : undefined}
              type="button"
              onClick={() => onSelect(person)}
              aria-pressed={employee === person}
            >
              <Avatar employee={person} />
              <span>
                <strong>{person.displayName}</strong>
                <span>{person.jobTitle}</span>
              </span>
            </button>
          </li>
        ))}
        {limit < results.length && (
          <li>
            <button className="simulation-more" type="button" onClick={() => setLimit(limit + 40)}>
              Show more people ↓
            </button>
          </li>
        )}
      </ul>
      {results.length === 0 && <p>No matches. Try another name, role or ID.</p>}
    </>
  );
}

function SimulationExplorer({ scenario }: { scenario: Scenario }) {
  const reviewing = !scenario.systemIds;
  const catalog = useMemo(
    () => company.systems.filter((s) => !scenario.systemIds || scenario.systemIds.includes(s.systemId)),
    [scenario],
  );
  const [applied, setApplied] = useState(true);
  const [systemId, setSystemId] = useState("");
  const [by, setBy] = useState<GroupBy>("projects");
  const [opened, setOpened] = useState<string | null>(null);
  const [hover, setHover] = useState<StaffGroup | null>(null);
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [reset, setReset] = useState(0);
  const details = useRef<HTMLElement>(null);
  const workspace = useRef<HTMLDivElement>(null);
  const returnGroup = useRef<string | null>(null);
  const inactiveOnly = reviewing && applied;
  const preview = useMemo(
    () =>
      buildPreview(
        {
          officeId: scenario.officeId,
          systemIds: systemId ? [systemId] : scenario.systemIds,
        },
        inactiveOnly,
      ),
    [scenario, systemId, inactiveOnly],
  );
  const groups = useMemo(() => staffGroups(preview, by), [preview, by]);
  const group = groups.find((item) => item.id === opened);
  const visibleGroup = group ?? hover;
  const members = visibleGroup?.members ?? preview.staff;

  // Keep focus in the inspector when its groups are replaced by names, and restore the original row on return.
  useLayoutEffect(() => {
    if (!returnGroup.current) return;
    const target = opened ? ".simulation-back" : '[data-group="' + returnGroup.current + '"]';
    const button = details.current?.querySelector<HTMLButtonElement>(target);
    button?.focus({ preventScroll: true });
    if (opened) {
      if (window.matchMedia("(max-width: 990px)").matches) {
        details.current?.scrollIntoView({ block: "nearest" });
      }
      return;
    }
    returnGroup.current = null;
    button?.scrollIntoView({ block: "nearest" });
  }, [opened]);

  function clearGroup() {
    setEmployee(null);
    setHover(null);
    setOpened(null);
  }
  function changeScope() {
    returnGroup.current = null;
    clearGroup();
  }
  useLayoutEffect(() => {
    if (!employee || !window.matchMedia("(max-width: 990px)").matches) return;
    // A roster can be below the drawing on a phone. Keep the name visible next to the globe.
    workspace.current?.querySelector("figure")?.scrollIntoView({ block: "nearest" });
  }, [employee]);
  return (
    <div className="simulation-workspace" ref={workspace}>
      <SimulationCanvas
        preview={preview}
        catalog={catalog}
        reviewing={reviewing}
        applied={applied}
        members={members}
        scope={`${scenario.id}:${systemId}:${inactiveOnly}:${group ? by + "/" + group.id : ""}`}
        reset={reset}
        employee={hover ? null : employee}
        groupName={visibleGroup?.name}
        previewingGroup={hover !== null}
        onSelect={setEmployee}
        onSystem={(id) => {
          changeScope();
          setSystemId(id);
        }}
        onToggle={() => {
          if (reviewing) changeScope();
          setApplied(!applied);
        }}
        onReset={() => {
          changeScope();
          setReset(reset + 1);
          setBy("projects");
          setApplied(true);
          setSystemId("");
        }}
      />
      <aside className="simulation-details" ref={details} aria-label="Explore employees">
        {opened ? (
          <PeopleList
            members={members}
            title={group?.name ?? "All matching employees"}
            employee={employee}
            onSelect={setEmployee}
            onBack={clearGroup}
          />
        ) : (
          <GroupList
            preview={preview}
            groups={groups}
            by={by}
            onGroup={(key) => {
              setHover(null);
              setBy(key);
            }}
            onHover={setHover}
            onOpen={(id) => {
              setHover(null);
              setEmployee(null);
              returnGroup.current = id;
              setOpened(id);
            }}
          />
        )}
        <p className="simulation-note">
          Accounts and assignments as of {formatDate(company.snapshotDate)}.{" "}
          {reviewing ? "Savings aren’t modeled." : "Project delays aren’t modeled."}
        </p>
      </aside>
    </div>
  );
}

/** The company navigation and footer stay in Layout. */
export function SimulationEnvironment({ scenario, onExit }: { scenario: Scenario; onExit: () => void }) {
  return (
    <article className="simulation-session" aria-labelledby="simulation-title">
      <div className="simulation-bar frame">
        <div>
          <span>{scenario.id}</span>
          {scenario.category}
        </div>
        <button type="button" onClick={onExit} aria-keyshortcuts="Escape">
          Exit Simulation <span aria-hidden="true">×</span>
        </button>
      </div>
      <header className="simulation-heading">
        <h1 id="simulation-title" tabIndex={-1}>
          {scenario.title}
        </h1>
        <p>{scenario.question}</p>
        <ul aria-label="Scenario conditions">
          <li>{scenario.date}</li>
          <li>{scenario.duration}</li>
          <li>{scenario.scope}</li>
        </ul>
      </header>
      <SimulationExplorer scenario={scenario} />
    </article>
  );
}

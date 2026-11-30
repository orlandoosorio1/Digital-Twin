"""Local milestone journal. Commands never start agents or change repository content."""

import argparse
from contextlib import contextmanager
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import sys
import tempfile


class WorkflowError(ValueError):
    pass


PHASES = (
    "requirements_review technical_investigation milestone_planning awaiting_plan_approval "
    "task_decomposition agent_delegation implementation worker_completion integration "
    "automated_validation independent_review defect_remediation final_validation "
    "awaiting_human_acceptance approved milestone_closure"
).split()

TRANSITIONS = {
    "queued": {"spawned"},
    "spawned": {"working", "blocked"},
    "working": {"waiting", "blocked", "reported_complete"},
    "waiting": {"working", "blocked"},
    "blocked": {"working", "revision_requested"},
    "reported_complete": {"integrated", "revision_requested", "validation_failed"},
    "integrated": {"validated", "validation_failed", "revision_requested"},
    "validation_failed": {"revision_requested"},
    "revision_requested": {"working", "blocked"},
    "validated": {"closed"},
    "closed": set(),
}
TERMINAL = {"validated", "closed"}
DELIVERED = {"reported_complete", "integrated", *TERMINAL}
TEST_RESULTS = {"passed", "failed"}
READ_ONLY_PHASES = {"awaiting_human_acceptance", "approved", "rejected", "milestone_closure"}


def require(condition, message):
    if not condition:
        raise WorkflowError(message)


def string(data, key):
    value = data.get(key)
    require(isinstance(value, str) and value.strip(), f"Expected nonempty {key}")
    return value


def strings(data, key):
    value = data.get(key)
    require(isinstance(value, list) and all(isinstance(x, str) and x.strip() for x in value),
            f"Expected string list for {key}")
    require(len(set(value)) == len(value), f"Repeated {key}")
    return value


def timestamp(value):
    require(isinstance(value, str), "Expected ISO timestamp")
    when = datetime.fromisoformat(value.replace("Z", "+00:00"))
    require(when.tzinfo is not None, "Timestamp needs UTC offset")
    return when.astimezone(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def now():
    return timestamp(datetime.now(timezone.utc).isoformat())


def milestone_fields(data, previous_tasks):
    milestone, scope = string(data, "milestone"), string(data, "scope")
    tasks = {}
    require(isinstance(data.get("tasks"), list) and data["tasks"], "Provide required tasks")
    for task in data["tasks"]:
        require(isinstance(task, dict), "Invalid task specification")
        task_id = string(task, "id")
        dependencies = strings(task, "dependencies")
        require(task_id not in tasks and task_id not in previous_tasks, "Repeated task ID")
        require(all(dep in tasks or dep in previous_tasks for dep in dependencies),
                f"Unknown or out-of-order dependency on {task_id}")
        stage = task.get("stage", "work")
        require(stage in {"work", "validation", "review"}, "Unknown task stage")
        tasks[task_id] = dict(id=task_id, title=string(task, "title"),
                              acceptance=string(task, "acceptance"), dependencies=dependencies,
                              stage=stage, status="queued")
    return dict(milestone=milestone, scope=scope, tasks=tasks, agents={}, phase=PHASES[0],
                defects={}, iteration=0, lead_status="reviewing requirements")


def all_done(state, stage=None, statuses=TERMINAL):
    records = [t for t in state["tasks"].values() if stage is None or t["stage"] == stage]
    agents = [a for a in state["agents"].values()
              if stage is None or (a["mode"] == "worker" and state["tasks"][a["task"]]["stage"] == stage)]
    return all(r["status"] in statuses for r in [*records, *agents])


def latest_result(state, key, stage=None):
    records = [r for r in state[key] if r["milestone"] == state["milestone"]
               and r["iteration"] == state["iteration"] and (stage is None or stage == r["stage"])]
    # A green result on one check cannot erase another check's failure.
    return next((r["result"] for r in records if r["result"] != "passed"),
                "passed" if records else None)


def require_validation(state, stage):
    # Derive obligations from the journal-backed history so recovery needs no extra state.
    failures = {}
    for run in state["validations"]:
        if run["milestone"] != state["milestone"] or run["stage"] != stage:
            continue
        command = run["command"]
        if run["result"] == "failed":
            failures[command] = run["iteration"]
        elif command in failures and run["iteration"] > failures[command]:
            del failures[command]
    require(not failures, f"Rerun failed {stage} checks after revision: {', '.join(failures)}")
    require(latest_result(state, "validations", stage) == "passed",
            f"Passing {stage} validation required in this revision")


def gate(state, to):
    if to == "worker_completion":
        require(all_done(state, "work", DELIVERED), "Required workers or work tasks are incomplete")
    elif to == "automated_validation":
        require(all_done(state, "work", {"integrated", *TERMINAL}), "Integrate all work first")
    elif to == "independent_review":
        require_validation(state, "automated")
    elif to == "defect_remediation":
        require(latest_result(state, "reviews") is not None, "Collect an independent review")
        reported = {r["reviewer"] for r in state["reviews"] if r["milestone"] == state["milestone"]
                    and r["iteration"] == state["iteration"]}
        assigned = {a["id"] for a in state["agents"].values() if a["mode"] == "reviewer"
                    and a["iteration"] == state["iteration"]}
        require(assigned <= reported, "Collect findings from each assigned reviewer")
    elif to in {"final_validation", "awaiting_human_acceptance", "approved", "milestone_closure"}:
        require(not any(d["blocking"] and d["status"] == "open" for d in state["defects"].values()),
                "Open blocking defect")
        require(latest_result(state, "reviews") == "passed", "Independent review required")
        require_validation(state, "automated")
        if to != "final_validation":
            require_validation(state, "final")
            require(all_done(state), "All assignments and tasks must be independently validated")


def ready(state, dependencies):
    closed = {task for m in state["closed_milestones"] for task in m["tasks"]}
    return all(dep in closed or state["tasks"].get(dep, {}).get("status") == "validated"
               for dep in dependencies)


def in_work_phase(state, stage):
    phase = state["phase"]
    if stage == "review":
        return phase in {"independent_review", "defect_remediation", "final_validation"}
    if stage == "validation":
        return phase in {"automated_validation", "independent_review", "defect_remediation", "final_validation"}
    return phase == "implementation"


def move_record(state, record, data, at, is_agent):
    current, target = record["status"], string(data, "status")
    allowed = TRANSITIONS.get(current, set())
    if not is_agent and current == "queued":
        allowed = {"working"}
    require(target in allowed, f"Invalid assignment transition {current} -> {target}")
    require(is_agent or target != "closed", "Tasks finish at validated")
    if target == "working":
        task = state["tasks"][record["task"]] if is_agent else record
        mode = record.get("mode")
        if mode == "research":
            require(state["phase"] not in READ_ONLY_PHASES, "Research phase is closed")
        else:
            stage = "review" if mode == "reviewer" else task["stage"]
            require(in_work_phase(state, stage), "Working outside assigned stage")
            require(ready(state, record["dependencies"]), "Unvalidated task dependency")
    if target in {"integrated", "validated"} and record.get("mode") != "research":
        require(state["phase"] in {"implementation", "integration", "automated_validation",
                                    "independent_review", "defect_remediation", "final_validation"},
                "Integrate and validate within the active milestone")
    record.update(status=target, updated_at=at, note=string(data, "note"))


def agent_event(state, data, at):
    identifier = string(data, "id")
    if identifier in state["agents"]:
        move_record(state, state["agents"][identifier], data, at, True)
        return
    require(data.get("status") == "queued", "New instances start queued")
    task_id, mode = string(data, "task"), string(data, "mode")
    require(task_id in state["tasks"], "Unknown task for assignment")
    worker_phases = {"agent_delegation", "implementation"}
    if state["tasks"][task_id]["stage"] == "validation":
        worker_phases = {"automated_validation", "final_validation"}
    phases = {"worker": worker_phases,
              "reviewer": {"independent_review"},
              "research": {"requirements_review", "technical_investigation", "milestone_planning"}}
    require(mode in phases and state["phase"] in phases[mode], "Assignment outside authorized phase")
    dependencies = strings(data, "dependencies")
    task = state["tasks"][task_id]
    require(set(task["dependencies"]) <= set(dependencies), "Missing required task dependencies")
    require(all(d in state["tasks"] or ready(state, [d]) for d in dependencies), "Unknown dependency")
    files = strings(data, "files")
    state["agents"][identifier] = dict(id=identifier, mode=mode, role=string(data, "role"),
                                      task=task_id, responsibility=string(data, "responsibility"),
                                      files=files, dependencies=dependencies, status="queued",
                                      started_at=at, updated_at=at, iteration=state["iteration"])


def decision(state, data, at):
    decision_name, phase = string(data, "decision"), state["phase"]
    gates = {"plan": "awaiting_plan_approval", "accept": "awaiting_human_acceptance",
             "reject": "awaiting_human_acceptance", "advance": "milestone_closure"}
    require(decision_name in gates and phase == gates[decision_name], "Decision outside human gate")
    entry = dict(decision=decision_name, quote=string(data, "quote"), reference=string(data, "reference"),
                 at=at, milestone=state["milestone"], iteration=state["iteration"])
    if decision_name == "plan":
        state["phase"] = "task_decomposition"
    elif decision_name == "accept":
        gate(state, "approved")
        state["phase"] = "approved"
    elif decision_name == "reject":
        state["phase"] = "rejected"
    else:
        current, target = state["milestone"], string(data, "next")
        require(current.startswith("M") and current[1:].isdigit()
                and target == f"M{int(current[1:])+1:02}", "Specify the next milestone")
        require(state.get("advance_to") is None, "Advance decision already recorded")
        entry["next"] = state["advance_to"] = target
    state["approvals"].append(entry)


def check_release_tasks(state, fields):
    """Derive the real release assignments from the immutable, independently hashed plan."""
    if state["simulated"] or state["project"] != "enterprise-twin-workspace":
        return
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
    try:
        from baseline import approved_tasks
        planned = approved_tasks(fields["milestone"])
    finally:
        sys.path.pop(0)
    require(planned is not None, "Future releases require a new approved baseline")
    require(list(fields["tasks"]) == [row["id"] for row in planned], "Release tasks differ from baseline")
    for row in planned:
        task = fields["tasks"][row["id"]]
        require(task["stage"] == "work" and all(task[k] == row[k] for k in ("title", "acceptance", "dependencies")),
                f"Release task {row['id']} differs from baseline")


def apply(state, event):
    kind, data, at = event["kind"], event["data"], event["at"]
    if kind == "init":
        require(not state, "Already initialized")
        simulated = data.get("simulated", False)
        require(type(simulated) is bool, "simulated must be boolean")
        if data.get("project") == "enterprise-twin-workspace" and not simulated:
            require(data.get("milestone") == "M00", "Real project starts with M00")
        state.update(schema_version=1, project=string(data, "project"), simulated=simulated,
                     approvals=[], validations=[], reviews=[], revisions=[], closed_milestones=[],
                     **milestone_fields(data, set()))
    elif kind == "open":
        require(state["phase"] == "milestone_closure" and state.get("advance_to") == data.get("milestone"),
                "Opening the next milestone requires closure and explicit advance approval")
        completed = {task for m in state["closed_milestones"] for task in m["tasks"]}
        fields = milestone_fields(data, completed)
        check_release_tasks(state, fields)
        state.update(**fields)
        state.pop("advance_to")
    elif kind == "phase":
        to, current = string(data, "to"), state["phase"]
        require(current in PHASES and to in PHASES and PHASES.index(to) == PHASES.index(current)+1,
                "Phase must advance by one")
        require(to not in {"approved", "task_decomposition"}, "Explicit human decision required")
        gate(state, to)
        state["phase"] = to
        if to == "milestone_closure":
            state["closed_milestones"].append(dict(id=state["milestone"], tasks=list(state["tasks"]), at=at))
    elif kind == "approval":
        decision(state, data, at)
    elif kind == "lead":
        state["lead_status"] = string(data, "status")
    elif kind == "revision":
        require(state["phase"] in {"rejected", "defect_remediation", "automated_validation", "final_validation"},
                "Revision requires rejection or a validation/review finding")
        if state["phase"] != "rejected":
            require(latest_result(state, "validations", "automated") == "failed"
                    or latest_result(state, "validations", "final") == "failed"
                    or latest_result(state, "reviews") == "changes_requested"
                    or any(d["status"] == "open" for d in state["defects"].values()), "No remediation finding")
        ids = strings(data, "tasks")
        require(ids and set(ids) <= state["tasks"].keys(), "Identify affected tasks")
        state["revisions"].append(dict(milestone=state["milestone"], at=at,
                                       reason=string(data, "reason"), tasks=ids, from_phase=state["phase"]))
        state["iteration"] += 1
        state["phase"] = "agent_delegation"
        for task_id in ids:
            state["tasks"][task_id].update(status="revision_requested", updated_at=at)
    elif kind in {"agent", "task", "defect", "validation", "review"}:
        require(state["phase"] not in READ_ONLY_PHASES or
                (kind == "agent" and data.get("status") == "closed"), "Milestone is at human gate")
        if kind == "agent":
            agent_event(state, data, at)
        elif kind == "task":
            task_id = string(data, "id")
            require(task_id in state["tasks"], "Unknown task")
            move_record(state, state["tasks"][task_id], data, at, False)
        elif kind == "defect":
            identifier, status = string(data, "id"), string(data, "status")
            if status == "open":
                require(identifier not in state["defects"] and type(data.get("blocking")) is bool,
                        "Provide new defect ID and boolean blocking flag")
                state["defects"][identifier] = dict(id=identifier, description=string(data, "description"),
                                                     blocking=data["blocking"], status=status, updated_at=at)
            else:
                defect = state["defects"].get(identifier)
                require(status == "resolved" and defect and defect["status"] == "open", "Expected open defect")
                defect.update(status=status, resolution=string(data, "resolution"), updated_at=at)
        elif kind == "validation":
            stage, result = string(data, "stage"), string(data, "result")
            require((stage, state["phase"]) in {("automated", "automated_validation"), ("final", "final_validation")}
                    and result in TEST_RESULTS, "Invalid validation stage or result")
            state["validations"].append(dict(stage=stage, result=result, command=string(data, "command"),
                                             details=string(data, "details"), at=at, milestone=state["milestone"],
                                             iteration=state["iteration"]))
        else:
            reviewer = state["agents"].get(string(data, "reviewer"))
            require(state["phase"] == "independent_review" and reviewer and reviewer["mode"] == "reviewer"
                    and reviewer["status"] in DELIVERED and reviewer["iteration"] == state["iteration"],
                    "Collect a completed independent reviewer assignment in this revision")
            require(data.get("result") in {"passed", "changes_requested"}, "Invalid review result")
            state["reviews"].append(dict(reviewer=reviewer["id"], findings=string(data, "findings"),
                                         result=data["result"], at=at, milestone=state["milestone"],
                                         iteration=state["iteration"]))
    else:
        raise WorkflowError(f"Unknown event kind {kind}")
    state.update(seq=event["seq"], last_update=at)


def process(state, request):
    require(isinstance(request, dict) and isinstance(request.get("data"), dict), "Expected {kind,data} object")
    require(set(request) <= {"at", "kind", "data"}, "Unknown event envelope key")
    kind = string(request, "kind")
    require(bool(state) or kind == "init", "Initialize journal first")
    event = dict(seq=state.get("seq", 0)+1, at=timestamp(request.get("at", now())),
                 kind=kind, data=request["data"])
    apply(state, event)
    event.update(milestone=state["milestone"], source="simulation" if state["simulated"] else "orchestrator-reported")
    return event


def replay(directory):
    state = {}
    journal = directory / "activity.jsonl"
    if not journal.exists():
        require(not (directory / "workflow-state.json").exists(), "Snapshot exists without journal")
        return state
    with journal.open("rb") as handle:
        for number, line in enumerate(handle, 1):
            require(line.endswith(b"\n"), f"Incomplete journal line {number}. Preserve original for recovery.")
            try:
                event = json.loads(line)
                canonical = process(state, {k: event[k] for k in ("at", "kind", "data")})
                require(event == canonical, "Event sequence, provenance or metadata mismatch")
            except (KeyError, TypeError, ValueError) as error:
                raise WorkflowError(f"Journal line {number}: {error}") from error
    return state


@contextmanager
def lock(directory):
    directory.mkdir(parents=True, exist_ok=True)
    # The OS releases this advisory lock if a writer terminates unexpectedly.
    with (directory / ".workflow.lock").open("a+b") as handle:
        handle.seek(0)
        if os.name == "nt":
            import msvcrt
            msvcrt.locking(handle.fileno(), msvcrt.LK_NBLCK, 1)
        else:
            import fcntl
            fcntl.flock(handle, fcntl.LOCK_EX | fcntl.LOCK_NB)
        yield


def snapshot(directory, state):
    with tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=directory, prefix=".workflow-",
                                     suffix=".tmp", delete=False) as handle:
        path = Path(handle.name)
        try:
            json.dump(state, handle, ensure_ascii=False, indent=2)
            handle.write("\n")
            handle.flush()
            os.fsync(handle.fileno())
        except BaseException:
            handle.close()
            path.unlink(missing_ok=True)
            raise
    try:
        os.replace(path, directory / "workflow-state.json")
    finally:
        path.unlink(missing_ok=True)


def record(directory, requests):
    with lock(directory):
        state = replay(directory)
        require(isinstance(requests, list) and requests, "Expected one or more events")
        events = [process(state, request) for request in requests]
        with (directory / "activity.jsonl").open("ab") as handle:
            for event in events:
                handle.write((json.dumps(event, ensure_ascii=False, separators=(",", ":"))+"\n").encode("utf-8"))
            handle.flush()
            os.fsync(handle.fileno())
        snapshot(directory, state)
    return state


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dir", type=Path, default=Path(__file__).resolve().parents[2] / "tracking")
    commands = parser.add_subparsers(dest="action", required=True)
    inputs = commands.add_parser("record").add_mutually_exclusive_group(required=True)
    inputs.add_argument("--file", help="JSON object/array, '-' reads stdin")
    inputs.add_argument("--json", help="One event object or array")
    commands.add_parser("verify", help="Replay and compare with the saved snapshot (read only)")
    commands.add_parser("recover", help="Rebuild the saved snapshot from complete journal entries")
    args = parser.parse_args()
    if args.action == "record":
        if args.file:
            raw = sys.stdin.read() if args.file == "-" else Path(args.file).read_text(encoding="utf-8-sig")
        else:
            raw = args.json
        request = json.loads(raw.lstrip("\ufeff"))
        state = record(args.dir, request if isinstance(request, list) else [request])
    elif args.action == "verify":
        state = replay(args.dir)
        require(state and json.loads((args.dir / "workflow-state.json").read_text(encoding="utf-8")) == state,
                "Snapshot differs from journal. Run recover from a valid journal.")
    else:
        with lock(args.dir):
            state = replay(args.dir)
            require(state, "No complete journal to recover")
            snapshot(args.dir, state)
    print(f"{args.action}: {state['milestone']} {state['phase']}, seq {state['seq']}")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, TypeError, KeyError) as error:
        print(f"Workflow error: {error}", file=sys.stderr)
        sys.exit(1)

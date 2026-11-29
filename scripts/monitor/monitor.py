"""Read-only terminal view of the local milestone journal and snapshot."""
from __future__ import annotations

import argparse
import json
import sys
import time
from datetime import datetime, timezone
from pathlib import Path


DEFAULT_TRACKING = Path(__file__).resolve().parents[2] / "tracking"


def journal_tail(path: Path, count: int) -> list[dict]:
    """Read complete records from the end, including long single-line events."""
    chunks = []
    with path.open("rb") as stream:
        position = stream.seek(0, 2)
        newlines = 0
        while position and newlines <= count:
            size = min(position, 8192)
            position -= size
            stream.seek(position)
            chunk = stream.read(size)
            chunks.append(chunk)
            newlines += chunk.count(b"\n")
    raw = b"".join(reversed(chunks))
    if not raw.endswith(b"\n"):
        raise ValueError("The journal has an incomplete final line or is empty.")
    return [json.loads(line) for line in raw.splitlines()[-count:]]


def single_line(value: object, limit: int = 240) -> str:
    # Stored task descriptions may include line breaks or terminal control bytes.
    if isinstance(value, (list, tuple)):
        value = ", ".join(str(item) for item in value)
    clean = " ".join("".join(c if c.isprintable() else " " for c in str(value)).split())
    return clean if len(clean) <= limit else clean[:limit - 3] + "..."


def current_records(records, milestone):
    return [entry for entry in records if entry.get("milestone", milestone) == milestone]


def section(lines, heading, entries):
    lines.append("")
    lines.append(heading)
    lines.extend([f"  {entry}" for entry in entries] or ["  None recorded"])


def report(tracking: Path, now: datetime, stale_seconds: int, count: int) -> str:
    state = json.loads((tracking / "workflow-state.json").read_bytes())
    if state["schema_version"] != 1:
        raise ValueError(f"Unsupported snapshot schema {state['schema_version']!r}.")
    events = journal_tail(tracking / "activity.jsonl", count)
    seq = state["seq"]
    for index, event in enumerate(reversed(events)):
        if event["seq"] != seq - index:
            raise ValueError(f"Snapshot #{seq} and journal tail do not agree. "
                             "Wait for the writer or ask the lead to check recovery.")
    if not isinstance(state["simulated"], bool):
        raise ValueError("Snapshot must explicitly label its simulation mode.")
    simulated = state["simulated"]
    source = "simulation" if simulated else "orchestrator-reported"
    if any(event["source"] != source for event in events):
        raise ValueError("Journal provenance differs from the snapshot mode.")
    updated = datetime.fromisoformat(state["last_update"])
    if updated.tzinfo is None:
        raise ValueError("The snapshot update time has no UTC offset.")
    age = (now - updated).total_seconds()
    banner = "SIMULATED TEST DATA" if simulated else "ORCHESTRATOR-REPORTED"
    freshness = "within reporting window"
    if age >= stale_seconds:
        freshness = f"POSSIBLY STALE (no logged update for at least {stale_seconds}s)"
    elif age < -1:
        freshness = "CHECK CLOCKS (last update is in the future)"
    milestone = state["milestone"]
    tasks = current_records(state["tasks"].values(), milestone)
    agents = current_records(state["agents"].values(), milestone)
    lines = [
        f"ENGINEERING ACTIVITY  [{banner}]",
        f"Project   {single_line(state['project'])}   Milestone   {single_line(milestone)}",
        f"Phase     {single_line(state['phase'])}   Lead   {single_line(state['lead_status'])}",
        f"Updated   {single_line(state['last_update'])}   Event #{seq}   {freshness}",
        "Source    Local journal and snapshot. Native session availability is inspected in Codex.",
    ]

    categories = {"Active": [], "Queued": [], "Blocked": [], "Completed or handed off": []}
    for agent in agents:
        status = agent["status"]
        if status in {"reported_complete", "integrated", "validated", "closed"}:
            group = "Completed or handed off"
        elif status == "queued":
            group = "Queued"
        elif status in {"blocked", "validation_failed"}:
            group = "Blocked"
        else:
            group = "Active"
        categories[group].append(
            f"{single_line(agent['id'])}  {single_line(agent['role'])}  {single_line(agent['task'])}"
            f"  {single_line(status)}  {single_line(agent['responsibility'])}\n"
            f"    Started {single_line(agent['started_at'])}  Updated {single_line(agent['updated_at'])}"
            f"  Paths {single_line(agent['files']) or '(read-only)'}"
        )
    for group, entries in categories.items():
        section(lines, f"{group} agents ({len(entries)})", entries)

    section(lines, f"Task assignments ({milestone})", [
        f"{single_line(task['id'])}  {single_line(task['status'])}  {single_line(task['title'])}"
        f"  Depends on {single_line(task['dependencies']) or '-'}" for task in tasks])
    counts = {status: sum(t["status"] == status for t in tasks)
              for status in ("reported_complete", "integrated", "validated")}
    lines.append("Integration    " + "  ".join(f"{n} {s}" for s, n in counts.items()))
    vals = current_records(state["validations"], milestone)
    section(lines, "Recorded validation runs (latest four)", [
        f"{single_line(v['at'])}  {single_line(v['stage'])}  {single_line(v['result'])}"
        f"  {single_line(v['command'])}" for v in vals[-4:]])
    reviews = current_records(state["reviews"], milestone)
    section(lines, "Independent reviews (latest four)", [
        f"{single_line(r['at'])}  {single_line(r['reviewer'])}  {single_line(r['result'])}"
        f"  {single_line(r['findings'])}" for r in reviews[-4:]])
    defects = current_records(state["defects"].values(), milestone)
    section(lines, "Outstanding defects", [
        f"{single_line(d['id'])}  {single_line(d['status'])}  {single_line(d.get('description', ''))}"
        for d in defects if d["status"] not in {"closed", "resolved"}])
    approvals = current_records(state["approvals"], milestone)
    section(lines, f"Human decisions ({state['phase']})", [
        f"{single_line(a['at'])}  {single_line(a['decision'])}  {single_line(a['reference'])}"
        for a in approvals[-3:]])
    history = []
    for event in events:
        data = event["data"]
        keys = ("id", "agent", "task", "status", "phase", "stage", "decision", "result")
        details = " ".join(single_line(data[k], 80) for k in keys if k in data)
        history.append(f"#{event['seq']}  {single_line(event['at'])}  {single_line(event['milestone'])}"
                       f"  {single_line(event['kind'])}  {details}".rstrip())
    section(lines, "Recent lifecycle events", history)
    return "\n".join(lines)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--tracking", type=Path, default=DEFAULT_TRACKING)
    parser.add_argument("--once", action="store_true", help="Print once and exit.")
    parser.add_argument("--interval", type=int, default=3, metavar="SECONDS")
    parser.add_argument("--stale-seconds", type=int, default=300)
    parser.add_argument("--events", type=int, default=8)
    args = parser.parse_args(argv)
    if args.interval < 1 or args.stale_seconds < 1 or not 1 <= args.events <= 100:
        parser.error("Intervals must be positive and --events must be in [1, 100].")
    previous = None
    try:
        while True:
            try:
                display = report(args.tracking, datetime.now(timezone.utc), args.stale_seconds, args.events)
                status = 0
            except (OSError, ValueError, KeyError, IndexError, AttributeError, TypeError) as error:
                display = "VIEW UNAVAILABLE  " + single_line(error)
                status = 1
            if display != previous:
                # Print on change so a plain PowerShell console also keeps readable scrollback.
                print(display, end="\n\n", flush=True)
                previous = display
            if args.once:
                return status
            time.sleep(args.interval)
    except KeyboardInterrupt:
        return 0


if __name__ == "__main__":
    raise SystemExit(main())

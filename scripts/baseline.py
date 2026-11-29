"""Read the authorized release task table and its milestone partition."""

import argparse
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PLAN = ROOT / "docs" / "enterprise-twin-build-plan.md"
BASELINE_HASH = "44bfb736ce717a88466fd7adeedb43f60ddd0c1562d58e7af188a185341aea48"


def load_plan():
    raw = PLAN.read_bytes()
    if hashlib.sha256(raw).hexdigest() != BASELINE_HASH:
        raise ValueError("Release 1 baseline digest changed. Consult the Director's decision.")
    plan = raw.decode("utf-8")
    tasks = {}
    for line in plan.splitlines():
        if not re.match(r"^\| T\d\d \|", line):
            continue
        task, title, depends, artifact, acceptance = [
            field.strip() for field in line.strip("|").split("|")
        ]
        deps = re.findall(r"T\d\d", depends)
        if task in tasks or any(dep not in tasks for dep in deps):
            raise ValueError(f"Duplicate or unordered task: {task}")
        tasks[task] = dict(id=task, title=title, dependencies=deps, artifact=artifact,
                           acceptance=acceptance)
    expected = [f"T{i:02}" for i in range(1, 29)]
    if list(tasks) != expected:
        raise ValueError("Missing or repeated baseline task")
    verification = re.findall(r"^\| (V\d\d) ·", plan, re.M)
    if verification != [f"V{i:02}" for i in range(1, 13)]:
        raise ValueError("Verification IDs differ from V01–V12")
    index = (ROOT / "docs" / "MILESTONES.md").read_text(encoding="utf-8")
    groups = {}
    for milestone, first, last in re.findall(r"^\| (M\d\d) \| T(\d\d)–T(\d\d) \|", index, re.M):
        if milestone in groups:
            raise ValueError(f"Repeated milestone: {milestone}")
        groups[milestone] = [tasks[f"T{i:02}"] for i in range(int(first), int(last) + 1)]
    if list(groups) != [f"M{i:02}" for i in range(1, 7)] or [
        task["id"] for group in groups.values() for task in group
    ] != expected:
        raise ValueError("Milestone index must cover every release task exactly once in order")
    return groups


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("milestone", nargs="?", choices=[f"M{i:02}" for i in range(1, 7)])
    args = parser.parse_args()
    groups = load_plan()
    if args.milestone:
        print(json.dumps(groups[args.milestone], indent=2))
    else:
        print("Verified Release 1 SHA-256, T01–T28 mapping/dependencies and V01–V12.")

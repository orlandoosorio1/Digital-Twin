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


def approved_tasks(milestone):
    original = load_plan().get(milestone)
    amendments = {
        "M05": ("P05-", "6aba085d0e88c6d6d498fd2b37a903133496336b57ae932e93213081ba668d91"),
        "M06": ("U06-", "efcc3db606ec22e539fd6b999f50647a0e6c5a8cb13f7952ad9e391fc03a9578"),
        "M07": ("F07-", "dde1797e1bd80fb4a073033818f565dd65044dc863c41036d83fe08950a48887"),
        "M08": ("W08-", "eddbf067dc864da0334498570e6ea1d3288baf2f4e1b6b75a9e4b00450c44e64"),
        "M09": ("P09-", "eb7f1852995e1bb269ab5f1400ee71a0c60fd4e9384b8fc3ece41ad627e4fadc"),
        "M10": ("P10-", "c36bc4648479aa782269eed30252b92ef117ed7e04f22f8f0a6da3e45932d5c3"),
    }
    if milestone not in amendments:
        return original
    prefix, expected = amendments[milestone]
    amendment = ROOT / "tracking" / "milestone-plans" / f"{milestone}.md"
    rows = [line for line in amendment.read_text(encoding="utf-8").splitlines()
            if line.startswith(f"| {prefix}")]
    digest = hashlib.sha256("\n".join(rows).encode("utf-8")).hexdigest()
    if digest != expected:
        raise ValueError(f"Approved {milestone} prototype task rows have changed")
    result = []
    for row in rows:
        label, prerequisites, _, acceptance = (s.strip() for s in row.strip("|").split("|"))
        task_id, title = label.split(" · ", 1)
        result.append(dict(id=task_id, title=title, acceptance=acceptance,
                           dependencies=re.findall(r"T\d{2}|[PUFW]\d{2}-\d{2}", prerequisites)))
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("milestone", nargs="?", choices=[f"M{i:02}" for i in range(1, 11)])
    args = parser.parse_args()
    if args.milestone:
        print(json.dumps(approved_tasks(args.milestone), indent=2))
    else:
        load_plan()
        print("Verified Release 1 SHA-256, T01–T28 mapping/dependencies and V01–V12.")

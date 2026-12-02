"""Recreate the named delivery review using only published records and the brief."""

import argparse
from collections import Counter, defaultdict
import hashlib
from pathlib import Path
import unittest

from brief import PORTFOLIO, PRACTICES
import test_snapshot
from test_snapshot import Export, ROOT, SNAPSHOT


def generate_review(directory, passed):
    s = Export(directory)
    active = s.active()
    members = defaultdict(list)
    assignments = {}
    for a in active:
        members[a["engagementId"]].append(a)
        assignments[a["employeeId"]] = a
    projects = {s.clients[e["clientId"]]["name"]: e for e in s.engagements.values()}

    def person(ident):
        return f"{s.employees[ident]['displayName']} ({ident})"

    def person_trace(a):
        p = s.employees[a["employeeId"]]
        dept = s.departments[p["departmentId"]]
        e = s.engagements[a["engagementId"]]
        return (f"{person(p['employeeId'])}, {p['jobTitle']} in {dept['name']}, reports to "
                f"{person(p['managerId'])}. On {e['name']}, their primary assignment is "
                f"{a['projectRole']} in {s.workstreams[a['workstreamId']]['name']}. "
                f"Their immediate delivery contact is {person(a['deliveryManagerId'])}. "
                f"The engagement delivery lead is {person(e['deliveryLeadEmployeeId'])}.")

    lines = [
        "# Independent review of the December 31, 2026 snapshot", "",
        f"**{passed} acceptance and negative tests passed** against the export with manifest SHA-256 "
        f"`{hashlib.sha256((directory / 'manifest.json').read_bytes()).hexdigest()}`.", "",
        "The matrix and individual traces below come from the dated exports. "
        "They use active primary assignments in Eastern local time. Each column uses "
        "the employee’s home department. Partners and delivery leads each occupy one roster place.", "",
        "## Reconstructed staffing matrix", "",
        "| Client | TECH | FINADV | OPS | LEGAL | CHANGE | DATA | Total |",
        "|---|---:|---:|---:|---:|---:|---:|---:|",
    ]
    for client in PORTFOLIO:
        team = members[projects[client]["engagementId"]]
        counts = Counter(s.employees[a["employeeId"]]["departmentId"] for a in team)
        cells = [counts[d] for d in PRACTICES]
        lines.append(f"| {client} | " + " | ".join(str(n) for n in [*cells, sum(cells)]) + " |")
    total = Counter(s.employees[a["employeeId"]]["departmentId"] for a in active)
    lines.extend(["| **Total** | " + " | ".join(str(total[d]) for d in PRACTICES) + f" | {len(active)} |",
                  "", "## Named employee checks", ""])
    for client in PORTFOLIO:
        team = members[projects[client]["engagementId"]]
        individual = min((a for a in team if a["workstreamId"] and
                          a["projectRole"] not in {"Workstream lead", "Team lead"}),
                         key=lambda a: a["employeeId"])
        lines.append(f"- **{client.rstrip('.')}.** {person_trace(individual)}")
    unassigned = min((p for p in s.employees.values() if p["staffingStatus"] == "presales"),
                     key=lambda p: p["employeeId"])
    assert unassigned["employeeId"] not in assignments
    lines.extend(["", f"- **Presales.** {person(unassigned['employeeId'])}, {unassigned['jobTitle']} "
                  f"in {s.departments[unassigned['departmentId']]['name']}, reports to "
                  f"{person(unassigned['managerId'])}. The roster has zero active assignments for this ID."])
    system = next(x for x in s.systems.values() if x["name"] == "Finance and billing")
    owner = s.employees[system["ownerEmployeeId"]]
    lines.append(f"- **Internal systems owner.** {person(owner['employeeId'])}, {owner['jobTitle']}, "
                 f"owns {system['name']} for {s.departments[system['ownerDepartmentId']]['name']}. "
                 f"Their line manager is {person(owner['managerId'])}. Their staffing status is "
                 f"`{owner['staffingStatus']}`.")
    e = next((e for e in projects.values()
              if s.employees[e["deliveryLeadEmployeeId"]]["managerId"] != e["partnerEmployeeId"]),
             projects["Allegheny Field Services Group"])
    lead = s.employees[e["deliveryLeadEmployeeId"]]
    a = assignments[lead["employeeId"]]
    lines.append(f"- **Engagement lead.** {person(lead['employeeId'])}, {lead['jobTitle']}, reports to "
                 f"{person(lead['managerId'])} in the permanent organization. Their primary assignment "
                 f"is {a['projectRole']} on {e['name']}. Their delivery chain ends with accountable "
                 f"partner {person(e['partnerEmployeeId'])}.")
    lines.extend(["", "## Delivery-stage review", ""])
    stage_notes = {
        "Harlan Industrial Supply Co.":
            "Two separate regional teams own the next branch wave. Migration and ledger reconciliation "
            "have separate technical and accounting leads, giving regional leads people to escalate "
            "conversion differences to before branches go live.",
        "Allegheny Field Services Group":
            "The offline synchronization team can repair queued-message handling while field validation "
            "repeats the failure on crew devices. Field operations owns rollout readiness and can hold "
            "the next wave until those tests pass.",
        "Fairmont Harbor Bancshares":
            "Finance owns the balance tie-out, Data checks source-field differences and Legal Operations "
            "routes disputed provisions to the bank’s counsel. The client sponsor and acceptance clause "
            "place conversion authorization with the bank.",
    }
    for client in list(PORTFOLIO)[:3]:
        e = projects[client]
        team = members[e["engagementId"]]
        streams = [st for st in s.workstreams.values() if st["engagementId"] == e["engagementId"]]
        spans = Counter(a["deliveryManagerId"] for a in team if a["deliveryManagerId"])
        stream_sizes = Counter(a["workstreamId"] for a in team)
        lines.extend([f"### {client}", "", e["decemberPosition"], "",
                      f"{person(e['deliveryLeadEmployeeId'])} leads delivery. "
                      f"The accountable partner and delivery lead are included in the {len(team)} people. "
                      f"The remaining {len(team) - 2} serve on {len(streams)} workstreams. "
                      f"The largest direct delivery reporting span is {max(spans.values())}.", "",
                      stage_notes[client], "",
                      "| Workstream | Accountable lead | Members | December responsibility |",
                      "|---|---|---:|---|"])
        for st in streams:
            lines.append(f"| {st['name']} | {person(st['leadEmployeeId'])} | "
                         f"{stream_sizes[st['workstreamId']]} | {st['purpose']} |")
        lines.append("")
    grades = Counter(s.employees[a["employeeId"]]["jobLevel"] for a in active)
    idle_consultants = sum(p["jobLevel"] == "consultant" and p["departmentId"] in PRACTICES
                           and p["employeeId"] not in assignments for p in s.employees.values())
    lines.extend(["## Findings resolved before publication", "",
                  "The first allocation preferred experienced contributors across all programs and "
                  "matched some delivery directors by department alone. The build was revised to "
                  "balance delivery grades and select directors whose specialties fit the project. "
                  "The independent acceptance suite now checks both conditions.", "",
                  f"The final rosters contain {grades['associate']} associates, {grades['consultant']} "
                  f"consultants, {grades['senior']} seniors, {grades['manager']} managers, "
                  f"{grades['director']} directors and {grades['partner']} partners. "
                  f"{idle_consultants} consultant-grade practice employees have no primary assignment.", "",
                  "| Engagement | Delivery lead | Permanent specialty | Client sponsor’s job |",
                  "|---|---|---|---|"])
    for client in PORTFOLIO:
        e = projects[client]
        leader = s.employees[e["deliveryLeadEmployeeId"]]
        sponsor = s.sponsors[e["sponsorId"]]
        lines.append(f"| {e['name']} | {person(leader['employeeId'])} | {leader['specialty']} | "
                     f"{sponsor['jobTitle']} |")
    lines.append("")
    lines.extend(["## Verification commands", "",
                  "Run from the project root with Python 3.11 or newer.", "",
                  "```text", "python -B -m unittest discover -s tests -v",
                  "python -B tests/review.py", "```", ""])
    return "\n".join(lines)


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("--snapshot", type=Path, default=SNAPSHOT)
    cli.add_argument("--output", type=Path, default=ROOT / "docs" / "verification.md")
    args = cli.parse_args()
    test_snapshot.SNAPSHOT = args.snapshot
    suite = unittest.defaultTestLoader.loadTestsFromModule(test_snapshot)
    outcome = unittest.TextTestRunner(verbosity=1).run(suite)
    if not outcome.wasSuccessful():
        raise SystemExit("The export failed acceptance. Review file was not replaced.")
    output = generate_review(args.snapshot, outcome.testsRun)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(output, encoding="utf-8", newline="\n")
    print(f"Wrote {args.output}")

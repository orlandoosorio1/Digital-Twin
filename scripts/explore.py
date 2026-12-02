"""Follow a person, client or engagement through the published December CSVs."""

import argparse
import csv
import json
from pathlib import Path


DEFAULT = Path(__file__).resolve().parents[1] / "data/2026-12-31"


def index(directory, table, key):
    with (directory / f"{table}.csv").open(encoding="utf-8", newline="") as source:
        return {row[key]: row for row in csv.DictReader(source)}


def covers(day, start, end):
    return start <= day and (not end or day < end)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("id", help="Employee, client or engagement ID")
    parser.add_argument("--roster", action="store_true", help="Print every engagement team member")
    parser.add_argument("--snapshot", type=Path, default=DEFAULT)
    args = parser.parse_args()
    directory = args.snapshot
    day = json.loads((directory / "manifest.json").read_text(encoding="utf-8"))["snapshotDate"]
    people = index(directory, "employees", "employeeId")
    depts = index(directory, "departments", "departmentId")
    eng = index(directory, "engagements", "engagementId")
    clients = index(directory, "clients", "clientId")
    streams = index(directory, "workstreams", "workstreamId")
    sponsors = index(directory, "sponsors", "sponsorId")
    systems = index(directory, "systems", "systemId")
    active = {}
    for a in index(directory, "assignments", "assignmentId").values():
        person, project = people[a["employeeId"]], eng[a["engagementId"]]
        if (a["isPrimary"] == "true" and covers(day, a["startDate"], a["endDate"])
                and covers(day, person["employmentStart"], person["employmentEnd"])
                and covers(day, project["startDate"], project["endDate"])):
            active[a["employeeId"]] = a

    def named(employee_id):
        return f"{people[employee_id]['displayName']} ({employee_id})" if employee_id else "—"

    def describe_project(e):
        client = clients[e["clientId"]]
        sponsor = sponsors[e["sponsorId"]]
        print(f"{e['name']} ({e['engagementId']}) | {client['name']} ({client['clientId']})")
        print(f"  Client sponsor: {sponsor['displayName']}, {sponsor['jobTitle']} ({sponsor['sponsorId']})")
        print(f"  Delivery lead: {named(e['deliveryLeadEmployeeId'])} | Accountable partner: {named(e['partnerEmployeeId'])}")
        print(f"  December position: {e['decemberPosition']}\n  Statement of work: {directory / e['sowPath']}")

    if args.id in people:
        p = people[args.id]
        print(f"{named(args.id)} | {p['jobTitle']} | {depts[p['departmentId']]['name']} ({p['departmentId']})")
        print(f"Line manager: {named(p['managerId'])} | Staffing status: {p['staffingStatus'] or '—'}")
        if p.get("officeId") or p["employmentEnd"]:
            print(f"Office: {p.get('officeId') or '—'} | Employment ended: {p['employmentEnd'] or '—'}")
        for system in systems.values():
            if system["ownerEmployeeId"] == args.id:
                print(f"Owns system: {system['name']} ({system['systemId']})")
        if args.id not in active:
            print("Active primary assignments: 0")
            return
        a = active[args.id]
        print(f"Primary assignment: {a['assignmentId']} | {a['projectRole']}")
        if a["workstreamId"]:
            stream = streams[a["workstreamId"]]
            print(f"  Workstream: {stream['name']} ({stream['workstreamId']}) | Lead: {named(stream['leadEmployeeId'])}")
        print(f"  Direct delivery contact: {named(a['deliveryManagerId'])}")
        describe_project(eng[a["engagementId"]])
        return

    if args.id not in eng and args.id not in clients:
        parser.error(f"Unknown employee, client or engagement ID: {args.id}")
    for e in eng.values():
        if args.id not in (e["engagementId"], e["clientId"]):
            continue
        describe_project(e)
        team = [a for a in active.values() if a["engagementId"] == e["engagementId"]]
        print(f"  {len(team)} primary assignees, including both engagement leaders.")
        for stream in streams.values():
            if stream["engagementId"] == e["engagementId"]:
                count = sum(a["workstreamId"] == stream["workstreamId"] for a in team)
                print(f"  {stream['workstreamId']} | {stream['name']} | {count} people | Lead: {named(stream['leadEmployeeId'])}")
        if args.roster:
            for a in team:
                p = people[a["employeeId"]]
                print(f"  {named(p['employeeId'])} | {p['departmentId']} | {a['projectRole']} | "
                      f"{a['workstreamId'] or 'engagement leadership'}")


if __name__ == "__main__":
    main()

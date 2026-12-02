"""Acceptance tests against exported records. Run via unittest discovery or directly."""

import argparse
from collections import Counter, defaultdict
import csv
from datetime import date
import hashlib
import json
from pathlib import Path
import sys
import unittest
import unicodedata

from brief import AS_OF, HEADCOUNT, PORTFOLIO, PRACTICES, STAFFED, SYSTEM_NAMES, SYSTEM_OWNERS


ROOT = Path(__file__).resolve().parents[1]
SNAPSHOT = ROOT / "data" / "2026-12-31"

PRIMARY_KEYS = {
    "departments": "departmentId", "employees": "employeeId", "systems": "systemId",
    "clients": "clientId", "sponsors": "sponsorId", "engagements": "engagementId",
    "workstreams": "workstreamId", "assignments": "assignmentId",
}


def check(condition, message):
    if not condition:
        raise AssertionError(message)


def read_csv(path):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream)
        check(reader.fieldnames and len(set(reader.fieldnames)) == len(reader.fieldnames),
              f"{path.name}: missing or duplicate headers")
        rows = list(reader)
    for line, row in enumerate(rows, 2):
        check(None not in row and None not in row.values(), f"{path.name}:{line}: malformed row")
    return rows


def key_index(rows, field):
    indexed = {}
    for row in rows:
        key = row[field]
        check(key and key.strip() == key and key not in indexed, f"empty or duplicate {field}: {key!r}")
        indexed[key] = row
    return indexed


def open_on(start, end, day=AS_OF):
    first = date.fromisoformat(start)
    last = date.fromisoformat(end) if end else date.max
    check(first < last, f"nonpositive period {start}..{end}")
    return first <= day < last


def assignment_active(row, person, engagement, day=AS_OF):
    return (row["isPrimary"] == "true" and open_on(row["startDate"], row["endDate"], day)
            and open_on(person["employmentStart"], person["employmentEnd"], day)
            and open_on(engagement["startDate"], engagement["endDate"], day))


def unique_primary(rows):
    return key_index(rows, "employeeId")


def reaches_root(rows, manager_field, root_id):
    for record_id in rows:
        visited = set()
        current = record_id
        while current != root_id:
            check(current in rows, f"{record_id}: disconnected chain at {current!r}")
            check(current not in visited, f"{record_id}: cycle at {current}")
            visited.add(current)
            current = rows[current][manager_field]


def matching_workstream(assignment, workstreams):
    stream = workstreams[assignment["workstreamId"]]
    check(stream["engagementId"] == assignment["engagementId"],
          f"{assignment['assignmentId']}: workstream belongs to a different engagement")
    return stream


def matching_sponsor(engagement, sponsors):
    sponsor = sponsors[engagement["sponsorId"]]
    check(sponsor["clientId"] == engagement["clientId"],
          f"{engagement['engagementId']}: sponsor belongs to a different client")
    return sponsor


class Export:
    def __init__(self, directory):
        self.directory = directory
        for table, field in PRIMARY_KEYS.items():
            setattr(self, table, key_index(read_csv(directory / f"{table}.csv"), field))
        self.plan = read_csv(directory / "staffing_plan.csv")

    def active(self):
        return [row for row in self.assignments.values()
                if assignment_active(row, self.employees[row["employeeId"]],
                                     self.engagements[row["engagementId"]])]


class SnapshotAcceptance(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.snapshot = Export(SNAPSHOT)

    def test_01_directory_identity_and_headcount(self):
        s = self.snapshot
        self.assertEqual(len(s.employees), 1000)
        self.assertEqual(set(s.departments), set(HEADCOUNT))
        self.assertEqual(Counter(p["departmentId"] for p in s.employees.values()), HEADCOUNT)
        for key, dept in s.departments.items():
            self.assertEqual(dept["kind"], "practice" if key in PRACTICES else "internal")
            self.assertEqual(s.employees[dept["headEmployeeId"]]["departmentId"], key)
        canonical_names = []
        for p in s.employees.values():
            for field in ("jobTitle", "jobLevel", "specialty", "displayName", "employeeId"):
                self.assertTrue(p[field].strip(), (p["employeeId"], field))
            self.assertTrue(open_on(p["employmentStart"], p["employmentEnd"]), p)
            canonical_names.append(unicodedata.normalize("NFC", " ".join(p["displayName"].split())).casefold())
        self.assertEqual(len(set(canonical_names)), len(s.employees))

    def test_02_single_root_and_reporting(self):
        s = self.snapshot
        root, = [p for p in s.employees.values() if not p["managerId"]]
        self.assertEqual(root["jobTitle"].casefold(), "managing partner")
        self.assertEqual(root["departmentId"], "EXEC")
        self.assertEqual(s.departments["EXEC"]["headEmployeeId"], root["employeeId"])
        reaches_root(s.employees, "managerId", root["employeeId"])
        spans = Counter(p["managerId"] for p in s.employees.values() if p["managerId"])
        for employee in s.employees.values():
            if employee == root:
                continue
            manager = s.employees[employee["managerId"]]
            self.assertNotIn(manager["jobLevel"], ("associate", "consultant"), manager)
            if manager["departmentId"] != employee["departmentId"]:
                self.assertEqual(manager["departmentId"], "EXEC")
                self.assertEqual(employee["employeeId"], s.departments[employee["departmentId"]]["headEmployeeId"])
        self.assertLessEqual(max(spans.values()), 20, "unusually wide permanent reporting line")

    def test_03_client_sponsors_engagements_and_primary_membership(self):
        s = self.snapshot
        self.assertEqual(len(s.clients), 7)
        self.assertEqual(len(s.engagements), 7)
        self.assertEqual(len(s.sponsors), 7)
        self.assertEqual(set(c["name"] for c in s.clients.values()), set(PORTFOLIO))
        self.assertEqual({e["clientId"] for e in s.engagements.values()}, set(s.clients))
        self.assertEqual({e["sponsorId"] for e in s.engagements.values()}, set(s.sponsors))
        self.assertFalse(set(s.employees) & set(s.sponsors))
        for row in s.sponsors.values():
            self.assertIn(row["clientId"], s.clients)
            self.assertTrue(row["jobTitle"].strip() and row["displayName"].strip())
        for e in s.engagements.values():
            name, dept, _ = PORTFOLIO[s.clients[e["clientId"]]["name"]]
            self.assertEqual(e["name"], name)
            self.assertEqual(e["leadDepartmentId"], dept)
            matching_sponsor(e, s.sponsors)
            self.assertTrue(open_on(e["startDate"], e["endDate"]))
            source = (s.directory / e["sowPath"]).resolve()
            self.assertTrue(source.is_relative_to(s.directory.resolve()))
            sow = source.read_text(encoding="utf-8")
            self.assertIn("synthetic", sow.lower())
            self.assertIn(e["name"].lower(), sow.lower())
        self.assertEqual(len({e["sowPath"] for e in s.engagements.values()}), 7)
        for a in s.assignments.values():
            person = s.employees[a["employeeId"]]
            engagement = s.engagements[a["engagementId"]]
            self.assertEqual(a["isPrimary"], "true")
            start = date.fromisoformat(a["startDate"])
            self.assertGreaterEqual(start, date.fromisoformat(engagement["startDate"]))
            self.assertGreaterEqual(start, date.fromisoformat(person["employmentStart"]))
            if a["endDate"]:
                end = date.fromisoformat(a["endDate"])
                self.assertLess(start, end)
                for bound in (person["employmentEnd"], engagement["endDate"]):
                    if bound:
                        self.assertLessEqual(end, date.fromisoformat(bound))
        rows = s.active()
        by_employee = unique_primary(rows)
        self.assertEqual(len(rows), 650)
        self.assertEqual(len(by_employee), 650)
        self.assertTrue(any(a["startDate"] == AS_OF.isoformat() for a in rows))
        self.assertTrue(any(not a["endDate"] for a in rows))

    def test_04_matrix_cells_and_statuses(self):
        s = self.snapshot
        roster = s.active()
        people = s.employees
        named = {a["employeeId"] for a in roster}
        counts = Counter((a["engagementId"], people[a["employeeId"]]["departmentId"]) for a in roster)
        self.assertEqual(Counter(people[p]["departmentId"] for p in named), STAFFED)
        all_cells = {(e, d) for e in s.engagements for d in PRACTICES}
        planned = {(p["engagementId"], p["departmentId"]): int(p["plannedCount"]) for p in s.plan}
        self.assertEqual(len(s.plan), 42)
        self.assertEqual(set(planned), all_cells)
        self.assertTrue(set(counts) <= all_cells)
        for e in s.engagements.values():
            name = s.clients[e["clientId"]]["name"]
            cells = tuple(counts[e["engagementId"], d] for d in PRACTICES)
            self.assertEqual(cells, PORTFOLIO[name][2], name)
            self.assertEqual(cells, tuple(planned[e["engagementId"], d] for d in PRACTICES))
        statuses = Counter()
        for p in people.values():
            status = p["staffingStatus"]
            statuses[status] += 1
            self.assertEqual(p["employeeId"] in named, status == "client_assigned", p)
            self.assertEqual(p["departmentId"] not in PRACTICES, status == "internal_operations", p)
        self.assertEqual(statuses, {"client_assigned": 650, "presales": 50, "between_assignments": 40,
                                    "training_or_leave": 30, "internal_operations": 230})
        self.assertEqual(sum(p["departmentId"] == "CHANGE" and p["employeeId"] not in named
                             for p in people.values()), 4)

    def test_05_owner_intent(self):
        s = self.snapshot
        self.assertEqual(len(s.systems), 12)
        for index, (name, expectation) in enumerate(zip(SYSTEM_NAMES, SYSTEM_OWNERS), 1):
            system = s.systems[f"SYS-{index:03}"]
            person = s.employees[system["ownerEmployeeId"]]
            department, title = expectation
            self.assertEqual(system["name"], name)
            self.assertIn(system["ownerDepartmentId"], s.departments)
            self.assertEqual((system["ownerDepartmentId"], person["departmentId"], person["jobTitle"]),
                             (department, department, title), name)
            self.assertTrue(system["purpose"].strip())

    def test_06_workstreams_and_delivery_hierarchy(self):
        s = self.snapshot
        members = defaultdict(dict)
        for a in s.active():
            members[a["engagementId"]][a["employeeId"]] = a
        for e in s.engagements.values():
            team = members[e["engagementId"]]
            partner_id, lead_id = e["partnerEmployeeId"], e["deliveryLeadEmployeeId"]
            self.assertNotEqual(partner_id, lead_id)
            self.assertEqual(s.employees[partner_id]["jobLevel"], "partner")
            self.assertIn(s.employees[lead_id]["jobLevel"], {"director", "partner", "manager"})
            self.assertEqual(s.employees[lead_id]["departmentId"], e["leadDepartmentId"])
            self.assertEqual(s.employees[partner_id]["departmentId"], e["leadDepartmentId"])
            self.assertEqual(team[partner_id]["projectRole"], "Accountable partner")
            self.assertEqual(team[lead_id]["projectRole"], "Delivery lead")
            self.assertEqual(team[lead_id]["deliveryManagerId"], partner_id)
            self.assertEqual(team[partner_id]["deliveryManagerId"], "")
            self.assertFalse(team[partner_id]["workstreamId"] or team[lead_id]["workstreamId"])
            reaches_root(team, "deliveryManagerId", partner_id)
            for p_id, a in team.items():
                if a["deliveryManagerId"]:
                    boss_assignment = team[a["deliveryManagerId"]]
                    self.assertLessEqual(boss_assignment["startDate"], a["startDate"],
                                         f"{p_id} joined before their delivery supervisor")
                    if boss_assignment["endDate"]:
                        self.assertLessEqual(a["endDate"] or e["endDate"], boss_assignment["endDate"])
                if p_id in (partner_id, lead_id):
                    continue
                self.assertTrue(a["projectRole"].strip())
                stream = matching_workstream(a, s.workstreams)
                employee = s.employees[p_id]
                self.assertEqual(stream["departmentId"], employee["departmentId"], (stream["name"], employee))
                self.assertIn(employee["specialty"], stream["eligibleSpecialties"].split("|"),
                              (employee["displayName"], stream["name"], employee["specialty"]))
                if p_id == stream["leadEmployeeId"]:
                    self.assertEqual(a["projectRole"], "Workstream lead")
                    self.assertEqual(a["deliveryManagerId"], lead_id)
                else:
                    manager = team[a["deliveryManagerId"]]
                    self.assertEqual(manager["workstreamId"], stream["workstreamId"])
                    self.assertIn(manager["projectRole"], {"Workstream lead", "Team lead"})
                if a["projectRole"] == "Team lead":
                    self.assertEqual(a["deliveryManagerId"], stream["leadEmployeeId"])
                    self.assertIn(employee["jobLevel"], {"senior", "manager", "director"})
                elif p_id != stream["leadEmployeeId"]:
                    self.assertEqual(a["projectRole"], stream["contributorRole"])
            if len(team) >= 150:
                spans = Counter(a["deliveryManagerId"] for a in team.values() if a["deliveryManagerId"])
                self.assertLessEqual(max(spans.values()), 28, "overloaded delivery manager")
                self.assertGreater(len({a["workstreamId"] for a in team.values() if a["workstreamId"]}), 2)
        for st in s.workstreams.values():
            lead = st["leadEmployeeId"]
            self.assertEqual(members[st["engagementId"]][lead]["workstreamId"], st["workstreamId"])
            self.assertEqual(s.employees[lead]["departmentId"], st["departmentId"])
            self.assertIn(s.employees[lead]["jobLevel"], {"senior", "manager", "director", "partner"})
            self.assertTrue(st["purpose"].strip())

    def test_07_december_delivery_evidence(self):
        s = self.snapshot
        completed = {"Harlan Industrial Supply Co.": 18, "Allegheny Field Services Group": 4,
                     "Dalton Paper & Packaging": 4, "Northline Refrigerated Transport": 1}
        scope = {"Harlan Industrial Supply Co.": 80, "Allegheny Field Services Group": 12,
                 "Dalton Paper & Packaging": 6, "Northline Refrigerated Transport": 3}
        for e in s.engagements.values():
            client = s.clients[e["clientId"]]["name"]
            self.assertTrue(e["decemberPosition"].strip() and e["nextMilestone"].strip(), e["name"])
            self.assertLessEqual(date.fromisoformat(e["statusDate"]), AS_OF)
            self.assertGreaterEqual(date.fromisoformat(e["statusDate"]), date(2026, 12, 1))
            self.assertGreater(date.fromisoformat(e["nextMilestoneDate"]), AS_OF)
            self.assertLess(date.fromisoformat(e["nextMilestoneDate"]), date.fromisoformat(e["endDate"]))
            if client in completed:
                self.assertEqual((int(e["unitsComplete"]), int(e["unitsInScope"])),
                                 (completed[client], scope[client]), client)

    def test_08_manifest_inventory_and_hashes(self):
        s = self.snapshot
        manifest = json.loads((s.directory / "manifest.json").read_text(encoding="utf-8"))
        self.assertIs(manifest["synthetic"], True)
        self.assertEqual(manifest["schemaVersion"], 1)
        self.assertEqual(manifest["snapshotDate"], AS_OF.isoformat())
        self.assertEqual(manifest["timeZone"], "America/New_York")
        self.assertEqual(manifest["quarterStart"], "2026-10-01")
        manifest_files = key_index(manifest["files"], "path")
        actual_files = {p.relative_to(s.directory).as_posix() for p in s.directory.rglob("*")
                        if p.is_file() and p != s.directory / "manifest.json"}
        self.assertEqual(set(manifest_files), actual_files)
        for relative, record in manifest_files.items():
            source = s.directory / relative
            payload = source.read_bytes()
            self.assertEqual(hashlib.sha256(payload).hexdigest(), record["sha256"], relative)
            self.assertEqual(len(payload), record["bytes"], relative)
            if source.suffix == ".csv":
                self.assertEqual(len(read_csv(source)), record["rowCount"], relative)

    def test_09_identity_seed_coverage(self):
        source = key_index(read_csv(ROOT / "data" / "names.csv"), "employeeId")
        self.assertEqual(set(source), set(self.snapshot.employees))
        for ident, person in self.snapshot.employees.items():
            self.assertEqual(person["displayName"], source[ident]["displayName"], ident)

    def test_10_teams_fit_the_december_delivery_work(self):
        s = self.snapshot
        # Check actual people against the work the client commissioned,
        # independently of each stream's own declared eligible specialties.
        needed = {
            ("Harlan Industrial Supply Co.", "East regional rollout"):
                ("OPS", {"Field operations", "Operational readiness"}),
            ("Harlan Industrial Supply Co.", "Central regional rollout"):
                ("OPS", {"Field operations", "Operational readiness"}),
            ("Harlan Industrial Supply Co.", "Product and customer migration"):
                ("DATA", {"Data migration"}),
            ("Allegheny Field Services Group", "Offline work-order synchronization"):
                ("TECH", {"Integration engineering"}),
            ("Allegheny Field Services Group", "Field validation"):
                ("TECH", {"Quality engineering"}),
            ("Fairmont Harbor Bancshares", "Loan balance reconciliation"):
                ("FINADV", {"Reconciliation", "Management accounting"}),
            ("Fairmont Harbor Bancshares", "Servicing data quality"):
                ("DATA", {"Data migration", "Data quality"}),
            ("Morrow Equipment Leasing", "Lease abstraction and exceptions"):
                ("LEGAL", {"Document review", "Contract operations"}),
        }
        teams = defaultdict(list)
        for a in s.active():
            if a["workstreamId"]:
                st = s.workstreams[a["workstreamId"]]
                client_id = s.engagements[a["engagementId"]]["clientId"]
                teams[s.clients[client_id]["name"], st["name"]].append(s.employees[a["employeeId"]])
        for team, (dept, skills) in needed.items():
            self.assertGreater(len(teams[team]), 1, team)
            for p in teams[team]:
                self.assertEqual(p["departmentId"], dept, team)
                self.assertIn(p["specialty"], skills, team)
        positions = {
            "Fairmont Harbor Bancshares": ("reconcil", "exception", "bank"),
            "Morrow Equipment Leasing": ("ambiguous", "counsel"),
            "Bellford Home & Hardware": ("pilot", "january"),
        }
        for e in s.engagements.values():
            for fragment in positions.get(s.clients[e["clientId"]]["name"], ()):
                self.assertIn(fragment, e["decemberPosition"].casefold(), e["engagementId"])

    def test_11_practice_grade_mix_and_leadership_fit(self):
        s = self.snapshot
        active = {a["employeeId"] for a in s.active()}
        for dept in PRACTICES:
            practice = [p for p in s.employees.values() if p["departmentId"] == dept]
            levels = {p["jobLevel"] for p in practice if p["employeeId"] in active}
            self.assertTrue({"associate", "consultant", "senior"} <= levels, (dept, levels))
        self.assertTrue(any(p["jobLevel"] == "consultant" and p["departmentId"] in PRACTICES
                            and p["employeeId"] not in active for p in s.employees.values()))
        focused_work = {
            "Plant cost accounting reset": {"Management accounting", "Reconciliation"},
            "Fleet maintenance integration": {"Integration engineering"},
            "Lease-file review": {"Document review", "Contract operations"},
            "Distribution supervisor training": {"Learning design", "Change adoption"},
        }
        for e in s.engagements.values():
            lead = s.employees[e["deliveryLeadEmployeeId"]]
            source = s.directory / e["sowPath"]
            sponsor = s.sponsors[e["sponsorId"]]
            self.assertIn(sponsor["displayName"], source.read_text(encoding="utf-8"))
            if e["name"] in focused_work:
                self.assertIn(lead["specialty"], focused_work[e["name"]], (e["name"], lead["jobTitle"]))


class FailureAndBoundaryFixtures(unittest.TestCase):
    def test_duplicate_active_assignment(self):
        base = dict(employeeId="EMP-fixture", isPrimary="true", startDate="2026-11-01", endDate="")
        person = dict(employmentStart="2025-01-03", employmentEnd="")
        project = dict(startDate="2026-06-01", endDate="2027-01-01")
        rows = [dict(base, assignmentId="A-1"), dict(base, assignmentId="A-2")]
        with self.assertRaisesRegex(AssertionError, "duplicate employeeId"):
            unique_primary(a for a in rows if assignment_active(a, person, project))

    def test_manager_cycle(self):
        rows = {"MP": {"managerId": ""}, "A": {"managerId": "B"}, "B": {"managerId": "A"}}
        with self.assertRaisesRegex(AssertionError, "cycle"):
            reaches_root(rows, "managerId", "MP")

    def test_cross_engagement_workstream(self):
        bad = dict(assignmentId="A", engagementId="E1", workstreamId="W")
        with self.assertRaisesRegex(AssertionError, "different engagement"):
            matching_workstream(bad, {"W": dict(engagementId="E2")})

    def test_cross_client_sponsor(self):
        bad = dict(engagementId="E1", sponsorId="S2", clientId="C1")
        with self.assertRaisesRegex(AssertionError, "different client"):
            matching_sponsor(bad, {"S2": dict(clientId="C2")})

    def test_effective_dates(self):
        p = dict(employmentStart="2026-10-01", employmentEnd="")
        e = dict(startDate="2026-10-01", endDate="2027-02-01")
        a = dict(isPrimary="true", startDate="2026-12-01", endDate="")
        self.assertFalse(assignment_active(dict(a, endDate="2026-12-29"), p, e))
        self.assertFalse(assignment_active(dict(a, endDate="2026-12-31"), p, e))
        self.assertTrue(assignment_active(dict(a, startDate="2026-12-31"), p, e))
        self.assertFalse(assignment_active(dict(a, startDate="2027-01-01"), p, e))
        self.assertTrue(assignment_active(a, p, e))
        self.assertFalse(assignment_active(a, p, e, date(2027, 2, 1)))
        self.assertFalse(assignment_active(a, dict(p, employmentEnd="2026-12-31"), e))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(add_help=False)
    parser.add_argument("--snapshot", type=Path, default=SNAPSHOT)
    args, remaining = parser.parse_known_args()
    SNAPSHOT = args.snapshot
    unittest.main(argv=[sys.argv[0], *remaining], verbosity=2)

"""Verify the consulting firm's source records against independently frozen answers.

Only the Python standard library, the fixture files, and the QA oracle are used.
Set FIXTURES_ROOT when fixtures are mounted separately from the repository.
"""

import csv
import hashlib
import json
import os
import re
import unittest
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path


TESTS = Path(__file__).resolve().parents[2]
FIXTURES = Path(os.environ.get("FIXTURES_ROOT", TESTS.parent / "fixtures"))
ORACLE = json.loads((TESTS / "oracles" / "consulting-v1.json").read_text(encoding="utf-8"))
FIRM = FIXTURES / "consulting-v1"
HISTORY = FIXTURES / "renewal-v1"


def register(path):
    with path.open(encoding="utf-8", newline="") as source:
        rows = {}
        for row in csv.DictReader(source):
            key = row["id"]
            if not key or key in rows:
                raise AssertionError(f"{path.name} line {len(rows) + 2} has invalid or repeated ID {key!r}")
            rows[key] = row
        return rows


def active_on(grant, on):
    return grant["validFrom"] <= on and (not grant["validTo"] or on < grant["validTo"])


class ConsultingSourceAnswers(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.manifest = json.loads((FIRM / "manifest.json").read_text(encoding="utf-8"))
        cls.documents = {doc["id"]: doc for doc in cls.manifest["documents"]}
        cls.tables = {
            doc_id.removeprefix("doc:"): register(FIRM / doc["relativePath"])
            for doc_id, doc in cls.documents.items() if doc["mediaType"] == "text/csv"
        }
        cls.people = cls.tables["people"]
        cls.departments = cls.tables["departments"]
        cls.apps = cls.tables["applications"]

    def department(self, person_id):
        return self.departments[self.people[person_id]["departmentId"]]["name"]

    def test_source_documents_match_the_snapshot(self):
        self.assertEqual(self.manifest["alias"], "consulting-v1")
        self.assertEqual(self.manifest["schemaVersion"], 2)
        self.assertEqual(self.manifest["asOf"], ORACLE["asOf"])
        self.assertEqual(len(self.manifest["documents"]), len(self.documents))
        canonical = {k: v for k, v in self.manifest.items() if k != "datasetSha256"}
        encoded = json.dumps(canonical, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode()
        self.assertEqual(hashlib.sha256(encoded).hexdigest(), self.manifest["datasetSha256"])
        for doc_id, doc in self.documents.items():
            with self.subTest(document=doc_id):
                self.assertEqual(hashlib.sha256((FIRM / doc["relativePath"]).read_bytes()).hexdigest(),
                                 doc["sha256"])

    def test_workforce_distribution_and_active_profiles(self):
        self.assertEqual(len(self.people), ORACLE["people"])
        self.assertEqual(len(self.departments), len(ORACLE["departmentHeadcounts"]))
        self.assertEqual(Counter(self.department(p) for p in self.people), ORACLE["departmentHeadcounts"])
        self.assertEqual(len({row["office"] for row in self.people.values()}), ORACLE["offices"])
        for person, row in self.people.items():
            with self.subTest(person=person):
                self.assertEqual(row["status"].lower(), "active")
                self.assertLessEqual(date.fromisoformat(row["startDate"]), date.fromisoformat(ORACLE["asOf"]))
                for field in ("displayName", "office", "jobFamily", "jobTitle", "responsibility"):
                    self.assertTrue(row[field].strip(), field)

    def test_manager_chains_reach_the_chief_executive(self):
        managers = {person: row["managerId"] for person, row in self.people.items()}
        roots = [person for person, manager in managers.items() if not manager]
        self.assertEqual(len(roots), 1, roots)
        chief = roots[0]
        self.assertEqual(self.department(chief), "Executive Office")
        self.assertIn("board", self.people[chief]["responsibility"].lower())
        self.assertEqual(len(managers) - len(roots), ORACLE["employeesWithEmployeeManager"])
        for person in managers:
            chain = set()
            current = person
            while current != chief:
                self.assertIn(current, managers, f"Missing manager on chain from {person}")
                self.assertNotIn(current, chain, f"Cycle on chain from {person}")
                chain.add(current)
                current = managers[current]

    def test_application_names_and_accountable_owners(self):
        self.assertEqual(set(self.apps), set(ORACLE["applicationOwners"]))
        for app, (name, owner_dept) in ORACLE["applicationOwners"].items():
            with self.subTest(application=app):
                row = self.apps[app]
                self.assertEqual(row["name"], name)
                self.assertEqual(self.department(row["ownerId"]), owner_dept)
                for field in ("purpose", "vendor", "kind", "typicalUsers"):
                    self.assertTrue(row[field].strip(), field)
        for dependency in self.tables["dependencies"].values():
            self.assertIn(dependency["consumerId"], self.apps)
            self.assertIn(dependency["providerId"], self.apps)
            self.assertNotEqual(dependency["consumerId"], dependency["providerId"])
            self.assertTrue(dependency["purpose"].strip())

    def test_original_paid_hosts_map_to_the_same_people(self):
        historical_people = register(HISTORY / "people.csv")
        historical_seats = register(HISTORY / "assignments.csv")
        historical_manifest = json.loads((HISTORY / "manifest.json").read_text(encoding="utf-8"))
        seats = self.tables["host-seats"].values()
        self.assertEqual(len(seats), ORACLE["paidMeetHosts"])
        self.assertEqual({s["historicalSeatId"] for s in seats}, set(historical_seats))
        self.assertEqual({s["personId"] for s in seats}, set(historical_people))
        self.assertEqual(len(set(self.people) - set(historical_people)), ORACLE["meetEligibleWithoutPaidSeat"])
        for row in seats:
            with self.subTest(seat=row["id"]):
                person = row["personId"]
                self.assertEqual(row["historicalPersonId"], person)
                self.assertEqual(row["applicationId"], "app:meet")
                self.assertIn(row["historicalDataset"], ("renewal-v1", historical_manifest["datasetSha256"]))
                self.assertEqual(historical_seats[row["historicalSeatId"]]["personId"], person)
                self.assertEqual(self.people[person]["displayName"], historical_people[person]["displayName"])
        self.assertNotIn(ORACLE["onboarding"]["excludedPaidHost"], historical_people)
        self.assertIn(ORACLE["onboarding"]["hostId"], historical_people)

    def test_grants_reference_active_people_and_explain_why(self):
        users = defaultdict(set)
        for row in self.tables["grants"].values():
            person, app = row["personId"], row["applicationId"]
            self.assertIn(person, self.people)
            self.assertIn(app, self.apps)
            self.assertTrue(row["role"].strip(), row["id"])
            self.assertTrue(row["reason"].strip(), row["id"])
            start = date.fromisoformat(row["validFrom"])
            end = date.fromisoformat(row["validTo"]) if row["validTo"] else None
            if end:
                self.assertLess(start, end, row["id"])
            if active_on(row, ORACLE["asOf"]):
                users[app].add(person)
        self.assertEqual(set(users), set(self.apps))
        self.assertEqual(users["app:meet"], set(self.people))
        self.assertEqual(users["app:workspace"], set(self.people))
        self.assertIn(ORACLE["onboarding"]["personId"], users["app:delivery"])
        self.assertLess(len(users["app:financials"]), len(self.people))
        self.assertLess(len(users["app:delivery"]), len(self.people))

    def test_privileged_access_belongs_to_the_correct_function(self):
        restricted = {
            ("app:people", "hr-administrator"): "People & HR",
            ("app:financials", "invoice-poster"): "Finance, Legal & Procurement",
            ("app:identity", "identity-administrator"): "Internal IT & Security",
        }
        assignments = defaultdict(set)
        for row in self.tables["grants"].values():
            if active_on(row, ORACLE["asOf"]):
                assignments[row["applicationId"], row["role"]].add(row["personId"])
        for permission, department in restricted.items():
            with self.subTest(permission=permission):
                people = assignments[permission]
                self.assertTrue(people, f"No current holders for {permission}")
                self.assertEqual({self.department(person) for person in people}, {department})
                self.assertNotIn(ORACLE["onboarding"]["personId"], people)
        self.assertEqual(assignments["app:meet", "named-host"],
                         {seat["personId"] for seat in self.tables["host-seats"].values()})
        self.assertEqual(assignments["app:meet", "attendee"], set(self.people))
        self.assertIn(ORACLE["onboarding"]["personId"], assignments["app:delivery", "contributor"])

    def linked(self, root, registers):
        # Walk only source record-to-record links. Shared app, project-code strings
        # and employee identities never establish provenance on their own.
        allowed = {key for name in registers for key in self.tables[name]}
        adjacent = defaultdict(set)
        for row in self.tables["record-links"].values():
            a, b = row["fromId"], row["toId"]
            if a in allowed and b in allowed:
                adjacent[a].add(b)
        visited = {root}
        stack = [root]
        while stack:
            node = stack.pop()
            for neighbor in adjacent[node] - visited:
                visited.add(neighbor)
                stack.append(neighbor)
        return visited

    def test_hire_is_connected_to_distinct_records_and_a_real_grant(self):
        spec = ORACLE["onboarding"]
        person = spec["personId"]
        self.assertEqual(self.department(person), spec["department"])
        self.assertEqual(self.tables["hires"][spec["root"]]["personId"], person)
        registers = ("hires", "tickets", "access-events", "schedules", "learning", "sessions", "grants")
        connected = self.linked(spec["root"], registers)
        apps = set()
        for name in registers:
            rows = [row for key, row in self.tables[name].items() if key in connected]
            self.assertTrue(rows, f"Missing linked {name} record for {person}")
            apps.update(row["applicationId"] for row in rows)
            if name in ("hires", "grants"):
                self.assertTrue(any(row["personId"] == person for row in rows), name)
        self.assertTrue(set(spec["requiredApps"]).issubset(apps), apps)
        sessions = [row for key, row in self.tables["sessions"].items() if key in connected]
        self.assertIn(person, {r["personId"] for r in sessions})
        self.assertIn(spec["hostId"], {r["personId"] for r in sessions})
        records = {key: row for name in registers for key, row in self.tables[name].items()}
        stages = {
            r["relationship"]: (r["fromId"], r["toId"])
            for r in self.tables["record-links"].values() if r["fromId"] in connected
        }
        for action in ("REQUESTED_EQUIPMENT", "AUTHORIZED_ACCESS", "SCHEDULED"):
            self.assertEqual(stages[action][0], spec["root"], action)
        for first, second in (("AUTHORIZED_ACCESS", "GRANTED"), ("SCHEDULED", "ASSIGNED_LEARNING"),
                              ("ASSIGNED_LEARNING", "COMPLETED_BY"), ("SCHEDULED", "INVITED"),
                              ("INVITED", "ATTENDED"), ("ATTENDED", "ATTENDED_SESSION"),
                              ("ATTENDED_SESSION", "HOSTED_WITH")):
            self.assertEqual(stages[first][1], stages[second][0], (first, second))
        for action in ("REQUESTED_EQUIPMENT", "GRANTED", "ASSIGNED_LEARNING", "COMPLETED_BY",
                       "INVITED", "ATTENDED"):
            self.assertEqual(records[stages[action][1]]["personId"], person, action)
        self.assertIn(stages["GRANTED"][1], self.tables["grants"])
        paid_seat = self.tables["host-seats"][stages["HOSTED_WITH"][1]]
        self.assertEqual(paid_seat["personId"], spec["hostId"])
        for action in ("REQUESTED_EQUIPMENT", "AUTHORIZED_ACCESS", "SCHEDULED", "ASSIGNED_LEARNING",
                       "COMPLETED_BY", "INVITED", "ATTENDED"):
            predecessor, successor = stages[action]
            self.assertLessEqual(date.fromisoformat(records[predecessor]["occurredOn"]),
                                 date.fromisoformat(records[successor]["occurredOn"]), action)

    def test_invoice_matches_approved_time_and_signed_rate(self):
        spec = ORACLE["billing"]
        invoice = self.tables["invoices"][spec["root"]]
        self.assertEqual(invoice["projectCode"], spec["projectCode"])
        self.assertEqual(invoice["applicationId"], "app:financials")
        self.assertEqual(int(invoice["minutes"]), spec["billedMinutes"])
        self.assertEqual(int(invoice["amountCents"]), spec["postedCents"])
        connected = self.linked(spec["root"], ("invoices", "time", "rates", "projects", "opportunities"))
        links = self.tables["record-links"].values()
        billed = {r["toId"] for r in links if r["fromId"] == spec["root"] and r["relationship"] == "BILLS_TIME"}
        matched = [self.tables["time"][key] for key in billed]
        self.assertTrue(matched)
        self.assertTrue(all(row["status"].lower() == "approved" for row in matched), matched)
        self.assertTrue(all(row["projectCode"] == spec["projectCode"] for row in matched))
        for row in matched:
            approvers = {r["toId"] for r in links if r["fromId"] == row["id"] and r["relationship"] == "APPROVED_BY"}
            self.assertTrue(approvers, row["id"])
            for approver in approvers:
                self.assertIn(approver, self.people)
                self.assertNotEqual(approver, row["personId"])
                self.assertTrue(any(grant["personId"] == approver and grant["applicationId"] == "app:engagements"
                                    and grant["role"] == "time-approver" and active_on(grant, row["occurredOn"])
                                    for grant in self.tables["grants"].values()), approver)
        self.assertEqual(sum(int(row["minutes"]) for row in matched), spec["approvedMinutes"])
        self.assertTrue(any(k not in connected and r["status"].lower() != "approved"
                            for k, r in self.tables["time"].items()), "Missing excluded time")
        self.assertEqual(connected.intersection(self.tables["rates"]), {spec["rateId"]})
        self.assertTrue(set(self.tables["rates"]) - connected, "Missing excluded rate")
        projects = connected.intersection(self.tables["projects"])
        staffing = {r["toId"] for r in links if r["fromId"] in projects and r["relationship"] == "STAFFED_BY"}
        self.assertGreater(len({self.department(person) for person in staffing}), 1)
        self.assertTrue(any(r["status"].lower() == "won" for key, r in self.tables["opportunities"].items()
                            if key in connected))
        rate = self.tables["rates"][spec["rateId"]]
        self.assertEqual(int(rate["rateCents"]), spec["rateCentsPerHour"])
        clause = self.documents[spec["sowDocument"]]
        self.assertIn((spec["sowSection"], spec["rateId"]),
                      {(s["locator"], s["factId"]) for s in clause["sections"]})
        section_text = (FIRM / clause["relativePath"]).read_text(encoding="utf-8")
        section = re.search(rf"(?ms)^## §{spec['sowSection']} [^\n]*\n(.*?)(?=^## §|\Z)", section_text)
        self.assertIsNotNone(section, clause["relativePath"])
        excerpt = section[1].strip("\n")
        expected_digest = next(s["excerptSha256"] for s in clause["sections"] if s["locator"] == spec["sowSection"])
        self.assertEqual(hashlib.sha256(excerpt.encode()).hexdigest(), expected_digest)
        fields = dict(re.findall(r"(?m)^- (\w+): (.+)$", excerpt))
        self.assertEqual(fields["id"], spec["rateId"])
        self.assertEqual(int(fields["rateCents"]), spec["rateCentsPerHour"])
        self.assertEqual(fields["currency"], "USD")
        self.assertEqual(fields["projectCode"], spec["projectCode"])
        self.assertEqual(fields["status"].lower(), "signed")
        for row in matched:
            self.assertLessEqual(date.fromisoformat(fields["signedOn"]), date.fromisoformat(row["occurredOn"]))
            self.assertLessEqual(date.fromisoformat(fields["validFrom"]), date.fromisoformat(row["occurredOn"]))
            self.assertLess(date.fromisoformat(row["occurredOn"]), date.fromisoformat(fields["validTo"]))
        approved_minutes = sum(int(row["minutes"]) for row in matched)
        supported_cents, remainder = divmod(approved_minutes * int(rate["rateCents"]), 60)
        self.assertEqual(remainder, 0)
        self.assertEqual(supported_cents, spec["supportedCents"])
        self.assertEqual(int(invoice["amountCents"]) - supported_cents, spec["overchargeCents"])


if __name__ == "__main__":
    unittest.main()

"""Acceptance tests for release 2: the baseline is unchanged and the operating layer agrees with itself.

Run via unittest discovery or directly, optionally with --snapshot pointing at another release 2 build.
"""

import argparse
from collections import Counter, defaultdict
from datetime import date, timedelta
from decimal import Decimal
import hashlib
import json
from pathlib import Path
import sys
import unittest
import warnings

from brief import AS_OF, PRACTICES
import scenario_answers
from test_snapshot import ROOT, key_index, open_on, read_csv


BASELINE = ROOT / "data" / "2026-12-31"
RELEASE = ROOT / "data" / "2026-12-31-r2"
QUARTER_START = date(2026, 10, 1)
UNCHANGED = ("clients.csv", "departments.csv", "sponsors.csv", "staffing_plan.csv", "workstreams.csv")
ADDED_COLUMNS = {
    "employees.csv": ["officeId"],
    "engagements.csv": ["billingType", "contractValueUsd", "rateDiscountPct", "paymentTermsDays", "workEnvironment"],
    "systems.csv": ["vendor", "capability", "tier", "pricingModel", "annualCostUsd", "seatsPurchased",
                    "renewalDate", "noticeDays", "cancelByDate"],
}
LEVELS = ("executive", "partner", "director", "manager", "senior", "consultant", "associate", "professional")
DUPLICATE_CAPABILITIES = {"Video meetings": {"Video meetings", "Marketing video meetings"},
                          "E-signature": {"E-signature", "HR and procurement e-signature"}}
OWN_SIGN_IN = {"Identity and access", "Marketing video meetings", "HR and procurement e-signature", "Survey tool",
               "Industry research subscription"}
UNIT_MILESTONES = {"ENG-002": "W", "ENG-004": "P", "ENG-006": "D"}
ORPHANED = {"EMP-001003", "EMP-001008", "EMP-001013", "EMP-001020", "EMP-001027", "EMP-001033"}
APPLIES_TO = {"all", "department", "department_kind", "practice_level", "specialty", "engagement", "workstream"}


def tables(directory: Path) -> dict[str, list[dict[str, str]]]:
    return {path.name: read_csv(path) for path in sorted(directory.glob("*.csv"))}


def stops_cycle(edges):
    """Return a system on a loop of hard dependencies, or None."""
    graph = defaultdict(set)
    for system, needed in edges:
        graph[system].add(needed)
    state = {}

    def visit(node):
        state[node] = "open"
        for nxt in graph[node]:
            if state.get(nxt) == "open" or (nxt not in state and visit(nxt)):
                return True
        state[node] = "done"
        return False

    for node in list(graph):
        if node not in state and visit(node):
            return node
    return None


def invoice_status(issued: date, due: date, paid: date | None, day: date = AS_OF) -> str:
    if issued > day:
        return "scheduled"
    if paid and paid <= day:
        return "paid"
    return "overdue" if due < day else "open"


class WorkingDays:
    def __init__(self, holidays: set[date], origin: date = date(2025, 1, 1), span: int = 1500) -> None:
        self.origin = origin
        self.holidays = holidays
        self.cumulative = [0]
        for n in range(span):
            day = origin + timedelta(days=n)
            self.cumulative.append(self.cumulative[-1] + self.working(day))

    def working(self, day: date) -> bool:
        return day.weekday() < 5 and day not in self.holidays

    def count(self, start: date, end: date) -> int:
        return self.cumulative[(end - self.origin).days] - self.cumulative[(start - self.origin).days]

    def after(self, day: date, n: int) -> date:
        """The nth working day after day."""
        while n:
            day += timedelta(days=1)
            n -= self.working(day)
        return day

    def on_or_before(self, day: date) -> date:
        while not self.working(day):
            day -= timedelta(days=1)
        return day


def three_figures(value: Decimal, up: bool) -> int:
    """Three significant figures, rounded up or to the nearest, as in the README."""
    unit = Decimal(10) ** (len(str(int(value))) - 3)
    steps = (value / unit).to_integral_value(rounding="ROUND_CEILING" if up else "ROUND_HALF_UP")
    return int(steps * unit)


class ReleaseTwo(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.base = tables(BASELINE)
        cls.t = tables(RELEASE)
        t = cls.t
        cls.people = key_index(t["employees.csv"], "employeeId")
        cls.engagements = key_index(t["engagements.csv"], "engagementId")
        cls.streams = key_index(t["workstreams.csv"], "workstreamId")
        cls.systems = key_index(t["systems.csv"], "systemId")
        cls.by_name = {s["name"]: s for s in cls.systems.values()}
        cls.rates = {r["jobLevel"]: r for r in t["rate_card.csv"]}
        cls.days = WorkingDays({date.fromisoformat(h["date"]) for h in t["holidays.csv"]})
        cls.employed = {p for p, row in cls.people.items() if open_on(row["employmentStart"], row["employmentEnd"])}
        cls.leavers = {p for p in cls.people if p not in cls.employed}
        cls.active = {}
        for a in t["assignments.csv"]:
            end = a["endDate"] or cls.engagements[a["engagementId"]]["endDate"]
            if a["employeeId"] in cls.employed and open_on(a["startDate"], end):
                cls.active[a["employeeId"]] = a

    def period(self, a: dict[str, str]) -> tuple[date, date]:
        return date.fromisoformat(a["startDate"]), date.fromisoformat(a["endDate"] or self.engagements[a["engagementId"]]["endDate"])

    def hours_by_level(self, engagement_id: str, start: date, end: date) -> Counter[str]:
        hours: Counter[str] = Counter()
        for a in self.t["assignments.csv"]:
            if a["engagementId"] == engagement_id:
                first, last = self.period(a)
                first, last = max(first, start), min(last, end)
                if first < last:
                    hours[self.people[a["employeeId"]]["jobLevel"]] += self.days.count(first, last) * 8
        return hours

    def fees(self, hours: Counter[str], discount: int = 0) -> Decimal:
        charges = (Decimal(h) * int(self.rates[level]["billRateUsd"]) for level, h in hours.items())
        return sum(charges, Decimal(0)) * (100 - discount) / 100

    def test_01_baseline_unchanged(self):
        for name in UNCHANGED:
            self.assertEqual((RELEASE / name).read_bytes(), (BASELINE / name).read_bytes(), name)
        for name, added in ADDED_COLUMNS.items():
            old, new = self.base[name], self.t[name]
            self.assertEqual(list(new[0]), list(old[0]) + added, name)
            key = next(iter(old[0]))
            current = key_index(new, key)
            for row in old:
                self.assertEqual({k: current[row[key]][k] for k in row}, row, (name, row[key]))
        baseline_people = {p["employeeId"] for p in self.base["employees.csv"]}
        self.assertEqual(self.employed, baseline_people)
        self.assertEqual(len(self.systems), 30)
        old_assignments = {a["assignmentId"]: a for a in self.base["assignments.csv"]}
        current_assignments = key_index(self.t["assignments.csv"], "assignmentId")
        self.assertTrue(old_assignments.keys() <= current_assignments.keys(), "Missing baseline assignment")
        for a in self.t["assignments.csv"]:
            if a["assignmentId"] in old_assignments:
                self.assertEqual(a, old_assignments[a["assignmentId"]])
            else:
                self.assertIn(a["employeeId"], self.leavers, a)
        for e in self.engagements.values():
            old_sow = (BASELINE / e["sowPath"]).read_text(encoding="utf-8")
            self.assertTrue((RELEASE / e["sowPath"]).read_text(encoding="utf-8").startswith(old_sow), e["sowPath"])

    def test_02_leavers(self):
        self.assertEqual(len(self.leavers), 35)
        names = {r["displayName"].casefold() for r in read_csv(ROOT / "data" / "names.csv")}
        titles = defaultdict(set)
        for p in self.base["employees.csv"]:
            titles[p["jobTitle"]].add((p["jobLevel"], p["departmentId"], p["specialty"]))
        for pid in self.leavers:
            p = self.people[pid]
            self.assertNotIn(p["displayName"].casefold(), names, pid)
            self.assertEqual(p["staffingStatus"], "", pid)
            start, end = date.fromisoformat(p["employmentStart"]), date.fromisoformat(p["employmentEnd"])
            self.assertTrue(QUARTER_START < end <= AS_OF, pid)
            self.assertGreater((end - start).days, 365, pid)
            self.assertIn((p["jobLevel"], p["departmentId"], p["specialty"]), titles[p["jobTitle"]], pid)
            boss = self.people[p["managerId"]]
            self.assertIn(p["managerId"], self.employed, pid)
            self.assertEqual(boss["departmentId"], p["departmentId"], pid)
            self.assertLess(LEVELS.index(boss["jobLevel"]), LEVELS.index(p["jobLevel"]) if p["jobLevel"] != "professional"
                            else len(LEVELS), pid)
        names_all = [p["displayName"].casefold() for p in self.people.values()]
        self.assertEqual(len(names_all), len(set(names_all)))
        leads = {a["workstreamId"]: a for a in self.t["assignments.csv"] if a["projectRole"] == "Workstream lead"}
        for a in self.t["assignments.csv"]:
            if a["employeeId"] not in self.leavers:
                continue
            p, stream, e = self.people[a["employeeId"]], self.streams[a["workstreamId"]], self.engagements[a["engagementId"]]
            self.assertEqual(stream["engagementId"], a["engagementId"])
            self.assertEqual(a["endDate"], p["employmentEnd"])
            self.assertGreaterEqual(a["startDate"], max(e["startDate"], p["employmentStart"], leads[stream["workstreamId"]]["startDate"]))
            self.assertLess(a["startDate"], a["endDate"])
            self.assertEqual(stream["departmentId"], p["departmentId"])
            self.assertIn(p["specialty"], stream["eligibleSpecialties"].split("|"))
            self.assertEqual((a["projectRole"], a["deliveryManagerId"], a["isPrimary"]),
                             (stream["contributorRole"], stream["leadEmployeeId"], "true"))
        practice_leavers = [p for p in self.leavers if self.people[p]["departmentId"] in PRACTICES]
        on_work = {a["employeeId"] for a in self.t["assignments.csv"] if a["employeeId"] in self.leavers}
        self.assertTrue(0 < len(on_work) < len(practice_leavers))

    def test_03_offices(self):
        offices = key_index(self.t["offices.csv"], "officeId")
        self.assertEqual(Counter(o["kind"] for o in offices.values()), {"headquarters": 1, "office": 3, "remote": 1})
        counts = Counter(self.people[p]["officeId"] for p in self.employed)
        self.assertEqual(set(counts), set(offices))
        self.assertTrue(all(n >= 100 for n in counts.values()), counts)
        headquarters = next(o for o, row in offices.items() if row["kind"] == "headquarters")
        for p in self.people.values():
            self.assertIn(p["officeId"], offices)
            if p["departmentId"] == "EXEC":
                self.assertEqual(p["officeId"], headquarters)

    def test_no_billable_hours(self) -> None:
        estimate = self.fees(Counter(), discount=10) * Decimal("1.05")
        self.assertEqual(estimate, Decimal(0))

    def test_04_rates_and_commercial_terms(self):
        self.assertEqual(set(self.rates), set(LEVELS))
        billable = [level for level in LEVELS if self.rates[level]["billRateUsd"]]
        self.assertEqual(billable, ["partner", "director", "manager", "senior", "consultant", "associate"])
        for upper, lower in zip(billable, billable[1:]):
            for field in ("billRateUsd", "costRateUsd"):
                self.assertGreater(int(self.rates[upper][field]), int(self.rates[lower][field]))
        for level in billable:
            self.assertGreaterEqual(int(self.rates[level]["billRateUsd"]), 1.8 * int(self.rates[level]["costRateUsd"]))
        for eid, e in self.engagements.items():
            sow = (RELEASE / e["sowPath"]).read_text(encoding="utf-8")
            basis = sow.split("## Commercial basis\n\n", 1)[1]
            value = int(e["contractValueUsd"])
            start, end = date.fromisoformat(e["startDate"]), date.fromisoformat(e["endDate"])
            self.assertIn(e["paymentTermsDays"], {"30", "45", "60"})
            self.assertIn(f"net {e['paymentTermsDays']} days", basis)
            self.assertIn(e["workEnvironment"], {"firm", "client"})
            provider = "the client" if e["workEnvironment"] == "client" else "Osorio Consulting Group"
            self.assertIn(f"Working environment: {provider} provides the accounts and devices", basis, eid)
            if e["billingType"] == "time_and_materials":
                self.assertTrue(basis.startswith("Time and materials"), eid)
                discount = int(e["rateDiscountPct"])
                self.assertTrue(0 < discount <= 15)
                self.assertIn(f"discounted by {discount}%", basis, eid)
                estimate = self.fees(self.hours_by_level(eid, start, end), discount) * Decimal("1.05")
                self.assertEqual(value, three_figures(estimate, up=True), eid)
                self.assertIn(f"Not-to-exceed value: ${value:,}", basis)
            else:
                self.assertEqual(e["billingType"], "fixed_fee")
                self.assertTrue(basis.startswith("Fixed fee"), eid)
                self.assertEqual(e["rateDiscountPct"], "")
                estimate = self.fees(self.hours_by_level(eid, start, end)) * Decimal("1.05")
                self.assertEqual(value, three_figures(estimate, up=False), eid)
                self.assertIn(f"Fixed fee: ${value:,}", basis)

    def test_05_milestones_and_invoices(self):
        milestones = key_index(self.t["billing_milestones.csv"], "milestoneId")
        invoices = self.t["invoices.csv"]
        billed = defaultdict(Decimal)
        by_milestone = Counter(i["milestoneId"] for i in invoices if i["milestoneId"])
        for i in invoices:
            billed[i["engagementId"]] += Decimal(i["amountUsd"])
        for eid, e in self.engagements.items():
            mine = [m for m in milestones.values() if m["engagementId"] == eid]
            sow = (RELEASE / e["sowPath"]).read_text(encoding="utf-8")
            self.assertIn(f"## Scope\n\n{e['scope']}\n", sow, eid)
            printed_milestones = [line for line in sow.splitlines() if line.startswith("| ")
                                  and line != "| Milestone | Planned date | Amount |"]
            self.assertCountEqual(printed_milestones, [
                f"| {m['name']} | {m['plannedDate']} | ${int(m['amountUsd']):,} |" for m in mine
            ], eid)
            self.assertLessEqual(billed[eid], int(e["contractValueUsd"]), eid)
            if e["billingType"] == "time_and_materials":
                self.assertEqual(mine, [])
                continue
            self.assertEqual(sum(int(m["amountUsd"]) for m in mine), int(e["contractValueUsd"]), eid)
            for m in mine:
                self.assertEqual(m["status"] == "achieved", bool(m["achievedDate"]), m)
                self.assertEqual(by_milestone[m["milestoneId"]], int(m["status"] == "achieved"), m)
                if m["achievedDate"]:
                    self.assertLessEqual(date.fromisoformat(m["achievedDate"]), AS_OF)
            if eid in UNIT_MILESTONES:
                units = [m for m in mine if m["milestoneId"].split("-")[2].startswith(UNIT_MILESTONES[eid])]
                self.assertEqual(len(units), int(e["unitsInScope"]), eid)
                self.assertEqual(sum(m["status"] == "achieved" for m in units), int(e["unitsComplete"]), eid)
        months = defaultdict(list)
        for i in invoices:
            e = self.engagements[i["engagementId"]]
            issued, due = date.fromisoformat(i["issueDate"]), date.fromisoformat(i["dueDate"])
            paid = date.fromisoformat(i["paidDate"]) if i["paidDate"] else None
            self.assertEqual(due, issued + timedelta(days=int(e["paymentTermsDays"])), i["invoiceId"])
            self.assertEqual(i["status"], invoice_status(issued, due, paid), i["invoiceId"])
            self.assertTrue(self.days.working(issued), i["invoiceId"])
            if paid:
                self.assertTrue(self.days.working(paid) and paid >= due - timedelta(days=5), i["invoiceId"])
            if i["basis"] == "milestone":
                m = milestones[i["milestoneId"]]
                self.assertEqual(m["engagementId"], i["engagementId"], i["invoiceId"])
                self.assertEqual(Decimal(i["amountUsd"]), int(m["amountUsd"]))
                self.assertEqual(issued, self.days.after(date.fromisoformat(m["achievedDate"]), 2), i["invoiceId"])
                continue
            self.assertEqual(i["basis"], "time")
            first, last = date.fromisoformat(i["periodStart"]), date.fromisoformat(i["periodEnd"])
            hours = self.hours_by_level(i["engagementId"], max(first, date.fromisoformat(e["startDate"])), last)
            self.assertEqual(int(i["billedHours"]), sum(hours.values()), i["invoiceId"])
            self.assertEqual(Decimal(i["amountUsd"]), self.fees(hours, int(e["rateDiscountPct"])), i["invoiceId"])
            self.assertEqual(issued, self.days.after(last - timedelta(days=1), 3), i["invoiceId"])
            months[i["engagementId"]].append(first)
        for eid, e in self.engagements.items():
            if e["billingType"] == "time_and_materials":
                first = date.fromisoformat(e["startDate"]).replace(day=1)
                expected = (AS_OF.year - first.year) * 12 + AS_OF.month - first.month + 1
                self.assertEqual(sorted(months[eid]), sorted(set(months[eid])))
                self.assertEqual(len(months[eid]), expected, eid)
        self.assertIn("overdue", {i["status"] for i in invoices})
        self.assertIn("scheduled", {i["status"] for i in invoices})

    def test_06_system_catalog(self):
        ids = sorted(self.systems)
        self.assertEqual(ids, [f"SYS-{n:03d}" for n in range(1, 31)])
        self.assertEqual(len(self.by_name), 30)
        capabilities = defaultdict(set)
        for s in self.systems.values():
            owner = self.people[s["ownerEmployeeId"]]
            self.assertIn(s["ownerEmployeeId"], self.employed, s["name"])
            self.assertEqual(owner["departmentId"], s["ownerDepartmentId"], s["name"])
            self.assertIn(s["tier"], {"1", "2", "3"})
            self.assertTrue(s["vendor"].strip() and s["capability"].strip() and s["purpose"].strip())
            cost = int(s["annualCostUsd"])
            self.assertGreater(cost, 0)
            if s["pricingModel"] == "flat":
                self.assertEqual(s["seatsPurchased"], "")
            else:
                self.assertIn(s["pricingModel"], {"per_user", "per_device"})
                self.assertEqual(cost % int(s["seatsPurchased"]), 0, s["name"])
            if s["vendor"] == "Built in-house":
                self.assertEqual((s["renewalDate"], s["noticeDays"], s["cancelByDate"]), ("", "", ""))
            else:
                renewal = date.fromisoformat(s["renewalDate"])
                self.assertGreater(renewal, AS_OF, s["name"])
                self.assertGreater(int(s["noticeDays"]), 0)
                self.assertEqual(s["cancelByDate"], self.days.on_or_before(
                    renewal - timedelta(days=int(s["noticeDays"]))).isoformat(), s["name"])
            capabilities[s["capability"]].add(s["name"])
        self.assertEqual({c: n for c, n in capabilities.items() if len(n) > 1}, DUPLICATE_CAPABILITIES)
        spend = sum(int(s["annualCostUsd"]) for s in self.systems.values())
        self.assertTrue(2000 * len(self.employed) <= spend <= 4000 * len(self.employed), spend)

    def test_07_dependencies_and_engagement_needs(self):
        identity = self.by_name["Identity and access"]["systemId"]
        hard = []
        for d in self.t["system_dependencies.csv"]:
            self.assertIn(d["systemId"], self.systems)
            self.assertIn(d["dependsOnSystemId"], self.systems)
            self.assertNotEqual(d["systemId"], d["dependsOnSystemId"])
            self.assertIn(d["effect"], {"stops", "slows"})
            self.assertTrue(d["note"].strip())
            if d["effect"] == "stops":
                hard.append((d["systemId"], d["dependsOnSystemId"]))
        self.assertIsNone(stops_cycle(hard))
        signs_in = {s for s, needed in hard if needed == identity}
        self.assertEqual({self.systems[s]["name"] for s in set(self.systems) - signs_in}, OWN_SIGN_IN)
        keys = Counter()
        for n in self.t["engagement_systems.csv"]:
            e = self.engagements[n["engagementId"]]
            self.assertIn(n["systemId"], self.systems)
            self.assertIn(n["effect"], {"stops", "slows"})
            self.assertTrue(n["reason"].strip())
            if n["workstreamId"]:
                self.assertEqual(self.streams[n["workstreamId"]]["engagementId"], n["engagementId"])
            if e["workEnvironment"] == "client":
                self.assertEqual(n["effect"], "slows", n)
            keys[n["engagementId"], n["workstreamId"], n["systemId"]] += 1
        self.assertEqual(max(keys.values()), 1)
        self.assertEqual({e for e, _, _ in keys}, set(self.engagements))
        held = {(a["employeeId"], a["systemId"]) for a in self.t["system_access.csv"]}
        for pid, a in self.active.items():
            for n in self.t["engagement_systems.csv"]:
                if n["engagementId"] == a["engagementId"] and n["workstreamId"] in ("", a["workstreamId"]):
                    self.assertIn((pid, n["systemId"]), held, (pid, n["systemId"]))

    def test_08_access_follows_policy(self):
        departments = key_index(self.t["departments.csv"], "departmentId")
        rules = defaultdict(list)
        values = {
            "department": set(departments), "department_kind": {"practice", "internal"}, "practice_level": set(LEVELS),
            "specialty": {p["specialty"] for p in self.people.values()}, "engagement": set(self.engagements),
            "workstream": set(self.streams), "all": {""},
        }
        for r in self.t["access_policy.csv"]:
            self.assertIn(r["systemId"], self.systems)
            self.assertIn(r["appliesTo"], APPLIES_TO)
            self.assertIn(r["value"], values[r["appliesTo"]], r)
            rules[r["systemId"]].append((r["appliesTo"], r["value"]))
        self.assertEqual(set(rules), set(self.systems))

        def grants(p, applies, value):
            a = self.active.get(p["employeeId"])
            return {
                "all": True, "department": p["departmentId"] == value, "specialty": p["specialty"] == value,
                "department_kind": departments[p["departmentId"]]["kind"] == value,
                "practice_level": p["departmentId"] in PRACTICES and p["jobLevel"] == value,
                "engagement": bool(a) and a["engagementId"] == value, "workstream": bool(a) and a["workstreamId"] == value,
            }[applies]

        expected = {(pid, s) for pid in self.employed for s, rs in rules.items()
                    if any(grants(self.people[pid], *rule) for rule in rs)}
        rows = self.t["system_access.csv"]
        actual = {(a["employeeId"], a["systemId"]) for a in rows if a["employeeId"] in self.employed}
        self.assertEqual(len(actual), len([a for a in rows if a["employeeId"] in self.employed]))
        self.assertEqual(actual, expected)
        self.assertEqual({a["employeeId"] for a in rows if a["employeeId"] in self.leavers}, ORPHANED)
        held = Counter(s for _, s in actual)
        for a in rows:
            p = self.people[a["employeeId"]]
            if a["lastActiveDate"]:
                seen = date.fromisoformat(a["lastActiveDate"])
                self.assertLessEqual(seen, AS_OF)
                self.assertGreaterEqual(a["lastActiveDate"], p["employmentStart"], a)
                if p["employmentEnd"]:
                    self.assertLess(seen, date.fromisoformat(p["employmentEnd"]))
        for s in self.systems.values():
            if s["pricingModel"] == "per_user":
                self.assertGreaterEqual(int(s["seatsPurchased"]), held[s["systemId"]], s["name"])
        # Remote staff reach firm sign-in systems through the tunnel, so they used it at least as recently.
        tunnel = self.by_name["Remote access"]["systemId"]
        own = {self.by_name[n]["systemId"] for n in OWN_SIGN_IN}
        dates = defaultdict(dict)
        for a in rows:
            dates[a["employeeId"]][a["systemId"]] = a["lastActiveDate"]
        for pid in self.employed:
            if self.people[pid]["officeId"] == "OFF-REM":
                other = [d for sid, d in dates[pid].items() if sid not in own | {tunnel} and d]
                self.assertGreaterEqual(dates[pid].get(tunnel, ""), max(other, default=""), pid)

    def test_09_manifest(self):
        manifest = json.loads((RELEASE / "manifest.json").read_text(encoding="utf-8"))
        self.assertEqual((manifest["schemaVersion"], manifest["release"]), (2, 2))
        self.assertEqual((manifest["snapshotDate"], manifest["quarterStart"]), (AS_OF.isoformat(), QUARTER_START.isoformat()))
        self.assertEqual((manifest["currency"], manifest["hoursPerWorkingDay"]), ("USD", 8))
        self.assertIs(manifest["synthetic"], True)
        records = key_index(manifest["files"], "path")
        actual = {p.relative_to(RELEASE).as_posix() for p in RELEASE.rglob("*") if p.is_file() and p.name != "manifest.json"}
        self.assertEqual(set(records), actual)
        for path, record in records.items():
            payload = (RELEASE / path).read_bytes()
            self.assertNotIn(b"\r\n", payload, path)
            self.assertEqual((hashlib.sha256(payload).hexdigest(), len(payload)), (record["sha256"], record["bytes"]), path)
            if path.endswith(".csv"):
                self.assertEqual(len(self.t[path]), record["rowCount"], path)

    def test_10_scenario_answer_key(self):
        key = scenario_answers.answer(RELEASE)
        committed = json.loads(scenario_answers.ANSWER_KEY.read_text(encoding="utf-8"))
        self.assertEqual(key, committed, "Answer key is stale. Regenerate it with tests/scenario_answers.py --write.")
        self.assertEqual(scenario_answers.report(key), scenario_answers.REPORT.read_text(encoding="utf-8"))
        definitions = json.loads(scenario_answers.DEFINITIONS.read_text(encoding="utf-8"))
        for spec in definitions["scenarios"]:
            got, expect = key["scenarios"][spec["id"]], spec["expect"]
            if spec["type"] == "savings":
                actions = defaultdict(list)
                for f in got["findings"]:
                    actions[f["action"]].append(f["system"])
                for action, field in (("retire", "retire"), ("right_size", "rightSize"), ("cancel", "cancel")):
                    self.assertEqual(sorted(actions[action]), expect[field], (spec["id"], action))
                self.assertEqual([a["employeeId"] for a in got["orphanedAccounts"]], expect["orphanedAccounts"])
                self.assertTrue(0.15 <= got["shareOfSpend"] <= 0.20, got["shareOfSpend"])
                self.assertEqual(sorted(f["system"] for f in got["findings"] if f["requiresAccessChange"]),
                                 expect["requiresAccessChange"])
                for f in got["findings"]:
                    self.assertLessEqual(f["savingKeepingAccessUsd"], f["annualSavingUsd"], f["system"])
                continue
            for status in ("stopped", "slowed", "unaffected"):
                found = sorted(e for e, row in got["engagements"].items() if row["status"] == status)
                self.assertEqual(found, expect[status], (spec["id"], status))
            self.assertEqual(sorted(e for e, row in got["engagements"].items() if row["milestonesAtRisk"]),
                             expect["milestonesAtRisk"], spec["id"])
            self.assertEqual(sorted({d["engagementId"] for d in got["invoicesDelayed"]}), expect["invoicesDelayed"], spec["id"])
            for system, spare in expect.get("fallbacks", {}).items():
                self.assertEqual(got["fallbacks"].get(system), spare, spec["id"])

    def test_missing_outage_bill_rate(self) -> None:
        release = scenario_answers.Release(RELEASE)
        for level, (_, cost) in release.rates.items():
            release.rates[level] = (None, cost)
        definitions = json.loads(scenario_answers.DEFINITIONS.read_text(encoding="utf-8"))
        case = next(s for s in definitions["scenarios"] if s["id"] == "S1")
        with self.assertRaisesRegex(ValueError, r"Missing bill rate for \w+"):
            scenario_answers.outage(release, case, definitions["assumptions"])

    def test_billing_issue_dates_and_face_value(self) -> None:
        result = json.loads(scenario_answers.ANSWER_KEY.read_text(encoding="utf-8"))["scenarios"]["S4"]
        self.assertIn("Which invoices would be issued late, and what is their combined face value?", result["question"])
        scheduled = {row["invoiceId"]: row for row in self.t["invoices.csv"]
                     if row["status"] == "scheduled" and "2027-01-04" <= row["issueDate"] <= "2027-01-08"}
        delayed = result["invoicesDelayed"]
        self.assertCountEqual([row["invoiceId"] for row in delayed], list(scheduled))
        self.assertEqual(len(delayed), 4)
        for row in delayed:
            invoice = scheduled[row["invoiceId"]]
            self.assertEqual(row["issueDate"], invoice["issueDate"])
            self.assertEqual(row["newIssueDate"], "2027-01-11")
            self.assertEqual(Decimal(str(row["amountUsd"])), Decimal(invoice["amountUsd"]))
        face_value = sum(Decimal(row["amountUsd"]) for row in scheduled.values())
        self.assertEqual(face_value, Decimal("15772348.80"))
        self.assertEqual(Decimal(str(result["totals"]["billingDelayedUsd"])), face_value)

    def test_savings_preserve_capabilities(self) -> None:
        # Reconstruct the approved six proposals from the published rows, independently of the evaluator.
        review = json.loads(scenario_answers.ANSWER_KEY.read_text(encoding="utf-8"))["scenarios"]["S7"]
        findings = {self.by_name[f["system"]]["systemId"]: f for f in review["findings"]}
        holders, recent = defaultdict(set), defaultdict(set)
        for row in self.t["system_access.csv"]:
            if row["employeeId"] in self.employed:
                holders[row["systemId"]].add(row["employeeId"])
                if row["lastActiveDate"] >= "2026-10-02":
                    recent[row["systemId"]].add(row["employeeId"])

        unrestricted, protected, changes = {}, {}, set()
        for sid in ("SYS-004", "SYS-023", "SYS-024"):
            system = self.systems[sid]
            seats = int(system["seatsPurchased"])
            price = Decimal(system["annualCostUsd"]) / seats
            target = (11 * len(recent[sid]) + 9) // 10
            self.assertEqual(findings[sid]["targetSeats"], target)
            unrestricted[sid] = (seats - target) * price
            protected[sid] = (seats - max(len(holders[sid]), target)) * price
            if target < len(holders[sid]):
                changes.add(sid)

        for sid, keep, count, overlap, extra in (("SYS-017", "SYS-016", 90, 90, 0),
                                                  ("SYS-021", "SYS-020", 42, 0, 37)):
            source, replacement = self.systems[sid], self.systems[keep]
            self.assertEqual(source["capability"], replacement["capability"])
            self.assertEqual(findings[sid]["keep"], replacement["name"])
            self.assertEqual(len(holders[sid]), count)
            self.assertEqual(len(holders[sid] & holders[keep]), overlap)
            capacity = int(replacement["seatsPurchased"])
            price = Decimal(replacement["annualCostUsd"]) / capacity
            for people, amounts, field in ((recent[sid], unrestricted, "seatsToBuy"),
                                           (holders[sid], protected, "seatsToBuyKeepingAccess")):
                needed = len(holders[keep] | people)
                purchases = max(0, needed - capacity)
                self.assertEqual(purchases, extra)
                self.assertEqual(findings[sid][field], purchases)
                amounts[sid] = int(source["annualCostUsd"]) - purchases * price
            if holders[sid] - holders[keep] - recent[sid]:
                changes.add(sid)

        research = self.systems["SYS-029"]
        self.assertEqual((len(holders["SYS-029"]), len(recent["SYS-029"])), (38, 0))
        self.assertEqual([sid for sid, system in self.systems.items()
                          if system["capability"] == research["capability"]], ["SYS-029"])
        unrestricted["SYS-029"] = int(research["annualCostUsd"])
        protected["SYS-029"] = 0
        changes.add("SYS-029")

        self.assertEqual(set(findings), set(protected))
        self.assertEqual(changes, {"SYS-023", "SYS-024", "SYS-029"})
        for sid, finding in findings.items():
            self.assertEqual(finding["accountHolders"], len(holders[sid]), sid)
            self.assertEqual(finding["annualSavingUsd"], unrestricted[sid], sid)
            self.assertEqual(finding["savingKeepingAccessUsd"], protected[sid], sid)
            self.assertIs(finding["requiresAccessChange"], sid in changes, sid)
        self.assertEqual(sum(unrestricted.values()), 521220)
        self.assertEqual(sum(protected.values()), 271860)
        self.assertEqual(review["annualSavingUsd"], sum(unrestricted.values()))
        self.assertEqual(review["savingKeepingAccessUsd"], sum(protected.values()))

    def test_inactive_holder_needs_a_replacement_seat(self) -> None:
        # In the published pair everyone lacking an equivalent account happens to be active.
        release = scenario_answers.Release(RELEASE)
        account = next(a for a in release.access if a["systemId"] == "SYS-021" and a["employeeId"] in self.employed)
        account["lastActiveDate"] = ""
        assumptions = json.loads(scenario_answers.DEFINITIONS.read_text(encoding="utf-8"))["assumptions"]
        review = scenario_answers.savings(release, assumptions)
        finding = next(f for f in review["findings"] if f["system"] == self.systems["SYS-021"]["name"])
        self.assertEqual((finding.get("seatsToBuy"), finding.get("seatsToBuyKeepingAccess")), (36, 37))
        self.assertEqual((finding["annualSavingUsd"], finding["savingKeepingAccessUsd"]), (10800, 10500))
        self.assertTrue(finding["requiresAccessChange"])

    def test_11_realism(self):
        key = scenario_answers.answer(RELEASE)
        for name, c in key["realism"]["checks"].items():
            if not c["withinRange"]:
                warnings.warn(f"{name} is {c['value']}, outside {c['low']} to {c['high']}")


class OperatingFixtures(unittest.TestCase):
    def test_dependency_loop(self):
        self.assertIsNone(stops_cycle([("A", "B"), ("B", "C")]))
        self.assertIsNotNone(stops_cycle([("A", "B"), ("B", "C"), ("C", "A")]))

    def test_invoice_status_boundaries(self):
        issued, due = date(2026, 11, 16), date(2026, 12, 31)
        self.assertEqual(invoice_status(issued, due, None), "open")
        self.assertEqual(invoice_status(issued, due - timedelta(days=1), None), "overdue")
        self.assertEqual(invoice_status(issued, due, due), "paid")
        self.assertEqual(invoice_status(issued, due, due + timedelta(days=1)), "open")
        self.assertEqual(invoice_status(date(2027, 1, 4), date(2027, 2, 3), None), "scheduled")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(add_help=False)
    parser.add_argument("--snapshot", type=Path, default=RELEASE)
    args, remaining = parser.parse_known_args()
    RELEASE = args.snapshot
    unittest.main(argv=[sys.argv[0], *remaining], verbosity=2)

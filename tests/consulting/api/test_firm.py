"""HTTP contract tests against a real graph with both immutable datasets."""

import csv
import json
import os
from pathlib import Path
import sys
from urllib.parse import urlencode
import unittest

from neo4j import GraphDatabase
from runtime.migrate import apply_migrations
from runtime.seed import publish_snapshot
from runtime.sources import load_snapshot

TESTS = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(TESTS / "api"))
from api_fixture import ApiFixture, api_server


class FirmAPI(unittest.TestCase):
    fetch = ApiFixture.fetch

    @classmethod
    def setUpClass(cls):
        root = Path(os.getenv("FIXTURES_ROOT", "/fixtures"))
        cls.source = root / "consulting-v1"
        with GraphDatabase.driver(os.environ["NEO4J_URI"], auth=None) as driver:
            database = os.getenv("NEO4J_DATABASE", "neo4j")
            apply_migrations(driver, database, Path("/migrations"))
            legacy = load_snapshot(root / "renewal-v1")
            expanded = load_snapshot(cls.source)
            publish_snapshot(driver, database, legacy)
            publish_snapshot(driver, database, expanded)
        cls.base = cls.enterClassContext(api_server(root))
        cls.ds, cls.legacy = expanded.ds, legacy.ds
        cls.prefix = "/api/v1/datasets/" + cls.ds
        cls.firm = cls.prefix + "/firm"
        cls.answers = json.loads((TESTS / "oracles/consulting-v1.json").read_bytes())
        with (cls.source / "people.csv").open(encoding="utf-8", newline="") as source:
            cls.people = sorted(csv.DictReader(source), key=lambda p: (p["displayName"], p["id"]))

    def test_aliases_guards_and_schema(self):
        self.assertEqual(self.fetch("/api/v1/snapshot")["ds"], self.legacy)
        self.assertEqual(self.fetch("/api/v1/snapshot?alias=consulting-v1")["ds"], self.ds)
        self.fetch("/api/v1/datasets/" + self.legacy + "/firm", expected=404)
        for path in ("/people", "/people/P1000", "/portfolio", "/requirements/req:training/paths",
                     "/impact?providerAppId=app:meet&capability=named-host&on=2027-04-01"):
            self.fetch(self.prefix + path, expected=404)
        self.fetch("/api/v1/cases/conferencing-renewal?alias=consulting-v1", expected=404)
        self.fetch(self.prefix + "/scenarios", body=dict(contractId="contract:meet-host",
                   windowId="window:meet-2026-q3", requestedSeats=120), expected=404)
        self.assertEqual(self.fetch("/openapi.json"), json.loads(Path("/app/openapi.json").read_bytes()))

    def test_pages_filters_and_tied_names(self):
        ids = []
        for page in range(1, 21):
            data = self.fetch(self.firm + f"/people?pageSize=50&page={page}")
            self.assertEqual(data["total"], self.answers["people"])
            self.assertEqual(data["page"], page)
            ids.extend(p["id"] for p in data["people"])
        self.assertEqual(ids, [p["id"] for p in self.people])
        first = self.people[0]
        filters = dict(q=first["displayName"].swapcase(), department=first["departmentId"],
                       jobFamily=first["jobFamily"], office=first["office"])
        hits = self.fetch(self.firm + "/people?" + urlencode(filters))
        self.assertIn(first["id"], [p["id"] for p in hits["people"]])
        self.assertEqual(self.fetch(self.firm + "/people?q=absent-employee")["total"], 0)
        self.assertEqual(self.fetch(self.firm + "/people?page=51")["people"], [])
        for args in ("page=0", "pageSize=51"):
            self.fetch(self.firm + "/people?" + args, expected=422)

    def test_profiles_catalog_and_cohorts(self):
        catalog = self.fetch(self.firm)
        self.assertEqual(catalog["headcount"], self.answers["people"])
        self.assertEqual({d["name"]: d["headcount"] for d in catalog["departments"]},
                         self.answers["departmentHeadcounts"])
        self.assertEqual({a["id"] for a in catalog["applications"]}, self.answers["applicationOwners"].keys())
        meet = self.fetch(self.firm + "/applications/app:meet")
        self.assertEqual(meet["paidHostSeats"], self.answers["paidMeetHosts"])
        self.assertEqual(meet["peopleWithAccess"], self.answers["people"])
        self.assertEqual({r["role"]: r["people"] for r in meet["roles"]},
                         {"attendee": self.answers["people"], "named-host": self.answers["paidMeetHosts"]})
        self.assertTrue(all(d["consumer"]["id"] == "app:meet" or d["provider"]["id"] == "app:meet"
                            for d in meet["dependencies"]))
        profile = self.fetch(self.firm + "/people/P1000")
        manager = self.fetch(self.firm + "/people/" + profile["manager"]["id"])
        self.assertEqual(manager["displayName"], profile["manager"]["displayName"])
        self.assertEqual(profile["hostSeats"], [])
        self.assertTrue(all(g["reason"] and g["evidenceIds"] for g in profile["grants"]))
        profile = self.fetch(self.firm + "/people/P091")
        self.assertEqual(profile["hostSeats"][0]["historicalDataset"], self.legacy)

    def test_trace_sources_and_amounts(self):
        onboarding = self.fetch(self.firm + "/journeys/onboarding")
        self.assertSetEqual({s["application"]["id"] for s in onboarding["steps"]},
                            set(self.answers["onboarding"]["requiredApps"]))
        links = [l for step in onboarding["steps"] for l in step["links"]]
        self.assertEqual([l["targetKind"] for l in links if l["relationship"] == "GRANTED"], ["grant"])
        self.assertEqual([l["targetName"] for l in links if l["relationship"] == "HOSTED_WITH"], ["S091"])
        order = [s["id"] for s in onboarding["steps"]]
        for earlier, later in (("schedule:induction", "learning:assigned"),
                               ("learning:assigned", "learning:completed"),
                               ("session:induction", "attendance:induction")):
            self.assertLess(order.index(earlier), order.index(later))
        billing = self.fetch(self.firm + "/journeys/billing")
        check = billing["billing"]
        for key in ("postedCents", "approvedMinutes", "supportedCents", "billedMinutes"):
            self.assertEqual(check[key], self.answers["billing"][key])
        self.assertEqual(check["differenceCents"], self.answers["billing"]["overchargeCents"])
        steps = {s["id"]: s for s in billing["steps"]}
        self.assertIn("ev:sow:1", steps["rate:standard"]["evidenceIds"])
        self.assertNotIn("time:pending", steps)
        self.assertNotIn("rate:other", steps)
        for trace in (onboarding, billing):
            for step in trace["steps"]:
                for anchor in step["evidenceIds"]:
                    evidence = self.fetch(self.prefix + "/evidence/" + anchor + "?factId=" + step["id"])
                    self.assertIn(step["id"], evidence["factIds"])
                    self.assertIn(evidence["excerpt"].encode(), self.fetch(evidence["documentUrl"], raw=True))
        self.fetch(self.prefix + "/evidence/ev:sow:1?factId=rate:other", expected=422)
        self.fetch("/api/v1/datasets/" + self.legacy + "/evidence/ev:sow:1", expected=404)

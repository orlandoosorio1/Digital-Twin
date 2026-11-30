"""Verify the simulated outage against the original assignment and roster records."""

import csv
from urllib.parse import urlencode

from api_fixture import ApiFixture


class OutageAPI(ApiFixture):
    def impact(self, *, ds=None, provider="app:meet", capability="named-host", on="2027-04-01", expected=200):
        query = urlencode(dict(providerAppId=provider, capability=capability, on=on))
        return self.fetch(self.dataset(ds) + "/impact?" + query, expected=expected)

    def test_active_exercise_links_people_to_the_original_sources(self):
        with (self.original / "assignments.csv").open() as source:
            seat_holders = {row["id"]: row["personId"] for row in csv.DictReader(source)}
        with (self.original / "training-roster.csv").open() as source:
            required = {row["assignmentId"] for row in csv.DictReader(source)}
        with (self.original / "release-attestations.csv").open() as source:
            released = {row["assignmentId"] for row in csv.DictReader(source)}
        result = self.impact()
        self.assertEqual(result["asOf"], "2026-11-15")
        self.assertEqual(result["on"], "2027-04-01")
        program, = result["workflows"]
        self.assertEqual(program["consumerName"], "Client Academy")
        self.assertEqual(program["ownerId"], "P091")
        self.assertEqual(program["edges"][-1]["evidenceIds"], ["ev:training-runbook:3"])
        people = result["people"]
        self.assertEqual(len(people), 150)
        self.assertEqual({p["id"] for p in people}, set(seat_holders.values()))
        by_status = {}
        for person in people:
            for assignment in person["assignments"]:
                by_status.setdefault(assignment["hostStatus"], set()).add(person["id"])
                self.assertEqual(assignment["evidenceIds"], ["ev:assignments:" + assignment["id"]])
        self.assertEqual(by_status["confirmed"], {seat_holders[s] for s in required - released})
        self.assertEqual(by_status["disputed"], {seat_holders[s] for s in required & released})
        ada = next(p for p in people if p["id"] == "P121")
        original_ids = {ref for a in ada["assignments"][0]["assertions"] for ref in a["evidenceIds"]}
        self.assertEqual(original_ids, {"ev:training-roster:roster:S121", "ev:release-attestations:release:S121"})

    def test_date_and_capability_boundaries(self):
        for params in ({"on": "2026-12-31"}, {"on": "2028-01-01"}, {"ds": self.other_ds}):
            with self.subTest(params=params):
                result = self.impact(**params)
                self.assertEqual(result["workflows"], [])
                self.assertEqual(len(result["people"]), 150)
                self.assertTrue(all(s["hostStatus"] == "assigned_only" for p in result["people"] for s in p["assignments"]))
        for params in ({"provider": "app:academy"}, {"capability": "unassigned-capability"}):
            with self.subTest(params=params):
                result = self.impact(**params)
                self.assertEqual(result["workflows"], [])
                self.assertEqual(result["people"], [])
        self.impact(on="not-a-date", expected=422)
        self.impact(ds="0" * 64, expected=404)
        self.impact(provider="app:missing", expected=404)

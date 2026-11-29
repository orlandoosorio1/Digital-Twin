"""V05 and V07. Verify seat-level dispositions, source anchors and owner authority."""

from datetime import date

from decision_cases import add_assertions, expire_clearance, partial_observation, revise_rows
from decision_db import DecisionDatabase
from runtime.access import classify_access
from runtime.activity import measure_activity


def active_conflict(pack):
    partial_observation(pack, 1)
    add_assertions(pack, "training-roster.csv", "roster", ["S097"])


class AccessDecisions(DecisionDatabase):
    def access(self, ds):
        def read_decisions(tx):
            activity = measure_activity(tx, ds)
            return classify_access(tx, ds, activity, date(2026, 11, 15), date(2027, 1, 1))
        return self.read(read_decisions)

    def test_exact_disjoint_groups_owners_and_individual_source_refs(self):
        access = self.access(self.ds)
        expected = self.oracle["access"]
        population = []
        for group in ("protected", "cleared", "pending"):
            ids = access[group + "Ids"]
            self.assertEqual(ids, expected[group + "Ids"])
            self.assertEqual(access[group + "Count"], expected[group + "Count"])
            self.assertEqual([s["seatId"] for s in access["seats"] if s["disposition"] == group], ids)
            population.extend(ids)
        self.assertEqual(len(set(population)), self.oracle["inventory"]["assignments"])
        self.assertEqual(len(population), len(set(population)))
        seats = {row["seatId"]: row for row in access["seats"]}
        for row in self.oracle["individualEvidence"]:
            with self.subTest(seat=row["seatId"]):
                seat = seats[row["seatId"]]
                self.assertEqual(seat["activity"], row["activity"])
                self.assertEqual(seat["disposition"], row["disposition"])
                self.assertTrue(set(row["anchors"]).issubset(seat["evidenceIds"]), seat)
        for seat_id in expected["pendingIds"]:
            self.assertEqual(seats[seat_id]["ownerId"], expected["reviewOwnerId"])
            self.assertTrue(seats[seat_id]["question"], seat_id)
        self.assertEqual(len({seats[id_]["reason"] for id_ in ("S121", "S122", "S148")}), 3)

    def test_duplicate_protection_and_active_conflict(self):
        ds = self.publish_variant(add_assertions, "training-roster.csv", "roster", ["S001"])
        actual = self.access(ds)
        for key, value in self.oracle["edgeCases"]["addSecondProtectionToActiveSeat"].items():
            self.assertEqual(actual[key], value, key)

        ds = self.publish_variant(active_conflict)
        actual = self.access(ds)
        seat = next(row for row in actual["seats"] if row["seatId"] == "S097")
        self.assertEqual(seat["disposition"], "protected")
        self.assertTrue(seat["conflict"])
        self.assertTrue({"ev:training-roster:roster:S097", "ev:release-attestations:release:S097"}
                        .issubset(seat["evidenceIds"]))

    def test_six_additional_clearances_and_expiration(self):
        six = self.oracle["edgeCases"]["sixNewClearances"]
        ds = self.publish_variant(add_assertions, "release-attestations.csv", "release", six["additionalSeatIds"])
        actual = self.access(ds)
        for key in ("pendingCount", "protectedCount", "clearedCount"):
            self.assertEqual(actual[key], six[key], key)
        self.assertTrue(set(six["additionalSeatIds"]).issubset(actual["clearedIds"]))
        self.assertTrue(set(six["stillPending"]).issubset(actual["pendingIds"]))

        expired = self.oracle["edgeCases"]["expireS097ClearanceBeforeRenewal"]
        actual = self.access(self.publish_variant(expire_clearance))
        self.assertIn(expired["seatId"], actual["pendingIds"])
        self.assertEqual(actual["clearedCount"], expired["clearedCount"])

    def test_clearance_requires_full_year_and_knowledge_by_cutoff(self):
        for field, value in (("validTo", "2027-12-31"), ("assertedOn", "2026-11-16")):
            def revise(pack):
                def set_value(rows):
                    row = next(r for r in rows if r["assignmentId"] == "S097")
                    row[field] = value
                revise_rows(pack, "release-attestations.csv", set_value)
            with self.subTest(field=field):
                actual = self.access(self.publish_variant(revise))
                self.assertIn("S097", actual["pendingIds"])
                self.assertEqual(actual["clearedCount"], 23)

    def test_partial_zero_with_clearance_still_needs_review(self):
        actual = self.access(self.publish_variant(partial_observation, 0))
        self.assertIn("S097", actual["pendingIds"])
        self.assertEqual(actual["clearedCount"], 23)

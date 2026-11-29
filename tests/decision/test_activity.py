"""V04. Prove coverage and activity independently with real scoped observations."""

import unittest
from unittest.mock import Mock

from decision_cases import changed_snapshot, partial_observation, revise_rows
from decision_db import DecisionDatabase
from runtime.activity import measure_activity


class SeatActivity(DecisionDatabase):
    def test_original_population_and_ratios(self):
        result = self.read(measure_activity, self.ds)
        expected = self.oracle["activity"]
        for key in ("confirmedActiveSeats", "completeZeroSeats", "unknownSeats", "completeCoverage",
                    "confirmedActivePerAssigned", "activeAmongFullyObserved"):
            self.assertEqual(result[key], expected[key], key)
        for name, group in (("active", "activeIds"), ("inactive", "completeZeroIds"), ("unknown", "unknownIds")):
            self.assertCountEqual([s["seatId"] for s in result["seats"] if s["activity"] == name], expected[group])
        self.assertEqual(len(result["seats"]), self.oracle["inventory"]["assignments"])

    def test_partial_zero_and_positive(self):
        for case in self.oracle["edgeCases"]["partialObservation"]:
            with self.subTest(events=case["events"]):
                ds = self.publish_variant(partial_observation, case["events"])
                result = self.read(measure_activity, ds)
                seat = next(seat for seat in result["seats"] if seat["seatId"] == "S097")
                self.assertEqual(seat["activity"], case["activity"])
                self.assertEqual(seat["coverage"], "partial")
                self.assertEqual(result["completeCoverage"], {"numerator": 146, "denominator": 150})
                self.assertEqual(result["activeAmongFullyObserved"], {"numerator": 90, "denominator": 146})
                self.assertEqual(result["confirmedActiveSeats"], 90 + case["events"])

    def test_duplicate_observation_pair_is_invalid(self):
        def duplicate(pack):
            revise_rows(pack, "usage.csv", lambda rows: rows.append({**rows[0], "id": "obs:duplicate:S001"}))
        with self.assertRaisesRegex(ValueError, "S001"):
            changed_snapshot(duplicate)


class ActivityInputValidation(unittest.TestCase):
    def test_decision_reader_rejects_two_observations_for_one_seat(self):
        # Exercise the decision boundary independently of the importer's own check.
        tx = Mock()
        window = Mock()
        window.single.return_value = {"evidenceIds": [], "renewal": "2027-01-01"}
        observation = dict(seatId="S097", personId="P097", observationId="observation-a",
                           events=0, coverage="complete", observationEvidence=[], seatEvidence=[])
        tx.run.side_effect = [window, [observation, {**observation, "observationId": "observation-b"}]]
        with self.assertRaisesRegex(ValueError, "S097"):
            measure_activity(tx, "duplicate-observation-case")

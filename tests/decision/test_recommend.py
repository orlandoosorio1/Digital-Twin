"""T10. Exercise the public CLI against verified snapshots and literal business results."""

from decision_cases import (add_assertions, competing_minimum, expire_clearance, inventory_mismatch,
                            missing_price, one_unassigned_license)
from decision_db import DecisionDatabase


class RenewalCommand(DecisionDatabase):
    def test_signed_recommendation_is_reproducible_and_cites_operative_clauses(self):
        result = self.recommendation(self.ds)
        self.assertEqual(result, self.recommendation(self.ds))
        comparison = self.oracle["annualComparison"]
        signed = next(case for case in comparison["scenarios"] if case["id"] == "signed-126")
        for key, value in signed["expected"].items():
            self.assertEqual(result[key], value, key)
        self.assertEqual(result["ds"], self.ds)
        for key in ("asOf", "renewalOn"):
            self.assertEqual(result[key], self.oracle["source"][key])
        for key in ("signedCeilingCents", "baselineCents"):
            self.assertEqual(result[key], comparison[key])
        self.assertEqual(result["supportedSeats"], 126)
        self.assertEqual(result["supportedMaxSavingsCents"], 345600)
        self.assertEqual(result["signedFloorReleaseGap"], 6)
        for key, expected in (("signedMinimum", "signedMinimum"), ("renewalPrice", "priceCentsPerSeatMonth")):
            self.assertEqual(result["terms"][key]["anchor"], self.oracle["terms"][expected]["anchor"])
        dispute = next(row for row in result["access"]["seats"] if row["seatId"] == "S121")
        self.assertEqual(dispute["ownerId"], "P091")
        self.assertTrue(dispute["question"])
        self.assertTrue({"ev:training-roster:roster:S121", "ev:release-attestations:release:S121"}
                        .issubset(dispute["evidenceIds"]))

    def test_all_seven_comparisons_and_signed_ceiling(self):
        comparison = self.oracle["annualComparison"]
        for case in comparison["scenarios"]:
            with self.subTest(case=case["id"]):
                args = ["--seats", case["input"]["requestedSeats"]]
                floor = case["input"]["minimumOverride"]
                if floor is not None:
                    args.extend(["--minimum", floor])
                result = self.recommendation(self.ds, *args)
                for key, value in case["expected"].items():
                    self.assertEqual(result[key], value, key)
                self.assertEqual(result["signedCeilingCents"], comparison["signedCeilingCents"])
                basis = next(row for row in comparison["termsByBasis"] if row["minimumOverride"] == floor)
                for key in ("supportedSeats", "supportedMaxSavingsCents"):
                    self.assertEqual(result[key], basis[key], key)

    def test_malformed_or_out_of_scope_inputs_exit_with_input_error(self):
        for flag, cases in [("--seats", "invalidRequestedSeats"), ("--minimum", "invalidMinimumOverrides")]:
            for value in self.oracle["edgeCases"][cases]:
                with self.subTest(flag=flag, value=value):
                    completed = self.command(self.ds, flag, value)
                    self.assertEqual(completed.returncode, 2, completed.stderr)
                    self.assertTrue(completed.stderr.strip())

    def test_blocked_inputs_supersede_floor_dependent_decisions(self):
        for edit, flag, value in ((competing_minimum, "--minimum", 119),
                                  (missing_price, "--seats", 119), (inventory_mismatch, "--seats", 120)):
            with self.subTest(edit=edit.__name__):
                result = self.recommendation(self.publish_variant(edit), flag, value)
                self.assertEqual(result["status"], "blocked")
                self.assertIsNone(result["proposedCostCents"])
                self.assertIsNone(result["proposedDeltaCents"])
                self.assertTrue(result["terms"]["blockers"])

    def test_retain_all_purchased_seats_with_incomplete_inventory(self):
        ds = self.publish_variant(one_unassigned_license)
        for flag in ("--seats", "--minimum"):
            with self.subTest(flag=flag):
                result = self.recommendation(ds, flag, 150)
                self.assertEqual(result["status"], "blocked")
                self.assertIsNone(result["proposedCostCents"])
                terms = result["terms"]
                self.assertEqual(terms["currentQuantity"]["value"], 150)
                self.assertEqual(terms["assignedCount"], 149)
                mismatch = next(item for item in terms["blockers"] if item["reason"] == "inventory_mismatch")
                self.assertEqual(mismatch["ownerId"], "P001")
                self.assertIn("149", mismatch["question"])
                self.assertIn("150", mismatch["question"])
                self.assertEqual(self.command(ds, flag, "149.5").returncode, 2)

    def test_new_and_expired_owner_clearances_from_separate_source_packs(self):
        cases = self.oracle["edgeCases"]
        renewed = cases["sixNewClearances"]
        expired = cases["expireS097ClearanceBeforeRenewal"]
        ds_new = self.publish_variant(add_assertions, "release-attestations.csv", "release", renewed["additionalSeatIds"])
        ds_expired = self.publish_variant(expire_clearance)
        for ds, expected in ((ds_new, renewed), (ds_expired, expired)):
            with self.subTest(ds=ds):
                result = self.recommendation(ds)
                for key in ("supportedSeats", "supportedMaxSavingsCents"):
                    self.assertEqual(result[key], expected[key], key)
                for key in ("pendingCount", "clearedCount"):
                    self.assertEqual(result["access"][key], expected[key], key)
                seats = {s["seatId"]: s for s in result["access"]["seats"]}
                self.assertEqual(seats["S121"]["disposition"], "pending")
                if ds == ds_new:
                    self.assertEqual(result["signedFloorReleaseGap"], 0)
                    for seat in renewed["additionalSeatIds"]:
                        self.assertEqual(seats[seat]["disposition"], "cleared")
                else:
                    self.assertEqual(seats[expired["seatId"]]["disposition"], expired["disposition"])
        self.assertEqual(self.recommendation(self.ds)["supportedSeats"], 126)

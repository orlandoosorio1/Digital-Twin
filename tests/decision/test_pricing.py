"""V06–V07 unit checks. Inputs and expected results come from the frozen business oracle."""

import json
import os
from pathlib import Path
import unittest

from runtime.pricing import price_renewal


class RenewalPricing(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        oracle_path = Path(os.environ.get("ORACLE_FILE", "/tests/oracles/renewal-v1.json"))
        cls.oracle = json.loads(oracle_path.read_bytes())
        facts = cls.oracle["terms"]
        cls.terms = dict(status="resolved", blockers=[], assignedCount=cls.oracle["inventory"]["assignments"],
                         currentQuantity=facts["currentQuantity"], currentPrice=facts["priceCentsPerSeatMonth"],
                         renewalPrice=facts["priceCentsPerSeatMonth"], signedMinimum=facts["signedMinimum"])
        cls.cleared = cls.oracle["access"]["clearedIds"]

    def test_each_annual_comparison_in_integer_cents(self):
        annual = self.oracle["annualComparison"]
        for case in annual["scenarios"]:
            inp = case["input"]
            with self.subTest(case=case["id"]):
                result = price_renewal(self.terms, list(reversed(self.cleared)), inp["requestedSeats"], inp["minimumOverride"])
                for key, required in case["expected"].items():
                    self.assertEqual(result[key], required, key)
                    if type(required) is int:
                        self.assertIs(type(result[key]), int, key)
                self.assertEqual(result["baselineCents"], annual["baselineCents"])
                self.assertEqual(result["signedCeilingCents"], annual["signedCeilingCents"])
                basis = next(row for row in annual["termsByBasis"] if row["minimumOverride"] == inp["minimumOverride"])
                for key in ("supportedSeats", "supportedMaxSavingsCents"):
                    self.assertEqual(result[key], basis[key], key)

    def test_unsupported_quantity_and_overrides_rejected(self):
        for quantity in [*self.oracle["edgeCases"]["invalidRequestedSeats"], True]:
            with self.subTest(quantity=quantity), self.assertRaises(ValueError):
                price_renewal(self.terms, self.cleared, quantity)
        for floor in [*self.oracle["edgeCases"]["invalidMinimumOverrides"], True]:
            with self.subTest(floor=floor), self.assertRaises(ValueError):
                price_renewal(self.terms, self.cleared, 140, floor)

    def test_currently_supported_quantity_responds_to_eligible_pool(self):
        cases = self.oracle["edgeCases"]
        six = cases["sixNewClearances"]
        expired = cases["expireS097ClearanceBeforeRenewal"]
        for expected, pool in [(six, self.cleared + six["additionalSeatIds"]),
                               (expired, [seat for seat in self.cleared if seat != expired["seatId"]])]:
            with self.subTest(cleared=len(pool)):
                result = price_renewal(self.terms, pool)
                for key in ("supportedSeats", "supportedMaxSavingsCents"):
                    self.assertEqual(result[key], expected[key], key)

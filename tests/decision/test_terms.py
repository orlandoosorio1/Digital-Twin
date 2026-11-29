"""V02–V03. Resolve the operative clauses and block ambiguous or incomplete evidence."""

from datetime import date

from decision_cases import competing_minimum, expiring_price, inventory_mismatch, missing_price
from decision_db import DecisionDatabase
from runtime.terms import resolve_terms


class TermDecisions(DecisionDatabase):
    def terms(self, ds, as_of="2026-11-15"):
        return self.read(resolve_terms, ds, date.fromisoformat(as_of), date(2027, 1, 1))

    def test_signing_dates_price_continuity_and_signed_provenance(self):
        expected = self.oracle["terms"]
        for edge in self.oracle["edgeCases"]["signingDate"]:
            with self.subTest(as_of=edge["asOf"]):
                result = self.terms(self.ds, edge["asOf"])
                self.assertEqual(result["status"], "resolved")
                self.assertEqual(result["assignedCount"], self.oracle["inventory"]["assignments"])
                self.assertEqual(result["signedMinimum"]["value"], edge["minimum"])
                floor = "signedMinimum" if edge["minimum"] == 120 else "baseMinimum"
                facts = {"currentQuantity": "currentQuantity", "currentPrice": "priceCentsPerSeatMonth",
                         "renewalPrice": "priceCentsPerSeatMonth", "signedMinimum": floor}
                for actual, key in facts.items():
                    fact = result[actual]
                    for field in ("termId", "anchor", "value"):
                        self.assertEqual(fact[field], expected[key][field], (actual, field))
                if floor == "signedMinimum":
                    self.assertEqual(result["signedMinimum"]["signatureAnchor"], expected[floor]["signatureAnchor"])

    def test_price_at_exclusive_end(self):
        result = self.terms(self.publish_variant(expiring_price))
        self.assertEqual(result["currentPrice"]["value"], 1200)
        self.assertIsNone(result["renewalPrice"])
        self.assertEqual(result["status"], "blocked")

    def test_missing_price_and_inventory_discrepancy(self):
        for edit, key, owner in ((missing_price, "renewalPrice", "P002"), (inventory_mismatch, "assignedCount", "P001")):
            with self.subTest(edit=edit.__name__):
                result = self.terms(self.publish_variant(edit))
                self.assertEqual(result["status"], "blocked")
                blocker = next(row for row in result["blockers"] if row["key"] == key)
                self.assertEqual(blocker["ownerId"], owner)
                self.assertTrue(blocker["question"])
                self.assertTrue(blocker["reason"])
                self.assertEqual(result["signedMinimum"]["value"], 120)
                if key == "assignedCount":
                    self.assertEqual(result["currentQuantity"]["value"], 149)
                    self.assertEqual(result["assignedCount"], 150)
                else:
                    self.assertIsNone(result["currentPrice"])
                    self.assertIsNone(result["renewalPrice"])

    def test_signed_incomparable_floors_return_both_source_clauses(self):
        result = self.terms(self.publish_variant(competing_minimum))
        expected = self.oracle["edgeCases"]["incomparableSigned130"]
        self.assertEqual(result["status"], expected["status"])
        self.assertIsNone(result["signedMinimum"])
        blocker = next(row for row in result["blockers"] if row["key"] == "signedMinimum")
        self.assertEqual(blocker["ownerId"], expected["ownerId"])
        self.assertTrue(blocker["question"])
        candidates = blocker["candidates"]
        self.assertCountEqual([c["value"] for c in candidates], expected["candidateValues"])
        self.assertCountEqual([c["anchor"] for c in candidates], ["ev:amendment-01:1", "ev:amendment-01:3"])

"""Verify the workforce directory and evidence-backed profiles at the HTTP boundary."""

import csv

from api_fixture import ApiFixture


class WorkforceApi(ApiFixture):
    def test_directory_matches_source_people_and_departments(self):
        with (self.original / "departments.csv").open(encoding="utf-8", newline="") as stream:
            departments = {row["id"]: row["name"] for row in csv.DictReader(stream)}
        with (self.original / "people.csv").open(encoding="utf-8", newline="") as stream:
            expected = [{**row, "departmentName": departments[row["departmentId"]]}
                        for row in csv.DictReader(stream)]
        result = self.fetch(self.dataset() + "/people")
        self.assertEqual(result["ds"], self.ds)
        self.assertEqual(result["people"], sorted(expected, key=lambda row: (row["displayName"], row["id"])))
        self.fetch(self.dataset("0" * 64) + "/people", expected=404)
        self.fetch(self.dataset() + "/people/P999", expected=404)

    def test_profile_joins_person_access_and_ownership_with_original_evidence(self):
        priya = self.fetch(self.dataset() + "/people/P091")
        self.assertEqual((priya["displayName"], priya["departmentName"]), ("Priya Ellis", "Client Enablement"))
        self.assertEqual(priya["evidenceIds"], ["ev:people:P091"])
        self.assertEqual(priya["departmentEvidenceIds"], ["ev:departments:dept:enablement"])
        self.assertEqual(priya["assignments"], [dict(id="S091", applicationId="app:meet",
                         applicationName="Meridian Meet", role="named-host",
                         evidenceIds=["ev:assignments:S091"])])
        roles = {role["kind"]: role for role in priya["responsibilities"]}
        self.assertEqual(set(roles), {"program", "application", "department"})
        self.assertEqual(roles["application"]["subjectName"], "Client Academy")
        self.assertEqual(roles["application"]["evidenceIds"], ["ev:ownership:owner:academy"])
        self.assertEqual(roles["program"]["evidenceIds"], ["ev:training-runbook:2"])
        self.assertEqual(roles["department"]["evidenceIds"], ["ev:ownership:owner:enablement"])

        ben = self.fetch(self.dataset() + "/people/P002")
        self.assertEqual(ben["responsibilities"][0]["kind"], "contract")
        self.assertEqual(ben["responsibilities"][0]["subjectName"], "Meridian Meet")
        other = self.fetch(self.dataset() + "/people/P070")
        self.assertEqual(other["responsibilities"], [])
        self.assertEqual(other["trainingDuties"], [])
        self.assertEqual(other["assignments"][0]["id"], "S070")

    def test_conflicting_host_profile_exposes_both_original_rows(self):
        priya = self.fetch(self.dataset() + "/people/P091")
        confirmed, = priya["trainingDuties"]
        self.assertEqual(confirmed["rosterEvidenceIds"], ["ev:training-roster:roster:S091"])
        self.assertEqual(confirmed["clearanceEvidenceIds"], [])
        ada = self.fetch(self.dataset() + "/people/P121")
        disputed, = ada["trainingDuties"]
        self.assertEqual((ada["displayName"], ada["dutiesOn"]), ("Ada Imani", "2027-01-01"))
        self.assertEqual((disputed["assignmentId"], disputed["reviewOwnerId"]), ("S121", "P091"))
        for field, source, row in [("rosterEvidenceIds", "training-roster", "roster:S121"),
                                   ("clearanceEvidenceIds", "release-attestations", "release:S121")]:
            self.assertEqual(disputed[field], [f"ev:{source}:{row}"])
            evidence = self.fetch(self.dataset() + "/evidence/" + disputed[field][0])
            self.assertEqual(evidence["locator"], row)
            self.assertEqual(self.fetch(evidence["documentUrl"], raw=True),
                             (self.original / f"{source}.csv").read_bytes())

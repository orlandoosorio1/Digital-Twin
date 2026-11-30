"""M03 acceptance through HTTP, including same-revision and cross-revision reads."""

from concurrent.futures import ThreadPoolExecutor
import csv
from hashlib import sha256
import json
from pathlib import Path
from threading import Barrier
from urllib.parse import urlencode

from api_fixture import ApiFixture, api_server


class RenewalAPI(ApiFixture):
    def test_case_bootstrap_and_strict_request_validation(self):
        case = self.fetch("/api/v1/cases/conferencing-renewal")
        self.assertEqual(case["ds"], self.ds)
        self.assertEqual(case["defaultRequestedSeats"], 126)
        self.assertEqual(case["signedMin"], 120)
        for key in ("contractId", "appId", "windowId", "sku"):
            self.assertEqual(case[key], self.oracle["inventory"][key])
        for key in ("asOf", "renewalOn"):
            self.assertEqual(case[key], self.oracle["source"][key])
        self.fetch("/api/v1/cases/conferencing-renewal?alias=unknown-fixture", expected=404)
        route = self.dataset() + "/scenarios"
        body = dict(contractId=case["contractId"], windowId=case["windowId"], requestedSeats=126)
        for key, value, status in (
            ("requestedSeats", 0, 422), ("requestedSeats", 151, 422), ("requestedSeats", True, 422),
            ("requestedSeats", 126.5, 422), ("minimumOverride", 119, 422),
            ("contractId", "contract:absent", 404), ("windowId", "app:academy", 422),
        ):
            with self.subTest(key=key, value=value):
                self.fetch(route, body={**body, key: value}, expected=status)

    def test_signed_and_assumed_scenarios_match_frozen_figures(self):
        comparison = self.oracle["annualComparison"]
        scenarios = {}
        for case in comparison["scenarios"]:
            with self.subTest(case=case["id"]):
                inputs = case["input"]
                result = self.create(inputs["requestedSeats"], inputs["minimumOverride"])
                scenarios[case["id"]] = result
                self.assertEqual(result["ds"], self.ds)
                for key, expected in case["expected"].items():
                    actual = result[key] if key in result else result["facts"][key]["value"]
                    self.assertEqual(actual, expected, key)
                self.assertEqual(result["facts"]["signedCeilingCents"]["value"], comparison["signedCeilingCents"])
                operative = self.oracle["terms"]["signedMinimum"]["anchor"]
                self.assertIn(operative, result["facts"]["signedMin"]["evidenceIds"])
                self.assertEqual(result["facts"]["renewalPrice"]["unit"], "USD_cents_per_seat_month")
                for fact in result["facts"].values():
                    self.assertTrue(fact["unit"])
                    self.assertTrue(fact["basis"])
                if inputs["minimumOverride"] is not None:
                    self.assertIn("input:minimumOverride", result["facts"]["effectiveMin"]["inputRefs"])
                    self.assertEqual(result["facts"]["effectiveMin"]["basis"], "assumed")
                    self.assertEqual(result["facts"]["effectiveMin"]["evidenceIds"], [])
        signed = scenarios["signed-120"]
        other = scenarios["assumed-140-request-120"]
        self.assertNotEqual(signed["scenarioId"], other["scenarioId"])
        for saved in (other, signed):
            self.assertEqual(self.fetch(self.dataset() + "/scenarios/" + saved["scenarioId"]), saved)

    def test_concurrent_first_posts_store_one_complete_scenario(self):
        # The variant digest is new in each suite run, including on an existing QA volume.
        start = Barrier(4)
        def post(_):
            start.wait(timeout=10)
            return self.create(137, ds=self.other_ds)
        with ThreadPoolExecutor(max_workers=4) as workers:
            first, *others = list(workers.map(post, range(4)))
        for response in others:
            self.assertEqual(response, first)
        self.assertEqual(first["status"], "blocked")
        self.assertTrue(first["blockers"])
        self.assertIsNone(first["facts"]["proposedCostCents"]["value"])
        self.assertEqual(len(first["assignments"]), 150)
        with self.driver.session(database=self.database) as session:
            stored = session.run(
                "MATCH (s:Scenario {ds:$ds,id:$id}) RETURN count(s) AS nodes, collect(s.resultJson) AS bundles",
                ds=self.other_ds, id=first["scenarioId"]).single(strict=True)
        self.assertEqual(stored["nodes"], 1)
        self.assertEqual(json.loads(stored["bundles"][0]), first)
        self.fetch(self.dataset() + "/scenarios/" + first["scenarioId"], expected=404)

    def test_historical_reopen_after_server_restart_and_engine_change(self):
        saved = self.create()
        route = self.dataset() + "/scenarios/" + saved["scenarioId"]
        with api_server(self.root, changed_version=True) as upgraded:
            self.assertEqual(self.fetch(route, base=upgraded), saved)
            newer = self.create(base=upgraded)
            self.assertNotEqual(newer["engineVersion"], saved["engineVersion"])
            self.assertNotEqual(newer["scenarioId"], saved["scenarioId"])
            self.assertEqual(newer["facts"], saved["facts"])
        self.assertEqual(self.fetch(route), saved)

    def test_original_clauses_and_rows_open_at_the_exact_source_bytes(self):
        for anchor, filename, locator in (
            ("ev:agreement:2.2", "agreement.md", "2.2"),
            ("ev:amendment-01:1", "amendment-01.md", "1"),
            ("ev:training-roster:roster:S121", "training-roster.csv", "roster:S121"),
            ("ev:release-attestations:release:S121", "release-attestations.csv", "release:S121"),
            ("ev:coverage-exceptions:exception:S148", "coverage-exceptions.csv", "exception:S148"),
        ):
            with self.subTest(anchor=anchor):
                actual = self.fetch(self.dataset() + "/evidence/" + anchor)
                raw = (self.original / filename).read_bytes()
                self.assertEqual(self.fetch(actual["documentUrl"], raw=True), raw)
                self.assertEqual(actual["sha256"], sha256(raw).hexdigest())
                self.assertEqual(actual["locator"], locator)
                content = raw.decode()
                if filename.endswith(".csv"):
                    excerpt = next(line for line in content.splitlines() if line.partition(",")[0] == locator)
                    self.assertEqual(actual["headers"], next(csv.reader(content.splitlines())))
                else:
                    section = content.split("## §" + locator + " ", 1)[1].partition("\n")[2]
                    excerpt = section.split("\n## ", 1)[0].strip("\n")
                self.assertEqual(actual["excerpt"], excerpt)
                self.assertEqual(actual["excerptSha256"], sha256(excerpt.encode()).hexdigest())
                self.assertIn(excerpt, actual["context"])
        wrong = self.oracle["edgeCases"]["wrongEvidence"]
        self.fetch(self.dataset() + "/evidence/" + wrong["candidateAnchor"] + "?" +
                   urlencode({"factId": wrong["factId"]}), expected=422)

    def test_saved_fact_citations_match_the_scenario(self):
        saved = self.create(120)
        price = saved["facts"]["renewalPrice"]
        original = self.oracle["terms"]["priceCentsPerSeatMonth"]
        anchor = original["anchor"]
        self.assertIn(anchor, price["evidenceIds"])
        query = urlencode({"factId": price["id"], "scenarioId": saved["scenarioId"]})
        evidence = self.dataset() + "/evidence/"
        detail = self.fetch(evidence + anchor + "?" + query)
        self.assertEqual(detail["documentId"], "doc:agreement")
        self.assertEqual(detail["locator"], "2.2")
        agreement = (self.original / "agreement.md").read_text(encoding="utf-8")
        clause = agreement.split("## §2.2 ", 1)[1].partition("\n")[2].split("\n## ", 1)[0]
        self.assertEqual(detail["excerpt"], clause.strip("\n"))

        minimum_anchor = self.oracle["terms"]["signedMinimum"]["anchor"]
        self.fetch(evidence + minimum_anchor + "?" + query, expected=422)
        self.fetch(evidence + anchor + "?" + urlencode({"factId": price["id"], "scenarioId": "0" * 64}),
                   expected=404)
        # Both datasets contain the signed amendment. Only one owns this scenario.
        self.fetch(self.dataset(self.other_ds) + "/evidence/" + minimum_anchor + "?" +
                   urlencode({"factId": saved["facts"]["signedMin"]["id"], "scenarioId": saved["scenarioId"]}),
                   expected=404)
        source_detail = self.fetch(evidence + anchor + "?" + urlencode({"factId": original["termId"]}))
        self.assertEqual(source_detail["excerpt"], detail["excerpt"])

        assumed = self.create(140, 140)
        assumed_floor = assumed["facts"]["effectiveMin"]
        self.assertEqual(assumed_floor["evidenceIds"], [])
        self.fetch(evidence + minimum_anchor + "?" +
                   urlencode({"factId": assumed_floor["id"], "scenarioId": assumed["scenarioId"]}), expected=422)

    def test_mounted_versions_keep_their_own_docs_and_ids(self):
        blocked = self.fetch("/api/v1/cases/conferencing-renewal?alias=" + self.alias)
        self.assertEqual(blocked["ds"], self.other_ds)
        self.assertEqual(blocked["status"], "blocked")
        self.assertIsNone(blocked["defaultRequestedSeats"])
        docs = self.dataset(self.other_ds) + "/documents/"
        revised = (self.variant / "agreement.md").read_bytes()
        self.assertNotEqual(revised, (self.original / "agreement.md").read_bytes())
        self.assertEqual(self.fetch(docs + "doc:revised-agreement", raw=True), revised)
        self.fetch(docs + "doc:agreement", expected=404)
        self.fetch(self.dataset() + "/documents/doc:revised-agreement", expected=404)
        self.fetch(self.dataset(self.other_ds) + "/evidence/ev:agreement:2.2", expected=404)

    def test_warm_case_checks_the_published_manifest_before_reuse(self):
        path = self.variant / "manifest.json"
        pristine = path.read_bytes()
        route = "/api/v1/cases/conferencing-renewal?alias=" + self.alias
        case = self.fetch(route)
        snapshot_route = "/api/v1/snapshot?alias=" + self.alias
        snapshot = self.fetch(snapshot_route)
        self.assertEqual(snapshot, {key: case[key] for key in ("ds", "alias", "asOf")})
        self.assertEqual(self.fetch(route), case)
        try:
            path.write_bytes(pristine + b"\n")
            self.fetch(route, expected=409)
            self.fetch(snapshot_route, expected=409)
        finally:
            path.write_bytes(pristine)
        self.assertEqual(self.fetch(route), case)
        self.assertEqual(self.fetch(snapshot_route), snapshot)

    def test_changed_source_bytes_prevent_serving_stale_evidence(self):
        path = self.variant / "agreement.md"
        pristine = path.read_bytes()
        route = self.dataset(self.other_ds) + "/evidence/ev:revised-agreement:2.1"
        self.assertEqual(self.fetch(route)["sha256"], sha256(pristine).hexdigest())
        try:
            path.write_bytes(pristine + b"\nUnverified revision\n")
            self.fetch(route, expected=503)
            self.fetch(self.dataset(self.other_ds) + "/documents/doc:revised-agreement", expected=503)
        finally:
            path.write_bytes(pristine)
        self.assertEqual(self.fetch(route)["sha256"], sha256(pristine).hexdigest())

    def test_portfolio_and_canonical_dependency_in_both_views(self):
        expected = self.oracle["dependency"]
        portfolio = self.fetch(self.dataset() + "/portfolio")
        self.assertCountEqual([v["id"] for v in portfolio["vendors"]], expected["vendorIdsInOrder"])
        apps = {a["id"]: a for a in portfolio["applications"]}
        self.assertEqual(set(apps), {"app:academy", "app:meet"})
        self.assertIsNone(apps["app:academy"]["caseId"])
        self.assertEqual(apps["app:meet"]["caseId"], "conferencing-renewal")
        edge, = portfolio["dependencies"]
        self.assertEqual((edge["consumerAppId"], edge["providerAppId"]), ("app:academy", "app:meet"))
        path_route = "/requirements/req:client-training/paths"
        forward = self.fetch(self.dataset() + path_route)["paths"]
        from_provider = self.fetch(self.dataset() + path_route + "?providerAppId=app:meet")["paths"]
        self.assertEqual(forward, from_provider)
        path, = forward
        for key in ("orderedNodeIds", "vendorIdsInOrder", "ownerId", "departmentId", "capability"):
            self.assertEqual(path[key], expected[key])
        self.assertEqual(path["cadence"], "April and October")
        self.assertIn(expected["ownerDirectoryAnchor"], path["ownerEvidenceIds"])
        self.assertEqual([e["type"] for e in path["edges"]], expected["edgeTypes"])
        for i, link in enumerate(path["edges"]):
            self.assertEqual([link["sourceId"], link["targetId"]], expected["orderedNodeIds"][i:i + 2])
            self.assertIn(expected["requirementAnchor" if i == 0 else "dependencyAnchor"], link["evidenceIds"])
        self.assertEqual(self.fetch(self.dataset() + path_route + "?providerAppId=app:academy")["paths"], [])
        self.assertEqual(self.fetch(self.dataset(self.other_ds) + path_route)["paths"], [])
        self.assertEqual(self.fetch(self.dataset(self.other_ds) + "/portfolio")["dependencies"], [])
        self.fetch(self.dataset() + path_route + "?providerAppId=app:absent", expected=404)

    def test_worklist_filters_and_pagination_match_the_stored_decision(self):
        saved = self.create(120)
        route = self.dataset() + "/scenarios/" + saved["scenarioId"] + "/assignments?"
        params = {"group": "pending", "limit": 7}
        expected = self.oracle["access"]["pendingIds"]
        rows = []
        for _ in range(5):
            page = self.fetch(route + urlencode(params))
            self.assertEqual(page["total"], len(expected))
            self.assertLessEqual(len(page["items"]), params["limit"])
            rows.extend(page["items"])
            if page["nextCursor"] is None:
                break
            params["cursor"] = page["nextCursor"]
        self.assertIsNone(page["nextCursor"])
        self.assertEqual([row["seatId"] for row in rows], expected)
        assessments = {row["seatId"]: row for row in saved["assignments"]}
        for row in rows:
            for key in ("personId", "ownerId", "activity", "disposition", "reason", "evidenceIds"):
                self.assertEqual(row[key], assessments[row["seatId"]][key])
        for sample in self.oracle["individualEvidence"]:
            if sample["disposition"] != "pending":
                continue
            seat_id = sample["seatId"]
            filters = {"assignmentId": seat_id, "reason": assessments[seat_id]["reason"], "group": "pending"}
            page = self.fetch(route + urlencode(filters))
            self.assertEqual(page["total"], 1)
            seat, = page["items"]
            self.assertEqual(seat["ownerId"], sample["ownerId"])
            for anchor in sample["anchors"]:
                self.assertIn(anchor, seat["evidenceIds"])
                self.assertEqual(self.fetch(self.dataset() + "/evidence/" + anchor)["evidenceId"], anchor)
            self.assertEqual(self.fetch(route + urlencode({**filters, "group": "cleared"}))["items"], [])
        self.fetch(route + "limit=51", expected=422)
        self.fetch(route + "limit=0", expected=422)
        self.fetch(route + "assignmentId=S999", expected=404)
        first = self.fetch(route + "group=pending&limit=1")
        self.fetch(route + urlencode({"group": "cleared", "cursor": first["nextCursor"]}), expected=422)

    def test_openapi_matches_checked_in_contract(self):
        actual = self.fetch("/openapi.json")
        self.assertEqual(actual, json.loads(Path("/app/openapi.json").read_bytes()))
        required = {"cases", "scenarios", "evidence", "documents", "portfolio", "paths", "assignments"}
        segments = {part for path in actual["paths"] for part in path.split("/")}
        self.assertTrue(required <= segments)

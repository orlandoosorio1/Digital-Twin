"""Live M01 import checks for a disposable Compose project, with read-only source mounts."""

from concurrent.futures import ThreadPoolExecutor
import csv
from hashlib import sha256
import json
import os
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory
from threading import Barrier
import unittest
from uuid import uuid4

from neo4j import GraphDatabase

from runtime.migrate import apply_migrations
from runtime.seed import publish_snapshot, write_snapshot
from runtime.sources import load_snapshot


FIXTURE = Path(os.environ.get("FIXTURE_DIR", "/fixtures/renewal-v1"))
ORACLE = Path(os.environ.get("ORACLE_FILE", "/tests/oracles/renewal-v1.json"))


def read_manifest(pack):
    return json.loads((pack / "manifest.json").read_bytes())


def reseal(pack, manifest=None):
    """Recompute only outer hashes, leaving erroneous evidence claims in test cases intact."""
    if manifest is None:
        manifest = read_manifest(pack)
    manifest.pop("datasetSha256")
    for document in manifest["documents"]:
        document["sha256"] = sha256((pack / document["relativePath"]).read_bytes()).hexdigest()
    raw = json.dumps(manifest, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    ds = sha256(raw.encode()).hexdigest()
    manifest["datasetSha256"] = ds
    (pack / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8", newline="\n")
    return ds


def revise_rows(pack, filename, change):
    path = pack / filename
    with path.open(encoding="utf-8", newline="") as handle:
        reader = csv.DictReader(handle)
        fields, rows = reader.fieldnames, list(reader)
    change(rows)
    with path.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=fields, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)


class SeedIntegration(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.oracle = json.loads(ORACLE.read_bytes())
        cls.ds = cls.oracle["source"]["datasetSha256"]
        cls.driver = GraphDatabase.driver(os.environ["NEO4J_URI"], auth=None)
        cls.addClassCleanup(cls.driver.close)
        cls.database = os.environ.get("NEO4J_DATABASE", "neo4j")
        apply_migrations(cls.driver, cls.database, Path(os.environ.get("MIGRATIONS_DIR", "/migrations")))
        snapshot = load_snapshot(FIXTURE)
        if snapshot.ds != cls.ds:
            raise AssertionError("Loaded dataset does not match the frozen independent oracle")
        publish_snapshot(cls.driver, cls.database, snapshot)

    def variant(self):
        # A fresh, valid, never-published revision of the source bytes for each trial.
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        pack = Path(tmp.name) / "pack"
        shutil.copytree(FIXTURE, pack)
        revise_rows(pack, "people.csv", lambda rows: rows[0].update(displayName=f"Test {uuid4().hex}"))
        reseal(pack)
        return pack

    def query(self, cypher, **kwargs):
        with self.driver.session(database=self.database) as session:
            return [row.data() for row in session.run(cypher, **kwargs)]

    def graph_identity(self, ds):
        nodes = self.query(
            "MATCH (n:Entity {ds:$ds}) RETURN n.id AS id, labels(n) AS labels, "
            "properties(n) AS props ORDER BY id", ds=ds)
        edges = self.query(
            "MATCH (a:Entity {ds:$ds})-[r]->(b) RETURN a.id AS a, type(r) AS rel, "
            "b.ds AS ds, b.id AS b ORDER BY a,rel,b", ds=ds)
        # This compares actual graph data, including original IDs, property values and links.
        return sha256(json.dumps([nodes, edges], default=str, sort_keys=True).encode()).hexdigest()

    def counts(self, ds):
        # Reused QA volumes can also contain decisions saved after the seed.
        rows = self.query("MATCH (n:Entity {ds:$ds}) WHERE NOT n:Scenario UNWIND labels(n) AS label "
                          "RETURN label,count(*) AS count", ds=ds)
        return {r["label"]: r["count"] for r in rows}

    def test_repeated_publication_preserves_source_graph(self):
        snapshot = load_snapshot(FIXTURE)
        before = self.graph_identity(self.ds)
        for _ in range(2):
            self.assertFalse(publish_snapshot(self.driver, self.database, snapshot)["created"])
        self.assertEqual(self.graph_identity(self.ds), before)
        actual = self.counts(self.ds)
        self.assertEqual(actual["Dataset"], 1)
        fields = {"Vendor": "vendors", "Application": "applications", "Department": "departments",
                  "Person": "people", "Assignment": "assignments", "Observation": "observations",
                  "SourceDocument": "sourceDocuments"}
        for label, field in fields.items():
            self.assertEqual(actual[label], self.oracle["inventory"][field], label)

    def test_reseed_checks_the_exact_published_manifest(self):
        pack = self.variant()
        original = load_snapshot(pack)
        self.assertTrue(publish_snapshot(self.driver, self.database, original)["created"])
        path = pack / "manifest.json"
        path.write_bytes(path.read_bytes() + b"\n")
        reformatted = load_snapshot(pack)
        self.assertEqual(reformatted.ds, original.ds)
        with self.assertRaisesRegex(ValueError, "manifest"):
            publish_snapshot(self.driver, self.database, reformatted)
        self.assertFalse(publish_snapshot(self.driver, self.database, original)["created"])

    def test_concurrent_first_publication_and_rollback(self):
        before = self.graph_identity(self.ds)
        competing = load_snapshot(self.variant())
        self.assertEqual(self.counts(competing.ds), {})
        start = Barrier(2, timeout=30)

        def publish():
            start.wait()
            return publish_snapshot(self.driver, self.database, competing)

        with ThreadPoolExecutor(max_workers=2) as pool:
            futures = [pool.submit(publish) for _ in range(2)]
            results = [future.result(timeout=90) for future in futures]
        self.assertEqual(sorted(r["created"] for r in results), [False, True])
        self.assertEqual(self.counts(competing.ds), self.counts(self.ds))
        persisted = self.query("MATCH (:Entity {ds:$ds})-[r]->() RETURN count(r) AS n", ds=competing.ds)
        self.assertEqual(persisted[0]["n"], len(competing.edges))
        self.assertEqual(self.graph_identity(self.ds), before)

        failing = load_snapshot(self.variant())
        self.assertEqual(self.counts(failing.ds), {})

        class AbortPublication(Exception):
            pass

        def fail_after_partial_write(tx):
            class InterruptibleTransaction:
                def run(self, query, **parameters):
                    result = tx.run(query, **parameters)
                    staged = tx.run("MATCH (n:Entity {ds:$ds}) RETURN count(n) AS n",
                                    ds=failing.ds).single(strict=True)["n"]
                    if 1 < staged < len(failing.nodes):
                        raise AbortPublication()
                    return result

            write_snapshot(InterruptibleTransaction(), failing)

        with self.driver.session(database=self.database) as session, self.assertRaises(AbortPublication):
            session.execute_write(fail_after_partial_write)
        self.assertEqual(self.counts(failing.ds), {})
        self.assertEqual(self.graph_identity(self.ds), before)

    def test_training_path_and_source_location(self):
        dep = self.oracle["dependency"]
        paths = self.query("""
          MATCH (r:Requirement {ds:$ds})-[:USES]->(c:Application)-[:CONSUMES]->(x:Dependency)
                -[:PROVIDER]->(p:Application)
          MATCH (v1:Vendor)-[:OFFERS]->(c), (v2:Vendor)-[:OFFERS]->(p)
          MATCH (r)-[:OWNED_BY]->(owner:Person), (x)-[:SUPPORTED_BY]->(anchor:Evidence)
                -[:IN_DOCUMENT]->(source:SourceDocument)
          RETURN [r.id,c.id,x.id,p.id] AS path, [v1.id,v2.id] AS vendors, owner.id AS owner,
                 anchor.id AS anchor, source.relativePath AS file
        """, ds=self.ds)
        self.assertEqual(paths, [dict(path=dep["orderedNodeIds"], vendors=dep["vendorIdsInOrder"],
                                      owner=dep["ownerId"], anchor=dep["dependencyAnchor"],
                                      file="training-runbook.md")])
        for term in self.oracle["terms"].values():
            rows = self.query("""
              MATCH (:Term {ds:$ds,id:$term})-[:SUPPORTED_BY]->(e:Evidence)-[:IN_DOCUMENT]->(d)
              RETURN e.id AS anchor,e.locator AS locator,e.excerpt AS excerpt,d.relativePath AS file
            """, ds=self.ds, term=term["termId"])
            self.assertEqual(len(rows), 1)
            row = rows[0]
            self.assertEqual(row["anchor"], term["anchor"])
            source = (FIXTURE / row["file"]).read_text(encoding="utf-8")
            self.assertIn(f"## §{row['locator']} ", source)
            self.assertIn(row["excerpt"], source)
            self.assertIn(f"- id: {term['termId']}\n", row["excerpt"] + "\n")
        rows = self.query("""
          MATCH (:Assignment {ds:$ds,id:'S121'})<-[:FOR_SEAT]-(a:AccessAssertion)
                -[:SUPPORTED_BY]->(e:Evidence)-[:IN_DOCUMENT]->(d:SourceDocument)
          RETURN e.id AS anchor,e.excerpt AS excerpt,d.relativePath AS file
        """, ds=self.ds)
        conflict = next(s for s in self.oracle["individualEvidence"] if s["seatId"] == "S121")
        self.assertCountEqual([r["anchor"] for r in rows], conflict["anchors"])
        for row in rows:
            self.assertIn(row["excerpt"], (FIXTURE / row["file"]).read_text(encoding="utf-8").splitlines())
        absent = self.query("""
          MATCH (s:Assignment {ds:$ds,id:'S148'})-[:SUPPORTED_BY]->(e:Evidence)
                -[:IN_DOCUMENT]->(:SourceDocument {id:'doc:coverage-exceptions'})
          OPTIONAL MATCH (s)<-[:FOR_SEAT]-(o:Observation)
          RETURN e.id AS anchor,count(o) AS observations
        """, ds=self.ds)
        self.assertEqual(absent, [dict(anchor="ev:coverage-exceptions:exception:S148", observations=0)])

    def test_invalid_source_revisions_never_partially_publish(self):
        before = self.graph_identity(self.ds)
        for case, error in [
            ("tampered", r"people"), ("duplicate", r"S001"), ("missing_person", r"P999"),
            ("missing_coverage", r"S149"), ("wrong_fact", r"term:seat-price|term:current-quantity"),
            ("bad_excerpt", r"amendment-01"),
        ]:
            with self.subTest(case=case):
                pack = self.variant()
                manifest = read_manifest(pack)
                docs = {d["id"]: d for d in manifest["documents"]}
                ds = manifest["datasetSha256"]
                if case == "tampered":
                    revise_rows(pack, "people.csv", lambda rows: rows[0].update(displayName="Changed"))
                elif case == "duplicate":
                    revise_rows(pack, "usage.csv",
                                lambda rows: rows.append({**rows[0], "id": "obs:duplicate:S001"}))
                elif case == "missing_person":
                    revise_rows(pack, "assignments.csv", lambda rows: rows[0].update(personId="P999"))
                elif case == "missing_coverage":
                    revise_rows(pack, "coverage-exceptions.csv",
                                lambda rows: rows.remove(next(r for r in rows if r["assignmentId"] == "S149")))
                elif case == "wrong_fact":
                    # Each referenced clause and its excerpt digest are genuine.
                    terms = {s["locator"]: s for s in docs["doc:agreement"]["sections"]}
                    terms["2.1"]["factId"], terms["2.2"]["factId"] = terms["2.2"]["factId"], terms["2.1"]["factId"]
                else:
                    docs["doc:amendment-01"]["sections"][0]["excerptSha256"] = "0" * 64
                if case != "tampered":
                    ds = reseal(pack, manifest)
                with self.assertRaisesRegex(ValueError, error):
                    publish_snapshot(self.driver, self.database, load_snapshot(pack))
                self.assertEqual(self.counts(ds), {})
                self.assertEqual(self.graph_identity(self.ds), before)

"""T04 validation on a disposable Compose database (no fixture or oracle needed)."""

from datetime import date
from hashlib import sha256
import os
from pathlib import Path
import shutil
import tempfile
import unittest
from uuid import uuid4

from neo4j import GraphDatabase
from neo4j.exceptions import ConstraintError

from runtime.migrate import apply_migrations
from runtime.models import Edge, Node, Snapshot, _check_term_anchor


class ImportBoundary(unittest.TestCase):
    def setUp(self):
        now = date(2026, 1, 1)
        digest = sha256(b"test").hexdigest()
        self.dataset = Node("sample", "Dataset", dict(alias="sample", manifestSha256=digest,
                            asOf=now, renewalOn=now, schemaVersion=1))
        self.graph = Snapshot(digest, [
            self.dataset, Node("vendor", "Vendor", {"name": "Example"}),
            Node("doc", "SourceDocument", dict(title="Sample", revision="1", relativePath="v.csv",
                 sha256=digest, issuedOn=now, mediaType="text/csv")),
            Node("ev", "Evidence", dict(locatorKind="row", locator="vendor", excerpt="test",
                                        excerptSha256=digest)),
        ], [Edge("vendor", "SUPPORTED_BY", "ev"), Edge("ev", "IN_DOCUMENT", "doc")])

    def test_invalid_direction_and_dangling_endpoint(self):
        self.graph.validate()
        self.graph.edges[0] = Edge("ev", "SUPPORTED_BY", "vendor")
        with self.assertRaisesRegex(ValueError, "invalid relationship"):
            self.graph.validate()
        self.graph.edges[0] = Edge("vendor", "SUPPORTED_BY", "missing")
        with self.assertRaisesRegex(ValueError, "missing"):
            self.graph.validate()

    def test_missing_property_and_type(self):
        del self.dataset.properties["alias"]
        with self.assertRaisesRegex(ValueError, "sample: missing alias"):
            self.graph.validate()
        self.dataset.properties["alias"] = "sample"
        self.dataset.properties["asOf"] = "2026-01-01"
        with self.assertRaisesRegex(ValueError, "asOf requires a date"):
            self.graph.validate()

    def test_missing_anchor_cardinality(self):
        self.graph.edges.pop(0)
        with self.assertRaisesRegex(ValueError, "vendor: SUPPORTED_BY cardinality"):
            self.graph.validate()

    def test_distinct_genuine_clause_in_same_document(self):
        term = Node("term:price", "Term", {})
        clauses = [Node(f"ev:agreement:{locator}", "Evidence", {
            "locatorKind": "clause", "excerpt": f"- id: {fact}"})
            for locator, fact in [("2.1", "term:quantity"), ("2.2", "term:price")]]
        _check_term_anchor(term, clauses[1], "doc:agreement", "doc:agreement")
        with self.assertRaisesRegex(ValueError, "ev:agreement:2.1"):
            _check_term_anchor(term, clauses[0], "doc:agreement", "doc:agreement")


class LiveSchema(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.database = os.environ.get("NEO4J_DATABASE", "neo4j")
        cls.driver = GraphDatabase.driver(os.environ["NEO4J_URI"], auth=None)
        cls.addClassCleanup(cls.driver.close)
        cls.directory = Path(os.environ.get("MIGRATIONS_DIR", "/migrations"))
        cls.versions = apply_migrations(cls.driver, cls.database, cls.directory)

    def test_reapply_and_inspect(self):
        self.assertEqual(apply_migrations(self.driver, self.database, self.directory), self.versions)
        with self.driver.session(database=self.database) as session:
            ledger = session.run("MATCH (m:SchemaMigration) "
                                 "RETURN m.version, m.status ORDER BY m.version").values()
            self.assertEqual(ledger, [[v, "applied"] for v in self.versions])
            constraints = session.run("SHOW CONSTRAINTS YIELD name, labelsOrTypes, properties "
                                      "RETURN name, labelsOrTypes, properties").values()
            self.assertIn(["entity_identity", ["Entity"], ["ds", "id"]], constraints)
            self.assertIn(["one_dataset", ["Dataset"], ["ds"]], constraints)
            indexes = session.run("SHOW INDEXES YIELD name, state, labelsOrTypes, properties "
                                  "RETURN name, state, labelsOrTypes, properties").values()
            self.assertIn(["terms_by_key", "ONLINE", ["Term"], ["ds", "key", "validFrom"]], indexes)
            self.assertIn(["window_by_start", "ONLINE", ["UsageWindow"], ["ds", "start"]], indexes)

    def test_checksum_drift(self):
        with tempfile.TemporaryDirectory() as tmp:
            copy = Path(tmp)
            for migration in self.directory.glob("*.cypher"):
                shutil.copyfile(migration, copy / migration.name)
            with next(copy.glob("*.cypher")).open("ab") as handle:
                handle.write(b"\n")
            with self.assertRaisesRegex(ValueError, "history mismatch"):
                apply_migrations(self.driver, self.database, copy)

    def test_duplicate_identity_is_rejected_by_database(self):
        digest = uuid4().hex
        with self.driver.session(database=self.database) as session:
            # A single failing statement rolls back both writes.
            with self.assertRaises(ConstraintError):
                session.run("UNWIND [1,2] AS i CREATE (:Entity {ds:$ds, id:'duplicate'})",
                            ds=digest).consume()
            actual = session.run("MATCH (n:Entity {ds:$ds}) RETURN count(n) AS count",
                                 ds=digest).single(strict=True)["count"]
            self.assertEqual(actual, 0)

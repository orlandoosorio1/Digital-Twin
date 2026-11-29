"""Isolated graph and command-line harness shared by M02 verification."""

import json
import os
from pathlib import Path
import subprocess
import sys
import unittest

from neo4j import GraphDatabase

from decision_cases import changed_snapshot
from integration.test_seed import FIXTURE, ORACLE
from runtime.migrate import apply_migrations
from runtime.seed import publish_snapshot
from runtime.sources import load_snapshot


class DecisionDatabase(unittest.TestCase):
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
            raise AssertionError("Source pack differs from the frozen oracle")
        publish_snapshot(cls.driver, cls.database, snapshot)

    def publish_variant(self, change, *args):
        snapshot = changed_snapshot(change, *args)
        self.assertNotEqual(snapshot.ds, self.ds)
        publish_snapshot(self.driver, self.database, snapshot)
        return snapshot.ds

    def read(self, function, *args):
        with self.driver.session(database=self.database) as session:
            return session.execute_read(function, *args)

    def command(self, ds, *args):
        return subprocess.run(
            [sys.executable, "-m", "runtime.recommend", "--dataset", ds, *map(str, args)],
            capture_output=True, text=True, timeout=45,
        )

    def recommendation(self, ds, *args):
        completed = self.command(ds, *args)
        self.assertEqual(completed.returncode, 0, completed.stderr)
        return json.loads(completed.stdout)

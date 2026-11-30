"""Exercise the source-to-graph boundary and the transaction protecting host references."""

from dataclasses import replace
import os
from pathlib import Path
import unittest
from uuid import uuid4

from runtime.models import Edge
from runtime.sources import load_snapshot


FIXTURES = Path(os.getenv("FIXTURES_ROOT", "/fixtures"))
if not FIXTURES.exists():
    FIXTURES = Path(__file__).resolve().parents[3] / "fixtures"


class ConsultingGraph(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.graph = load_snapshot(FIXTURES / "consulting-v1")
        cls.legacy = load_snapshot(FIXTURES / "renewal-v1")

    def changed_edge(self, original, replacement):
        self.assertIn(original, self.graph.edges)
        return replace(self.graph, edges=[replacement if e == original else e for e in self.graph.edges])

    def test_both_source_models_and_every_evidence_anchor(self):
        self.assertNotEqual(self.legacy.ds, self.graph.ds)
        for graph in (self.graph, self.legacy):
            graph.validate()
            evidence = {n.id for n in graph.nodes if n.label == "Evidence"}
            self.assertSetEqual(evidence, {e.start for e in graph.edges if e.type == "IN_DOCUMENT"})
        self.assertIn(Edge("rate:standard", "SUPPORTED_BY", "ev:sow:1"), self.graph.edges)
        self.assertIn(Edge("rate:standard", "SUPPORTED_BY", "ev:rates:rate:standard"), self.graph.edges)

    def test_cyclic_reporting_and_foreign_manager(self):
        original = next(e for e in self.graph.edges if e.type == "REPORTS_TO" and e.start == "P1000")
        for manager, error in [("P1000", "cyclic"), ("renewal-v1:P001", "unresolved endpoint")]:
            with self.subTest(manager=manager), self.assertRaisesRegex(ValueError, error):
                self.changed_edge(original, replace(original, end=manager)).validate()

    def test_wrong_approved_time_and_sow(self):
        for valid, other, error in [("time:approved", "time:pending", "must be approved"),
                                    ("rate:standard", "rate:other", "different projects")]:
            original = next(e for e in self.graph.edges if e.type == "TO_RECORD" and e.end == valid)
            with self.subTest(other=other), self.assertRaisesRegex(ValueError, error):
                self.changed_edge(original, replace(original, end=other)).validate()

    def test_cross_person_onboarding_link(self):
        original = Edge("attendance:induction", "INVOLVES", "P1000")
        with self.assertRaisesRegex(ValueError, "different employees"):
            self.changed_edge(original, replace(original, end="P091")).validate()

    def test_onboarding_link_requires_the_right_event_at_each_end(self):
        for link, direction, original, substitute in (
            ("link:005", "TO_RECORD", "learning:assigned", "learning:completed"),
            ("link:004", "TO_RECORD", "schedule:induction", "invitation:induction"),
            ("link:008", "FROM_RECORD", "invitation:induction", "schedule:induction"),
        ):
            with self.subTest(link=link, substitute=substitute):
                edge = Edge(link, direction, original)
                with self.assertRaisesRegex(ValueError, "event status"):
                    self.changed_edge(edge, replace(edge, end=substitute)).validate()

    def test_real_but_unrelated_evidence_is_rejected(self):
        original = Edge("P1000", "SUPPORTED_BY", "ev:people:P1000")
        with self.assertRaisesRegex(ValueError, "source register and row"):
            self.changed_edge(original, replace(original, end="ev:people:P091")).validate()

    @unittest.skipUnless(os.getenv("NEO4J_URI"), "run the live check on the isolated Compose graph")
    def test_repeat_both_seeds_and_rollback_bad_historical_join(self):
        from neo4j import GraphDatabase
        from runtime.migrate import apply_migrations
        from runtime.seed import publish_snapshot

        database = os.getenv("NEO4J_DATABASE", "neo4j")
        with GraphDatabase.driver(os.environ["NEO4J_URI"], auth=None) as driver:
            apply_migrations(driver, database, Path(os.getenv("MIGRATIONS_DIR", "/migrations")))
            for graph in (self.legacy, self.graph):
                publish_snapshot(driver, database, graph)
                self.assertFalse(publish_snapshot(driver, database, graph)["created"])
            # Corrupt an otherwise valid mapping to exercise rollback after claiming a new dataset.
            first = next(n for n in self.graph.nodes if n.label == "HostSeat")
            variant = replace(self.graph, ds=uuid4().hex + uuid4().hex, nodes=[
                replace(n, properties={**n.properties, "historicalSeatId": "other-seat"})
                if n.id == first.id else n for n in self.graph.nodes])
            with self.assertRaisesRegex(ValueError, "published renewal-v1"):
                publish_snapshot(driver, database, variant)
            with driver.session(database=database) as session:
                persisted = session.run("MATCH (n:Entity {ds:$ds}) RETURN count(n)", ds=variant.ds).single()
                self.assertEqual(persisted[0], 0)
                for snapshot in (self.legacy, self.graph):
                    counts = session.run("""
                        MATCH (a:Entity {ds:$ds}) WHERE NOT a:Scenario
                        OPTIONAL MATCH (a)-[r]->(b)
                        RETURN count(DISTINCT a), count(r), count(CASE WHEN b.ds <> $ds THEN 1 END)
                        """, ds=snapshot.ds).single(strict=True)
                    self.assertEqual(counts.values(), [len(snapshot.nodes), len(snapshot.edges), 0])
                trace = session.run("""
                    MATCH (i:BusinessRecord {ds:$ds,id:'invoice:disputed'})
                          <-[:FROM_RECORD]-(l:RecordLink {ds:$ds,relationship:'BILLS_TIME'})
                          -[:TO_RECORD]->(t:BusinessRecord {ds:$ds})
                    MATCH (i)<-[:FROM_RECORD]-(:RecordLink {ds:$ds,relationship:'PRICED_UNDER'})
                          -[:TO_RECORD]->(r:BusinessRecord {ds:$ds})-[:SUPPORTED_BY]->
                          (e:Evidence {ds:$ds,locatorKind:'clause'})
                    RETURN t.id, t.status, r.id, e.id
                    """, ds=self.graph.ds).single(strict=True)
                self.assertEqual(trace.values(), ["time:approved", "approved", "rate:standard", "ev:sow:1"])

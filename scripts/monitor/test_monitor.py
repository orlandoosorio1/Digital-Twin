"""Disposable workflow-monitor checks. All lifecycle records here are simulated."""
import json
import subprocess
import sys
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

from monitor import journal_tail, report


class MonitorChecks(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.tracking = Path(self.temp.name)
        self.now = datetime(2026, 1, 1, 12, 0, tzinfo=timezone.utc)
        at = self.now.isoformat()
        self.snapshot = self.tracking / "workflow-state.json"
        self.journal = self.tracking / "activity.jsonl"
        statuses = ["queued", "working", "blocked", "reported_complete", "validated"]
        self.events = [
            dict(seq=index, at=at, kind="agent", milestone="M-TEST", source="simulation",
                 data=dict(id=f"test-{index}", status=status))
            for index, status in enumerate(statuses, 1)
        ]
        state = dict(schema_version=1, project="synthetic monitor test", milestone="M-TEST",
                     phase="integration", lead_status="integrating", simulated=True, seq=len(statuses),
                     last_update=at, tasks={"F-TEST": dict(id="F-TEST", title="Synthetic task",
                     dependencies=[], status="integrated")}, agents={},
                     validations=[dict(stage="automated", at=at, command="synthetic check", result="pass")],
                     reviews=[dict(reviewer="synthetic-review", findings="test finding", result="fail", at=at)],
                     defects={"D-TEST": dict(id="D-TEST", status="open", description="Test issue", blocking=True)},
                     approvals=[dict(decision="plan", reference="test-only", at=at)])
        for event in self.events:
            agent = event["data"]
            state["agents"][agent["id"]] = dict(**agent, role="qa", task="F-TEST",
                responsibility="Synthetic review", started_at=at, updated_at=at, files=[], dependencies=[])
        self.snapshot.write_text(json.dumps(state), encoding="utf-8")
        self.write_events()

    def write_events(self):
        lines = [json.dumps(event) for event in self.events]
        self.journal.write_text("\n".join(lines) + "\n", encoding="utf-8")

    def test_cli_reports_and_preserves_inputs(self):
        before = {p.name: p.read_bytes() for p in self.tracking.iterdir()}
        result = subprocess.run([sys.executable, str(Path(__file__).with_name("monitor.py")),
                                 "--tracking", str(self.tracking), "--once"],
                                check=True, capture_output=True, text=True)
        for expected in ("SIMULATED TEST DATA", "test-2", "Active agents (1)", "Queued agents (1)",
                         "Blocked agents (1)", "Completed or handed off agents (2)", "reported_complete",
                         "validated", "1 integrated", "synthetic check", "test finding", "Test issue",
                         "test-only", "#5", "F-TEST", "POSSIBLY STALE"):
            self.assertIn(expected, result.stdout)
        self.assertEqual(before, {p.name: p.read_bytes() for p in self.tracking.iterdir()})

    def test_stale_boundary_and_clock_skew(self):
        def at(offset):
            return report(self.tracking, self.now + timedelta(seconds=offset), 300, 2)
        self.assertIn("within reporting window", at(299))
        self.assertIn("POSSIBLY STALE", at(300))
        self.assertIn("CHECK CLOCKS", at(-60))

    def test_refuses_snapshot_journal_disagreement(self):
        self.events[-1]["seq"] += 1
        self.write_events()
        with self.assertRaisesRegex(ValueError, "do not agree"):
            report(self.tracking, self.now, 30, 3)

    def test_simulation_cannot_be_displayed_as_reported_activity(self):
        self.events[-1]["source"] = "orchestrator-reported"
        self.write_events()
        with self.assertRaisesRegex(ValueError, "provenance"):
            report(self.tracking, self.now, 30, 3)

    def test_partial_write_and_long_lines(self):
        self.events[-1]["data"]["note"] = "x" * 20000
        self.write_events()
        self.assertEqual(self.events[-2:], journal_tail(self.journal, 2))
        with self.journal.open("ab") as stream:
            stream.write(b'{"seq"')
        with self.assertRaisesRegex(ValueError, "incomplete"):
            report(self.tracking, self.now, 30, 2)


if __name__ == "__main__":
    unittest.main()

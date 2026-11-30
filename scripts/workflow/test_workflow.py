"""Disposable milestone scenarios. No test reads or writes the project tracking store."""

from copy import deepcopy
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

import workflow as wf


class WorkflowTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.directory = Path(self.tmp.name)
        self.state = {}
        self.task = dict(id="F01", title="Foundation", acceptance="Framework verified", dependencies=[])
        self.init = dict(project="test-workspace", milestone="M00", scope="Synthetic framework tests",
                         tasks=[self.task], simulated=True)
        self.send("init", **self.init)

    def send(self, kind, **data):
        # A rejected trial must not mutate the caller's last successful state.
        candidate = deepcopy(self.state)
        self.event = wf.process(candidate, dict(kind=kind, data=data))
        self.state = candidate

    def phase(self, name):
        self.send("phase", to=name)

    def approve(self, name, **extra):
        self.send("approval", decision=name, quote="Simulated human decision",
                  reference="disposable fixture", **extra)

    def implementation(self):
        for phase in wf.PHASES[1:4]:
            self.phase(phase)
        self.approve("plan")
        self.phase("agent_delegation")
        self.phase("implementation")

    def task_status(self, *statuses):
        for status in statuses:
            self.send("task", id="F01", status=status, note="Simulated evidence")

    def agent(self, agent_id, mode):
        self.send("agent", id=agent_id, role="test specialty", task="F01", status="queued", mode=mode,
                  files=[], dependencies=[], responsibility="Inspect disposable example")
        self.agent_status(agent_id, "spawned", "working")

    def agent_status(self, agent_id, *statuses):
        for status in statuses:
            self.send("agent", id=agent_id, status=status, note="Simulated lifecycle")

    def checks(self, stage, result="passed", command="synthetic-command"):
        self.send("validation", stage=stage, command=command,
                  result=result, details="Simulated output")

    def worker_barrier(self):
        self.task_status("working", "reported_complete")
        self.phase("worker_completion")
        self.phase("integration")
        self.task_status("integrated", "validated")
        self.phase("automated_validation")
        self.checks("automated")
        self.phase("independent_review")

    def review(self, reviewer="qa-1", result="passed"):
        self.agent(reviewer, "reviewer")
        self.agent_status(reviewer, "reported_complete")
        self.send("review", reviewer=reviewer, result=result, findings="Synthetic independent findings")
        self.agent_status(reviewer, "integrated", "validated", "closed")
        self.phase("defect_remediation")

    def acceptance(self):
        self.phase("final_validation")
        self.checks("final")
        self.phase("awaiting_human_acceptance")

    def test_plan_gate_and_verbatim_decision(self):
        with self.assertRaises(wf.WorkflowError):
            self.task_status("working")
        for phase in wf.PHASES[1:4]:
            self.phase(phase)
        with self.assertRaises(wf.WorkflowError):
            self.phase("task_decomposition")
        with self.assertRaises(wf.WorkflowError):
            self.send("approval", decision="plan", quote="", reference="session")
        self.approve("plan")
        self.assertEqual("Simulated human decision", self.state["approvals"][0]["quote"])

    def test_worker_barrier_distinguishes_reported_and_integrated(self):
        self.implementation()
        self.agent("a1", "worker")
        self.task_status("working", "reported_complete")
        with self.assertRaises(wf.WorkflowError):
            self.phase("worker_completion")
        self.agent_status("a1", "waiting", "working", "blocked", "working", "reported_complete")
        self.phase("worker_completion")
        self.phase("integration")
        with self.assertRaises(wf.WorkflowError):
            self.phase("automated_validation")
        self.agent_status("a1", "integrated")
        self.task_status("integrated")
        self.phase("automated_validation")
        with self.assertRaises(wf.WorkflowError):
            self.phase("independent_review")
        self.checks("automated")
        self.phase("independent_review")
        with self.assertRaises(wf.WorkflowError):
            self.send("review", reviewer="a1", result="passed", findings="self review")

    def test_blocker_and_final_validation(self):
        self.implementation()
        self.worker_barrier()
        self.review()
        self.send("defect", id="B1", status="open", description="Synthetic blocker", blocking=True)
        with self.assertRaises(wf.WorkflowError):
            self.phase("final_validation")
        self.send("defect", id="B1", status="resolved", resolution="Evidence provided")
        self.phase("final_validation")
        with self.assertRaises(wf.WorkflowError):
            self.phase("awaiting_human_acceptance")
        self.checks("final")
        self.phase("awaiting_human_acceptance")
        with self.assertRaises(wf.WorkflowError):
            self.phase("approved")

    def test_rejection_revision_and_separate_next_plan(self):
        self.implementation()
        self.worker_barrier()
        self.review()
        self.acceptance()
        self.approve("reject")
        with self.assertRaises(wf.WorkflowError):
            self.approve("advance", next="M01")
        with self.assertRaises(wf.WorkflowError):
            self.phase("milestone_closure")
        self.send("revision", reason="Implement Director feedback within scope", tasks=["F01"])
        self.phase("implementation")
        self.worker_barrier()
        with self.assertRaises(wf.WorkflowError):
            self.send("review", reviewer="qa-1", result="passed", findings="Old review")
        self.review("qa-2")
        self.acceptance()
        self.approve("accept")
        self.phase("milestone_closure")
        next_plan = dict(milestone="M01", scope="Synthetic second milestone",
                         tasks=[dict(id="T01", title="Second task", acceptance="Verified", dependencies=["F01"])])
        with self.assertRaises(wf.WorkflowError):
            self.send("open", **next_plan)
        self.approve("advance", next="M01")
        self.send("open", **next_plan)
        with self.assertRaises(wf.WorkflowError):
            self.send("task", id="T01", status="working", note="Too soon")
        self.implementation()
        self.send("task", id="T01", status="working", note="Approved predecessor satisfied")
        self.assertEqual(["plan", "reject", "accept", "advance", "plan"],
                         [entry["decision"] for entry in self.state["approvals"]])

    def test_failure_and_correction_require_new_reviews(self):
        self.implementation()
        self.worker_barrier()
        self.review(result="changes_requested")
        with self.assertRaises(wf.WorkflowError):
            self.phase("final_validation")
        self.send("revision", reason="Correct reviewer finding", tasks=["F01"])
        self.phase("implementation")
        self.worker_barrier()
        self.review("qa-2")
        self.acceptance()
        self.assertEqual(1, self.state["iteration"])

    def test_failed_check_cannot_be_masked(self):
        self.implementation()
        self.task_status("working", "reported_complete")
        self.phase("worker_completion")
        self.phase("integration")
        self.task_status("integrated")
        self.phase("automated_validation")
        self.checks("automated", "failed")
        self.checks("automated")
        with self.assertRaises(wf.WorkflowError):
            self.phase("independent_review")

    def test_revision_requires_matching_automated_rerun(self):
        self.implementation()
        self.task_status("working", "reported_complete")
        self.phase("worker_completion")
        self.phase("integration")
        self.task_status("integrated")
        self.phase("automated_validation")
        self.checks("automated", "failed", "acceptance-suite")
        self.checks("automated", command="acceptance-suite")
        self.send("revision", reason="Repair failed suite", tasks=["F01"])
        self.phase("implementation")
        self.task_status("working", "reported_complete")
        self.phase("worker_completion")
        self.phase("integration")
        self.task_status("integrated", "validated")
        self.phase("automated_validation")
        self.checks("automated", command="only-lint")
        with self.assertRaisesRegex(wf.WorkflowError, "acceptance-suite"):
            self.phase("independent_review")
        self.checks("automated", command="acceptance-suite")
        self.phase("independent_review")
        self.review()
        self.acceptance()

    def test_revision_requires_matching_final_stage_rerun(self):
        self.implementation()
        self.worker_barrier()
        self.review()
        self.phase("final_validation")
        self.checks("final", "failed")
        self.send("revision", reason="Repair final check", tasks=["F01"])
        self.phase("implementation")
        self.worker_barrier()  # Same command passes at the automated stage.
        self.review("qa-2")
        self.phase("final_validation")
        self.checks("final", command="only-lint")
        with self.assertRaisesRegex(wf.WorkflowError, "synthetic-command"):
            self.phase("awaiting_human_acceptance")
        self.checks("final")
        self.phase("awaiting_human_acceptance")

    def test_real_next_milestone_bound_to_unchanged_release_plan(self):
        sys.path.insert(0, str(Path(wf.__file__).resolve().parents[1]))
        try:
            from baseline import load_plan
            approved = load_plan()["M01"]
        finally:
            sys.path.pop(0)
        self.implementation()
        self.worker_barrier()
        self.review()
        self.acceptance()
        self.approve("accept")
        self.phase("milestone_closure")
        self.approve("advance", next="M01")
        self.state.update(simulated=False, project="enterprise-twin-workspace")
        wrong = deepcopy(approved)
        wrong[-1]["dependencies"] = []
        with self.assertRaises(wf.WorkflowError):
            self.send("open", milestone="M01", scope="Testing plan match", tasks=wrong)
        self.send("open", milestone="M01", scope="Testing plan match", tasks=approved)
        self.assertEqual(list(self.state["tasks"]), [r["id"] for r in approved])

    def test_prototype_milestones_accept_only_their_approved_amendments(self):
        sys.path.insert(0, str(Path(wf.__file__).resolve().parents[1]))
        try:
            from baseline import approved_tasks, load_plan
            original = load_plan()
            amendments = {m: approved_tasks(m) for m in ("M05", "M06", "M07", "M08", "M09", "M10")}
        finally:
            sys.path.pop(0)
        prior = {r["id"] for milestone in ("M01", "M02", "M03", "M04") for r in original[milestone]}
        real = {"project": "enterprise-twin-workspace", "simulated": False}

        def check(milestone, rows):
            fields = wf.milestone_fields({"milestone": milestone, "scope": "prototype", "tasks": rows}, prior)
            wf.check_release_tasks(real, fields)

        for milestone, approved in amendments.items():
            with self.subTest(milestone=milestone):
                check(milestone, approved)
                if milestone in original:
                    with self.assertRaises(wf.WorkflowError):
                        check(milestone, original[milestone])
                wrong = deepcopy(approved)
                wrong[-1]["dependencies"] = []
                with self.assertRaises(wf.WorkflowError):
                    check(milestone, wrong)
                prior.update(row["id"] for row in approved)

    def test_two_readonly_instances_before_implementation(self):
        for agent_id in ("qa-1", "qa-2"):
            self.agent(agent_id, "research")
        for agent_id in ("qa-1", "qa-2"):
            self.agent_status(agent_id, "reported_complete", "integrated", "validated", "closed")
        self.assertEqual({"qa-1", "qa-2"}, set(self.state["agents"]))
        self.assertEqual("simulation", self.event["source"])
        self.assertEqual("queued", self.state["tasks"]["F01"]["status"])

    def test_invalid_batch_and_competing_writer(self):
        wf.record(self.directory, [dict(kind="init", data=self.init)])
        journal = self.directory / "activity.jsonl"
        before = journal.read_bytes()
        with self.assertRaises(wf.WorkflowError):
            wf.record(self.directory, [dict(kind="lead", data={"status":"temporary"}),
                                       dict(kind="phase", data={"to":"implementation"})])
        with wf.lock(self.directory):
            with self.assertRaises(OSError):
                wf.record(self.directory, [dict(kind="lead", data={"status":"collision"})])
        self.assertEqual(journal.read_bytes(), before)

    def test_recovery_in_new_process_and_bad_tail(self):
        def cli(action):
            return subprocess.run([sys.executable, "-B", wf.__file__, "--dir", str(self.directory), action],
                                  capture_output=True, text=True)
        wf.record(self.directory, [dict(kind="init", data=self.init)])
        snapshot = self.directory / "workflow-state.json"
        state = json.loads(snapshot.read_bytes())
        snapshot.unlink()
        self.assertNotEqual(0, cli("verify").returncode)
        self.assertEqual(0, cli("recover").returncode)
        self.assertEqual(state, json.loads(snapshot.read_bytes()))
        self.assertEqual(0, cli("verify").returncode)
        with (self.directory / "activity.jsonl").open("ab") as handle:
            handle.write(b'{"seq":2')
        self.assertNotEqual(0, cli("recover").returncode)
        self.assertEqual(state, json.loads(snapshot.read_bytes()))


if __name__ == "__main__":
    unittest.main()

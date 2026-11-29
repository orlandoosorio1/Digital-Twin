# Working in this repository

This unnamed portfolio prototype helps an IT portfolio manager evaluate software decisions against traceable synthetic evidence. The authority for Release 1 is [the build plan](docs/enterprise-twin-build-plan.md). Preserve its bytes, task dependencies, acceptance criteria and independent business expectations unless the Technical Director explicitly approves a change.

The Technical Director owns scope, plan approval, acceptance and advancement. The primary Codex session owns delegation, integration, independent verification and reporting. A specialist works only within the current approved scope and its written assignment. A role definition grants no standing authority to implement.

1. **Resume from evidence.** From the root run `scripts\python.cmd scripts\workflow\workflow.py --dir tracking verify`. Inspect `tracking/workflow-state.json`, recent `tracking/activity.jsonl` entries, approval evidence and the latest milestone report. If they disagree, follow the recovery procedure before acting. Read the assigned baseline rows and relevant design sections on demand.
2. **Plan before delegation.** Present the milestone, task IDs, owners, dependencies, parallel work, deliverables and checks before spawning. Record the actual native instance ID, assignment, paths, start and status. Use distinct IDs for repeat instances of a specialty and disjoint write sets. Read-only reviewers return findings. Reserve tracking writes for the lead.
3. **Observe the gates.** Implementation requires explicit milestone plan approval. Obtain separate authorization for changes to scope or significant architecture, destructive actions, paid services, external infrastructure, commits, pushes and deployment. Sandbox approval and milestone authority are separate. Preserve tool and filesystem restrictions.
4. **Verify independently.** Wait for required workers, inspect delivered files, integrate, test and obtain an independent review. Log exact checks, failures, remediation and reruns. Keep expected answers independent. Keep credentials, transcripts containing secrets and customer data out of the repository.
5. **Stop at acceptance.** Present one consolidated milestone report. Record actual human decisions and their source. After rejection, revise the same milestone. Starting the next milestone requires explicit advancement and a new plan approval.

Use [orchestration and gates](docs/engineering/ORCHESTRATION.md), [quality gates](docs/engineering/QUALITY_GATES.md), [monitoring](docs/engineering/MONITORING.md) and the [milestone index](docs/MILESTONES.md) as needed. Read the current milestone and its actual approval history in the verified workflow state before starting work.

## Git history and publication

Group each commit around one reviewable outcome. Include its implementation, relevant tests and supporting documentation together. Use an imperative subject that names the behavior. In the body, explain the reason for the change, cite a milestone or task when relevant, and record the checks actually run and their results.

The Director has authorized the lead to commit verified changes locally and push accepted milestones to `main` in `orlandoosorio1/Digital-Twin`. This standing instruction supplies the Git authorization in rule 3 for those actions. Record the Director's acceptance before pushing the milestone.

Before publishing, inspect the staged paths and diff for unrelated changes, credentials, machine-specific data and generated output. Check whitespace, run the relevant verification, and confirm the destination repository, branch and outgoing commits.

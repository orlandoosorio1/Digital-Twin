# Engineering orchestration and approvals

The Technical Director is the Product Owner and final acceptance authority. The lead owns a milestone from requirements review to its acceptance report. A specialist has one bounded assignment. It can report completion and findings. Only the lead records integration and independent validation. Only the Director grants human approvals.

## One milestone from proposal to closure

| Step | Phase | Exit evidence |
|---:|---|---|
| 1 | Requirements review | Decision, scope, source requirements, acceptance checks and open assumptions identified |
| 2 | Technical investigation | Relevant official references, repository observations, feasibility and unknowns |
| 3 | Milestone planning | Proposed tasks, dependencies, files, validation and exclusions presented to Director |
| 4 | Awaiting human plan approval | Director's actual approval, quoted with a conversation or decision reference |
| 5 | Task decomposition | Bounded owners, original acceptance checks, parallel lanes and merge order |
| 6 | Agent delegation | Visible execution plan, queued instances, ownership, prerequisites and expected outputs |
| 7 | Implementation | Approved edits and preliminary checks, issues and activity recorded |
| 8 | Worker completion | Every required implementation task and worker has delivered a result. Identify blocked or incomplete assignments before crossing this barrier. |
| 9 | Integration | Lead inspects the actual files and evidence, reconciles conflicts and records each integration |
| 10 | Automated validation | Relevant commands run against integrated files, with results and environment recorded |
| 11 | Independent review | Separate reviewer reads the original requirements and evaluates the integrated version |
| 12 | Defect remediation | Triage findings, record blocking defects and delegate corrections. If clean, record the review outcome and proceed. |
| 13 | Final validation | Recheck affected behavior, repeat material independent review and reconcile task/agent dispositions |
| 14 | Awaiting human acceptance | Deliver concise report with evidence, limitations and manual inspection steps. Stop. |
| 15 | Approved or rejected | Record the Director's decision and its source. A rejection opens revision on the same milestone. |
| 16 | Milestone closure | Close the accepted milestone. Separate explicit authority is needed to advance, open the next planning cycle and later begin its implementation. |

M00's detailed scope and instruction to execute were supplied by the Director in the Phase 00 request. They are the plan authorization for this bootstrap. New milestones need their own plan approval. Use the [milestone index](../MILESTONES.md) to select task IDs and `scripts/baseline.py` to read their actual dependencies and checks. Carry validated dependencies forward through closed milestones. The baseline's V01–V12 apply at the stages that deliver their behavior.

## Assignment and handoff

Before spawning, present the milestone, task IDs, specialties, parallel work, dependencies, owned files, deliverables and acceptance checks. Log the queue entry and then the native instance ID when available. An assignment should be small enough for the lead to inspect without reproducing a second implementation. A useful prompt template is “For [milestone/task], own [paths], using [specific sources]. Deliver [behavior]. Verify [checks]. Report changed files, exact results, assumptions and blockers.”

Use one worker for a small change, several for independent components, and multiple instances of the same specialty when their outputs can be validated separately. Reserve scarce slots for work that is ready. Keep authoring and verification oracles independent. Allocate a single writer per path or intentionally sequence edits. Isolated worktrees are an option for later authorized Git work after the repository has a suitable base. The lead is the single logical author of the project journal. Use the monitor while agents are running and record meaningful waits or blocks. A working agent need not emit heartbeat events.

Read native handoffs, examine file contents, inspect diffs (including untracked files), run relevant tests, and reopen corrections when needed. A lifecycle record marked closed means the lead has released the assignment. Invoke a native close control only when exposed by the current client. Preserve the difference between an idle native thread and a closed repository assignment.

## Human decisions and remediation

| Decision | Who grants it | Evidence to retain |
|---|---|---|
| Approve an implementation plan | Technical Director | Milestone ID, specific scope/plan revision, quoted message and reference |
| Change requirements, business expectations or architecture materially | Technical Director | Before/after, impact, affected checks and explicit approval before work |
| Destructive operation, paid service, external infrastructure, commit, push or deploy | Technical Director | Exact action, target, effect and specific authorization. Tool permission may also be required. |
| Accept, reject, or advance | Technical Director | Actual decision and reference. Keep acceptance and advancement separate. |

Ordinary local edits, debugging and tests inside an approved milestone proceed within assigned file and tool permissions. Log additional action-specific authorizations and their evidence in the milestone report or a linked decision record before acting. A successful shell command, approval from sandbox review, elapsed time, a model message or a green CI run cannot supply the Director's decision.

For rejection, record the feedback verbatim where practical and its source. Map it to affected requirements and tasks. Use the revision event to begin a new iteration of the same scope, delegate changed files, integrate corrections, rerun tests, obtain fresh independent review, and return a revised report at awaiting human acceptance. A change to approved scope requires separate Director approval. For engineering failures use at most two focused repair attempts per distinct issue before reporting the blocker, evidence and remaining options. Continue independent authorized tasks while a blocker is open.

## State, enforcement and recovery

The [writer command and event contract](../../scripts/workflow/README.md) define the supported way to record work. The JSONL journal contains ordered observations of assignments and decisions. The JSON snapshot is its derived current view. Use the monitor for read-only inspection. Snapshot and event schemas live with the workflow scripts. A journal entry with a human quote is the lead's record of a decision. Anyone with write access to local files can edit the records.

The transition engine checks phase order, dependencies, implementation completion, integration, validation, reviewer reports, blocking defects, acceptance and advancement. Evidence authenticity, the truth of test output, actual source-control operations, reviewer independence of mind, per-file editing discipline, scope changes and spending require lead oversight and actual tool permissions. The engine never spawns, stops or authorizes a real agent process. No project hook is installed. Start/stop hooks can observe native events on supported and trusted clients, but a hook alone cannot identify task integration, acceptance or the Director's intent. This session has a native collaboration adapter with different selectors, and explicit reporting keeps one consistent journal. [Official hooks and event availability](https://learn.chatgpt.com/docs/hooks)

To resume, run the writer's read-only `verify`, inspect the state, approval source, last events, working tree, active native instances and open defects. For a valid journal and stale/missing snapshot, run `scripts\python.cmd scripts\workflow\workflow.py --dir tracking recover` and verify again. If the journal is corrupt or truncated, preserve the original and reconcile against the latest report or a known good copy before proposing a repair. Do not silently discard observations. If work exists without authority, stop at the applicable gate.

## Consolidated milestone report

Use one report in `tracking/milestone-reports/` per milestone with dated revision entries. Include objective and approved requirements, task and agent IDs, created/modified files, integration outcome, commands and results, independent review, defects and resolutions, outstanding limitations, consequential choices, acceptance checks, manual review steps and current human approval status. Link to the journal sequence or task IDs for detail. Report the status at handoff and wait for the Director.

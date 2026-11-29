# Workflow command reference

Use Python 3.11+ and its standard library. Run these commands from the repository root. The examples use PowerShell. On this Windows workstation the following variable selects the preinstalled interpreter.

```powershell
$workflowPython = "$env:USERPROFILE\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe"
& $workflowPython -B scripts/workflow/workflow.py verify
& $workflowPython -B -m unittest discover -s scripts/workflow -v
```

The default store is `tracking/`. Place `--dir PATH` **before** the subcommand to select a disposable store. `verify` checks the local journal and compares its replay to the snapshot. Run `recover` to reconstruct a missing or stale snapshot from the complete journal. On a malformed or torn journal line, preserve the journal, inspect the last valid prefix and request Director approval before any destructive repair. Recovery never removes journal records.

The orchestrator is the single reporting authority. For example, after actually changing focus, record a lead status in the selected store.

```powershell
@{kind='lead'; data=@{status='Reviewing the integrated foundation'}} |
  ConvertTo-Json -Depth 8 -Compress |
  & $workflowPython -B scripts/workflow/workflow.py record --file -
```

Use `record --file requests.json` for UTF-8 input from a file, or `record --json` for a literal JSON argument when the calling shell preserves quotes. Input is one object or an ordered array. Optional `at` is an ISO 8601 timestamp with an offset, suitable for recording observations made before the logger existed. For example:

```json
{"kind":"phase","data":{"to":"technical_investigation"}}
```

### Request types

Each row describes the `data` object. Record only decisions, work and results that have occurred. Keep secrets and transcript contents outside the journal. Use short evidence references and quotes from approval messages.

| Kind | Fields and behavior |
|---|---|
| `init` | An empty store accepts `project, milestone, scope, tasks, simulated`. Each task has string `id, title, acceptance`, ordered `dependencies` as a list of IDs, and optional `stage` of `work` (default), `validation` or `review`. Supply tasks in topological order. Use `simulated:true` for test fixtures. |
| `phase` | `to` must be the next named phase, subject to the barriers below. |
| `approval` | `decision` can be `plan, accept, reject, advance`. Include `quote` (the Director's actual words) and `reference` (the originating conversation/message reference). `advance` also needs the next milestone ID in `next`. |
| `open` | After closure and a recorded advance decision, supply the authorized next `milestone, scope, tasks`. Starts requirements review. A fresh plan decision is required to execute. Dependencies may reference validated tasks from closed milestones. |
| `task` | `id, status, note`. Record every lead-owned and delegated task independently of the individual assignment. Use the approved baseline's exact task IDs, dependencies and acceptance criteria when opening M01–M06. |
| `agent` | Introduce each unique instance with `id, task, mode, role, responsibility, files, dependencies, status:"queued"`. Mode is `worker`, `reviewer` or `research`. Files and dependencies are lists. Use a unique execution-context ID from the native client when available. Subsequent records use `id, status, note`. Record the returned native ID in the spawn note if it was unknown when queuing. |
| `lead` | `status` is the lead's reported activity. |
| `validation` | `stage` is `automated` or `final`. Record the actual `command, result, details`. Result is `passed` or `failed`. Results from a previous revision do not satisfy current gates. |
| `review` | `reviewer` is a reported-complete independent reviewer instance from this revision. Include `result` of `passed` or `changes_requested` and `findings`. Any changes request in this iteration prevents final validation. |
| `defect` | Open with `id,status:"open",description,blocking` (boolean). Resolve a recorded defect with `id,status:"resolved",resolution`. Keep evidence of the fix and its verification in the resolution or linked report. |
| `revision` | `reason,tasks` (nonempty list of affected IDs). In response to rejection or failed checks/findings, return to agent delegation in the same milestone and increment the iteration. Record a fresh reviewer assignment. The revision does not change the approved scope. |

A queued assignment advances to spawned, working and reported_complete. The lead then records integrated, validated and closed. At execution time waiting and blocked assignments can return to working. A reported completion can fail validation or need revision. A failed validation requires a revision request before restarting work. Tasks follow the same progression, entering working directly from queued and ending at validated. A delivered assignment may be integrated and preliminarily validated while dependent tasks continue. Preserve the separate milestone-level integration and validation barriers.

For the real project, `open` checks the complete ordered task set, titles, dependencies and acceptance criteria for M01 through M06 against `scripts/baseline.py` and its verified plan digest. Obtain the `tasks` list with `& $workflowPython -B scripts/baseline.py M01` (substitute the approved milestone). Independent reviewer instances can target an integrated work task without reopening it. Keep the stronger invariants of the approved scope in the Director's decision and report.

### Milestone barriers

```text
requirements_review → technical_investigation → milestone_planning → awaiting_plan_approval
  plan decision → task_decomposition → agent_delegation → implementation
  → worker_completion → integration → automated_validation → independent_review
  → defect_remediation → final_validation → awaiting_human_acceptance
  accept decision → approved → milestone_closure → advance decision → open next milestone
  reject decision → rejected → revision → agent_delegation (same milestone)
```

Start workers after plan approval, assign bounded research before implementation, and start independent reviewers after successful automated validation. A work task can start once its dependencies are validated. To pass the worker barrier, every required work task and implementation worker must have delivered. To enter automated validation, the lead must have integrated them all. Review requires successful automated checks. Final submission requires independent review, no unresolved blocking defects, successful final checks, and every task and assignment validated. A passing check cannot clear another failing check in the same iteration. Repeat affected checks as part of the new iteration.

### Persistence and trust

The journal identifies a validation check by its milestone, stage and exact command string. Each failed command remains outstanding until that command passes at the same stage in a later revision. A new revision also needs current passing automated and final validation. The gate names outstanding commands so the lead can rerun and record the affected checks.

The append-only JSONL journal is authoritative for recorded workflow activity. Each line contains a sequence number, UTC timestamp, milestone ID, event kind and payload, and a source of `simulation` or `orchestrator-reported`. The compact JSON snapshot is its current projection. It contains project, current milestone/scope/phase, task and agent maps, lead status, defects, decisions, revisions, validations, independent reviews, closed milestone task IDs, sequence and timestamp. Inspect the journal to recover past milestones' full assignments.

Writers acquire an OS advisory lock on `.workflow.lock`, replay the journal, validate the whole request, append complete JSONL records, flush them to disk and atomically replace the snapshot. The lock file can remain between executions. The OS releases the lock when the writer exits. A competing writer fails and can retry after the active writer exits. If interrupted after an append, verify first and recover the snapshot as needed. A multi-event request is validated before appending. A crash during disk writes can leave a valid prefix or incomplete last line. Reconcile the sequence before retrying a request.

Checks enforce data transitions. The lead verifies the facts behind evidence, ownership, reviewer independence, actual test execution and the Director's identity and intent. A journal records an attributed decision and can be edited locally by a user with write access. An approval entry does not grant shell, sandbox, billing or deployment permissions.

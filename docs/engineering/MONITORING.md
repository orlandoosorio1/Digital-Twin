# Observe milestone activity

From a second PowerShell terminal in the project root, run:

```powershell
.\scripts\python.cmd scripts\monitor\monitor.py
```

The monitor reads the current milestone immediately, polls every three seconds and prints the next view when the record or its freshness changes. Press Ctrl+C to exit. Use `--once` to print one snapshot for a report. Use `--events 20` for a longer journal tail. The default stale threshold is five minutes. Set `--stale-seconds 60` for a shorter reporting window.

To open a **new Windows Terminal window** explicitly, run the following from the project root on a machine with the `wt.exe` alias. The regular PowerShell command above also works in an existing terminal.

```powershell
wt.exe -w new new-tab -d "$PWD" --title "Milestone activity" cmd.exe /d /c scripts\python.cmd scripts\monitor\monitor.py
```

## Read the view

| Field | Interpretation |
|---|---|
| Source and time | **ORCHESTRATOR-REPORTED** identifies entries written by the lead. **SIMULATED TEST DATA** identifies a disposable test run. The UTC offset is part of the update time. **POSSIBLY STALE** means the reporting window elapsed. A human approval gate may legitimately remain quiet for days. |
| Agents | Instance, specialty, task, responsibility, assigned paths and timestamps come from the assignment record. The status is the last one the lead logged. A worker's `reported_complete` is a handoff. `integrated` and `validated` are later decisions by the lead. `closed` records the project assignment ending. |
| Tasks and integration | Each task has a status and dependencies. Integration counts distinguish work awaiting inspection, integrated work and validated work. |
| Validation and review | The latest commands, outcomes and independent findings are reported separately. An open blocking defect or missing validation can keep the milestone at its gate. |
| Approval | The phase and human decision references show whether the milestone is waiting for plan approval or acceptance. Exact statements remain in the workflow record. |
| Recent events | Sequence, milestone, timestamp and event details come from the JSONL journal. The monitor reads the snapshot and its matching journal tail. If a write is in flight it may briefly print **VIEW UNAVAILABLE**. Persistent disagreement requires the lead's recovery procedure. |

The monitor opens both tracking files for reading. It has no execution or approval controls. The lead records native observations through the workflow command. The monitor does not connect to the Codex control plane, inspect private session storage or infer progress from wall-clock time. Restarting it reads the persisted state. For a complete history, inspect `tracking/activity.jsonl`.

## Inspect actual Codex work

- In the current conversation, open an agent activity entry to inspect that child thread. Where the client offers **Subagents**, the **Active** and **Done** lists expose reported activity and completed results. In clients with a background-agent panel, expand its entry for the thread. Native client surfaces can differ. [Codex subagent management](https://learn.chatgpt.com/docs/agent-configuration/subagents)
- In an interactive Codex CLI, `/subagents` switches between active child threads. The installed Windows CLI also exposes `codex.cmd agents`, its session command center. Browsing sessions does not turn the local workflow monitor into a source of native telemetry. Check `codex.cmd agents --help` for locally available options. [Codex CLI subagent controls](https://learn.chatgpt.com/docs/agent-configuration/subagents)
- In the Phase 00 session the lead's native tools could spawn, list, message, wait, interrupt and follow up by instance ID. Its spawn interface supplied no specialty selector. Its control surface supplied no native close call. The lead records thread handoff and logical closure separately from a native close. Child threads run inside Codex. Opening a terminal is a separate user action.
- Codex documents `SubagentStart` and `SubagentStop` hooks. These report boundaries in a host configured to run the hooks. They do not establish a task assignment, implemented quality gate or human decision. This repository's explicit journal is the portable source for all three. [Codex hooks](https://learn.chatgpt.com/docs/hooks)

## Verify the monitor

```powershell
.\scripts\python.cmd -B -m unittest discover -s scripts/monitor -p "test_monitor.py" -v
```

The suite creates disposable synthetic events, invokes the actual one-shot monitor, checks provenance and stale status, tests inconsistent reads, and compares the input directory before and after. For current work, the independent check is the actual `--once` command against the repository tracking files. A labeled synthetic run demonstrates presentation only.

## Run the named-specialty smoke check in a fresh session

Use this procedure when the current spawn interface cannot select a project-defined role. Start a fresh interactive CLI from the project root with `codex.cmd -C .`. Use the normal project trust prompt only if you trust this workspace. The CLI must load this project's configuration and expose a way to request a named agent. A new desktop process is not an established prerequisite. Keep the current M00 acceptance state intact.

Give the new lead this prompt:

> Run only the M00 native named-role smoke check in MONITORING.md. Show the plan before delegating. Spawn two separate instances explicitly selecting the loaded research_analyst role. SM01 reads docs/enterprise-twin-build-plan.md and reports its SHA-256 and the exact dependencies of T10. SM02 reads .codex/config.toml and .codex/agents/research_analyst.toml and reports the configured limit, reasoning effort and edit boundary. Both return findings without edits. Use the isolated live smoke journal below. Wait for both results, inspect the two native threads, verify the answers against those files, show the two IDs and the monitor's one-shot output. Preserve the main milestone and request no approval transition. If role selection is unavailable, record that limitation and stop.

The **lead** uses the following setup in PowerShell. A unique directory under `tracking/` keeps this live observation separate from the release ledger. This creates a workflow record only. It does not create an agent.

```powershell
$smokeDir = Join-Path 'tracking' ('named-smoke-' + [guid]::NewGuid().ToString('N'))
$smokeTasks = @(
    @{id='SM01'; title='Baseline inspection'; acceptance='Native research_analyst returns hash and T10 dependencies'; dependencies=@()}
    @{id='SM02'; title='Configuration inspection'; acceptance='Second native research_analyst returns verified effective settings'; dependencies=@()}
)
function Write-SmokeEvent($kind, $data) {
    @{kind=$kind; data=$data} | ConvertTo-Json -Depth 8 |
        .\scripts\python.cmd scripts\workflow\workflow.py --dir $smokeDir record --file -
    if ($LASTEXITCODE -ne 0) { throw 'Smoke event recording failed.' }
}
Write-SmokeEvent 'init' @{simulated=$false; project='enterprise-twin-workspace'; milestone='M00';
    scope='Read-only named-agent activation smoke'; tasks=$smokeTasks}
```

1. For each task queue a unique assignment ID (such as `smoke-a` and `smoke-b`). Use `Write-SmokeEvent 'agent' @{id='smoke-a'; status='queued'; role='research_analyst'; mode='research'; task='SM01'; responsibility='Verify baseline hash and T10 dependencies'; files=@(); dependencies=@()}` and the corresponding SM02 assignment. Record the read set in the responsibility or event note. Neither instance has a write set.
2. Explicitly invoke the native named role twice. Keep the returned thread IDs and the native role selection request or host-reported role metadata for each child. A task nickname, an agent's self-description or a copied role prompt cannot establish profile activation. If the client lacks that evidence, report the smoke as unverified. Do not substitute a terminal session for either child.
3. Record actual lifecycle transitions with `Write-SmokeEvent 'agent' @{id='smoke-a'; status='spawned'; note='...'}` and repeat for `smoke-b`. Include each native ID and evidence of the selected role in its spawn note. Record `working` when observed and `reported_complete` when each child returns its own findings. Include references to the thread and results. Record a blocker if an active assignment fails.
4. After both return, compare the hash to `Get-FileHash docs/enterprise-twin-build-plan.md`, inspect the T10 row, and read both TOML files. Compare the reported file-configured limit to the actual client limits. Record `integrated`, `validated` and logical `closed` for successful assignments with their respective observations. Keep the side journal in its research phase. The release ledger retains its human-acceptance gate.
5. Run `.\scripts\python.cmd scripts\monitor\monitor.py --tracking $smokeDir --once --events 20`. Confirm the two assignments, recorded native IDs in journal notes, separate handoffs and both validation results. The banner must say **ORCHESTRATOR-REPORTED**. Cite the side journal path in the smoke result. Compare the original release state before and after to verify its milestone and approval history were preserved.

# Development

Use Python 3.12 to match CI. The generator uses only the standard library and supports Python 3.11 or newer. To check the supported minimum, repeat the verification with Python 3.11. On Windows set `PYTHON` to the installed interpreter path if `scripts\python.cmd` cannot find it. On macOS or Linux use `python3`. The [Explorer](../apps/explorer/README.md#run-it) has its own Node 24 installation steps.

Inside `apps/explorer`, run `npm run lint` to check the app, browser tests and build plugins. Treat changes to effect dependencies as behavior changes and recheck the interactions they control.

The two verification workflows use read-only repository access. When updating GitHub Actions, check the release and full commit ID against the publisher’s repository and update the version comment with the pin. Keep the Explorer npm cache tied to its own lockfile.

## Generate and verify

```powershell
.\scripts\python.cmd -B scripts/generate.py --output scratch/december-rebuild
.\scripts\python.cmd -B scripts/generate.py --check
.\scripts\python.cmd -B scripts/generate.py --release 1 --check
.\scripts\python.cmd -B scripts/verify.py
```

The first command publishes a complete release 2 pack in a fresh directory. With no arguments, the generator builds release 2 in `data/2026-12-31-r2`. `--release 1` builds the baseline in `data/2026-12-31`. Running it against an identical pack verifies the existing bytes. A differing pack is reported so a historical snapshot cannot be silently replaced. The [release 1 manifest](../data/2026-12-31/manifest.json) covers nine baseline CSVs and seven agreements. It records the schema version, dates, time zone, lengths, SHA-256 digests and CSV row counts. The [release 2 manifest](../data/2026-12-31-r2/manifest.json) also records the release number, currency and hours per working day. Exports use UTF-8 and LF line endings.

The verifier runs independent acceptance tests against both releases, compares each publication with a clean build, and produces two further builds of each in fresh directories with different Python hash seeds. It compares every byte and regenerates the named review in a temporary folder. Of the commands below, the first runs just the tests. The other two rewrite the tracked review and both answer keys respectively. Use them only when deliberately changing those outputs.

```powershell
.\scripts\python.cmd -B -m unittest discover -s tests -v
.\scripts\python.cmd -B tests/review.py
.\scripts\python.cmd -B tests/scenario_answers.py --write
```

## Inputs and reproducibility

- [Company configuration](../config/company.json) fixes the organizational headcounts, baseline system catalog, snapshot calendar, currency and working calendar.
- [Identity register](../data/names.csv) permanently pairs each employee ID with its fictional display name. IDs were assigned once to the existing 1,000 roster entries. The second and third occurrences of Jordan Brooks became Jocelyn Brooks (`EMP-000681`) and Jordan Bellamy (`EMP-000682`). The first remains Jordan Brooks (`EMP-000594`). Keep these IDs with their records when sorting or changing names.
- [Workforce definitions](../scripts/workforce.py) build departments, reporting positions, specialties and system ownership from those identities. [Portfolio definitions](../scripts/portfolio.py) contain the seven client briefs, the planned matrix, workstream responsibilities and synthetic agreements.
- [Staffing](../scripts/staffing.py) fills the planned positions from the existing workforce. It matches on practice, specialty, leadership level and employment dates, with deterministic tie-breaking. Named leaders occupy approved seats. Every eligible practice employee left outside the portfolio receives one non-client staffing status.
- [Operating layer](../scripts/operations.py) sets the offices, leavers, rate card, commercial terms, milestones, system catalog, dependencies, access policy and engagement needs. Comments mark the findings planted for the scenarios.
- [Independent acceptance criteria](../tests/brief.py) are separate from generation. [Release 2 tests](../tests/test_operations.py) confirm the baseline is unchanged and recalculate every invoice, contract value and access grant. The tests also exercise invalid assignments, wrong-client sponsors, reporting cycles and date boundaries using isolated fixtures.

## Explore from the command line

Start with an employee, a client or an engagement ID. Lookups default to release 1. Pass `--snapshot data/2026-12-31-r2` for the full snapshot.

```powershell
.\scripts\python.cmd -B scripts/explore.py EMP-000006
.\scripts\python.cmd -B scripts/explore.py EMP-000002
.\scripts\python.cmd -B scripts/explore.py CLI-003
.\scripts\python.cmd -B scripts/explore.py ENG-003 --roster
.\scripts\python.cmd -B scripts/explore.py EMP-001020 --snapshot data/2026-12-31-r2
```

On macOS or Linux, replace `.\scripts\python.cmd` with `python3`. The first lookup shows a finance consultant's direct line manager, delivery contact, workstream lead, engagement leadership, client sponsor and statement of work. The second shows an unassigned presales employee. The client lookup summarizes delivery teams, and `--roster` lists every named member. The last lookup uses release 2 to show an employee who left in October.

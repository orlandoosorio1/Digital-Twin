# Enterprise technology portfolio prototype

Release 1 asks how many conferencing licenses procurement can release while preserving client training access. The local command-line prototype calculates a recommendation from fictional contracts, usage records and owner decisions stored in Neo4j.

| Location | Purpose |
|---|---|
| [Build plan](docs/enterprise-twin-build-plan.md) | Authoritative product, design, task and verification baseline |
| [Vision](docs/PRODUCT_VISION.md) and [milestone index](docs/MILESTONES.md) | Decision context, milestone boundaries and future direction |
| [Agent registry](docs/engineering/AGENT_REGISTRY.md) | Specialties, configuration and authority |
| [Engineering protocol](docs/engineering/ORCHESTRATION.md) and [quality gates](docs/engineering/QUALITY_GATES.md) | Execution, approvals, revision, validation and reporting |
| [Monitoring](docs/engineering/MONITORING.md) and [workflow prompts](docs/engineering/WORKFLOW_PROMPTS.md) | Observe work or resume it in another session |
| [M00 report](tracking/milestone-reports/M00.md) | Delivered scope, checks, limitations and manual review |
| [M01 report](tracking/milestone-reports/M01.md) and [renewal source pack](fixtures/renewal-v1/README.md) | Data foundation verification, source documents and row/contract-clause locators |
| [M02 report](tracking/milestone-reports/M02.md) | Signed renewal recommendation, hypothetical comparisons and verification results |

## Load and inspect the data foundation

Start a local Linux-container Docker engine. From this directory, run the following in PowerShell. The first build needs registry access. The graph has no published host ports and uses a private, internal Compose network. Its named volume retains the graph across restarts.

```powershell
docker compose -p renewal-demo up -d --wait db
docker compose -p renewal-demo run --build --rm seed
docker compose -p renewal-demo run --rm seed
docker compose -p renewal-demo exec -T db cypher-shell -d neo4j "MATCH (s:Assignment {id:'S121'})<-[:FOR_SEAT]-(a:AccessAssertion)-[:SUPPORTED_BY]->(e:Evidence)-[:IN_DOCUMENT]->(d:SourceDocument) RETURN s.ds, a.disposition, d.relativePath, e.locator ORDER BY s.ds, a.disposition"
```

On a fresh volume the first seed reports `created: true`. Repeating it reports `created: false` with the same digest, 1,020 nodes and 2,009 relationships for this version. The query returns both the release attestation and the named-host roster entry. Inspect the [original files](fixtures/renewal-v1/README.md) for their wording. Store each new source revision in a separate directory and retain the original bytes for earlier snapshots.

To run the M01 validation suite, use a separate project. The integration tests create isolated synthetic revisions in its graph. They read the independent oracle from a read-only test mount. The application image is built from `services/api/`.

```powershell
docker compose -p renewal-check run --build --rm -v ./db/migrations:/migrations:ro -v ./tests/schema:/checks:ro runtime python -m unittest discover -s /checks -v
docker compose -p renewal-check run --rm -v ./db/migrations:/migrations:ro -v ./fixtures:/fixtures:ro -v ./tests:/tests:ro runtime python -m unittest discover -s /tests/integration -v
docker compose -p renewal-check stop
```

## Calculate the renewal recommendation

After loading the graph above, run these commands in PowerShell. The digest identifies the exact synthetic dataset printed by the seed command. The first evaluation recommends a purchase. The second evaluates procurement's proposed 120 seats.

```powershell
$renewalDataset = '8f6838ffd7abf12fe2006b1145c6cb2fdf6a5df42a8b97f311e65a0193823b62'
docker compose -p renewal-demo run --build --rm runtime python -m runtime.recommend --dataset $renewalDataset --summary
docker compose -p renewal-demo run --rm runtime python -m runtime.recommend --dataset $renewalDataset --seats 120 --summary
```

For this dataset, 24 documented clearances support renewing 126 seats at $18,144 for the year. That saves $3,456 against the $21,600 baseline. The signed minimum of 120 permits a $4,320 reduction if six additional seats qualify for release. Seat S121 remains on hold because the training roster and release register disagree.

Omit `--summary` for the full JSON result with individual seats, owners and source references. Add `--minimum 140 --seats 140` to evaluate a hypothetical stricter floor. Look up evidence IDs in the [source index](fixtures/renewal-v1/README.md).

Run the decision suite in a separate Compose project. It compares the graph and CLI with independently recorded answers and imports temporary variants that change the underlying evidence.

```powershell
docker compose -p renewal-check run --build --rm -v ./db/migrations:/migrations:ro -v ./fixtures:/fixtures:ro -v ./tests:/tests:ro runtime python -m unittest discover -s /tests/decision -v
docker compose -p renewal-check stop
```

## Observe engineering activity

From PowerShell in this folder, inspect the current state and launch the monitor in your terminal.

```powershell
.\scripts\python.cmd scripts\workflow\workflow.py --dir tracking verify
.\scripts\python.cmd scripts\monitor\monitor.py
```

The launcher uses the installed Codex Python runtime or a local Python 3.11+ interpreter. The framework uses the standard library. The monitor exits with Ctrl+C. Start a new Codex session in this folder and use the [resume prompt](docs/engineering/WORKFLOW_PROMPTS.md) to hand work back to the lead.

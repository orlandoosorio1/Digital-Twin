# Enterprise technology portfolio prototype

Release 1 asks whether conferencing licenses can be reduced at renewal while preserving client training access. The first data milestone connects a fictional evidence pack to a reproducible local graph.

| Location | Purpose |
|---|---|
| [Build plan](docs/enterprise-twin-build-plan.md) | Authoritative product, design, task and verification baseline |
| [Vision](docs/PRODUCT_VISION.md) and [milestone index](docs/MILESTONES.md) | Decision context, milestone boundaries and future direction |
| [Agent registry](docs/engineering/AGENT_REGISTRY.md) | Specialties, configuration and authority |
| [Engineering protocol](docs/engineering/ORCHESTRATION.md) and [quality gates](docs/engineering/QUALITY_GATES.md) | Execution, approvals, revision, validation and reporting |
| [Monitoring](docs/engineering/MONITORING.md) and [workflow prompts](docs/engineering/WORKFLOW_PROMPTS.md) | Observe work or resume it in another session |
| [M00 report](tracking/milestone-reports/M00.md) | Delivered scope, checks, limitations and manual review |
| [M01 report](tracking/milestone-reports/M01.md) and [renewal source pack](fixtures/renewal-v1/README.md) | Data foundation verification, source documents and row/contract-clause locators |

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

## Observe engineering activity

From PowerShell in this folder, inspect the current state and launch the monitor in your terminal.

```powershell
.\scripts\python.cmd scripts\workflow\workflow.py --dir tracking verify
.\scripts\python.cmd scripts\monitor\monitor.py
```

The launcher uses the installed Codex Python runtime or a local Python 3.11+ interpreter. The framework uses the standard library. The monitor exits with Ctrl+C. Start a new Codex session in this folder and use the [resume prompt](docs/engineering/WORKFLOW_PROMPTS.md) to hand work back to the lead.

# Enterprise technology portfolio prototype

Explore a synthetic consulting firm with 1,000 employees, nine departments and 12 applications. Find a colleague and their manager, inspect access to a system, or follow the records behind an onboarding or a disputed invoice. The historical portfolio preserves the original 150-person conferencing case and its saved decisions.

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
| [M03 report](tracking/milestone-reports/M03.md) | Saved scenarios, evidence API, training path, owner worklist and live HTTP verification |
| [M04 report](tracking/milestone-reports/M04.md) | Local browser workspace, comparison examples, 3D and keyboard journeys, and verification |
| [M05 report](tracking/milestone-reports/M05.md) | Fresh-clone rehearsal, financial and source checks, performance measurements and release audit |
| [M06 report](tracking/milestone-reports/M06.md) | Portfolio navigation, workforce profiles, outage impact, renewal comparisons and source inspection |
| [M07 report](tracking/milestone-reports/M07.md) | Consulting firm workforce, access, source-backed onboarding and disputed invoice |

<a id="open-the-renewal-workspace"></a>

## Open the enterprise portfolio

Install Git and start Docker with Linux containers and the Compose plugin. The verified setup used Docker Engine 29.1.2 and Compose 2.40.3. The first build needs registry access. From a terminal, clone the repository and start the web service.

```sh
git clone https://github.com/orlandoosorio1/Digital-Twin.git
cd Digital-Twin
docker compose -p renewal-demo up --build -d --wait web
```

Open the [consulting portfolio](http://127.0.0.1:3000) and look up employee P1000 to inspect the new consultant's manager, office and access. Open Meridian Meet to compare meeting participation with paid host seats. Follow onboarding to training completion or trace the disputed invoice to its approved project time and signed rate.

Open the [historical portfolio](http://127.0.0.1:3000/historical) to browse the original workforce. Look up Priya Ellis for the training roster and use the outage exercise to explore a service interruption during the April 2027 training session.

For the procurement decision, open the [renewal scenario](http://127.0.0.1:3000/scenarios/renewal).

1. Read why 126 seats are supported. Of 150 purchased licenses, 24 have clearance for release. Renewing 126 costs $18,144 per year and saves $3,456.
2. Choose **Try signed minimum** to price 120 seats. The $17,280 proposal needs six more clearances. Open **Review assignments**, choose **Show conflicting records**, and expand the disputed seat. Read the training roster and release clearance to see why the owner needs to decide.
3. Follow **Explore application dependencies**. Select **Client Academy** in the map or keyboard-accessible list. Choose **Trace client training** to see how it depends on Meridian Meet and who owns that requirement.
4. **Return to renewal** takes you back to the same proposal. Choose **Use recommendation** to restore 126 seats. To reopen either calculated proposal later, copy its address from the browser.

From the same checkout, run the financial checks, repeat the seed, then verify the same seven saved scenarios and run the browser suite.

```sh
docker compose -p renewal-demo run --rm golden
docker compose -p renewal-demo run --rm seed
docker compose -p renewal-demo run --rm golden
docker compose -p renewal-demo run --build --rm browser
docker compose -p renewal-demo stop
```

The repeated seed reports one JSON line per dataset with `created: false`. The historical snapshot contains 1,020 nodes and 2,009 relationships. Both financial checks print the same dataset digest and scenario IDs, $3,456 in supported annual savings and a $4,320 signed ceiling. The browser suite exercises the 3D canvas and a keyboard journey with WebGL disabled. Failure traces go to `artifacts/browser/`. Stopping the project preserves the saved decisions. To resume, repeat the startup command.

The default web and API ports are 3000 and 8000 on loopback. If either is occupied, set `RENEWAL_WEB_PORT` and `RENEWAL_API_PORT` in your shell before running Compose and open the chosen web port. The browser and verification containers use the internal service addresses. The graph is reachable only inside the project network.

## Explore a saved renewal through the API

With Docker Desktop running, start the local service from the repository root. Compose seeds the graph and binds the API to this computer at port 8000. Set `RENEWAL_API_PORT` before startup if you need a different port. The API description is at `/openapi.json` and the interactive endpoint reference is at `/docs`.

```powershell
docker compose -p renewal-demo up --build -d api
$api = 'http://127.0.0.1:8000/api/v1'
$case = Invoke-RestMethod "$api/cases/conferencing-renewal"
$dataset = "$api/datasets/" + $case.ds
$proposal = @{contractId=$case.contractId; windowId=$case.windowId; requestedSeats=120}
$signed = Invoke-RestMethod "$dataset/scenarios" -Method Post -ContentType 'application/json' -Body ($proposal | ConvertTo-Json)
$signed.facts.releaseGap
```

The signed proposal needs six further clearances. Save a hypothetical 140-seat minimum, then reopen the first proposal using its original URL. Each result includes projected annual amounts in integer cents, the applied terms and the source references behind each fact.

```powershell
$proposal.minimumOverride = 140
$proposal.requestedSeats = 140
$assumed = Invoke-RestMethod "$dataset/scenarios" -Method Post -ContentType 'application/json' -Body ($proposal | ConvertTo-Json)
$assumed.facts.ceilingCents
$savedUrl = "$dataset/scenarios/" + $signed.scenarioId
$reopened = Invoke-RestMethod $savedUrl
$reopened.facts.signedCeilingCents
```

To verify a saved fact, pass its scenario ID and fact ID along with its evidence ID. This example opens the agreement section that establishes the renewal price.

```powershell
$priceFact = $signed.facts.renewalPrice
$priceAnchor = $signed.terms.renewalPrice.anchor
$priceSource = Invoke-RestMethod ("$dataset/evidence/" + $priceAnchor + '?scenarioId=' + $signed.scenarioId + '&factId=' + $priceFact.id)
$priceSource.excerpt
```

Inspect the disputed seat, open the original roster and trace the training dependency. The worklist supports `group`, `reason` and `assignmentId` filters. To continue a page, send its `nextCursor` with the same scenario and filters.

```powershell
$review = Invoke-RestMethod "$savedUrl/assignments?group=pending&assignmentId=S121"
$review.items | Select-Object seatId, ownerId, question, evidenceIds
$roster = Invoke-RestMethod "$dataset/evidence/ev:training-roster:roster:S121"
$roster.excerpt
(Invoke-WebRequest -UseBasicParsing ("http://127.0.0.1:8000" + $roster.documentUrl)).Content
(Invoke-RestMethod "$dataset/requirements/req:client-training/paths?providerAppId=app:meet").paths
```

To pause the local service, run `docker compose -p renewal-demo stop`. Its named volume retains the saved scenarios.

To verify the HTTP contract in an isolated test project, run the following from the repository root. The test process starts its own local server, mounts the frozen oracle read-only and compares the served schema to [openapi.json](services/api/openapi.json).

```powershell
docker compose -p renewal-api-check run --build --rm api-check
docker compose -p renewal-api-check stop
```

## Load and inspect the data foundation

Start a local Linux-container Docker engine. From this directory, run the following in PowerShell. The first build needs registry access. The graph has no published host ports and uses a private, internal Compose network. Its named volume retains the graph across restarts.

```powershell
docker compose -p renewal-demo up -d --wait db
docker compose -p renewal-demo run --build --rm seed
docker compose -p renewal-demo run --rm seed
docker compose -p renewal-demo exec -T db cypher-shell -d neo4j "MATCH (s:Assignment {id:'S121'})<-[:FOR_SEAT]-(a:AccessAssertion)-[:SUPPORTED_BY]->(e:Evidence)-[:IN_DOCUMENT]->(d:SourceDocument) RETURN s.ds, a.disposition, d.relativePath, e.locator ORDER BY s.ds, a.disposition"
```

On a fresh volume the first seed reports `created: true` for each snapshot. Repeat runs retain their digests and counts. The historical snapshot has 1,020 nodes and 2,009 relationships, and the consulting snapshot has 19,371 nodes and 38,671 relationships. The query returns both the historical release attestation and the named-host roster entry. Inspect the [original files](fixtures/renewal-v1/README.md) for their wording. To verify the expanded source pack against its generator, run `scripts\python.cmd -B scripts/consulting_data/generate.py --check`.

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

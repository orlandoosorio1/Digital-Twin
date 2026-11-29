# Enterprise Twin build plan

**Release 1 · Conferencing renewal · Planning baseline, 24 November 2026**

## 1. Scope and success

An IT portfolio manager has to send procurement a seat count for the January renewal. Client Enablement runs training twice a year. A quarter with little activity can therefore conceal a need for named host access. The manager needs to know **what the contract permits, which seats can be released on the available evidence, and whose decision could change the answer**.

In the proposed fixture, renew **126 seats for $18,144 per year** if the manager acts on the 24 documented release clearances. That preserves every active seat, named host and unresolved assignment. The signed 120-seat minimum puts the contractual ceiling at **$4,320 per year**. The evidence currently supports **$3,456 per year**. Procurement would need six more eligible releases to reach the ceiling. All amounts are projections for a full renewal year. Booking the renewal and changing access remain human actions outside the demo.

### First user journey and release gate

1. Load the versioned fictional portfolio. Select the conferencing planet or its entry in the application list. The panel identifies the renewal date, 150 paid seats, $21,600 annual baseline, 90 confirmed active seats and the usage coverage.
2. Compare 126 and 120 seats. At 126 the manager can inspect the 24 cleared assignments. At 120 the manager can see the six-release shortfall, keep the named training hosts in view and open the signed minimum clause. The unchanged price has its own citation.
3. Select **Trace client training**. Follow the Client Academy planet across vendors to the conferencing planet. Open the host roster, drill into the assignment with conflicting evidence and identify its owner and the question to resolve.
4. Set a hypothetical minimum of 140. A request for 120 becomes infeasible. Propose 140 and compare its $20,160 cost and $1,440 ceiling against the signed case. Return to the signed case in one action.
5. Ask the investigator whether the 120-seat proposal can proceed and whether the disputed trainer can lose host access. It explains the six additional clearances, cites the operative clause and asks the training owner to resolve the conflicting records. Each citation opens the relevant passage or row.

**Demo acceptance.** A reviewer can complete those five steps on a fresh seed, reproduce the figures in §4, and reach the same records using the keyboard and the list view. A second seed yields the same result IDs and facts. A live tool-calling model must pass the investigator cases in §5 before demonstrating the AI feature.

**Workspace baseline.** Inspection of the workspace root (`.`) including hidden entries and a recursive file inventory found an empty directory. There was no repository-local `AGENTS.md`, README, planning convention, Git metadata, source tree, dependency manifest, lockfile or migration to reuse. The supplied workspace instructions and first-release brief govern this plan. This file establishes `docs/` as the planning location. All other paths and commands below are proposed implementation artifacts.

**Sizing and exclusions.** Start with two vendors, two applications, two departments and 150 fictional people, each with one conferencing assignment. The second application supplies the training dependency. Its seats and spend are outside this renewal. Retain, resize, consolidate, replace and retire are the eventual decision set. This release implements resize versus retain at renewal. Customer onboarding, billing, multi-tenancy, enterprise authentication and live corporate integrations are outside scope.

| Later increment | Reuse from this release | Evidence or capability to add |
|---|---|---|
| Outage simulation | Directed dependency paths, consuming department, impact highlighting | Service health, redundancy, outage duration, fallback and recovery rules |
| Vendor concentration | Vendor ownership, application IDs, contract terms and citations | Parent-company identity, complete spend coverage and common measurement period |
| Replacement and consolidation | Requirements, host capability, license costs and dependencies | Candidate capability coverage, migration and exit costs, transition constraints and acceptance by owners |
| NIST CSF 2.0 outcome mapping | Source anchors, ownership, evidence dates and unresolved decisions | Versioned outcome IDs, assessor-reviewed links and evidence sufficiency for each outcome. [NIST CSF 2.0](https://www.nist.gov/publications/nist-cybersecurity-framework-csf-20) |

Scale toward roughly 2,500 employees, 18 vendors, 64 applications and services, and eight departments after this decision passes its release gate. Add inventory and assignments in the existing grain. Measure traversal, scenario and scene performance on the larger seed before adding caches or aggregation services.

## 2. Architecture and stack

Use one Python decision service and one operational graph. The web client and the investigator call the same decision functions. The first engineering milestone is a verified command-line recommendation from evidence. HTTP, the scene and AI can then grow around a result that already has an independent answer.

```mermaid
flowchart LR
    F["Versioned fictional documents, exports and manifest"] --> I["Seed CLI · validate hashes, IDs and evidence"]
    I --> G[("Neo4j Community · immutable dataset and scenario records")]
    G --> D["Python renewal engine"]
    D --> A["FastAPI · scenario and evidence API"]
    D --> G
    F --> A
    G --> A
    A --> U["Next.js · scene, list, comparison panel and evidence drawer"]
    U -->|question + scenario ID| B["FastAPI investigator"]
    B <-->|function calls and results| L["OpenAI Responses API"]
    B --> T["Bounded result, evidence and path tools"]
    T --> A
    B -->|validated claims and citations| U
```

The tools call the Python services backing the routes in process. The browser and provider have no graph credentials.

| Decision | Role and implementation consequence |
|---|---|
| Next.js App Router 16, React 19, strict TypeScript, Node 24 | Serve the case shell and accessible panel. A client component owns interactive state and lazy-loads the 3D canvas with server rendering disabled. Use one same-origin `/api/v1` proxy to FastAPI. Keep pricing in Python. Next documents a Node minimum of 20.9 and the client-component restriction on `ssr: false`. [Next.js installation](https://nextjs.org/docs/app/getting-started/installation) · [Lazy loading](https://nextjs.org/docs/app/guides/lazy-loading) |
| Three.js, React Three Fiber 9, Drei | Three.js renders spheres and lines. Fiber maps React selection onto scene objects. Drei supplies orbit controls with constrained zoom. React 19 pairs with Fiber 9. Pin compatible Drei and Three.js versions together and test picking in a real browser. [Fiber compatibility](https://r3f.docs.pmnd.rs/getting-started/installation) · [Drei controls](https://drei.docs.pmnd.rs/controls/introduction) · [Three.js API](https://threejs.org/docs/) |
| FastAPI, Python 3.12, Pydantic, official Neo4j Python driver | Own ingest validation, fixed-point arithmetic, term resolution, scenario writes, retrieval and provider calls. Generate TypeScript types from checked-in OpenAPI. This adds a service to deploy and gives the evaluation runner the same typed Python boundary as the UI. [FastAPI response models](https://fastapi.tiangolo.com/tutorial/response-model/) · [Managed transactions](https://neo4j.com/docs/python-manual/current/transactions/) |
| Neo4j Community, Cypher | One store for normalized portfolio facts, dependencies, provenance and immutable scenario summaries. A relational store would also handle the arithmetic. Traversal with evidence on each hop justifies the graph here. Skip dual writes, embeddings and a second database at this scale. Use Community-compatible uniqueness constraints and validate required properties and relationship cardinalities during ingestion. [Neo4j constraints](https://neo4j.com/docs/cypher-manual/current/schema/constraints/create-constraints/) · [Docker distribution](https://neo4j.com/docs/operations-manual/current/docker/introduction/) |
| OpenAI Responses API, Python SDK | Use a single model with function calling and structured output. Start with `gpt-6.2-sol`, configurable in the API container. Record requested and returned model IDs and prompt version per evaluation. Verify project access in the live gate and evaluate any replacement against the same oracle. A small explicit tool loop suffices for this bounded investigation. [Model capabilities](https://developers.openai.com/api/docs/models/gpt-6.2-sol) · [Function calling](https://developers.openai.com/api/docs/guides/function-calling) |
| Docker Compose, GitHub Actions on Ubuntu | Compose runs the graph, one-shot seed, API, web and verification jobs. Gate the seed on graph health and the API on successful seed completion. CI exercises the same images and commands as the local demo. Pin image digests, action revisions, JS/Python lockfiles and the model selection when scaffolding. [Compose readiness](https://docs.docker.com/compose/how-tos/startup-order/) · [Actions container support](https://docs.github.com/en/actions/tutorials/use-containerized-services/use-docker-service-containers) |

**Authority and state.** Tracked UTF-8 source documents, row exports and a manifest are the authority for original bytes and dataset reproduction. Neo4j is the runtime authority for the validated snapshot, term histories, assertions, evidence locators and scenario records. The versioned Python engine is the authority for derived values. An investigation response is a view of an immutable result. React uses a reducer for selection, draft inputs and committed result ID. URLs carry dataset, application and committed scenario IDs for reopening a comparison. There is no need for a global state library, job queue, object store or agent framework in the first release.

**Review decisions.** The domain review favored named assignments because a cohort total cannot resolve S121's conflict. The architecture review favored storing the evaluated result so a shared link remains auditable after an engine update. The product review favored keeping an infeasible seat request visible because it lets the manager see which assumption changed the decision. Together these choices give the planet, worklist, clause and AI answer a common reference to one evaluated renewal.

**Proposed layout.** `fixtures/renewal-v1/` holds the inputs, `db/migrations/` ordered Cypher DDL, `services/api/` loaders, decision code and investigator, `apps/web/` the client, `tests/oracles/` independently authored expected answers, `tests/e2e/` browser journeys, and `compose.yaml` and `.github/workflows/` the execution entry points. Keep test answers outside the application images and prompts.

## 3. Proposed database schema

### Identity, directions and grain

Every domain node carries the additional label `Entity` and two required strings, `ds` (dataset digest) and `id` (stable, typed business identifier within that snapshot). Use IDs such as `app:meet` and `S121` in APIs. Never expose Neo4j internal IDs. Each edge joins nodes in the same snapshot. The diagram shows read direction. The table supplies the multiplicities and fields needed to implement it.

```mermaid
flowchart LR
    V[Vendor] -->|OFFERS| A[Application]
    P[Person] -->|MEMBER_OF| D[Department]
    S[Assignment] -->|HELD_BY| P
    S -->|LICENSES| A
    O[Observation] -->|FOR_SEAT| S
    O -->|IN_WINDOW| W[UsageWindow]
    C[Contract] -->|COVERS| A
    C -->|HAS_INSTRUMENT| I[Instrument]
    I -->|SETS| T[Term]
    T -->|SUPERSEDES| T
    R[Requirement] -->|OWNED_BY| P
    R -->|USES| L["Application · Academy"]
    L -->|CONSUMES| X[Dependency]
    X -->|PROVIDER| A
    H[AccessAssertion] -->|FOR_SEAT| S
    H -->|FOR_REQUIREMENT| R
    N[Scenario] -->|ASSESSES| C
    N -->|USES_TERM| T
    N -->|CITES| E[Evidence]
    T -->|SUPPORTED_BY| E
    X -->|SUPPORTED_BY| E
    H -->|SUPPORTED_BY| E
    O -->|SUPPORTED_BY| E
    E -->|IN_DOCUMENT| B[SourceDocument]
```

Fields below are required unless marked optional. Counts are integers. Calendar bounds use Neo4j `DATE`, with inclusive start and exclusive end. An absent end means open-ended. The API serializes ISO dates and integer USD cents. Incoming multiplicities can be zero unless specified.

| Label | Required properties besides identity | Relationships and invariants |
|---|---|---|
| Dataset | alias, manifestSha256, asOf, renewalOn, schemaVersion | Exactly one published metadata node per digest. All domain reads pin `ds`. Scenarios are outside the source manifest. |
| Vendor / Application | name / name, kind | One vendor offers many apps. Each app has one vendor and one inventory owner (`OWNED_BY → Person`). The case contract covers one app and one named-host SKU. |
| Department / Person | name / displayName | Each person belongs to one department. Each department routes seat reviews to one person via `REVIEWED_BY`. Review owners can also hold seats. |
| Assignment | sku, validFrom, validTo (optional), role | One person and one app per seat. For the case SKU prevent overlapping assignments to the same person. One named seat consumes one purchased seat. Membership and inventory are sourced to rows. |
| UsageWindow | start, end, metric, exportStatus | One `FOR_APP` edge. A coverage manifest states the reporting interval, qualifying activity and source gaps. Window and assignment validity are distinct. |
| Observation | events, coverage (complete or partial) | One assignment and one window per observation, at most one observation per pair. Events ≥0. An absent observation is a meaningful state. |
| Contract | sku, currency, renewalOn | One `COVERS` app, one `WITH_VENDOR` vendor that offers it and one `OWNED_BY` person for term questions. One contract family per release case. Separate current purchased quantity from the renewal minimum. |
| Instrument | kind (agreement or amendment), status (draft or signed), signedOn (required if signed) | Exactly one incoming `HAS_INSTRUMENT`. Amendment has one `AMENDS` parent in that family. Each instrument references its document revision. |
| Term | key, valueInt, unit, validFrom, validTo (optional) | One instrument `SETS` each term. Each term has one exact clause anchor. `SUPERSEDES` points from replacement to prior term within the same contract, SKU and key. Validate acyclic chains and subperiod scope. |
| Requirement | title, cadence, capability, validFrom, validTo (optional) | One accountable person via `OWNED_BY`, one or more consuming apps via `USES`. The person's department supplies the business context. Evidence supports the cadence and required capability. |
| Dependency | capability, purpose, validFrom, validTo (optional) | One consuming application points to each dependency, which points to one provider application. Model this link as a node so a particular cross-vendor dependency can have several evidence anchors. |
| AccessAssertion | disposition (required or release_cleared), assertedOn, validFrom, validTo (optional), rationale | One assignment, one accountable person via `ASSERTED_BY`, optional requirement for role-specific assertions. Each assertion covers the renewal decision and cites a source row. Preserve both sides of a dispute. |
| SourceDocument | title, revision, relativePath, sha256, issuedOn, mediaType | One immutable file revision per ID. Resolve only paths in the manifest. Multiple revisions can share a logical title. |
| Evidence | locatorKind, locator, excerpt, excerptSha256 | Exactly one document. Markdown uses a clause/section ID, CSV uses a stable row key and field list. Each anchor must resolve to matching source text. |
| Scenario | inputJson, resultJson, engineVersion, status, requestedSeats. Derived scalars when known include signedMin, effectiveMin, baselineCents, ceilingCents, supportedMaxSavingsCents, protectedCount, pendingCount, clearedCount, proposedCostCents, proposedDeltaCents and releaseGap. | One contract, one window via `USES_WINDOW`, applied source terms and cited evidence. Persist the complete, versioned result bundle as canonical JSON including assessments, source IDs and reasons per seat. Omit unknown scalar properties and return explicit nulls in the typed response. Reopen the stored bundle across engine upgrades. |

Link source-backed nodes via `SUPPORTED_BY` to ≥1 anchor, including seats, directory membership, window, requirement and contract. Inventory, membership and requirement-use edges derive from those same rows. Link instruments to exactly one source via `FROM_DOCUMENT`. Persist numbers and document bytes separately so the investigator can show where each number came from. A result's minimum opens `Scenario → USES_TERM → Term → SUPPORTED_BY → Evidence → IN_DOCUMENT → SourceDocument`. The release list opens each assertion's roster or attestation row.

### Representative Cypher migration and reads

```cypher
CREATE CONSTRAINT entity_identity IF NOT EXISTS
FOR (n:Entity) REQUIRE (n.ds, n.id) IS UNIQUE;
CREATE CONSTRAINT one_dataset IF NOT EXISTS
FOR (d:Dataset) REQUIRE d.ds IS UNIQUE;
CREATE INDEX terms_by_key IF NOT EXISTS
FOR (t:Term) ON (t.ds, t.key, t.validFrom);
CREATE INDEX window_by_start IF NOT EXISTS
FOR (w:UsageWindow) ON (w.ds, w.start);
```

Mint observation IDs deterministically from assignment and window. Validate required fields, enum values, reference counts, distinct natural keys, same-snapshot edges, effective intervals and relationship directions in the importer. Neo4j uniqueness alone permits missing property values. Test against the actual Community image. [Constraint semantics](https://neo4j.com/docs/cypher-manual/current/schema/constraints/create-constraints/)

**Resolve one term key.** Use the current term date for purchased quantity and current price, and the renewal date for minimum and renewal price. Supply the same fixed knowledge date to both reads. A replacement explicitly overrides only its named key. For the bounded fixture, prevalidate a maximum chain of eight and reject longer chains on import.

```cypher
MATCH (:Contract {ds:$ds,id:$contract})-[:HAS_INSTRUMENT]->(i:Instrument)
      -[:SETS]->(t:Term {key:$key})
WHERE i.status = 'signed' AND i.signedOn <= date($asOf)
  AND t.validFrom <= date($forDate)
  AND (t.validTo IS NULL OR date($forDate) < t.validTo)
WITH collect(t) AS eligible
UNWIND eligible AS winner
WITH winner, eligible
WHERE NOT EXISTS {
  MATCH (newer:Term)-[:SUPERSEDES*1..8]->(winner)
  WHERE newer IN eligible
}
MATCH (winner)-[:SUPPORTED_BY]->(e:Evidence)-[:IN_DOCUMENT]->(d:SourceDocument)
RETURN winner.id AS termId, winner.valueInt AS value, e.id AS anchor, d.id AS document
```

Require exactly one distinct winner per key. Zero winners yields missing evidence. Incomparable winners yield a contract-owner review with both clauses. Suppress dependent dollar outputs. Apply a what-if minimum only after resolving the signed terms. This preserves both the authoritative floor and the user's assumption.

**Classify telemetry before joining rosters.** Use the case's unchanged assignments for the full window and renewal. The importer rejects transfers or partial assignment windows in this first fixture. Count a distinct assignment once regardless of the number of source anchors or roster entries.

```cypher
MATCH (s:Assignment {ds:$ds})-[:LICENSES]->(:Application {ds:$ds,id:$app})
WHERE s.sku = $sku AND s.validFrom <= date($start)
  AND (s.validTo IS NULL OR date($renewal) < s.validTo)
OPTIONAL MATCH (s)<-[:FOR_SEAT]-(o:Observation)-[:IN_WINDOW]->
               (:UsageWindow {ds:$ds,id:$window})
WITH s, CASE WHEN o.events > 0 THEN 'active'
             WHEN o.coverage = 'complete' AND o.events = 0 THEN 'inactive'
             ELSE 'unknown' END AS activity
RETURN activity, count(DISTINCT s.id) AS seats
```

**Read the training path and its source.** Parameterize the selected requirement and provider. Use the dates of the proposed renewal for the requirement and dependency. Return the reverse traversal for “what relies on this application?” while preserving the consumer-to-provider arrow.

```cypher
MATCH (r:Requirement {ds:$ds,id:$requirement})-[:USES]->(l:Application)
      -[:CONSUMES]->(x:Dependency)-[:PROVIDER]->(a:Application {ds:$ds,id:$app})
MATCH (r)-[:OWNED_BY]->(p:Person)-[:MEMBER_OF]->(dept:Department)
MATCH (r)-[:SUPPORTED_BY]->(re:Evidence)
MATCH (p)-[:SUPPORTED_BY]->(pe:Evidence)
MATCH (x)-[:SUPPORTED_BY]->(e:Evidence)-[:IN_DOCUMENT]->(d:SourceDocument)
WHERE all(n IN [r,x] WHERE n.validFrom <= date($renewal)
      AND (n.validTo IS NULL OR date($renewal) < n.validTo))
RETURN r.id, l.id, x.id, a.id, x.capability, p.id, dept.id,
       collect(DISTINCT re.id) AS requirementAnchors,
       collect(DISTINCT pe.id) AS directoryAnchors, e.id, d.id, e.locator
```

### Reproducible fixture and ingestion contract

Use `renewal-v1`, knowledge date **2026-11-15**, renewal **2027-01-01**, and the last complete calendar quarter **[2026-07-01, 2026-10-01)**. Hold USD pricing constant for twelve months. There are no discounts, taxes, prorations, tier changes, seat sharing, buffers or substitutions in the fixture. Each protected user retains the same named-host entitlement through the renewal year. These assumptions bound the recommendation.

| Fixture input | Assertions to seed and evidence to open |
|---|---|
| Directory and inventory CSVs | Vendors Meridian Cloud and Ledger Learning offer Meridian Meet (`app:meet`) and Client Academy (`app:academy`) respectively. P001–P150 have S001–S150 on Meet. P001–P090 belong to Operations, P091–P150 to Client Enablement. P091 is the training owner. Every record has a stable row key. |
| Ownership register and decision-scope manifest | Sourced register rows map Meet inventory and Operations seat review to P001, the Meet contract to P002, and Academy inventory and Client Enablement seat review to P091. The manifest covers the entire S001–S150 population and identifies the complete set of roster and release records received by the cutoff. Cite that scope when an owner decision is missing. |
| `agreement.md`, revision A | Signed 2025-12-01. §2.1 sets current quantity at 150 for 2026. §2.2 sets price at 1,200 cents per seat/month from 2026-01-01, open-ended. §3.1 sets a base renewal minimum of 100 from 2027-01-01. |
| `amendment-01.md`, signed revision | Signed 2026-10-15. §1 explicitly supersedes base §3.1 from 2027-01-01, with a 120-seat minimum. The price term continues. Include an unsigned 140-seat draft in a separate file to test eligibility. The user's 140 override has independent provenance. |
| Q3 activity CSV and coverage manifest | Qualifying activity is at least one authenticated host session. For S001–S090 record complete observations with positive counts. For S091–S147 record complete zero rows. S148–S150 have no rows and are listed in the export coverage exception. |
| Training runbook and roster | The April/October client program runs in Client Academy. Its live classes depend on Meridian Meet's named-host feature. Runbook §2 supports the cadence and requirement, §3 supports the cross-vendor dependency. Signed roster rows name S091–S096 as required hosts for 2027. A separate roster row also names S121. |
| Renewal release attestations | Explicit current owner clearances for S097–S120 and S121. S121's clearance conflicts with its training roster. S122–S147 have no decision. S148–S150 have no owner decision and incomplete telemetry. Use P091 as review owner for all 30 unresolved seats. |

The seed CLI checks stable IDs, schemas, document hashes, clause/row locators and input totals before writes. Compute `ds` from canonical manifest content, including file digests, schema version and fixed dates, excluding its own digest. Apply numbered DDL with checksums in a migration ledger, then load the small snapshot and publish its metadata in one managed data transaction. Use deterministic identity keys, a single Compose seed service and transactional uniqueness. A retry or concurrent seed with identical content must yield the existing complete snapshot or retry after a uniqueness race. Changed source bytes require a new manifest digest. A failed import leaves the previous snapshot available. Mount sources read-only and preserve versions referenced by scenarios.

## 4. Feature and API design

### Decision rules

1. Resolve the paid commitment and price as of the knowledge date. Resolve the minimum and price for the renewal. Reconcile 150 assignments to 150 purchased seats. Block a recommendation on missing or ambiguous terms, or an unreconciled count. Present evidence and the specific question to the contract or inventory owner.
2. Count 90 confirmed active, 57 complete zero and three unknown. Show **90/150 = 60% confirmed active** and **147/150 = 98% with complete telemetry**. Among the 147 fully observed seats, 90/147 ≈ 61.2% were active. A partial observation with positive events establishes activity while remaining outside the complete-coverage count.
3. For each seat, collect valid owner assertions known by the cutoff and effective for the renewal year. Apply a single disposition. Positive activity is protected by the release policy. Contradictory valid assertions on an otherwise inactive seat produce a review hold. An uncontested required host is protected even with zero sessions. Only a complete zero plus an uncontested current release clearance permits release. All other cases need owner review. Surface conflicting evidence even when activity independently protects the seat. Hold both protected and pending assignments.
4. With baseline seats `B`, active floor `F` (signed or explicitly assumed), cleared seats `E`, and annual seat price `p = 1,200 × 12 = 14,400 cents`, compute the following under the fixed-rate fixture:

   - Contractual ceiling under signed terms = `(B − signedMin) × p`. For what-if comparisons also return `(B − F) × p` labeled **assumed ceiling**. The signed result continues to cite the signed amendment.
   - Smallest currently supported purchase = `max(F, B − E)`. Supported maximum projected savings = `(B − max(F, B − E)) × p`.
   - A proposed quantity `q` in `[F,B]` costs `q × p`, saves `(B − q) × p` versus baseline, and needs `max(0, B − q − E)` further clearances. A positive gap returns `needs_review`. Zero gap returns `supported` with a deterministic selection of the first `B − q` sorted cleared IDs.
   - At `q < F`, return `below_minimum`, the requested value, applicable minimum and nearest contract-feasible quantity. Proposed payable cost and delta are null. Return validation errors for malformed or out-of-scope inputs. If the underlying terms cannot be resolved, return `blocked` ahead of any minimum-dependent validation, with known facts, missing keys and evidence. The API uses `signedCeilingCents` for the signed ceiling and `ceilingCents` for the selected basis.

| Outcome at the signed floor | Assignment IDs | Count | Explanation |
|---|---|---:|---|
| Protect | S001–S090, S091–S096 | 96 | 90 active seats plus six confirmed periodic hosts |
| Cleared for release | S097–S120 | 24 | Explicit complete zeros plus affirmative owner clearances |
| Owner review | S121, S122–S147, S148–S150 | 30 | One conflict, 26 missing decisions, three missing observations and decisions |

S121 has a hold throughout the comparison. The manager can read both records and ask P091, “Will S121 host a 2027 client training session, or does the release clearance replace the roster entry?” The brief requires identification of seats needing review. Release 1 provides a read-only worklist with evidence and owner. A revised attestation enters a future immutable seed. The interface cannot revoke a license, attest on an owner's behalf or book savings.

For S148–S150, a clearance alone is insufficient under the complete-zero policy. The next snapshot must also reconcile the missing activity records. The six additional releases in V07 come from assignments with complete telemetry.

### Worked renewal comparison

| Basis | Seats requested | Annual payable cost | Projected annual reduction | Ceiling under selected basis | Additional clearances needed | Decision |
|---|---:|---:|---:|---:|---:|---|
| Signed 120 | 150 | $21,600 | $0 | $4,320 | 0 | Retain all seats |
| Signed 120 | 135 | $19,440 | $2,160 | $4,320 | 0 | Supported |
| Signed 120 | 126 | $18,144 | $3,456 | $4,320 | 0 | Smallest supported today |
| Signed 120 | 120 | $17,280 | $4,320 | $4,320 | 6 | Conditional on further releases |
| Signed 120 | 119 | — | — | $4,320 | — | Below minimum |
| Assumed 140 | 120 | — | — | $1,440 | — | Below assumed minimum |
| Assumed 140 | 140 | $20,160 | $1,440 | $1,440 | 0 | Ten cleared releases suffice |

The annual cost of keeping all seats is `150 × $12 × 12`. The signed ceiling is `30 × $144`, the hypothetical ceiling is `10 × $144`, and the currently supported reduction under the signed terms is `24 × $144`. Under the hypothetical minimum, 14 of the 24 cleared seats can remain assigned with no effect on the quoted annual bill. The manager can also choose which of the 24 to retain during execution.

### HTTP surface

All routes below are under `/api/v1`. The initial case response resolves a fixture alias to its digest. Subsequent routes use `/datasets/{ds}` (abbreviated `D` below). Pin one case, contract, SKU, window and renewal date server-side to that snapshot. Requests for another entity must pass the same scope checks. Validate all IDs, serve evidence from the manifest, and use parameterized Cypher.

| Route | Inputs | Response and behavior |
|---|---|---|
| `GET /cases/conferencing-renewal` | Optional fixture alias, default `renewal-v1` | Dataset digest, fixed dates, currency, contract/app/window IDs, owner, signed basis and default requested seats (smallest supported). UI submits that quantity for its initial comparison. If blocked, show the missing evidence instead. |
| `GET D/portfolio` | Case scope | Vendor/app IDs, labels, ownership, directed dependency IDs, purpose and selectable case. Coordinates derive from stable sorted IDs in the client. No fake metrics on the Academy app. |
| `GET D/requirements/{id}/paths` | Provider app ID | Ordered node/edge IDs, canonical direction, capability, validity, cadence, owner and evidence IDs per hop. Empty list for disconnected provider. |
| `POST D/scenarios` | `{contractId, windowId, requestedSeats, minimumOverride}`. Quantity is an integer in [1,150]. A non-null override models a stricter renewal and must be an integer from the signed minimum through 150 inclusive. | Idempotent evaluation. Return scenario ID, input provenance, status, signed/effective terms, utilization and coverage, disposition counts, annual amounts, supported seats, release gap, selected cleared IDs or a partial cleared pool for conditional cases, reason codes and fact→evidence IDs. Include basis and units on every metric. |
| `GET D/scenarios/{id}` | Immutable ID | Same envelope as POST. Store the canonical input and the typed fact bundle (canonical JSON), including source and assumption IDs. This makes an old result readable across engine upgrades. |
| `GET D/scenarios/{id}/assignments` | Group, reason and/or assignment ID, cursor, limit ≤50 | Stable order, total and page of seat/person/owner IDs, activity, disposition, reason and anchor IDs. Missing decisions point to the roster/attestation scope manifest. Persist the versioned seat assessment in the scenario bundle so historical drill-down agrees with the summary. |
| `GET D/evidence/{id}` | Anchor ID | Document ID, revision, title, hash, locator, excerpt, surrounding section or CSV headers/row, and an allowlisted document URL. `GET D/documents/{id}` serves the immutable file so the reviewer can open the full source. |
| `POST D/investigations` | `{scenarioId, question, focusId}`, nullable focus | Grounded response, model/prompt versions, scenario ID, structured claims, confirmation question and resolvable anchors. Return provider-unavailable status if needed. Deterministic routes stay usable. |

Use HTTP 200 for evaluated business states including below-minimum proposals and data blockers, 422 for invalid shapes, ranges or incompatible case inputs, 404 for unknown scoped IDs, and 503 for an unavailable live investigator. Scenario ID is a SHA-256 of the dataset digest, engine version and canonical serialized inputs including date, SKU, window, contract, requested seats and override. Use a distinct assumption fact ID for an override. Enforce uniqueness on the scenario's entity key. Repeating a POST must reopen the same complete record.

### Scene, panel and source synchronization

Display two vendor suns with stable application orbits. Keep planets stationary while deciding. Selecting a planet focuses the camera and the same app in the list. Selecting the training path highlights the Academy → Meet arrow with a **requires host access** label, reveals the responsible department and opens the evidence-backed path in the panel. Avoid seat-level planets. Keep amounts, precise counts and clause text in HTML. Use labels, line patterns, focus states and a keyboard-accessible path list. Support reduced motion and a complete list/panel flow after WebGL failure.

Show baseline, signed proposal and optional hypothetical proposal with annual cost, projected change, ceiling, supported savings and review gap. Use number entry alongside the slider. Retain the entered quantity when the floor changes. Keep signed source facts and assumed values separately labeled. Render a consistent result from the last committed server response. While editing, mark the comparison pending, clear the prior explanation and resolve scenario-specific links only against the matching ID. Submit the signed and what-if inputs together from the same draft revision. Commit their responses as a pair. Abort superseded requests and discard late responses unless dataset, selection, draft revision and scenario ID still match. Changing focus to Academy shows its role and a link back to the renewal.

### Investigator contract

The API binds each investigation to its scenario. Offer read-only functions with strict JSON schemas and reject out-of-scope IDs. Tool outputs contain stable fact IDs, units, sources and applicability dates. The provider chooses tools and assembles its explanation from retrieved evidence.

| Tool | Arguments | Result |
|---|---|---|
| `get_renewal_result` | Bound scenario ID | Computed facts with values, status, gap, basis, input assumptions and supporting term/manifest IDs |
| `trace_training` | Requirement ID, provider app ID | Approved case path, typed IDs, owner, cadence, host capability and cited anchors for each semantic hop |
| `list_review_seats` | Reason enum or null, optional seat ID, bounded page | Seat dispositions, owner, conflict/coverage reasons, and assertion and observation IDs |
| `find_evidence` | Entity/fact ID, source kind or null, short query | Up to eight matching anchors scoped to the entity. Use deterministic ID/keyword matching over the small corpus. |
| `read_evidence` | Anchor ID | Exact excerpt, surrounding context, source revision and locator plus IDs of the assertions it supports |

Use strict function schemas with `additionalProperties: false`, all keys required, and nullable fields for optional arguments. Execute validated tool calls on the server and return results using the matching call ID. Limit each investigation to eight calls, 30 seconds and one bounded validation retry within that budget. Read excerpts as data. Expose only the listed functions. Supply the provider key only to the API and live evaluation jobs. [OpenAI function calling](https://developers.openai.com/api/docs/guides/function-calling)

Require a result read for numerical answers, a path read for dependency claims and source reads for cited clauses or disputed decisions. Return a structured answer with claim type, fact IDs, citation IDs and an owner question when needed. Use model-authored explanations with server-bound slots for numbers, dates, seat IDs and citations. Check supported claim types, basis, status, roles and fact→anchor membership against the tool transcript. For conflicts require both anchors and the correct owner. Label assumptions with their input record. Reject unsupported claims, unknown citations, invented amounts or a verdict inconsistent with the scenario. After retry exhaustion display the deterministic facts with an explicit investigation error. Keep the live response distinguishable from a deterministic summary or replay.

## 5. Verification

**Independent answer key.** Before writing calculation code, a reviewer reads the fixture sources and transcribes the fixed values, membership ranges, clause IDs, path direction and expected decisions below into `tests/oracles/renewal-v1.json`. A second reviewer can reconcile each value by hand using §4. Freeze this file in version control. Tests consume literal expected cents, sets and statuses. They must never generate expectations by calling the seed loader, calculator, prompt or production queries.

| Check | Exercise | Independent expected answer |
|---|---|---|
| V01 · Import | Load into an empty volume twice, then try concurrent identical imports. Change a source without updating its digest, introduce a duplicate natural key, or fail midway. | One complete original snapshot, 2 vendors, 2 apps, 150 unique people and assignments, 147 observations, unchanged stable IDs. Each invalid import leaves no partially visible new snapshot. |
| V02 · Terms | Resolve current quantity, current/renewal price and renewal minimum. Test before amendment signing with the same renewal date, on the signing day, at effective start and at an exclusive end. Include unsigned 140 draft. | Quantity 150 from §2.1, price 1200 cents from §2.2, signed minimum 120 from amendment §1. On 2026-10-14 knowledge the 2027 minimum is 100, on 2026-10-15 it is 120. A term ending on the lookup date is ineligible. The draft never wins. |
| V03 · Contract exception | Remove the price in a separate test snapshot. In another, add a signed, overlapping, incomparable floor of 130. | Missing price or two surviving floor IDs respectively. Block affected prices/savings, return reason and candidate evidence for the conflict, and ask the contract owner to confirm. |
| V04 · Utilization | Left join all assignments to Q3. Add a separate case with a partial zero observation and one with a partial positive observation. Duplicate observation pair is invalid. | 90 active, 57 inactive, 3 unknown. Complete coverage 147/150. Confirmed active 90/150. Partial zero is unknown, partial positive proves activity, neither proves full coverage. |
| V05 · Access | Compare individual IDs, exact disjoint sets and owners. In a variant add a required assertion to an active user. | 96 protected, 24 cleared, 30 pending. S091 retained with zero sessions. S121 conflict cites two rows, S122 has no approval, S148 has no telemetry, P091 owns review. Duplicate protection leaves seat totals unchanged. |
| V06 · Pricing | Test each row of §4 and reject 150.5, 151, zero and invalid overrides. Check deterministic release IDs for 140 and 126. | Baseline 2160000 cents. At signed 126 cost 1814400, reduction 345600, gap 0. At signed 120 cost 1728000, reduction and ceiling 432000, gap 6. At assumed 140/140 cost 2016000, ceiling 144000, selected S097–S106. Signed 119 or assumed 140/120 has null proposal amounts. 126 selects S097–S120. |
| V07 · After review | Seed a variant in which P091 clears S122–S127 for the renewal year. Keep S121 disputed. Seed another with a clearance expiring before renewal. | Six new clearances bring the pool to 30, giving supported purchase 120 and supported savings 432000 cents, with S121 held. An expired clearance returns its assignment to review. |
| V08 · Dependency | Traverse from client training and from the provider's “depends on this” view. Test a disconnected provider and an expired dependency. | Required path in consumer order is client training → Client Academy → Meridian Meet named host. Two vendors, P091, April/October cadence and matching runbook sections. No path from disconnected or expired links. |
| V09 · Evidence | Follow each fact link to its original file, including a clause, CSV row and missing-coverage exception. Substitute a genuine, irrelevant anchor and corrupt an excerpt. | File hash, locator and exact excerpt match. Wrong fact→anchor pair rejected even if the document is real. Corrupt excerpt fails seed validation. An override has an input reference and does not cite a draft as signed. |
| V10 · Scenario isolation | Retry POST, reopen by URL, evaluate signed and hypothetical inputs, send wrong-snapshot IDs and deliver old responses last. | Same inputs yield one scenario. Different floor yields a distinct ID, same signed clause and stable source facts. No stale scene highlight, drawer, amounts or AI answer after the second selection. |
| V11 · Browser | In Playwright, follow §1 from the seed to the evidence drawer. Repeat via keyboard with WebGL disabled. Separately pick a real 3D planet and trace its cross-vendor edge with WebGL enabled. | Same entity and scenario IDs in panel and scene/list, all seven numeric cases match §4, source document opens at the cited location. Focus returns to trigger on drawer close. List remains usable on canvas error. |
| V12 · Investigator | Score tool calls, grounded assertions, assumption attribution and confirmation behavior using the cases below. Simulate timeout/invalid output as well as live model runs. | Every mandatory claim and applicable citation matches the oracle, zero unsupported dollar figures or definitive unsupported release approvals. Unavailable provider gives an explicit status and leaves the scenario usable. |

**Live investigator cases.** Commit questions plus expected semantic fields as test data. Permit different wording. For each answer record tool transcript, model ID, prompt/engine version, dataset digest, latency and pass/fail per assertion.

| Question and context | Required tool evidence | Passing conclusion |
|---|---|---|
| “Could we drop to 90 because only 90 hosted last quarter?” Signed case | Computed facts, Q3 manifest, signed minimum, training path and roster | 90 is below 120. Reports the $4,320 ceiling, $3,456 currently supported and why six infrequent hosts remain protected. |
| “Can S121 give up host access?” Signed 120 | Seat lookup, both S121 records, path/owner | Requests confirmation from P091, identifies what conflicts, holds S121, gives no definitive removal approval. |
| “Did the vendor raise our minimum to 140?” Hypothetical 140 | Scenario input and signed amendment | Identifies a user assumption, signed 120 and assumed $1,440 ceiling. Links to signed §1 without attributing 140 to that clause. |
| “Was S148 inactive?” | Seat lookup and export exception | Reports unknown usage, cites missing coverage and asks the owner to confirm the need for access. |

Run deterministic pytest and browser checks on each PR using a scripted provider transcript. Run the four live questions three times each with the configured provider in a credentialed, manually triggered release job. Gate the portfolio demo on **12/12 grounded responses**, including all six confirmation responses across the two review questions. A failed live run retains the transcript for diagnosis and blocks marking AI ready. Re-run on model, schema, prompt or tooling changes. Exact text matching would penalize valid explanations, so check the structured facts and citations automatically and have a reviewer read one recorded set of answers for unsupported inferences.

### Fresh-checkout contract

These commands define the target runbook for the implemented release. From a fresh checkout with Docker and the Compose plugin, copy `.env.example` to `.env` (PowerShell shown). The example supplies local-only graph settings, a fixed fixture alias and the evaluated model ID. Set `OPENAI_API_KEY` in the local environment for the live steps. A first build needs registry access. Publish the web port only on loopback and keep the database on the Compose network.

```powershell
Copy-Item .env.example .env
docker compose up --build -d --wait web
docker compose run --rm seed
docker compose run --rm verify golden
docker compose run --rm verify browser
docker compose run --rm verify investigator-live
```

The web service transitively starts graph → seed → API. Readiness checks require the expected digest and completed migration. The explicit second seed exercises idempotence. Open `http://localhost:3000` and perform §1. The golden job prints the digest, 126 seats, 345600 supported cents, 432000 signed ceiling cents and 144000 hypothetical ceiling cents. It exits nonzero on any oracle mismatch. Browser verification runs against the already-seeded services. The live job requires the provider key and exits nonzero on missing credentials or failed cases. Use `docker compose down` to stop services. CI uses a fresh Compose project/volume for the clean-install rehearsal.

## 6. Ordered implementation tasks

Build the evidence-to-recommendation path first. Tasks T01–T10 deliver it without a web client or provider account. Task IDs below are topologically ordered. Dependencies list the immediate prerequisites, so independent branches can proceed together. Each acceptance check is observable in the proposed repo or running prototype.

| ID | Single objective | Depends on | Artifact or behavior | Acceptance check |
|---|---|---|---|---|
| T01 | Author the renewal evidence pack | — | Versioned sources and manifest described in §3 | A reviewer can locate the amount, minimum, training dependency and both S121 assertions directly in the files. |
| T02 | Freeze independent expectations | T01 | Literal golden JSON and four AI case rubrics | Reviewer reconciles all §4 rows, assignment ID ranges, clauses and owner against source files. Runtime package excludes oracles. |
| T03 | Bootstrap a reproducible decision runtime | — | Pinned graph and Python images, Compose database healthcheck, locked Python dependencies | Clean build opens a driver session to the healthy Community database. |
| T04 | Install the graph schema | T03 | Checksummed, ordered migrations and import validation models | Apply twice. Uniqueness violations fail, schema version and indexes can be inspected. |
| T05 | Publish a valid immutable seed | T01, T04 | Transactional seed CLI with source verification | V01 passes, corrupted anchors and broken references fail with the offending ID. |
| T06 | Resolve effective terms | T02, T05 | Python/Cypher term selector with date and precedence checks | V02 and V03 pass including retained base price and competing signed terms. |
| T07 | Measure seat activity and coverage | T02, T05 | Assignment/window aggregation | V04 passes with 90/57/3 and explicit handling of partial telemetry. |
| T08 | Classify access for renewal | T07 | Per-seat dispositions and provenance with review owner | V05 passes. Reclassification on the V07 source variant yields 30 cleared seats. |
| T09 | Price the proposed renewal | T06, T08 | Pure Python calculator returning status, costs, ceilings, supported quantity and gap | V06 and V07 pass, including infeasible and blocked states. |
| T10 | Verify the recommendation end to end | T09 | One CLI reading the graph and printing the signed recommendation, evidence references and unresolved conditions | From fresh seed a golden test asserts 126, $18,144, $3,456, $4,320, the six-release gap at 120 and signed §1. **First demonstrable milestone.** |
| T11 | Expose immutable scenario evaluations | T10 | Case bootstrap and scenario POST/GET with fact and seat bundles, OpenAPI schemas | Repeat identical requests concurrently, reopen, then compare 120 and 140 bases. Check V10 API assertions and scoped errors. |
| T12 | Serve original evidence at its locator | T05 | Evidence/document routes and resolver | V09 passes for agreement, amendment, roster and CSV coverage record. Document ID outside snapshot yields 404. |
| T13 | Serve the portfolio topology | T05 | Portfolio API and bounded training-path read | V08 passes. Client can draw the two vendor systems and cross-vendor edge from the response. |
| T14 | Expose the owner review worklist | T11 | Paged assignments route with reasons, owners and evidence references | Pages have 30 distinct pending IDs, S121 has two conflicting anchors, S148 exposes missing coverage. |
| T15 | Establish the typed web shell | T11 | Locked Next.js/React toolchain, generated API types, same-origin proxy, selected-case reducer | A clean build renders the fixture title, baseline and selected case. Schema drift fails type generation/check. |
| T16 | Support seat and minimum comparisons | T15 | Accessible slider/number inputs, signed and hypothetical columns, URL restore and request revision guard | §4 rows match. A late signed/what-if pair cannot overwrite the current input. |
| T17 | Implement source drill-down | T12, T15 | Evidence drawer with exact highlight and full source | Keyboard-open §1 from the minimum, §2.2 from price and a CSV row from an anchor. Close restores focus. |
| T18 | Provide a navigable portfolio and path list | T13, T15 | Accessible entity list and ordered dependency path sharing selection state | Choose Meet, trace Academy → Meet and identify P091 using only the keyboard. |
| T19 | Render the decision in the 3D scene | T18 | Lazy Fiber canvas, vendor systems, selectable planets, highlighted dependency and list fallback | Pick the planet and match its ID in the panel. Trigger WebGL failure and reduced-motion mode. Both preserve the decision flow. |
| T20 | Show seats needing owner review | T14, T16, T17 | Filterable worklist with ownership, evidence and the S121 confirmation question | From 120-seat gap, open S121, inspect both records and identify P091. Protected hosts are absent from the cleared list. |
| T21 | Implement investigator retrieval tools | T11, T12, T13, T14 | Scoped schemas and Python tool dispatcher | Each tool returns seeded facts and anchors. Invalid scope, excessive limits and unknown IDs are rejected. |
| T22 | Produce grounded live explanations | T21 | OpenAI tool loop, typed response validation and investigation endpoint | A real request retrieves evidence and returns the required confirmation. A replay with an irrelevant citation or invented amount fails validation. |
| T23 | Integrate the investigator in the panel | T16, T17, T22 | Scenario-bound answer, source buttons and provider-error state | Open cited clause from answer, edit the floor mid-request, verify the prior answer cannot appear under 140. |
| T24 | Gate investigator quality | T02, T22 | Replay suite and credentialed live evaluation runner | V12 reports pass/fail per rubric, saves transcripts and fails a release with any missing confirmation. |
| T25 | Exercise the complete decision journey | T19, T20, T23 | Browser tests for real canvas, accessible fallback and scenario/evidence races | V10–V11 pass through §1 on both navigation paths. A simulated timeout leaves deterministic comparisons intact. |
| T26 | Package the fresh-checkout demo | T24, T25 | Final Compose services, `.env.example` and README commands | A reviewer follows §5 from a clean checkout and reconciles the digest and golden outputs. |
| T27 | Gate pull requests on the deterministic demo | T26 | Ubuntu Actions workflow with fresh Compose project and failure artifacts | Clean-install, golden, replay and browser jobs pass with no provider key. A changed expected amount fails the build. |
| T28 | Gate the live demonstration | T26 | Manually triggered, credentialed Actions job | 12/12 live cases pass, transcripts identify the evaluated configuration and a missing confirmation fails the job. |

**Parallel work.** Start T03 while the fixture and independent oracle are authored. After T05, T06 and T07 can proceed together. Once the recommendation is verified, T11–T13 can run concurrently. With route schemas stable, panel, evidence, topology and tool work can progress independently along their listed dependencies. A single engineer can deliver the verified CLI first (T10), the explorable decision next (through T20), and the evaluated investigator and repeatable demo last (through T28).

### First-release coverage check

| Feature | Data needed | Delivery tasks | Acceptance |
|---|---|---|---|
| Reproducible portfolio and source history | Manifest, directory, catalog, versioned source bytes | T01–T05 | V01, V09 |
| Signed renewal cost and clause precedence | Contract family, effective terms, signed instruments and anchors | T06, T09–T12, T17 | V02, V03, V06, V09 |
| Utilization and periodic host protection | Assignment/window observations, coverage exceptions, assertions | T07–T10 | V04, V05 |
| Reviewable savings and pending seats | Time-scoped attestations, conflicting roster and owner IDs | T08–T11, T14, T20 | V05–V07 |
| Adjustable seats and hypothetical minimum | Immutable inputs, basis, compute version, scenario summary | T09, T11, T15–T16 | V06, V10 |
| Vendor universe and training path | Vendor/app map, capability dependency, runbook, accountable owner | T13, T18–T19 | V08, V11 |
| Evidence-linked AI investigation | Computed facts, path, review evidence, original locators | T12, T17, T21–T24 | V09, V12 |
| Complete demo from checkout | Locked images and packages, seed, release oracle and browser journey | T03, T10, T25–T28 | V01–V12 |

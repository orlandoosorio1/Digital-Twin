# Milestone index

Approval proceeds one milestone at a time. This index partitions the [authoritative task table](enterprise-twin-build-plan.md#6-ordered-implementation-tasks). Task dependencies, objectives, checks and the V01–V12 verification matrix are defined there. Current status and signed-off scope are recorded in the workflow state.

| Milestone | Task interval | Deliverable |
|---|---|---|
| M00 | Foundation only | Repository, roles, approval workflow, monitoring and framework verification |
| M01 | T01–T05 | Source pack, independent oracle, decision runtime, schema and immutable seed |
| M02 | T06–T10 | Terms, activity, access classification, pricing and verified CLI |
| M03 | T11–T14 | Immutable scenarios, source retrieval, topology and worklist APIs |
| M04 | T15–T20 | Accessible web shell, comparisons, evidence, dependency view, 3D scene and reviews |
| M05 | T21–T24 | Scoped investigator, explanations, panel integration and AI evaluation |
| M06 | T25–T28 | Browser journey, clean checkout, deterministic CI and credentialed live gate |

**First prototype scope.** The Director deferred the AI investigator. The current prototype uses the saved renewal scenarios, assignment worklist, dependency paths and original evidence from M03–M04. The [investigator contract](enterprise-twin-build-plan.md#investigator-contract) remains the design reference for a future integration. M05 and the AI-specific release checks, including T28, are deferred. At the next planning gate, propose the browser journey, clean-checkout demo and CI for the non-AI prototype, accounting for the original T25 and T26 dependencies on M05.

After M04 acceptance, the Director authorized planning the next milestone. [M05 revision 1](../tracking/milestone-plans/M05.md) proposes three prototype tasks covering the browser journey, clean-checkout packaging and CI. The proposed mapping is awaiting Director approval.

Run `scripts\python.cmd scripts\baseline.py M02` to display a milestone's exact task definitions, including dependencies from earlier milestones. The mapping changes scheduling boundaries only. For example, T03 has no T01 prerequisite, and T12 depends on T05 even though delivery is grouped into M03. Preserve independent authorship for T02 and the original V01–V12 oracles. Live-provider execution, Git writes and infrastructure changes have additional approval gates.

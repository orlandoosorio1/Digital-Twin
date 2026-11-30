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

**First prototype scope.** The Director approved [M05 revision 1](../tracking/milestone-plans/M05.md) to package and verify the browser prototype. P05-01 covers the renewal journey, P05-02 the clean Docker checkout and P05-03 continuous integration. The original table above preserves the Release 1 roadmap. The investigator, its evaluations and the live-provider gate are deferred. Its [design contract](enterprise-twin-build-plan.md#investigator-contract) is available for a future decision about AI.

After M05 acceptance, the Director approved the [M06 UI iteration](../tracking/milestone-plans/M06.md). U06-01 through U06-03 cover the procurement review sheet, source navigation and integrated accessibility, performance and regression checks.

The Director then approved [M06 plan revision 2](../tracking/milestone-plans/M06-portfolio-proposal.md). Portfolio is the entry point for exploring applications and people. Workforce profiles, an evidence-backed conferencing outage exercise and the existing renewal sit within the same local product.

The Director approved [M07 consulting firm expansion](../tracking/milestone-plans/M07.md). F07-01 through F07-07 add a second, versioned workforce and application portfolio with source-backed onboarding and billing journeys.

After accepting M07, the Director approved the [M08 workforce dashboard](../tracking/milestone-plans/M08.md). W08-01 through W08-04 cover department and office exploration, direct employee search and accessible navigation.

After accepting M08, the Director approved the [M09 employee profiles](../tracking/milestone-plans/M09.md). P09-01 through P09-03 cover reporting lines, responsibilities, application ownership and evidence-backed access.

After accepting M09, the Director approved the [M10 application pages](../tracking/milestone-plans/M10.md). P10-01 through P10-03 cover ownership, access roles, directional dependencies and the Meet and Dunley walkthroughs.

Run `scripts\python.cmd scripts\baseline.py M02` to display a milestone's exact task definitions, including dependencies from earlier milestones. The mapping changes scheduling boundaries only. For example, T03 has no T01 prerequisite, and T12 depends on T05 even though delivery is grouped into M03. Preserve independent authorship for T02 and the original V01–V12 oracles. Live-provider execution, Git writes and infrastructure changes have additional approval gates.

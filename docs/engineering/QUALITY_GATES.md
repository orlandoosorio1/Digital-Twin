# Evidence required for acceptance

Select checks against the behavior delivered in the milestone plan. Record the exact executed command, result, environment and any excluded check with its reason. Preserve the independently authored expectations before running the implementation. A worker's self-check helps triage issues. Integrated checks and an independent reviewer establish readiness for the Director.

For the first non-AI prototype, the Director approved [M05 revision 1](../../tracking/milestone-plans/M05.md). Its acceptance checks cover the browser journey, clean checkout, repeat seed and release workflow. The M05 and M06 rows below describe the original Release 1 gates, including the deferred investigator checks.

| Milestone | Applicable gate and evidence |
|---|---|
| M00 | Parse TOML, validate JSON/schema and event replay, exercise negative approval transitions, rejection/revision, synthetic monitor and recovery. Verify baseline bytes, mapping, boundaries and Git integrity. Document named-profile activation status separately. |
| M01 | Review synthetic sources, completeness, hashes and provenance. Test schema constraints, transactional load/reload and malformed inputs against the independent oracle. Exercise pinned runtime startup. V01 and applicable source checks in V09. |
| M02 | Unit-test arithmetic, precedence, coverage and disposition, then compare graph-to-CLI output with literal independent expectations. V02–V07. |
| M03 | Validate schemas and typed API contracts, replay/idempotence, error handling, scoped evidence and read paths. Review path handling and trust boundaries. V08–V10 as delivered. |
| M04 | Type-check and lint changed interfaces. Test keyboard/focus/reduced motion, source opening, races and accessible WebGL fallback. Measure scene interaction and initial load under a recorded device profile. V09–V11 as delivered. |
| M05 | Test scoped retrieval, exact fact/citation support, assumption labels, uncertainty, provider errors, time, token/cost and state isolation. Run independently held evaluation cases and review injection/secret handling. Replays and authorized live-provider runs receive separate results. V09, V10, V12. |
| M06 | Rehearse from a clean checkout. Run applicable unit, integration, static, accessibility and browser suites and deterministic release gates. Execute credentialed live checks only with explicit spend authorization. Reconcile V01–V12 and review performance against milestone-specific budgets. |

Security review follows actual exposure, such as source ingestion, resource authorization, credentials, provider data handling and publication. Cite the observed evidence for each finding. A synthetic exercise supplies no certification of NIST CSF compliance. Set a performance budget when a change introduces a measurable latency, cost, throughput or rendering requirement. Record the measurement method and result. Documentation-only changes can be checked by parsing, link resolution and independent reading.

For a failing golden check, preserve the failure, investigate provenance and review the independent expectation separately. Changes to accepted business expectations require documented justification and explicit Director approval. Resolve blocking defects, repeat affected checks against the final integrated files, refresh any review invalidated by a material change and give the Director a report.

# Reusable prompts for the Technical Director

| Intent | Prompt |
|---|---|
| Resume | “Read AGENTS.md. Verify the journal and snapshot, recover approval history, outstanding tasks, active agents and defects, and inspect the latest milestone report and working tree. Tell me the current authorized next action before proposing work.” |
| Prepare a milestone plan | “Prepare a plan for [Mxx] using the milestone index and original baseline rows. Identify assumptions, dependencies, owned files, agents, gates and acceptance checks. Present it for my plan approval.” |
| Execute approved plan | “I approve the [Mxx] plan [reference/revision] for the stated scope. Record this decision, present the delegation plan, and execute through independent validation. Stop at my acceptance gate.” |
| Review implementation | “Review the integrated [Mxx] deliverables against the approved plan and quality gates. Use independent reviewers after the worker barrier. Show findings and supporting checks.” |
| Reject | “I reject [Mxx/revision]. My feedback is [feedback]. Record it, identify the affected requirements and tasks, and keep this milestone open for correction.” |
| Revise | “Revise [Mxx] within its approved scope using my rejection [reference]. Record assignments, integrate and revalidate the changes, then return to my acceptance gate.” |
| Approve completed milestone | “I accept the completed [Mxx/revision] in report [reference]. Record acceptance and close that milestone. Wait for my separate advancement decision.” |
| Prepare the next milestone | “I authorize advancement from closed [Mxx] to planning [Myy]. Record that decision, load the original task dependencies, and prepare a plan for approval.” |
| Investigate blocker | “Investigate [task/defect] in [Mxx]. Respect assigned paths, checks and retry limit. Show evidence, attempted remedies and any decision I must make.” |
| Audit publication readiness | “Audit the authorized portfolio artifacts against the quality gates. Check provenance, secrets, licenses, reproducibility, claims and outstanding approvals. Return findings for my review before any external publication.” |

# Agent registry

The orchestrator selects a specialty for an assignment after checking scope, dependencies, available capacity and ownership. Each link opens the role's instructions. Its TOML `name` is the native specialty identifier. A role file is reusable across independent assignments. The activity log records each instance separately.

| Specialty | Effort | Write boundary | Appropriate assignment |
|---|---|---|---|
| [Product Requirements Analyst](../../.codex/agents/product_requirements_analyst.toml) | medium | Findings only | Define business outcomes, user journeys, measurable acceptance criteria and scope boundaries. |
| [Software Architect](../../.codex/agents/software_architect.toml) | high | Findings only | Evaluate service boundaries, interface contracts, data ownership and consequential technical tradeoffs. |
| [Research Analyst](../../.codex/agents/research_analyst.toml) | low | Findings only | Verify technical claims, dependency compatibility, open-source suitability and license evidence. |
| [Enterprise Technology Analyst](../../.codex/agents/enterprise_technology_analyst.toml) | medium | Findings only | Assess application portfolios, vendor economics, capabilities and operational dependencies. |
| [Data Engineer](../../.codex/agents/data_engineer.toml) | medium | Assigned files | Build reproducible synthetic datasets, ingestion, entity resolution and provenance. |
| [Knowledge Graph Engineer](../../.codex/agents/knowledge_graph_engineer.toml) | high | Assigned files | Implement graph schemas, ontology, constraints, dependency traversals and graph integrity. |
| [Backend Engineer](../../.codex/agents/backend_engineer.toml) | high | Assigned files | Implement Python services, deterministic decision logic, API contracts and reliable state transitions. |
| [Applied AI Engineer](../../.codex/agents/applied_ai_engineer.toml) | high | Assigned files | Implement bounded model tool calls, retrieval, structured responses and grounded explanations. |
| [Frontend Engineer](../../.codex/agents/frontend_engineer.toml) | medium | Assigned files | Implement typed web functionality, application state and API integration. |
| [UI/UX Designer](../../.codex/agents/ui_ux_designer.toml) | medium | Findings only | Design minimalist, professional interactions with clear hierarchy and accessible evidence inspection. |
| [3D Graphics Engineer](../../.codex/agents/graphics_engineer.toml) | high | Assigned files | Implement smooth navigable Three.js, React Three Fiber and Drei scenes and interaction systems. |
| [DevOps Engineer](../../.codex/agents/devops_engineer.toml) | medium | Assigned files | Maintain reproducible local environments, Docker configuration, dependency locks and CI. |
| [QA Engineer](../../.codex/agents/qa_engineer.toml) | medium | Findings or assigned tests | Independently verify unit, integration, regression, accessibility, browser and acceptance behavior. |
| [AI Evaluation Engineer](../../.codex/agents/ai_evaluation_engineer.toml) | high | Findings or assigned tests | Independently evaluate tool use, grounding, citations, confirmation behavior, latency and cost. |
| [Cybersecurity and Risk Reviewer](../../.codex/agents/cybersecurity_risk_reviewer.toml) | high | Findings only | Review security architecture, API boundaries, secrets, AI trust boundaries, data integrity and relevant NIST CSF outcomes. |
| [Independent Code Reviewer](../../.codex/agents/independent_code_reviewer.toml) | high | Findings only | Review integrated changes for correctness, maintainability, performance and adherence to approved requirements. |

## Operating the roster

All 16 specialties have distinct assignments in the release plan. The enterprise analyst interprets license and operational evidence while the product analyst converts findings into requirements. Data and graph engineers own separate ingestion and modeling boundaries. AI implementation and evaluation have separate owners to preserve the independence of expected answers. Documentation stays with its subject specialist. Assign performance work to the owner of the measured component.

Give each worker the milestone and task IDs, files it may change, relevant baseline section, prerequisites, acceptance checks and report destination. Specify findings-only when commissioning independent review. Multiple QA instances can verify browser, backend and accessibility behavior with unique instance identifiers. The orchestrator records actual native IDs when available and avoids overlapping write assignments.

## Configuration and permission boundaries

[Project configuration](../../.codex/config.toml) limits concurrent spawned threads to three, excluding the primary session. This allows a pair of independent workers and a third specialist when dependencies justify it. Adjust the positive integer in `agents.max_concurrent_threads_per_session` and verify the effective client configuration on the next session. Managed or client limits still apply. A full-concurrency batch is optional.

Models follow session configuration. Role files select `low`, `medium` or `high` reasoning effort. Confirm compatibility with the inherited model in the target client. File ownership, review-only restrictions and keeping the reviewer independent are orchestrator-enforced instructions. A custom agent inherits the parent's permission boundary. For a client with a read-only permission mode, select that mode on the parent turn before a dedicated read-only review. Keep managed policy and command approvals in force. [Codex subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents) · [Configuration reference](https://learn.chatgpt.com/docs/config-file/config-reference)

## Discovery and inspection

Each project definition lives in `.codex/agents/`. This phase used native child threads through a spawn interface exposing a task name and assignment. That interface has no project-specialty selector. Parsing a role file and naming a worker after it verify different things. Confirm actual specialty selection in a fresh session in the trusted project when the client exposes named custom agents. A universal hot-reload or restart rule was not established. Use the smoke procedure in the monitoring guide for a live activation check. [Custom agent discovery](https://learn.chatgpt.com/docs/agent-configuration/subagents)

In clients displaying subagent activity in the main thread, open the activity item to inspect a child conversation. In the interactive CLI, use `/subagents` to inspect active threads. `codex.cmd agents` opens the installed CLI's agent command center. Use the parent thread and project records for the disposition of completed assignments. Native visibility and the persistent monitor serve different purposes. [Codex subagent controls](https://learn.chatgpt.com/docs/agent-configuration/subagents)

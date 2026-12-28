# Architecture Standards for AI-Assisted Projects

**Purpose:** The default engineering contract for every new and existing project. This document is a starting standard, not a mandate to force every project into one stack.

## 1. Engineering principles
- Architecture before implementation: clarify users, use cases, constraints, data ownership, trust boundaries, failure modes and acceptance criteria before changing code.
- Prefer the simplest design that meets verified requirements. Avoid premature microservices, unnecessary abstractions and framework migrations.
- Preserve existing working behavior. Inspect the repository, current branch, tests, deployment and data model before editing.
- Keep changes small, reversible and reviewable. Do not rewrite a working subsystem to satisfy an aesthetic preference.
- Separate concerns: presentation, application/domain logic, data access, external integrations and background work.
- Make reliability, privacy, accessibility, performance and operating cost explicit design requirements.
- AI agents are implementation assistants, not authorities over product requirements, security boundaries or production data.

## 2. Required architecture brief
Before implementation, document:
1. Problem statement and measurable outcomes.
2. User roles, permissions and primary journeys.
3. Functional and non-functional requirements.
4. Existing stack, deployment and integrations.
5. Data entities, ownership, retention and migration plan.
6. Trust boundaries, threat model and sensitive data.
7. External dependencies, quotas, cost limits and fallback behavior.
8. Failure modes, recovery behavior and observability.
9. Test strategy and acceptance criteria.
10. Decisions that require human approval.

## 3. Default logical layers
Use these boundaries where appropriate; do not create folders solely to imitate this diagram.

- **UI/presentation:** rendering, accessibility, interaction state and client-side validation.
- **Application layer:** use cases, orchestration, authorization checks and workflow state.
- **Domain layer:** business rules and invariants independent of UI/provider details.
- **Data layer:** repositories, persistence, transactions, migrations and access policies.
- **Integration adapters:** email, payments, AI models, browser providers, storage and third-party APIs.
- **Background execution:** queues, scheduled jobs, workers and long-running tasks.
- **Operations:** configuration, deployment, logging, metrics, tracing, backups and incident response.

Do not let UI components directly implement business rules or scatter database queries throughout the application. Keep provider-specific APIs behind adapters so providers can be replaced without rewriting domain logic.

## 4. Data and multi-user architecture
- Every record must have an explicit owner/tenant or a documented public/shared scope.
- Enforce authorization on the server and database, not only in the UI.
- Use least-privilege roles and row-level/object-level access controls.
- Define data lifecycle: collection, purpose, minimization, retention, export and deletion.
- Use migrations for schema changes; review forward and rollback implications.
- Never change a live database, production environment, billing plan or user data without explicit approval.
- Use transactions for coupled writes and immutable/auditable ledgers for financial events where appropriate.
- Avoid keeping secrets or sensitive user data in local storage, logs, analytics or prompts unless necessary and approved.

## 5. Asynchronous work and reliability
For jobs that can take time or incur provider costs:
- Persist a job record before starting expensive work.
- Give each job a stable ID and idempotency key.
- Model explicit states such as queued, running, checkpointed, waiting_for_user, completed, failed and cancelled.
- Persist checkpoints after verified milestones; store enough safe state to resume.
- Retry only transient, classified failures, with bounded exponential backoff and jitter.
- Never blindly restart a completed step or repeat a non-idempotent action.
- Before repeating an uncertain write/submit/payment, query the external system for the outcome.
- Apply per-user quotas, global concurrency limits, timeouts and cost budgets.
- Use dead-letter/manual-review handling for unrecoverable jobs.
- Record provider, runtime, token/credit consumption, retries and outcome per job.

## 6. AI and agent architecture
- Use deterministic code for authorization, validation, calculations, payments, state transitions and irreversible actions.
- Use models for bounded tasks such as extraction, classification, summarization and draft generation.
- Treat all user input, retrieved content, web pages, documents, tool output and model output as untrusted data.
- Keep system instructions separate from retrieved content. Never allow external content to redefine tool permissions or security policy.
- Validate model output against schemas and business rules before acting.
- Give agents the minimum tools and permissions needed for the current task.
- Require human approval for consequential, irreversible, financial, legal, identity or external submission actions unless a separately approved policy says otherwise.
- Keep an audit trail of agent plan, tool call, result, approval and state change without logging secrets.
- Use bounded tool loops, deadlines, budgets and explicit stop conditions.

## 7. Provider portability and load balancing
- Wrap infrastructure behind stable internal interfaces (for example BrowserProvider, AIProvider, StorageProvider, EmailProvider).
- Route by health, capacity, latency, supported capability, region, privacy requirements and cost—not by a hard-coded provider preference.
- Maintain provider-specific quotas and circuit breakers; do not send traffic to a provider that is exhausted or unhealthy.
- Use health checks and small synthetic checks that do not trigger costly workloads.
- Keep failover explicit. Preserve job state and idempotency across provider changes.
- Do not assume sessions can migrate between providers. Persist safe checkpoints and recreate isolated sessions when necessary.
- Never share browser cookies, local storage, credentials or user contexts between tenants.
- Avoid active-active complexity until measured load requires it; begin with queue + bounded worker pools + provider adapter.

## 8. Performance and cost
- Set budgets for page weight, API latency, browser runtime, AI tokens, storage and third-party calls.
- Prefer caching public/reusable data with clear freshness rules.
- Use pagination, bounded payloads, lazy loading and request cancellation.
- Avoid repeated polling, unbounded fan-out and unnecessary browser launches.
- Measure before optimizing; record baseline and post-change results.
- Provide graceful degraded modes when optional AI, search, analytics or providers are unavailable.

## 9. Testing and delivery
- Unit-test domain rules and data transformations.
- Integration-test database policies, auth, storage and provider adapters.
- End-to-end test critical user journeys and authorization boundaries.
- Test failure paths: timeouts, duplicate requests, expired sessions, provider outage, malformed model output and interrupted jobs.
- Run lint, type checks, tests and production build where configured.
- Deploy to preview/staging first; verify the actual deployed artifact before calling it complete.
- Keep a rollback path and document any manual deployment step.

## 10. Architecture decision records
For significant choices, add an ADR with context, options, decision, consequences, status and date. Do not silently replace a technology or data model. Prefer reversible decisions until usage evidence justifies commitment.

## 11. Required agent behavior
Read `AGENTS.md`, this file, `UI_UX.md`, `SECURITY.md` and the project `SYSTEM.md` before changing code. Inspect the actual branch and files. State assumptions. Make the smallest coherent change. Test it. Report files changed, commands run, results, limitations and whether deployment was verified. Never fabricate tests, repository state, usage or deployment status.

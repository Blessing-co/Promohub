# SYSTEM — [PROJECT NAME]

> Copy this file into the repository root and replace every bracketed value. Keep it concise enough for agents to read before every task.

## Product identity
- **Purpose:** [What problem does this project solve?]
- **Users and roles:** [User types and permissions]
- **Primary workflows:** [Most important user journeys]
- **Out of scope:** [What the project must not do]

## Current verified stack
- **Frontend:** [Framework, version, rendering approach]
- **Backend/API:** [Runtime, framework, endpoints]
- **Database/storage:** [Provider, project/environment, ownership model]
- **Authentication:** [Provider and session model]
- **Hosting/deployment:** [Provider, project, production branch]
- **External services:** [AI, payments, email, browser automation, analytics]
- **Testing/build:** [Commands and CI]

## Architecture and source of truth
- **Entry points:** [Main files]
- **Domain/business logic:** [Where rules live]
- **Data access:** [Where queries/mutations live]
- **UI structure:** [Routes/components/views]
- **Background work:** [Queues, workers, schedules]
- **Configuration:** [Non-secret config locations]
- **Generated files:** [Files that must not be edited directly]

## Data and business invariants
- [Rules that must never be broken]
- [Ownership/tenant boundaries]
- [Transaction and audit requirements]
- [Offline/sync invariants if applicable]
- [Data retention, export and deletion requirements]

## Security and privacy boundaries
- [Sensitive data categories]
- [Authorization rules]
- [Secrets location; never include actual secret values]
- [Upload and external URL constraints]
- [AI/tool permissions and human approval rules]
- [Logging/redaction rules]

## User experience requirements
- [Mobile/responsive requirements]
- [Accessibility target]
- [Brand/design tokens and explicit exclusions]
- [Loading, empty, error, success and partial states]
- [Offline/low-bandwidth behavior]

## Reliability, scale and cost
- **Expected users/workload:** [Measured or target values; distinguish them]
- **Concurrency:** [Expected simultaneous work]
- **Quotas/budgets:** [Provider limits and spend ceilings]
- **Failure recovery:** [Checkpoints, idempotency, resume]
- **Degraded mode:** [What still works if optional providers fail]
- **Observability:** [Logs, metrics, traces, alerts]

## Agent operating rules
1. Read root `AGENTS.md`, `ARCHITECTURE.md`, `UI_UX.md`, `SECURITY.md` and this file before editing.
2. Inspect the current branch, code, tests and deployment state; do not assume.
3. State the smallest safe plan before substantial changes.
4. Preserve existing behavior and data invariants. Avoid broad rewrites.
5. Do not change production branches, live databases, billing or secrets without explicit approval.
6. Use bounded, idempotent, resumable operations. Never blindly retry a costly or non-idempotent action.
7. Add tests for changed behavior and important failure paths.
8. Run relevant checks and report exact results; do not claim unrun tests or deployments.
9. Review the diff and explain remaining risks or human decisions.

## Commands and verification
- Install: `[command]`
- Dev: `[command]`
- Test: `[command]`
- Lint/typecheck: `[command]`
- Build: `[command]`
- Preview deploy: `[command or workflow]`

## Known issues and next priorities
- [Known issue, evidence and severity]
- [Next priority]
- [Blocked item and why]

## Approval-required operations
- [Database/schema/data changes]
- [Production deploy/merge]
- [Billing/plan/provider changes]
- [Destructive operations]

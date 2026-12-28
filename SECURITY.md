# Security Standard and Vulnerability Policy

This document is the minimum security baseline for Oboafo and a reusable checklist for related projects. Tailor controls to the project's threat model; do not claim compliance or audit completion without evidence.

## Security objectives
Protect account sessions, user profiles, uploaded documents, browser contexts, application answers, provider credentials and job state. Enforce tenant isolation at every boundary. Prefer secure defaults and fail closed when authorization or configuration is uncertain.

## Required controls

### Identity, authentication and sessions
- Use a maintained authentication provider or framework; do not implement password cryptography yourself.
- Enforce email verification where appropriate, secure password reset, rate limits and abuse detection.
- Use short-lived access tokens and safe refresh-token rotation; revoke sessions on logout/password reset.
- Cookies, when used, must be Secure, HttpOnly and SameSite according to the flow. Protect state-changing requests against CSRF.
- Never log, expose or store passwords, OTPs, recovery codes or raw authentication tokens.

### Authorization and tenant isolation
- Enforce authorization on every server endpoint and database/storage operation.
- Use least privilege and deny by default. A user must only read/write their own profile, documents, applications and browser jobs.
- For Supabase, review RLS policies, grants, Storage policies and service-role usage. Test with at least two unrelated users.
- Never trust a user ID, role, tenant ID or object path supplied by the client without verifying it against the authenticated session.

### Input, output and browser security
- Validate and normalize all inputs server-side with explicit schemas and size limits.
- Escape output by context; avoid unsafe HTML injection and dynamic code evaluation.
- Apply CSRF protections to state-changing operations, strict CORS allowlists, security headers and a Content Security Policy.
- Prevent SSRF: allow only http/https as required; block loopback, private, link-local, metadata and internal network addresses; resolve DNS safely and re-check redirects; restrict ports and response sizes. Do not let user-provided URLs reach internal services.
- Protect against SQL/NoSQL injection using parameterized queries and safe ORM APIs.
- Apply rate limits and quotas by account, IP and sensitive operation. Add bot/abuse controls where needed.

### File and document handling
- Enforce upload size, extension, MIME and file-signature checks; do not trust the browser-supplied content type.
- Generate random storage names; prevent path traversal and overwrite attacks.
- Store private files outside public/static execution paths and use short-lived authorized download URLs.
- Scan uploads where feasible; treat document text as untrusted prompt content.
- Define retention, deletion and backup policies. File extension checks alone are not malware scanning.

### Secrets and configuration
- Keep secrets in the deployment provider's secret manager/environment, never source code, browser bundles, screenshots, logs or AI prompts.
- Separate development, preview and production credentials.
- Rotate credentials immediately after suspected exposure; removing a secret from the latest commit does not remove it from Git history.
- Enable GitHub secret scanning and push protection where available; review dependency and workflow permissions.
- Pin and update dependencies deliberately; use lockfiles and automated vulnerability alerts.

### AI and agent security
- Treat web pages, uploaded documents, retrieved snippets, tool outputs and model responses as untrusted data.
- Defend against prompt injection by separating instructions from data, constraining tools, validating outputs and requiring approval for consequential actions.
- Never let retrieved content change authorization, system policy, secret handling or allowed tools.
- Use schemas and deterministic validation for model outputs. Unknown facts remain unknown; do not fabricate.
- Apply per-user AI quotas, token limits, timeouts and audit logs. Redact personal data before sending to third parties when possible.

### Browser automation security
- Isolate each user's browser context, cookies, local storage, downloads and credentials.
- Do not share a browser context between tenants. Do not bypass CAPTCHA, MFA, authentication or access controls.
- Validate target URLs against SSRF and provider network-access risks.
- Save job state without persisting raw secrets. Use idempotency keys and checkpoints.
- Before retrying an uncertain submission, verify the external outcome to prevent duplicate applications or transactions.
- Apply explicit user approval before external submission by default.

### Logging, monitoring and incident response
- Log security-relevant events: authentication changes, authorization denials, role changes, file access, admin actions, provider failures and sensitive workflow transitions.
- Never log secrets, full session tokens, passwords, OTPs, payment data or unnecessary personal data.
- Use structured logs, alerting, retention limits and restricted access.
- Sentry may be used for error/performance monitoring, but it is not a security scanner or substitute for secure design and penetration testing. Scrub sensitive data in the SDK before transmission using `beforeSend` and the platform's breadcrumb/span hooks where available; also keep server-side scrubbing enabled. Do not send request bodies, auth headers, session cookies, CV contents or unnecessary user identifiers. Restrict project access and set retention appropriately. Server-side redaction cannot prevent data from leaving the application in the first place.
- Maintain an incident process: contain, preserve evidence, rotate affected secrets, assess exposure, notify as legally required, patch and document lessons.

### Data resilience
- Encrypt traffic with HTTPS/TLS; use provider-managed encryption at rest where available.
- Back up important data and test restoration. Backups must have access controls and retention limits.
- Provide account/data export and deletion flows where applicable.
- Minimize collection and retention; document why each sensitive field is needed.

## CI/CD security gates
- Run dependency audits, secret scanning, static analysis and tests on pull requests.
- Protect production branches and require review for sensitive changes.
- Limit CI permissions; use short-lived identity federation instead of long-lived cloud keys where possible.
- Never expose secrets to untrusted pull-request code.
- Build from lockfiles; review dependency changes and provenance.
- Test authorization boundaries and failure paths, not only happy paths.

## Project-specific threat checklist

Every repository must add its own threat checklist to `SYSTEM.md`. At minimum, identify:
- Assets and sensitive data.
- Trust boundaries and external integrations.
- Authentication, authorization and tenant isolation.
- Input surfaces, file uploads and user-controlled URLs.
- AI/agent tools and untrusted retrieved content, if applicable.
- Abuse, rate limits, resource exhaustion and cost exposure.
- Backup, retention, deletion and incident recovery.

For Oboafo, include SSRF through submitted form URLs, cross-user browser/session isolation, prompt injection from target pages/CVs, duplicate submissions and browser-provider quotas. For financial apps, include transaction integrity, ledger immutability and role permissions. For desktop utilities, include local file handling and untrusted QR/URL content.

## Verification checklist for every project
- [ ] Threat model and data-flow diagram reviewed.
- [ ] AuthN and AuthZ tests pass, including two-user isolation.
- [ ] Input validation, output encoding and CSRF/CORS protections verified.
- [ ] SSRF, upload, rate-limit and secret-handling tests pass where relevant.
- [ ] Dependency and secret scans reviewed.
- [ ] Logs are scrubbed of secrets and unnecessary PII.
- [ ] Backup/restore and incident-response procedures documented.
- [ ] Independent security review completed before high-risk public launch.

## Standards and references
- OWASP ASVS 5.0: https://owasp.org/www-project-application-security-verification-standard/
- OWASP Top 10: https://owasp.org/www-project-top-ten/
- OWASP Cheat Sheet Series: https://cheatsheetseries.owasp.org/
- OWASP Software Supply Chain Security: https://cheatsheetseries.owasp.org/cheatsheets/Software_Supply_Chain_Security_Cheat_Sheet.html
- NIST Secure Software Development Framework (SSDF): https://csrc.nist.gov/Projects/ssdf
- Sentry Security, Privacy and Compliance: https://sentry.io/security/
- GitHub secret scanning: https://docs.github.com/en/code-security/secret-scanning/introduction/about-secret-scanning

## Vulnerability reporting
Please do not publish exploitable vulnerabilities in public issues. Use GitHub's private **Report a vulnerability** flow on the repository Security tab. Include impact, affected paths/versions, reproducible steps and suggested mitigation. Do not include real user records, credentials, private documents or live secrets.


## Sentry implementation references
- SDK-side filtering/scrubbing: https://docs.sentry.io/platforms/python/data-management/sensitive-data/
- Server-side data scrubbing: https://docs.sentry.io/security-legal-pii/scrubbing/server-side-scrubbing/
- Advanced scrubbing: https://docs.sentry.io/security-legal-pii/scrubbing/advanced-datascrubbing/

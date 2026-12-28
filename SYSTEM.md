# SYSTEM — PromoFinder / PromoHub

Read this repository's root `AGENTS.md`, `ARCHITECTURE.md`, `UI_UX.md`, `SECURITY.md` and this `SYSTEM.md` before editing. Apply the following project-specific constraints.

- Purpose: Ghana promotion discovery and price comparison; users buy from original merchants. Do not process payments.
- Stack: Next.js 15, React 19, TypeScript, Supabase snapshots/RPC, Vercel.
- Data flow: verified retailer adapters -> bounded fetch/parse -> normalize/deduplicate -> persistent snapshot -> cached API response -> background refresh.
- Keep collection bounded: timeout, max response bytes, limited pagination and small batches. Never guess undocumented retailer endpoints; mark unsupported sources pending.
- Preserve source URLs, merchant-specific prices and freshness timestamps. Do not imply every configured retailer is verified or every crossed-out price is a real discount.
- Protect refresh secrets in server-side environment/Vault. Validate category inputs and restrict refresh endpoint access.
- Keep cached reads fast and background refresh non-blocking. Avoid duplicate refreshes with database claims/idempotency.
- Do not add payment flows, change live Supabase data/schema or deploy production without approval.
- Tests: parsing, URL normalization, duplicate grouping, source failures, cache freshness, refresh claims and category validation.

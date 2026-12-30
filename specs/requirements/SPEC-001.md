# SPEC-001 — String trials

Status and observed results in [Verification](../verification/results.md). See [Product contract](../PRODUCT-SPEC.md) and [invariants](../../INVARIANTS.md).

- **001.1** Given a permitted URL and independent facts, when the raw result meets the reference, then exclude the URL even if Markdown is incomplete.
- **001.2** Given missing source facts, when rendering or applicable wait or frame controls solve the problem, then exclude the URL.
- **001.3** Given any trial, when the client records a response, then preserve configuration, timing, status, exact URL, ID and findings without secrets or overwrites.

ShipFast reference · capture-evidence.ts

T-001–003 · Run `rtk bun test tools/qualification`. This verifies controlled behavior only. Production claims require the separate live observations in SPEC-000.

# SPEC-007 — Reviewer transport

Status and observed results in [Verification](../verification/results.md). See [Product contract](../PRODUCT-SPEC.md) and [invariants](../../INVARIANTS.md).

- **007.1** Given valid URL input, when requesting GET /fetch, then return UTF-8 HTML only after fidelity checks, no caching and unique service trace.
- **007.2** Given invalid input, policy, timeout, upstream or capacity failure, when requesting a page, then return the SPEC-000 status mapping and safe reason.
- **007.3** Given an empty deployment, when GET /health runs, then provide operational state independently of String.

ShipFast reference · capture.ts deadlines

T-005–007, T-014–015 · Run `rtk bun test src/http`. This verifies controlled behavior only. Production claims require the separate live observations in SPEC-000.

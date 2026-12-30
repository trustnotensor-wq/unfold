# SPEC-004 — Acquisition

Status and observed results in [Verification](../verification/results.md). See [Product contract](../PRODUCT-SPEC.md) and [invariants](../../INVARIANTS.md).

- **004.1** Given an approved URL, when acquiring an HTML document, then preserve original and final URL, method, content type, decoded size, duration and HTML.
- **004.2** Given deadline, redirect or decoded-byte limits, when a boundary is exceeded, then cancel and return a typed failure, never a partial success.

ShipFast reference · clone/capture.ts, clone/types.ts, browserless-failover.ts

T-006, T-014 · Run `rtk bun test src/retrieval`. This verifies controlled behavior only. Production claims require the separate live observations in SPEC-000.

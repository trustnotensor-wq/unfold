# SPEC-003 — URL admission

Status and observed results in [Verification](../verification/results.md). See [Product contract](../PRODUCT-SPEC.md) and [invariants](../../INVARIANTS.md).

- **003.1** Given a configured exact hostname, when receiving a request or redirect, then admit only public HTTPS with no credentials or nonstandard port.
- **003.2** Given any private or ambiguous destination, when resolving outbound traffic, then deny it before connection and pin an approved destination.

ShipFast reference · clone/security.ts, clone/crawler.ts

T-005 · Run `rtk bun test src/retrieval`. This verifies controlled behavior only. Production claims require the separate live observations in SPEC-000.

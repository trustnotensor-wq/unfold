# SPEC-006 — Recovery eligibility

Status and observed results in [Verification](../verification/results.md). See [Product contract](../PRODUCT-SPEC.md) and [invariants](../../INVARIANTS.md).

- **006.1** Given no confirmed gap, when an embedded or unsupported document is received, then report incomplete or unsupported and never substitute other content.
- **006.2** Given a reproducible gap, when enabling one extra source, then require an approved decision record, identity match, shared budget and two live verified pages.

ShipFast reference · browserless-failover.ts (budget only)

T-007, T-012, target gate deferred until qualification · Run `rtk bun test tests/integration`. This verifies controlled behavior only. Production claims require the separate live observations in SPEC-000.

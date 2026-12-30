# SPEC-009 — Deployment

Status and observed results in [Verification](../verification/results.md). See [Product contract](../PRODUCT-SPEC.md) and [invariants](../../INVARIANTS.md).

- **009.1** Given a clean image and approved hostname, when deploying, then expose only Unfold with restricted egress and no private inputs.
- **009.2** Given restart or rollback, when checking reachability, then require deployment revision, health and fresh external fetch evidence.

ShipFast reference · capture.ts isolates web and rendering

T-014–015 (local packaging check only) · Run `rtk bun test tests/acceptance`. This verifies controlled behavior only. Production claims require the separate live observations in SPEC-000.

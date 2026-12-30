# SPEC-002 — Eligibility

Status and observed results in [Verification](../verification/results.md). See [Product contract](../PRODUCT-SPEC.md) and [invariants](../../INVARIANTS.md).

- **002.1** Given incomplete controls or a missing ID, when evaluating a repeated gap, then mark inconclusive without endorsing it.
- **002.2** Given two corroborating failures after controls and an approved first-party path, when testing a substantial domain, then retain the original URL, last failing ID and evidence for review.
- **002.3** Given a quota, denial or transient error, when assessing eligibility, then withhold qualification.

ShipFast reference · promotion-gate.ts

T-004, T-016 · Run `rtk bun test tools/qualification`. This verifies controlled behavior only. Production claims require the separate live observations in SPEC-000.

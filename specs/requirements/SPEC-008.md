# SPEC-008 — Blind promotion

Status and observed results in [Verification](../verification/results.md). See [Product contract](../PRODUCT-SPEC.md) and [invariants](../../INVARIANTS.md).

- **008.1** Given a frozen revision and ten unrelated unseen same-domain URLs, when running two trials each, then retain identity, final section, values, source, timing, size and service traces for every outcome.
- **008.2** Given duplicates, changed revision or missing, mismatched or failed trials, when evaluating, then reject promotion.

ShipFast reference · promotion-gate.ts, consistency holdouts

T-013, T-017 · Run `rtk bun test tools/benchmark`. This verifies controlled behavior only. Production claims require the separate live observations in SPEC-000.

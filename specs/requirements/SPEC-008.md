# SPEC-008 — Blind promotion

Status and observed results in [Verification](../verification/results.md). See [Product contract](../PRODUCT-SPEC.md) and [invariants](../../INVARIANTS.md).

- **008.1** Given a frozen revision and ten unrelated unseen same-domain URLs, when running two trials each, then retain identity, final section, values, source, timing, size and service traces for every outcome.
- **008.2** Given duplicates, changed revision or missing, mismatched or failed trials, when evaluating, then reject promotion.
- **008.3** For Sheets, require ten distinct workbook IDs separate from the original, each with permission, an exact tab reference and a complete independent grid digest. Check the observed row count, cell count, blank count, normalized text and spans in reading order. Reject mismatches even when all sampled facts survived. Verify the original against its own digest before packaging.

ShipFast reference · promotion-gate.ts, consistency holdouts

T-013, T-017 · Run `rtk bun test tools/benchmark`. This verifies controlled behavior only. Production claims require the separate live observations in SPEC-000.

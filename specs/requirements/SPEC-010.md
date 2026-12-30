# SPEC-010 — Evidence handoff

Status and observed results in [Verification](../verification/results.md). See [Product contract](../PRODUCT-SPEC.md) and [invariants](../../INVARIANTS.md).

- **010.1** Given qualified and promoted matching inputs, when producing the private draft, then link URL, failed String ID, deployment and reviewer reproduction in a seven-field manual application.
- **010.2** Given stale, mismatched or unverified inputs, when generating evidence, then withhold the application package and report missing proof.
- **010.3** For a public spreadsheet, bind the reference URL to the same workbook and tab, match the expected original row count and require an independent grid comparison with a fresh trace. Distinguish rendered HTML from any response-only payload. Include the limitations and an executable reproduction.
- **010.4** When an earlier benchmark is supplied, require a different revision, the same endpoint and target and no overlapping workbooks. Retain its outcomes separately from the final promotion decision.

ShipFast reference · capture-evidence.ts

T-016–017 · Run `rtk bun test tools/benchmark`. This verifies controlled behavior only. Production claims require the separate live observations in SPEC-000.

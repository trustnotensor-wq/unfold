# SPEC-005 — Document fidelity

Status and observed results in [Verification](../verification/results.md). See [Product contract](../PRODUCT-SPEC.md) and [invariants](../../INVARIANTS.md).

- **005.1** Given different records sharing a template, when cleaning, then preserve distinct dates, values, headings, final sections, tables and link semantics.
- **005.2** Given empty viewers, truncation indicators or non-document responses, when checking fidelity, then fail closed with reasons.
- **005.3** Given untrusted source HTML, when cleaning twice, then return stable inert markup without executable attributes, external resource loads or added prose.

ShipFast reference · lib/sanitize-clone-html.ts, seo-crawl-lib.mjs, site-navigation.test.ts

T-007–011 · Run `rtk bun test src/fidelity`. This verifies controlled behavior only. Production claims require the separate live observations in SPEC-000.

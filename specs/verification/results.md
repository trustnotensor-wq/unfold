# Unfold verification — 30 December 2026

**Decision:** The HTTPS control service works. No open challenge submission qualifies. The seven tested public records below all returned the expected facts through String. The failure-specific implementation in SPEC-006 and an eligible production submission in SPEC-010 remain open.

## Qualification evidence

Source inputs and independent references are in [the private runner registry](../../tools/qualification/registry.ts). These are local evidence IDs, never String submission IDs. Reopen using `rtk bun run compare <id>`.

| Input | Result | Local evidence ID |
|---|---|---|
| GOV.UK VAT rates | Retrieved | e0794e2c-b1b0-428e-87c2-bbb98a52f494 |
| GOV.UK Autumn Budget 2024 | Retrieved | 63c6cca6-f6d1-44c1-a07d-dbe1b7237180 |
| US Treasury January 2025 rates | JavaScript restored rows | c9ccdc0e-a6c2-4ea9-9ca1-a02b37285287 |
| US Federal Register SEC notice | Retrieved | df0de68d-44cf-4873-b96f-b961e46d6a54 |
| Internet Archive 1898 Treasury scan n10 | JavaScript restored OCR facts | 0be4272a-25d4-44da-9290-47c5673d36df |
| US Treasury Debt to the Penny | JavaScript restored three amounts | 07e924fd-567b-4259-af69-cfbc783dc536 |
| PIB India Union Budget 2025–26 | Retrieved | 10936aa5-3e48-4793-8fd2-cb0068a07374 |

An earlier trial parsed the effective address from the wrong property and marked Treasury inconclusive. Its original record remains intact. After switching to finalUrl, repeat testing excluded the candidate. A separate authenticated networkidle0 trial returned HTTP 200 with all five US Treasury rate facts present.

## Remote service

[VAT](https://unfold.34-61-73-229.sslip.io/fetch?url=https%3A%2F%2Fwww.gov.uk%2Fvat-rates) and [Autumn Budget](https://unfold.34-61-73-229.sslip.io/fetch?url=https%3A%2F%2Fwww.gov.uk%2Fgovernment%2Fpublications%2Fautumn-budget-2024%2Fautumn-budget-2024-html) were requested from outside the VM. Both returned HTML. The budget retained 87 tables, ISBN 978-1-5286-5212-4 and the final footnote. Its service log contained trace 09e58fb9-a96b-48e5-a27b-116861333091. Invalid input returned 400 and an unrelated host returned 403.

Two sequential runs per page, ten documents per revision. The second set did not overlap the first. Reference facts came from the [GOV.UK Content API](https://content-api.publishing.service.gov.uk/). No facts were supplied to the public endpoint. These are control benchmarks.

| Revision | Matches | Median | p95 | Retries | Local benchmark ID |
|---|---:|---:|---:|---:|---|
| control1 | 20/20 | 488 ms | 1120 ms | 0 | 70718fff-2a7c-4fd0-9372-c38101ecafe7 |
| control2 | 20/20 | 447 ms | 1753 ms | 0 | 18f834f1-0e61-4707-82f9-801bb053d745 |

A hidden-content test exposed a defect in control1. The second release removes explicitly hidden fallback text before returning cleaned markup. Its runtime archive SHA-256 is `44fbbfae47b4028af406420f54b65aee4957d67a679b76750f5cca98e7a9fc8a`.

A forced service restart replaced the control2 task. GET /health returned control2. VAT responses before and after restart were byte-identical with distinct request traces 35f54ea6-4969-44b8-a6dd-720ca497c2bb and 37c8733b-e433-4809-9a2f-bc076f8e4efa.

## Traceability and release checks

| Specs | Checks | Observations |
|---|---|---|
| 000–002 | T-001–004, T-016 | Successful controls excluded. Missing IDs, denials, quotas, mismatched targets and unresolved controls cannot qualify. |
| 003–004 | T-005–006, T-014 | Private network and cross-host redirects refused in isolation. Source acquired in local and deployed processes without String. |
| 005–007 | T-007–012 | Deterministic fixtures and live GOV.UK captures. No recovery method selected without reproducible evidence. |
| 008 | T-013, T-017 | Duplicate, incomplete and stale trials rejected. Both control sets passed. |
| 009 | T-014–015 | Dokploy deployed the allowlisted bundle. Private panel registration confirmed. Restart and HTTPS calls exercised. |
| 010 | T-016–017 | Synthetic matching records produced eight private files. The live successful VAT trial was refused. No application sent. |

```sh
rtk bun test
rtk bun run typecheck
rtk bun run replay
rtk bun run report 18f834f1-0e61-4707-82f9-801bb053d745
rtk bun run promote 18f834f1-0e61-4707-82f9-801bb053d745
```

The private JSONL records and application data stay outside source control. The benchmark establishes sampled facts and reading order, not exhaustive document equivalence. Review the [decision record](../decisions/001-direct-retrieval.md) before selecting a recovery method.

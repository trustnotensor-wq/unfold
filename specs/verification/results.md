# Unfold verification — 30 December 2026

**Verified HTML retrieval gap.** The [original Google Sheets editor page](https://docs.google.com/spreadsheets/d/183mRBRqs2jOyP0qZWXN8dUd02D4vL0Mov_kgYF8HORM/edit?gid=0) is the **Added** tab of the Directory of Open Access Journals (DOAJ) historical log. [Unfold’s deployed result](https://unfold.34-61-73-229.sslip.io/fetch?url=https%3A%2F%2Fdocs.google.com%2Fspreadsheets%2Fd%2F183mRBRqs2jOyP0qZWXN8dUd02D4vL0Mov_kgYF8HORM%2Fedit%3Fgid%3D0) contains 17,898 rows and 465,348 data cells. String itself could retrieve that table from Unfold with a basic fetch. The [challenge](https://usestring.ai/careers/apply?tab=scraping) leaves partial HTTP 200 responses to human judgment. No application was submitted.

## What String returned

The exact String request ID for the editor URL is **`e1a4c1ee-1381-42fd-91c1-aa642f9e1d09`**. Both the String API and origin returned HTTP 200. The final address added the matching `#gid=0` fragment. All 13 sampled values are visible in Unfold, including GEOmedia, 2283-5687 and 7-June-2013 on row 17,898. [DOAJ provides the journal metadata under CC0](https://doaj.org/terms/#metadata). The log records past events.

| Control | HTML tr elements | Visible samples | Raw literal matches |
|---|---:|---:|---:|
| Original preview | 103 | 1/13 | 1/13 |
| JavaScript | 3 | 0/13 | 1/13 |
| Network idle | 4 | 0/13 | 1/13 |
| Inline frames | 3 | 0/13 | 1/13 |
| Wait for canvas, six seconds, network idle, XHR capture | 4 | 0/13 | 1/13 |
| [Response-only probe](https://docs.usestring.ai/fetch/xhr-capture) | — | — | 9/13 |
| Repeat with canvas wait and XHR capture | 3 | 0/13 | 1/13 |

The rendered page includes a canvas. HTML row counts include interface markup. Both network captures recorded the workbook row response with its body unavailable. A response-only request (`20ec275d-6aa4-4057-a0c5-c46e670d5a7b`) recovered journal names and ISSNs in an internal payload. The three displayed dates `10-May-2023`, `18-Nov-2014` and `7-June-2013` were absent as literal strings across all controls. This test establishes the missing human-readable table. It leaves open the possibility of interpreting encoded values in the payload.

An initial timeout was inconclusive (`5db1970e-4583-4795-b5d4-3d8660834534`). Two subsequent seven-request runs reproduced the gap (`e512ce7e-18f7-4c33-8d1a-cecf81d84482` and `49a11405-1768-48c3-9c0d-84e95fd1cf75`). The final run additionally checked the exact workbook path in the row response. These three IDs identify local evidence files.

## Recovery and independent checks

The [recovery decision](../decisions/002-worksheet-recovery.md) describes the two fresh anonymous reads. A separate HTMLRewriter verifier compares the [public reference](https://docs.google.com/spreadsheets/d/183mRBRqs2jOyP0qZWXN8dUd02D4vL0Mov_kgYF8HORM/htmlview/sheet?headers=true&gid=0) with the deployed output. The digest covers ordered row labels, normalized cell text, blank cells and spans. It excludes presentation, link targets and formulas. The public view is the reference boundary.

- The archive contained 90 source chunks, 17,898 visible rows, 465,348 data cells and 410,884 blanks. The SHA-256 digest was `05176417db4674d5a4dfe60c1eca7b15a05e3fab92622ec21718e856bcc0ed70`.
- A separate **successful** String fetch of the deployed endpoint (`7a38e071-6c05-48af-b384-4d33964587f7`) returned the same URL, HTTP 200, 5,781,650 bytes, all 13 sample strings and the identical digest. Use the original editor-page failure ID in the application.
- TinyFish found the source and displayed its first 100 rows before a viewer error. TinyFish also read the deployed health result. Its fetch tool reported `invalid_redirect_url` for both tested endpoint URLs. There was no matching application trace. The cause is unverified. Direct HTTPS returned a 200 without a redirect. Comet displayed the recovered journal table.
- The [separate current workbook](https://unfold.34-61-73-229.sslip.io/fetch?url=https%3A%2F%2Fdocs.google.com%2Fspreadsheets%2Fd%2F1Kv3MbgFSgtSDnEGkA2JacrSjunRu0umHeZCtcMeqO5E%2Fedit%3Fgid%3D0) matched 6,393 rows and 25,572 cells, with or without an explicit tab. Its alternate tab selected via a sharing fragment matched 2,349 rows and 9,393 cells. Malformed requests returned 400. Foreign hosts, unrelated Google products, conflicting tabs and ranges returned 403. Unknown routes returned 404.

## Release checks

For each release we froze the runtime before choosing ten other workbook IDs. Each tab was read twice via the remote endpoint. Comparison used independent source digests and ordered reference values. The two cohorts have no shared workbook IDs.

| Revision | Passed | Median | p95 | Retries | Local run |
|---|---:|---:|---:|---:|---|
| sheets1 | 18/20 | 2,697.5 ms | 7,227 ms | 0 | 766dfbb9-23ee-42c2-8d3b-6e3d9abd031b |
| sheets2 | 20/20 | 2,703.5 ms | 5,095 ms | 0 | 18412283-5012-4577-92ee-890cb42b5bf4 |

Trials 10 and 20 of sheets1 rejected the same document with HTTP 422. That source omitted columns B, Q, S and U. The corrected implementation validates each published label against its coordinate and accepts strictly increasing gaps. The original regression then matched 19 rows and 467 cells. The fresh sheets2 cohort comprised 3,349 rows, 103,491 cells and 57 ordered facts per pass. It includes education, open scholarship, energy, public statistics and cultural heritage.

| Release | Runtime ZIP SHA-256 | Private manifest SHA-256 |
|---|---|---|
| sheets1 | `2ed4fee440b4593747c45130f9298e5a10e32af12d510d17299f4462a75412b4` | `8d4592217e77888c3ff6ff52540273a318fb02f68ad871d46ffec7518804aa78` |
| sheets2 | `3a33ec5cdda72215c1504d5730413b5ad64fbb69b86a4ef039bc14e0ecd2ba2f` | `36c5ad8161dccc26cd23b4d29cf8c290b1abca0bb65864dbbdb32d5e3ffe8cbc` |

Dokploy reported sheets2 deployed. Only the host and revision were configured on the service. The frozen 15-file bundle matched local runtime sources and contained no local credentials, workbook IDs, sampled facts or test fixtures. A forced restart changed the Swarm task from `jnb0ccomtwhjh8xghkt6ccuwb` to `90cdpwgjdq7pk7yl7brkpatd7`. Remote logs matched the before and after traces `e550481f-324e-4c55-bc89-31ff9c8e1266` and `03abcebd-8a11-4769-a913-870bf3643d2c`. Both full grid digests matched. Health still reported sheets2.

## Private handoff and local tests

The seven required fields were checked on the live form. The original URL is 94 characters and the endpoint 159. The private draft has four fields for applicant review. The eight-file handoff includes both benchmark cohorts. After generating the draft we added the independent String readback, example rows, earlier failure diagnosis and TinyFish limitation. Its reproduction commands returned HTTP 200 and the matching digest on trace `c07078b1-ad27-4e98-9d54-1975b3e8fc8f`. The ZIP and the original files are ignored by version control.

```sh
rtk bun test
rtk bun run typecheck
rtk bun run replay
rtk bun run compare 49a11405-1768-48c3-9c0d-84e95fd1cf75
rtk bun run report 766dfbb9-23ee-42c2-8d3b-6e3d9abd031b
rtk bun run promote 18412283-5012-4577-92ee-890cb42b5bf4
rtk bun run submit-draft 18412283-5012-4577-92ee-890cb42b5bf4 49a11405-1768-48c3-9c0d-84e95fd1cf75 766dfbb9-23ee-42c2-8d3b-6e3d9abd031b
```

Local results were 73 tests across 24 files, 21 replay checks and a clean type check. The last command requires the private trial files, performs a fresh remote check and creates a new draft. It never submits a form.

---

## Historical GOV.UK control

The initial deployment used GOV.UK to test the engine while searching for a qualifying gap. These results predate the switch to docs.google.com. The current host policy deliberately refuses GOV.UK URLs.

### Qualification evidence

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

### Remote service

VAT and Autumn Budget were requested from outside the VM. Both returned HTML. The budget retained 87 tables, ISBN 978-1-5286-5212-4 and the final footnote. Its service log contained trace 09e58fb9-a96b-48e5-a27b-116861333091. Invalid input returned 400 and an unrelated host returned 403.

Two sequential runs per page, ten documents per revision. The second set did not overlap the first. Reference facts came from the [GOV.UK Content API](https://content-api.publishing.service.gov.uk/). No facts were supplied to the public endpoint. These are control benchmarks.

| Revision | Matches | Median | p95 | Retries | Local benchmark ID |
|---|---:|---:|---:|---:|---|
| control1 | 20/20 | 488 ms | 1120 ms | 0 | 70718fff-2a7c-4fd0-9372-c38101ecafe7 |
| control2 | 20/20 | 447 ms | 1753 ms | 0 | 18f834f1-0e61-4707-82f9-801bb053d745 |

A hidden-content test exposed a defect in control1. The second release removes explicitly hidden fallback text before returning cleaned markup. Its runtime archive SHA-256 is `44fbbfae47b4028af406420f54b65aee4957d67a679b76750f5cca98e7a9fc8a`.

A forced service restart replaced the control2 task. GET /health returned control2. VAT responses before and after restart were byte-identical with distinct request traces 35f54ea6-4969-44b8-a6dd-720ca497c2bb and 37c8733b-e433-4809-9a2f-bc076f8e4efa.

### Traceability and release checks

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

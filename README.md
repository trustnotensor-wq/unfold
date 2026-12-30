# Unfold

Unfold turns a public Google Sheets editor link into a clean HTML table. It retrieves a fresh copy of the selected tab, verifies its identity and returns the visible cells in order. The production service runs on Bun and has no String credentials or stored answers.

[Open the recovered archive](https://unfold.34-61-73-229.sslip.io/fetch?url=https%3A%2F%2Fdocs.google.com%2Fspreadsheets%2Fd%2F183mRBRqs2jOyP0qZWXN8dUd02D4vL0Mov_kgYF8HORM%2Fedit%3Fgid%3D0) · [Original spreadsheet](https://docs.google.com/spreadsheets/d/183mRBRqs2jOyP0qZWXN8dUd02D4vL0Mov_kgYF8HORM/edit?gid=0) · [Try a different workbook](https://unfold.34-61-73-229.sslip.io/fetch?url=https%3A%2F%2Fdocs.google.com%2Fspreadsheets%2Fd%2F1Kv3MbgFSgtSDnEGkA2JacrSjunRu0umHeZCtcMeqO5E%2Fedit%3Fgid%3D0) · [Health](https://unfold.34-61-73-229.sslip.io/health)

## What failed

TinyFish helped locate the [DOAJ historical journal log](https://doaj.org/terms/#metadata). String returned HTTP 200 for the editor page. Its preview contained an initial portion of the document. With JavaScript, inline frames, a canvas wait and network-idle controls, the rendered HTML contained a canvas and a few interface rows. None of 13 sampled values appeared in visible text. A separate response-only request did find nine of the values inside an internal payload.

Unfold uses Google’s public HTML representation of the same tab. It recovered **17,898 rows and 465,348 data cells**. The original and ten other workbooks matched independent reference digests. The [verification report](specs/verification/results.md) includes the first failed benchmark and a fresh 20/20 run after correction. [String reviews partial responses individually](https://usestring.ai/careers/apply?tab=scraping). No application was submitted.

## Fetch a worksheet

```sh
rtk proxy curl -fsSG --compressed \
  --data-urlencode 'url=https://docs.google.com/spreadsheets/d/183mRBRqs2jOyP0qZWXN8dUd02D4vL0Mov_kgYF8HORM/edit?gid=0' \
  'https://unfold.34-61-73-229.sslip.io/fetch' -D headers.txt -o recovered.html
rtk read headers.txt
```

Supply exactly one `url`. Use a public `https://docs.google.com/spreadsheets/d/<id>/edit` link. Choose the tab using `?gid=…` or `#gid=…`. Omit both to select the first listed tab. Encode the complete link so the inner fragment reaches the server. Private documents, ranges, conflicting IDs, redirects and other Google products are refused. The result preserves text and supported table structure. Charts, styling and interactive features are excluded.

Successful responses return inert UTF-8 HTML with `X-Unfold-Request-Id`, `X-Unfold-Revision`, `X-Unfold-Method` and `X-Unfold-Rows`. Errors include a safe reason and trace. Each request gets one public index and one tab from the approved host. Both reads share a 30-second deadline and 12 MiB input cap. Output is capped at 10 MiB before optional gzip. The service allows four concurrent requests and spaces source requests at least one second apart. See the [recovery decision](specs/decisions/002-worksheet-recovery.md).

## Local verification

Install dependencies with `rtk bun install --frozen-lockfile`. The external watcher owns `rtk bun run dev` at `http://127.0.0.1:3000`. Use that origin instead of the public one for local tests. Production requires `UNFOLD_HOST` and `UNFOLD_REVISION`. The old GOV.UK deployment was a [direct retrieval control](specs/decisions/001-direct-retrieval.md).

```sh
rtk bun test
rtk bun run replay
rtk bun run typecheck
rtk proxy curl -fsS --compressed 'https://docs.google.com/spreadsheets/d/183mRBRqs2jOyP0qZWXN8dUd02D4vL0Mov_kgYF8HORM/htmlview/sheet?headers=true&gid=0' -o source.html
rtk bun tools/benchmark/verify-grid.ts source.html recovered.html
```

Use an empty temporary directory for downloaded files. The comparison checks the ordered, whitespace-normalized cell values, row labels, blank cells and merged spans. It fails on a mismatch. It does not establish that the publisher exposed every row in the underlying workbook.

## Private qualification and handoff

Record exact URLs, authorized public sources and independent facts in `tools/qualification/registry.ts`. Put `STRING_API_KEY` only in the ignored local `.env`. Running `qualify` against the live API may consume credits. Inspection and comparison use saved metadata.

```sh
rtk bun run candidates
rtk bun run qualify journals
rtk bun run inspect <qualification-run>
rtk bun run compare <qualification-run>
```

For Sheets the private runner compares preview, rendered HTML, network idle, inline frames, a canvas wait with network capture, [response-only retrieval](https://docs.usestring.ai/fetch/xhr-capture) and a repeat. A timeout, missing ID, access barrier, truncated capture or changed identity is inconclusive. Use only the failing String `x-request-id` for the application.

Freeze the runtime before selecting ten new workbook IDs. A private manifest holds the endpoint origin, revision, original target and grid digest. Each additional document needs its editor URL, exact public tab reference, attribution, digest and at least three ordered facts. The local `artifacts/sheets2.json` shows the format. A used cohort can be replayed for regression testing. Select new documents after any runtime correction.

```sh
rtk bun run benchmark artifacts/sheets2.json
rtk bun run report <benchmark-run>
rtk bun run promote <benchmark-run>
rtk bun run submit-draft <benchmark-run> <qualification-run> [earlier-benchmark-run]
```

Replace placeholders with local evidence IDs. The optional final argument includes the previous cohort and checks for overlap. Promotion only evaluates results. Draft generation rechecks the original live target and writes eight private files under `submission/`. Personal answers and submission remain manual.

[Product specification](specs/PRODUCT-SPEC.md) · [Dokploy runbook](deployment/README.md). Keep local credentials, captures, artifacts and applicant details out of the deployment bundle.

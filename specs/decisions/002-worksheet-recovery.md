# Recover a public Google Sheets tab as a table

30 December 2026 · SPEC-001, SPEC-004, SPEC-006 · Accepted for the retrieval challenge

## Evidence for the choice

[DOAJ's metadata terms](https://doaj.org/terms/#metadata) identify the historical change log as public bibliographic metadata. The [publisher's announcement](https://blog.doaj.org/2014/05/22/doaj-publishes-lists-of-journals-removed-and-added/) describes the journal title, ISSN and dates. This archive no longer updates. The records are events and do not establish a journal's status today.

TinyFish found the [current log](https://docs.google.com/spreadsheets/d/1Kv3MbgFSgtSDnEGkA2JacrSjunRu0umHeZCtcMeqO5E/edit?gid=0), read its 6,393-row public view and saw only a preview of the linked [historical workbook](https://docs.google.com/spreadsheets/d/183mRBRqs2jOyP0qZWXN8dUd02D4vL0Mov_kgYF8HORM/edit?gid=0). A direct anonymous request for [Google's HTML representation](https://docs.google.com/spreadsheets/d/183mRBRqs2jOyP0qZWXN8dUd02D4vL0Mov_kgYF8HORM/htmlview/sheet?headers=true&gid=0) returned 17,898 rows including the header and notes, spread over 90 table chunks. The VM measured 11,387,233 bytes in 0.50 seconds. The first and last records and representative middle rows provide independent reference facts.

String's preview stops early. The rendered page has a canvas and interface tables. Waiting for the canvas, network idle, an additional delay and inlining frames did not supply the journal table. The final rendered request `e1a4c1ee-1381-42fd-91c1-aa642f9e1d09` marked the row stream unavailable. A separate [response-only control](https://docs.usestring.ai/fetch/xhr-capture) (`20ec275d-6aa4-4057-a0c5-c46e670d5a7b`) returned internal data with nine sampled strings including journal names and ISSNs. It did not contain the three literal displayed dates or supply a readable page. This is a reproducible gap in retrieving the **page**. Access to the underlying data is possible. [String decides whether a partial response qualifies](https://usestring.ai/careers/apply?tab=scraping).

## Recovery contract

Serve only anonymous spreadsheet editor links on the configured Google Docs host. Match the workbook identity in Google's public HTML index. Resolve the requested numeric tab or the listed default, then validate its generated HTML view, tab identity, table boundaries and labels. Do not execute the index script, replay internal Google requests, transfer cookies or follow links from cells. Reject missing or conflicting identities, redirects, login responses, malformed tables and empty viewers.

The source template hides the grid until its own switch-to-sheet action. Extract only the verified grid for that action. Sanitize each table chunk independently using the same inert HTML renderer as direct pages. Preserve cells, captions, row headers, safe hyperlinks and formatted values. Never invent cells from the request or recorded trials.

The first release rejected a worksheet whose publisher omitted columns B, Q, S and U. Require each published header to match its source coordinate, in strictly increasing order, even when the coordinates skip a value. Apply the same rule to visible row labels. Preserve spans across chunks, ignore empty frozen-pane dividers and reject overlapping or unfinished spans. Verify values, order and spans independently of the production parser.

The two public reads share a 30-second deadline and a measured 12 MiB input cap. The ordinary 10 MiB limit remains unchanged. Limit the output to 10 MiB, keep four admission slots and pace publisher requests per process at least one second apart. Use one service replica. Retain Google's no-index directives. No persistent answers or application secrets in production.

The scope is public tabular text. Interactive formulas, drawings, charts, custom filters, private files, editor features, export restrictions and unrelated Google products are excluded. An apparently valid page with complete markup cannot prove the publisher itself has supplied every record. Verify row and cell equivalence independently and repeat the external checks in [results](../verification/results.md).

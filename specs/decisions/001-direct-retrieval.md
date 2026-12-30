# First deployment decision — use GOV.UK as a control

30 December 2026 · SPEC-006 deferred pending a qualifying gap

We verified seven individual public pages through String. The UK VAT and budget records, Federal Register notice and Indian Ministry of Finance release all contained the reference facts. The US Treasury rate table, 1898 Treasury scan and public debt preview needed JavaScript, which String already supports. None established a failure.

Use direct HTTPS and inert HTML reconstruction on the exact www.gov.uk host for remote verification. A pending viewer, a redirect to another document or an unsupported representation must fail explicitly. The service does not store answers, consult String or import private evaluation data.

Revisit only after capturing repeat failure evidence, authenticating independent reference facts, confirming publisher permissions and identifying a general recovery mechanism. Record why existing String controls failed and which authorized primary document maps to the requested record. Before release, require successful recovery of two development pages and a new frozen cohort from that domain. Exclude timing-only failures.

## ShipFast source

The reference implementation was inspected at local checkout ~/ship-fast, revision 6a37149a4f940a97c7773c3769412d487f5e8782. The [product spec](../PRODUCT-SPEC.md) lists corresponding retrieval, cleanup, replay and evaluation sources. These are narrow adaptations. The production process has no runtime link to ShipFast.

## Known limits

- Generic checks detect structural truncation and loading shells. They cannot guarantee that a syntactically complete source contains every expected record. The private benchmark checks additional independent facts.
- The network client accepts UTF-8/ASCII HTML delivered without content encoding. It rejects redirects that would change the final identity at the HTTP boundary. It does not run a browser, render PDFs or infer missing data.
- The evaluator treats non-success statuses, missing IDs, service refusals and access challenges as inconclusive. An unresolved, repeated partial response is a candidate for human review. Only String can determine eligibility.

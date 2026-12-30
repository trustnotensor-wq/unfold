# Unfold

A Bun and TypeScript service that fetches fresh HTML from one permitted publisher. Private evaluation tools compare String and the deployed service against independently verified document facts. They never submit a job application.

[Live VAT example](https://unfold.34-61-73-229.sslip.io/fetch?url=https%3A%2F%2Fwww.gov.uk%2Fvat-rates) · [Health](https://unfold.34-61-73-229.sslip.io/health) · [Product specification](specs/PRODUCT-SPEC.md) · [Evidence](specs/verification/results.md)

The current host is www.gov.uk for control testing. GOV.UK material is Crown copyright under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/) except where otherwise stated. A successful control cannot be submitted as a String failure.

## Runtime

Install with `rtk bun install --frozen-lockfile`. The external watcher owns `rtk bun run dev` on 127.0.0.1 port 3000. Never start a duplicate watcher. Production requires UNFOLD_HOST (one hostname) and UNFOLD_REVISION (deployment identifier). The public process does not need any API secrets.

```sh
rtk curl -fsSG --data-urlencode 'url=https://www.gov.uk/vat-rates' http://127.0.0.1:3000/fetch
rtk bun test
rtk bun run replay
rtk bun run typecheck
```

GET /fetch accepts exactly one URL. Success returns inert UTF-8 HTML and an X-Unfold-Request-Id trace. Errors expose a safe category and trace. The network client pins a validated public IP per hop with TLS for the approved hostname. The deadline is 30 seconds with at most 5 redirects, 4 concurrent requests and 10 MiB per source. See [supported cases and limits](specs/decisions/001-direct-retrieval.md).

## Private qualification

Use only authorized public sources. Record the permission, exact URL, independent reference, ordered facts and frame requirements in `tools/qualification/registry.ts`. Check the dates of dynamic records before testing. Put STRING_API_KEY only in the ignored local .env file. A key enables authenticated controls and may consume credits.

```sh
rtk bun run candidates
rtk bun run qualify vat
rtk bun run inspect <qualification-run>
rtk bun run compare <qualification-run>
```

Replace angle-bracket arguments with the printed local run IDs. Each trial appends a separate line to the private artifacts directory. The [String JSON response](https://docs.usestring.ai/fetch/response-formats) preserves HTML and destination status. The private runner stops as soon as the expected facts appear. Otherwise it tries JavaScript, network idle, inline frames if appropriate, and a repeat. Inspect the actual result before pursuing a candidate. If a targeted wait solves the issue, exclude it. Do not use an Unfold trace ID or a local run ID in the [application](https://usestring.ai/careers/apply?tab=scraping).

## Benchmark and manual handoff

Freeze the deployment and select ten previously unseen URLs. A private manifest holds endpoint (HTTPS origin without trailing slash), revision, target and pages. Each page has url and a facts array of at least three distinct visible strings in reading order. Select identity, significant value and closing content from independent evidence. The local control manifests at artifacts/control.json and artifacts/control2.json illustrate the format.

```sh
rtk bun run benchmark artifacts/control2.json
rtk bun run report <benchmark-run>
rtk bun run promote <benchmark-run>
rtk bun run submit-draft <benchmark-run> <qualification-run>
```

Promotion only evaluates holdout coverage. It has no deployment side effects. Draft generation additionally requires the matching failed String run and a fresh successful original page. It writes eight private files under submission/ for human review. Check the live form, attribution, current applicability of all facts and applicant answers before any manual submission.

## Operations

[Dokploy runbook](deployment/README.md). Keep .env, private artifacts, personal answers and local credentials outside all deployment bundles.

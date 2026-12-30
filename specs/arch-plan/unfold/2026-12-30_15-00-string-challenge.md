# Architecture Plan — Unfold for String’s open scraping challenge

Status: draft for review · 30 December 2026 · Pairing · string-challenge

## Goal

Demonstrate one reproducible failure of String on a substantial public site and serve the correct, clean page for both the submitted URL and an unseen URL chosen by String on that site.

## Context

String’s Web Access API takes a URL and retrieves a page. Its infrastructure can render JavaScript automatically. Search discovers URLs, Browser provides interactive sessions and Composer creates ongoing feeds. Only Web Access Fetch is needed for the baseline. The challenge evaluates retrieval. Speed, schema accuracy or prettier Markdown alone belong in product feedback.

**Decision.** Keep a private evidence workflow and one small public TypeScript service. The former calls String. The latter fetches the publisher independently. This keeps String credentials and benchmark answers out of the deployed service. One remote deployment, no dashboard, persistent application database, generation model or general-purpose crawl queue.

### References

- Goal and parent deliverable — user’s challenge brief and `~/.plans/2026-12-30_14-52-string-page-recovery.md`. No Liza task IDs supplied.
- [Challenge and application](https://usestring.ai/careers/apply?tab=scraping) — instructions, embedded apply-data and Open Challenge validation. [String documentation](https://docs.usestring.ai/) and [authentication](https://docs.usestring.ai/get-started/authentication) — actual request path and keyless limits.
- ShipFast reference checkout — `~/ship-fast`, with clone sources also inspected under `~/Documents/GitHub/ship-fast`. Paths below identify what to adapt and why. Keep ShipFast unchanged.
- Local observation — sending the challenge URL to `POST https://request.usestring.ai/v1/fetch` with Markdown output and no key returned HTTP 200, the challenge instructions and header `x-request-id: 1331fe32-a926-49bf-ab4c-c41a6760ea5e`. Successful control only. **Do not submit this ID.**

### Constraints and qualification

The submission must show a real failure, fresh remote execution and generalization without selectors tailored to the submitted page. String permits AI assistance and expects the applicant to explain the implementation. Use only public content permitted for automated access. Exclude restricted destinations, login walls, account errors, quotas and transient outages. Stop at access controls.

For a partial 200, compare actual source content with String’s raw page before judging a Markdown omission. Retry with JavaScript and appropriate API waits. String’s playground lacks wait controls. Keyless Fetch accepts only url, format and executeJS. Use a Web Access Bearer key privately for waitUntil, a selector wait or waitForNetworkIdle. If waiting solves it, discard the case. Document whether JavaScript alone still failed and why. A persistent partial response remains subject to String’s judgment.

### Assumptions and open questions

- **ASM-001 · Medium.** A clickable GET returning clean HTML is convenient for reviewers. The public form specifies URLs and leaves method and encoding open. This replaces the earlier POST proposal and avoids two invocation paths.
- **ASM-002 · Low.** Public financial disclosure archives are a promising first investigation because dates, issuer names, tables and final sections make fidelity measurable. No target has qualified.
- **OQ-001.** Which exact URL fails after controls, and what permitted first-party representation contains the full page? This determines the recovery mechanism. Do not build an embedded-document resolver on speculation.
- **OQ-002.** Can the selected remote host reach the permitted publisher content within its runtime limits? Confirm before locking the deployment. A local-only result is inadmissible.

## Application contract

Observed client-side requirements on the scraping tab. Recheck before applying. No application is sent by this system.

| Required field | Source | Limit |
|---|---|---|
| Email | Applicant | 254 characters |
| Discovery source | How the applicant heard about String | 1,000 |
| Motivation | Why join String | 4,000 |
| Most impressive achievement | Applicant’s own contribution and observed outcome | 4,000 |
| String request ID | Exact x-request-id header from the qualifying failed String run | 8–80 |
| Site you bypassed | Full original page URL sent to String, including relevant query | 2,048 |
| Deployed endpoint URL | Clickable remote service link containing the encoded original URL | 2,048 |

Optional fields include full name (120), résumé (PDF, DOC or DOCX up to 5 MB), résumé/profile link (2,048), approach (4,000), other interests (500) and additional comments (4,000). Referral selection makes team member name and secret word mandatory (120 each). No repository or video field is required. Use the approach answer to explain the failure, wait controls, recovery, how to replace the URL, holdout results and limitations. Keep applicant information outside source control.

## Components

### Qualification and review evidence — tools/evidence/

Owns String comparisons, independent references, private records and reviewer instructions. Reads authorized target URLs, String responses and deployed results. Produces a candidate, rejection or inconclusive decision. Keeps each request ID paired with its own URL, settings, time, status and response evidence. Preserves history across retries. Never supplies stored content to production.

### Remote retrieval — src/retrieval/

Owns the public route, admission, network policy, deployment and request deadline. Fetches a fresh document for one approved domain. Only add the smallest extra retrieval path supported by the confirmed failure. For example, if an outer viewer hides publicly embedded HTML, establish that the frame represents the requested record before reading it. A separate public summary cannot stand in for the original document. An unsupported format fails explicitly.

### Page fidelity — src/fidelity/

Owns document interpretation, safe HTML output and completeness checks. Consumes captured source without network access. Preserves reading order, headings, body, tables and resolved safe links. Removes executable content and navigation controls that obscure the document. Compares output with captured source facts and the observed page family. Rejects placeholders, unrelated redirects, empty viewers and truncated results. Never fills gaps with generated copy.

## ShipFast reuse decisions

Paths starting with engine/ below refer to `packages/ship-fast-engine/src/`.

| Source | Reuse | Adaptation and boundary |
|---|---|---|
| engine/clone/security.ts | Public URL checks | Apply before every outbound connection, with stricter approved-host and network policy |
| engine/clone/crawler.ts | Redirect validation, canonical comparison, text signatures | Keep original fetch URL intact. Preserve query semantics. Compare signatures offline to detect repeated shells. Similar layout alone cannot merge records |
| engine/clone/types.ts and capture.ts | Capture contract, cancellation and bounded readiness | Retain requested URL, final URL and HTML. Replace ambiguous nulls with failure categories. Omit visual assets, style maps and screenshot work |
| engine/browserless-failover.ts | Deadline and cancellation design | Only relevant if rendering is demonstrated necessary and permitted. No inherited browser hosts, credentials, notification hooks or automatic provider switching |
| engine/lib/sanitize-clone-html.ts | Removal policy and negative cases | Resolve legitimate embedded content before cleanup. Use parsed allowlisted output because the original assumes a sandboxed clone preview |
| scripts/lib/seo-crawl-lib.mjs | Pure checks over fetched facts | Replace SEO-specific checks with identity, completeness and source preservation |
| scripts/art-director-loop/capture-evidence.ts and replay-captures.ts | Versioned evidence and replay | Replay sanitized fixtures offline. Keep live endpoint independent of fixtures |
| scripts/art-director-loop/promotion-gate.ts and specs/generation-consistency-holdout-2026-10-25.md | Frozen unfamiliar inputs, repeat trials and complete coverage | Replace visual judgments with independent document checks. Retain every failure |

Port the smallest independently tested pieces with source attribution. Avoid a runtime dependency on a local checkout. Keep ShipFast generation, visual reconstruction and clone publishing outside the service because they can change the evidence.

## Interfaces and data flow

**Qualification → review record.** Each trial carries URL, request ID if present, timestamp, settings without secrets, status, content evidence, expected missing facts and verdict. A successful control or missing ID can never populate the submission ID.

**Reviewer → remote retrieval.** Proposed `GET /fetch?url=<percent-encoded-original-URL>`. Publish a fully populated example. Replace only the URL value for the next page. Verify the complete link fits the form. Success returns inert UTF-8 HTML. Failures return a machine-readable reason and a service trace ID distinct from String’s ID.

**Retrieval → fidelity → retrieval.** Pass original and final URLs, source provenance, content type and document. Return accepted HTML, a specific missing-source finding or a terminal rejection. Only the retrieval component may follow an approved embedded reference. Revalidate any second capture under the same budget. No retry with identical inputs after a deterministic rejection.

**Evidence → deployed service.** Use the same public GET as reviewers. Compare results against separately captured reference facts. The service never sees expected values. Record deployment revision, time, latency and findings.

    Private    Target → String → compare with reference → reject, investigate or qualify
    Public     Reviewer URL → admission → fresh capture → fidelity → HTML or failure
    Evaluation Frozen URLs → public endpoint → independent checks → application evidence

Example failure case — two reports have identical headings but different dates and table values. Returning the first report twice must fail the second trial even if both bodies are long. Missing last sections must fail even when the title is correct.

## Cross-cutting concerns

| Concern | Decision and rationale |
|---|---|
| Errors | Distinguish invalid input, denied destination, rate limit, incomplete source, upstream error and timeout. Never return a successful error shell |
| Security | Limit hosts, schemes and ports. Reject credentials and private destinations. Enforce resolved-address policy at connection time, on redirects and embedded requests. Isolate output origin, prohibit active content and disable automatic external resource loads |
| Configuration | Bound duration, response bytes, redirects and concurrency. Set limits from remote trials. Never forward caller cookies, credentials or arbitrary headers |
| Observability | Record trace, strategy, stage duration, bytes, retry reason, verdict and revision. Keep sensitive queries, credentials and raw documents out of logs |
| Testing | Use controlled fixtures for module checks, permitted live sources for qualification and an external caller for deployment proof. Fail closed on missing evidence |

## Decomposition

The following output entries define independent code-planning scopes. Each owns its directory and tests. Retrieval owns root runtime configuration and deployment. Fidelity owns the capture/verdict contract. Evidence owns private artifacts and consumes only the public HTTP contract. No shared mutable store. Planning can proceed independently using the interfaces above. Selecting the production recovery path requires a confirmed failure. Final live evaluation requires all three scopes.

```json
{
  "output": [
    {
      "id": "E",
      "scope": "Qualification and reviewer evidence",
      "owns": "tools/evidence/",
      "boundary": "Baseline trials, private evidence, blind comparison and form handoff. No service internals or automatic submission.",
      "done_when": "A wait-resolved control is excluded. A genuine failing ID maps to its exact target. A frozen deployment is tested on ten unseen pages twice with every outcome retained. Missing trials and wrong records block endorsement. All seven required fields have identified sources.",
      "depends_on": []
    },
    {
      "id": "R",
      "scope": "Remote retrieval",
      "owns": "src/retrieval/ and runtime deployment configuration",
      "boundary": "HTTP service, source acquisition, network enforcement and deployment. No benchmark access.",
      "done_when": "An external caller retrieves fresh source for the submitted URL and a different same-site URL through the same deployed route. Disallowed redirects, over-budget documents and timeouts fail explicitly.",
      "depends_on": []
    },
    {
      "id": "F",
      "scope": "Page fidelity",
      "owns": "src/fidelity/",
      "boundary": "Capture and verdict contracts, safe page output and source comparison. No outbound requests.",
      "done_when": "Fixtures preserve distinct values, final sections, links and table order. Empty viewers, unrelated content, active markup and truncated pages cannot pass unchanged.",
      "depends_on": []
    }
  ]
}
```

### Spec coverage

| Requirement | Owner |
|---|---|
| Substantial domain, failed ID, exact URL, JS and wait controls | E |
| Deployed endpoint, bounded retrieval and failure-specific recovery | R |
| Clean page with authentic content | F |
| Unseen same-site URL without page-specific selectors | R, F, E |
| Live proof, field limits and explanation | E |

**Internal release target.** Freeze the revision before choosing ten unseen records across available layouts. Run each twice and require 20 verified results. Compare issuer or equivalent identity, dates, representative table values and the end of each document. Keep negative controls separate. Repeat with new holdouts if tuned. This exceeds String’s published second-page check. Only a real qualifying ID and independently verified deployment justify submission.

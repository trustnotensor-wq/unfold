# SPEC-000 — Unfold product and acceptance specification

**Architecture baseline:** [Committed architecture — b3d579a](./arch-plan/unfold/2026-12-30_15-00-string-challenge.md)

**Objective:** Build a source-faithful web extraction service that demonstrates a reproducible failure of String's Web Access API, retrieves the correct public page remotely, and generalizes to unseen URLs on the same domain.

**Delivery:** Tested deployment on an existing Dokploy VPS, reproducible benchmark results, and a submission-ready evidence package. Application submission remains manual.

---

## 1. Development methodology

Use ShipFast's specification, deterministic testing, evaluation and promotion principles throughout development.

Every implementation follows this lifecycle.

```mermaid
flowchart LR
    A[Behavioral specification] --> B[Acceptance tests]
    B --> C[Observe failing test]
    C --> D[Implement module]
    D --> E[Execute and verify]
    E --> F{Criteria satisfied?}
    F -->|No| D
    F -->|Yes| G[Integration tests]
    G --> H[Record evidence]
    H --> I[Next specification]
```

### Specification hierarchy

Create these documents before implementing their corresponding modules.

| ID | Specification | Responsibility |
|---|---|---|
| SPEC-000 | Product specification | Requirements, invariants, acceptance criteria |
| SPEC-001 | String qualification | Baseline API testing and failure classification |
| SPEC-002 | Target selection | Candidate evaluation and eligibility |
| SPEC-003 | Retrieval security | URL admission and outbound request policy |
| SPEC-004 | Source acquisition | Fresh page retrieval and capture contracts |
| SPEC-005 | Content fidelity | Document preservation and completeness |
| SPEC-006 | Target recovery | Evidence-driven recovery mechanism |
| SPEC-007 | Public endpoint | HTTP interface and error behavior |
| SPEC-008 | Evaluation engine | Replay, holdouts and regression testing |
| SPEC-009 | Deployment | Dokploy infrastructure and operational controls |
| SPEC-010 | Submission evidence | Challenge verification and application package |

Each specification must contain:

- Objective and explicit exclusions.
- Numbered functional requirements.
- Inputs, outputs and invariants.
- Failure scenarios.
- Given/When/Then acceptance tests.
- Relevant ShipFast implementation references.
- Verification commands and expected observations.
- Status and recorded evidence.

Requirements must trace directly to executable tests. A requirement remains unverified until its actual behavior has been observed.

---

## 2. System architecture

```mermaid
flowchart TB
    subgraph Private["Private qualification environment"]
        A[Candidate Registry]
        B[String API Client]
        C[Reference Evidence]
        D[Failure Classifier]
        E[Qualified Target]
        A --> B
        B --> D
        C --> D
        D --> E
    end

    subgraph Public["Dokploy · Unfold"]
        F[GET /fetch]
        G[Network Policy]
        H[Source Acquisition]
        I[Document Analysis]
        J[Recovery Strategy]
        K[HTML Cleanup]
        L[Fidelity Validation]
        M[Clean HTML]
        N[Explicit Failure]

        F --> G
        G --> H
        H --> I
        I --> K
        I --> J
        J --> K
        K --> L
        L --> M
        L --> N
    end

    subgraph Evaluation["Independent evaluation"]
        O[Frozen Holdout Set]
        P[Remote Benchmark]
        Q[Promotion Gate]
        R[Submission Package]

        O --> P
        P --> Q
        Q --> R
    end

    E --> F
    P --> F
    M --> P
    N --> P
```

### Technology decisions

| Layer | Decision |
|---|---|
| Runtime | Bun |
| Language | Strict TypeScript |
| HTTP service | Bun native HTTP handler |
| API client | Axios |
| HTML parsing | LinkeDOM, following ShipFast's existing dependency |
| Testing | `bun:test` |
| Evidence storage | Private JSON and JSONL artifacts |
| Deployment | Isolated Dokploy application |
| Production packaging | Bun container image |
| Development | Native Bun, externally managed server |
| Database | None |
| Frontend | None |
| LLM dependency | None |
| Package management | Bun and `bun.lock` |

### Repository structure

```text
stringai/
├── specs/
│   ├── arch-plan/
│   ├── PRODUCT-SPEC.md
│   ├── requirements/
│   ├── decisions/
│   └── verification/
├── src/
│   ├── contracts/
│   ├── retrieval/
│   ├── fidelity/
│   ├── recovery/
│   ├── http/
│   └── observability/
├── tools/
│   ├── evidence/
│   ├── qualification/
│   └── benchmark/
├── tests/
│   ├── fixtures/
│   ├── integration/
│   └── acceptance/
├── artifacts/                 # Git-ignored private evidence
├── deployment/
├── INVARIANTS.md
├── README.md
├── package.json
├── bun.lock
└── tsconfig.json
```

Production must never import qualification tools, benchmark answers, recorded target responses or String credentials.

---

## 3. ShipFast reuse strategy

Use `~/ship-fast` as the primary reference checkout. Record its source revision before adapting modules. Preserve the original repository unchanged.

### Direct adaptation

| ShipFast resource | Unfold destination | Adaptation |
|---|---|---|
| `clone/security.ts` | Retrieval security | Public URL validation and network restrictions |
| `clone/crawler.ts` | URL processing | Redirect validation, canonical comparison and signatures |
| `clone/types.ts` | Contracts | Narrow capture types to extraction requirements |
| `clone/capture.ts` | Source acquisition | Cancellation, deadlines and document capture |
| `browserless-failover.ts` | Recovery policy | Bounded execution and typed failures |
| `sanitize-clone-html.ts` | Content cleanup | Removal rules and negative test cases |
| `seo-crawl-lib.mjs` | Fidelity checks | Pure validation over observed document facts |

### Engineering patterns

| ShipFast resource | Principle adopted |
|---|---|
| `deterministic-generation.md` | Reproducible offline fixtures |
| `generation-consistency-holdout-2026-10-25.md` | Unfamiliar inputs and repeated trials |
| `art-director-feedback-loop.md` | Correct one measured defect at a time |
| `capture-evidence.ts` | Versioned evidence collection |
| `replay-captures.ts` | Deterministic regression replay |
| `promotion-gate.ts` | Reject incomplete evaluation coverage |
| `site-navigation.test.ts` | Preserve links, queries and fragments |
| `capture-navigation.test.ts` | Distinguish document failures from subresource failures |

### Exclusions

Do not inherit ShipFast's:

- Website generation prompts or LLM providers.
- Visual reconstruction and CSS replication.
- Screenshot-generation pipeline.
- Production credentials, browser infrastructure or Slack integrations.
- Convex, billing, accounts or dashboard architecture.

Each adapted module receives attribution, independent tests and an explicit explanation of changes.

---

## 4. Implementation phases

### Phase 0 — Product contract and invariants

**Specs:** SPEC-000

Create the authoritative product specification and requirement-to-test traceability matrix.

Establish these non-negotiable invariants.

| ID | Invariant |
|---|---|
| INV-001 | Every returned content element originates from the retrieved source. |
| INV-002 | Production never serves recorded benchmark answers. |
| INV-003 | No submitted-page-specific selectors or URL branches. |
| INV-004 | Public requests cannot reach private or unauthorized destinations. |
| INV-005 | Every retrieval has bounded resource consumption. |
| INV-006 | An incomplete document cannot be silently accepted. |
| INV-007 | String request IDs remain associated with their original requests. |
| INV-008 | Evaluation failures remain visible in reports. |
| INV-009 | Production operates independently of String. |
| INV-010 | Retrieval respects access restrictions and publisher permissions. |

**Exit criterion:** Every architectural requirement maps to a specification, owner and falsifiable acceptance test.

### Phase 1 — String qualification engine

**Specs:** SPEC-001, SPEC-002

**Priority:** Highest. Establish the actual problem before investing in recovery infrastructure.

Build a private command-line tool with these operations.

| Command | Responsibility |
|---|---|
| `bun run qualify` | Evaluate an approved candidate URL |
| `bun run inspect` | Display a recorded trial |
| `bun run compare` | Compare String output with independent reference evidence |
| `bun run candidates` | Display candidate eligibility and rejection reasons |

#### Qualification sequence

1. Register an approved public URL and independently establish expected content.
2. Request the URL through String's `/v1/fetch`.
3. Record response headers, request ID, settings and content evidence.
4. Compare raw HTML before interpreting Markdown omissions.
5. Repeat with JavaScript rendering when appropriate.
6. Apply authenticated waiting controls for incomplete responses.
7. Test String's native iframe support when embedded documents are involved.
8. Repeat the observed failure independently.
9. Classify the result and retain every trial.

String already supports [waiting controls](https://docs.usestring.ai/fetch/waiting-for-page-load) and [iframe extraction](https://docs.usestring.ai/fetch/iframes). These capabilities must be evaluated before treating either behavior as an unresolved retrieval gap.

#### Failure classification

| Classification | Eligible |
|---|---|
| Reproducible missing primary document after applicable controls | Candidate |
| Reproducible retrieval failure on permitted public content | Candidate |
| Slow JavaScript rendering resolved by waiting | ❌ |
| Missing iframe content resolved by native options | ❌ |
| Markdown formatting loss | ❌ |
| Authentication or account restriction | ❌ |
| Rate-limit or quota failure | ❌ |
| Temporary outage | ❌ |
| Missing request ID | ❌ |
| Insufficient evidence | Inconclusive |

#### Evidence contract

Each trial records:

- Original and final URL.
- String request ID.
- Timestamp and request configuration.
- HTTP status and response content type.
- Observed source facts.
- Missing or incorrect document facts.
- Duration and response size.
- Classification and decision rationale.
- Reference artifact identity.

Credentials and authentication headers must never enter evidence reports.

#### Target selection

Start with substantial financial disclosure archives permitting automated access, followed by government procurement, regulatory publications and research archives.

Prefer targets offering:

- Distinct, identifiable documents.
- Multiple page layouts.
- Stable public URLs.
- Independently measurable content.
- At least ten additional records for blind evaluation.

**Exit criterion:** One reproducible candidate with a genuine failing String request ID, verified reference content, documented controls and a plausible permitted retrieval path.

If no candidate qualifies, continue qualification. Do not claim challenge eligibility or implement speculative recovery mechanisms.

### Phase 2 — Secure source acquisition

**Specs:** SPEC-003, SPEC-004

Adapt ShipFast's security, crawler and capture contracts.

Implement:

- Explicit approved-host configuration.
- HTTPS URL admission.
- Redirect validation before following each destination.
- Connection-time destination restrictions.
- Cancellation and shared request deadlines.
- Response size and concurrency limits.
- Fresh document acquisition.
- Capture provenance and typed failure results.

#### Initial operational defaults

These are project defaults, subject to measured remote performance.

| Setting | Default |
|---|---:|
| Total request deadline | 30 seconds |
| Maximum redirects | 5 |
| Maximum decoded document size | 10 MiB |
| Maximum concurrent retrievals | 4 |
| Maximum additional recovery attempts | 1 |
| Production response caching | Disabled |

The [public worksheet decision](decisions/002-worksheet-recovery.md) specifies one measured exception. The index and HTML tab share a 12 MiB source budget with no redirects. The index is limited to 1 MiB and reconstructed HTML to 10 MiB before optional gzip. Direct retrieval still uses the defaults.

The capture contract carries requested URL, final URL, source identity, content type, captured HTML, duration and acquisition method.

**Exit criterion:** Controlled tests demonstrate correct retrieval, cancellation, redirect enforcement and rejection of unsupported destinations without unauthorized outbound requests.

### Phase 3 — Content fidelity engine

**Spec:** SPEC-005

Build deterministic document analysis independently of the network layer.

#### Preservation requirements

| Content | Expected behavior |
|---|---|
| Headings | Preserve text and hierarchy |
| Paragraphs | Preserve source text and reading order |
| Tables | Preserve rows, columns, headers and values |
| Links | Preserve labels and safe resolved destinations |
| Lists | Preserve order and nesting |
| Source dates and identifiers | Preserve exactly |
| Scripts and executable markup | Remove |
| Empty viewer shells | Reject |
| Unrelated documents | Reject |

Separate document interpretation from output sanitization. Extract permitted source content before removing viewer containers.

#### Validation strategy

Use independent hard checks for:

- Document identity.
- Presence of primary content.
- Structural completeness.
- Preservation of significant source facts.
- Absence of known error or placeholder content.
- Safe output markup.

A numerical quality score may assist diagnostics. It cannot override a failed mandatory check.

**Exit criterion:** Fixture tests distinguish documents sharing the same layout but containing different values, detect truncation, preserve content and produce stable output across repeated cleanup.

### Phase 4 — Target-specific recovery

**Spec:** SPEC-006

This specification becomes concrete only after Phase 1 establishes the failure mechanism.

Produce an evidence-backed decision record containing:

- What String retrieved.
- What the source actually contains.
- Which existing String controls were tested.
- Why the discrepancy persists.
- Which permitted first-party representation supplies the missing content.
- Why the same mechanism applies across the domain.

Implement the smallest recovery mechanism supported by that evidence.

| Observed condition | Architectural response |
|---|---|
| Complete source HTML available | Direct acquisition and cleanup |
| Public embedded HTML contains the primary document | Resolve and verify the associated document |
| Alternative permitted first-party representation contains the same complete document | Validate identity and preserve source content |
| Rendering required | Evaluate an authorized remote rendering runtime separately |
| Access restriction or unavailable permitted source | Reject candidate |

Do not silently substitute another document, generate missing content or introduce URL-specific exceptions.

**Exit criterion:** The original qualifying page and a separate development page produce the correct document through the same implementation and configuration.

### Phase 5 — Public HTTP endpoint

**Spec:** SPEC-007

Expose one reviewer-facing retrieval interface.

```http
GET /fetch?url=<percent-encoded-target-url>
```

#### Successful response

```http
HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8
Cache-Control: no-store
X-Unfold-Request-Id: <trace-id>
```

Return clean, inert HTML containing the recovered source document.

#### Failure contract

| HTTP status | Meaning |
|---|---|
| 400 | Invalid URL |
| 403 | Destination outside approved policy |
| 415 | Unsupported document format |
| 422 | Incomplete or incorrect document |
| 429 | Retrieval capacity exceeded |
| 502 | Upstream retrieval failure |
| 504 | Request deadline exceeded |

Failure responses contain a machine-readable error category, safe explanation and Unfold trace ID.

Provide a separate operational `GET /health` endpoint for deployment monitoring.

Unfold trace IDs must remain distinguishable from String's `x-request-id`.

**Exit criterion:** Realistic URL inputs exercise the complete handler, including successful retrieval and every defined failure category. Verify the externally managed local endpoint without starting another development server.

### Phase 6 — Independent benchmark and regression system

**Spec:** SPEC-008

Adapt ShipFast's deterministic replay and promotion-gate methodology.

#### Evaluation cohorts

| Cohort | Purpose |
|---|---|
| Development pages | Build and debug the recovery mechanism |
| Frozen fixtures | Repeatable module and regression tests |
| Negative controls | Detect false-positive acceptance |
| Blind holdout pages | Establish domain-wide generalization |

Freeze the implementation revision before selecting the final holdout set.

Select ten previously unused URLs representing available layouts, dates and document identities. Run each twice remotely.

#### Benchmark commands

| Command | Purpose |
|---|---|
| `bun run replay` | Execute deterministic fixture checks |
| `bun run benchmark` | Evaluate the deployed service |
| `bun run report` | Generate coverage and performance evidence |
| `bun run promote` | Evaluate release eligibility |

#### Promotion gate

| Metric | Required result |
|---|---:|
| Distinct blind URLs | 10 |
| Trials per URL | 2 |
| Validated trials | 20/20 |
| Incorrect document identity | 0 |
| Fabricated content | 0 |
| Accepted incomplete documents | 0 |
| Missing trials | 0 |
| Duplicate trial substitutions | 0 |
| Page-specific production selectors | 0 |

Record median and p95 latency, response size, retries and failure categories. Retain slow requests and failed attempts.

If development changes follow a holdout failure, record that cohort as exposed and select a fresh blind cohort.

**Exit criterion:** Promotion rejects missing trials, duplicate coverage and incorrect content, even when HTTP status and aggregate success counts appear acceptable.

### Phase 7 — Dokploy deployment

**Spec:** SPEC-009

Deploy the Bun service as an isolated application on the existing Dokploy infrastructure.

Default deployment preference is the existing VPS with available Dokploy access, sufficient resources and verified reachability to the approved target.

#### Production configuration

- Dedicated Unfold application.
- Dedicated HTTPS hostname.
- Bun production container.
- Restricted outbound connectivity.
- No String API key in the deployment.
- No private evidence or test fixtures in the production image.
- Health checks and request-level resource limits.
- Structured logs containing trace ID, timing, strategy, size and verdict.
- Revision-based rollback to the previous verified deployment.

Keep Docker exclusively for deployment.

#### Verification

1. Verify remote health and deployed revision.
2. Retrieve the original qualifying URL externally.
3. Retrieve another page through the same endpoint.
4. Confirm execution occurs remotely.
5. Test rejected destinations and malformed input.
6. Execute the blind benchmark.
7. Verify behavior after an application restart.
8. Confirm the reviewer URL fits the application field limit.

**Exit criterion:** Externally reachable HTTPS endpoint passes live retrieval and the complete promotion gate.

### Phase 8 — Submission-ready evidence

**Spec:** SPEC-010

Generate a private submission package.

```text
submission/
├── application.md
├── qualifying-request.json
├── approach.md
├── reproduction.md
├── before-after.md
├── benchmark-results.json
├── benchmark-summary.md
└── limitations.md
```

Map the seven mandatory [String application fields](https://usestring.ai/careers/apply?tab=scraping).

| Required field | Source |
|---|---|
| Email | Applicant details |
| Discovery source | Applicant-provided answer |
| Motivation | Reviewed personal statement |
| Most impressive achievement | Verified ShipFast contribution |
| String request ID | Qualifying failed trial |
| Site you bypassed | Exact URL associated with that trial |
| Deployed endpoint URL | Verified remote retrieval link |

The optional approach answer should explain the observed failure, existing String capabilities tested, recovery mechanism, ShipFast reuse, generalization evidence and limitations within 4,000 characters.

Recheck the live form before final packaging.

**Exit criterion:** All technical submission fields contain verified values, reproduction instructions work externally, and personal answers are clearly separated for applicant review.

No automated application submission.

---

## 5. Work decomposition and execution order

Organize implementation around the three independent architectural scopes.

| Workstream | Specifications | Ownership |
|---|---|---|
| **E — Evidence** | 001, 002, 008, 010 | Qualification, benchmarking and submission |
| **R — Retrieval** | 003, 004, 006, 007, 009 | Acquisition, endpoint and deployment |
| **F — Fidelity** | 005 | Document interpretation and verification |

```mermaid
flowchart TD
    A[SPEC-000 Product contract] --> B[E: String qualification]
    A --> C[R: Retrieval security]
    A --> D[F: Content fidelity]

    B --> E[Confirmed failure]
    C --> F[Source acquisition]
    D --> G[Fixture validation]

    E --> H[Target recovery]
    F --> H
    G --> H

    H --> I[Public endpoint]
    G --> J[Independent evaluation engine]

    I --> K[Dokploy deployment]
    J --> L[Remote benchmark]
    K --> L

    L --> M{20/20 verified?}
    M -->|Yes| N[Submission package]
    M -->|No| O[Targeted correction]
    O --> H
```

Independent workstreams can proceed concurrently after the shared contracts are established. Within each workstream, implement and verify one module before moving to the next.

### Estimated effort

| Milestone | Estimated engineering time |
|---|---:|
| Specifications and shared contracts | 0.5 day |
| Qualification engine | 1 day |
| Target discovery | Variable |
| Retrieval and fidelity modules | 1–2 days |
| Target recovery | 1–3 days |
| Endpoint and evaluation | 1 day |
| Deployment and evidence | 1 day |

**Estimated implementation effort:** 5.5–8.5 engineering days, excluding target discovery and external access delays.

---

## 6. Test strategy

| Test ID | Scenario | Required result |
|---|---|---|
| T-001 | String successfully retrieves a candidate | Candidate excluded |
| T-002 | Waiting restores missing content | Candidate excluded |
| T-003 | String's native iframe option restores content | Candidate excluded |
| T-004 | Qualifying failure lacks a request ID | Submission blocked |
| T-005 | Redirect leaves approved destinations | Request rejected |
| T-006 | Upstream exceeds deadline | Explicit timeout |
| T-007 | HTTP 200 contains an empty viewer | Rejected |
| T-008 | Similar documents contain different values | Correct identities preserved |
| T-009 | Final document section missing | Validation fails |
| T-010 | Source includes executable markup | Output remains inert |
| T-011 | Cleanup runs twice | Equivalent output |
| T-012 | Unseen URL from same domain | Correct document returned |
| T-013 | Twenty results contain a duplicated trial | Promotion rejected |
| T-014 | Production lacks String credentials | Retrieval continues independently |
| T-015 | Deployment restarts | Fresh retrieval succeeds |
| T-016 | Application request ID and URL disagree | Packaging blocked |
| T-017 | All ten unseen URLs succeed twice | Promotion eligible |

Use controlled dependencies for module tests. Use real authorized sources for qualification and production acceptance.

The final verification report must distinguish fixture results, live String observations and remote deployment results.

---


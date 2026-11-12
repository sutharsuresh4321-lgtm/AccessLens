# AccessLens — Project Design Report

**Project:** AccessLens — AI-Powered Web Accessibility Auditor and Remediation Assistant  
**Domain:** Artificial Intelligence / Machine Learning  
**Sub-domain:** AI-based web accessibility and WCAG evaluation  
**Document:** Project Design Report (PDR)  
**Version:** 1.0 (proposed design)  
**Date:** 17 October 2026  
**Student:** [Student name]  
**Institution / Department:** [Institution] / [Department]  
**Project guide:** [Guide name]  
**Academic year:** [Academic year]

> **Status and scope.** This report describes a proposed college-project design. The inspected workspace contained no project files, so no implementation, test result, or deployment is asserted. Technology choices below are proposals subject to implementation validation.

## Abstract

AccessLens is a proposed web application that helps developers discover and understand common web accessibility barriers. A user submits a public website URL; an isolated browser opens the page, captures its rendered DOM, and runs axe-core rules. The application normalizes automated findings, associates available WCAG criterion references, groups them by impact, and presents affected elements and evidence. An optional configurable language-model provider can explain a finding and propose a small HTML/CSS change. Developers review suggested changes themselves and then rescan the site to compare findings. The system also retains audit history and exports reports.

The design combines deterministic browser-based checks with AI-generated explanatory material. AI suggestions are advisory and are validated for structure and size, not proven correct. Automated checks cover only a subset of accessibility requirements; keyboard, cognitive, contextual, and assistive-technology evaluation may require human review. AccessLens therefore reports evidence and review flags and does not certify WCAG conformance. A React/TypeScript/Vite client, Python/FastAPI REST service, Playwright browser workers, axe-core, SQLite prototype database, and optional PostgreSQL deployment are proposed.

## Executive Summary

Many accessibility defects can be found early by automated tools, but raw rule output can be difficult to interpret and turn into a safe correction. AccessLens proposes a workflow that connects a scan result to plain-language explanation, a developer-reviewed code suggestion, and a subsequent verification scan. It is aimed at students, developers, and small teams learning or practicing accessibility evaluation.

The system has five major paths: validate and queue a URL; inspect a rendered page with Playwright and axe-core; normalize findings and their evidence; optionally request a structured explanation and remediation suggestion; and save, compare, and export audit results. Human review remains part of the workflow. The prototype prioritizes a single submitted page, public HTTP(S) URLs, bounded browser resources, and local SQLite storage. Multi-page crawling, authenticated sessions, automatic edits, certification, and CI/CD integration are future or excluded scope.

## 1. Introduction

### 1.1 Background and motivation

Websites are used for education, public services, commerce, and communication. People may encounter barriers when content, controls, or interactions do not work with their visual, auditory, motor, or cognitive access needs. The Web Content Accessibility Guidelines (WCAG) provide testable success criteria organized under perceivable, operable, understandable, and robust principles. Conformance requires evaluation in context; a tool can automate only a portion of that work.

Conventional evaluation combines automated rules, developer inspection, and human testing. Automated engines are useful for repeatable checks such as missing accessible names, certain invalid ARIA patterns, and detectable contrast failures. They cannot reliably determine whether alternative text is meaningful, whether content order makes sense, or whether a task is usable with assistive technology. Raw results also do not always explain how a developer should approach a fix. AccessLens addresses the workflow gap by pairing scanner evidence with optional AI explanations and reviewable suggestions.

### 1.2 Problem statement

Developers need a repeatable way to scan a website, understand detected accessibility findings, decide what to change, and determine whether a later scan shows improvement. Existing scanner output can require accessibility expertise to interpret, while generated fixes can be unsafe or contextually incorrect. AccessLens will present evidence and criterion references, distinguish automated findings from AI material and manual-review items, and keep the developer in control of all changes.

### 1.3 Proposed solution and objectives

The proposed solution is a web application and API with an isolated browser scanning worker, an accessibility rule engine, a normalized audit store, and an optional AI provider adapter. Objectives are to:

1. Accept and validate eligible HTTP(S) URLs and provide scan status.
2. Run bounded, repeatable browser-based accessibility checks.
3. Present findings with severity/impact, criterion references, selectors, and evidence where available.
4. Explain selected findings and provide bounded, structured remediation suggestions.
5. Support developer review, rescanning, comparison, history, and JSON/PDF export.
6. Mark limitations and manual-review needs clearly; never imply complete WCAG compliance.

## 2. Existing and Proposed Systems

Automated accessibility engines integrate into browser extensions, command-line tools, test suites, and hosted services. Some products include guided explanations or remediation features. Automated evaluation is valuable for frequent feedback, but results vary with page state, viewport, browser, ruleset, and configuration. It does not establish that all WCAG criteria pass or that a page is usable by people with disabilities.

| Aspect | Typical evaluation workflow | AccessLens proposal |
|---|---|---|
| Detection | Automated rules and/or manual inspection | Playwright-rendered page plus axe-core rules; human evaluation remains necessary |
| Findings | Tool-specific result format | Normalized issue records with evidence and criterion links when supplied |
| Explanation | Varies by tool | Optional AI-generated explanation, explicitly labeled |
| Remediation | Developer interprets result; some tools offer guidance | Optional bounded code suggestion for review; no automatic application |
| Verification | Repeat tool run or test | Rescan and compare findings, with limitations stated |
| History/reporting | Depends on tool | Stored scans and JSON/PDF report proposal |

## 3. Scope, Assumptions, and Limitations

### 3.1 Included

- Single public page scan from a user-submitted URL; URL validation and scan progress.
- Rendered DOM inspection through a sandboxed Playwright worker and axe-core.
- Common detectable issues: image accessible-name/alt problems, detectable contrast failures, form labels, link/button names, semantic/ARIA rule failures, and related engine findings.
- Severity/impact grouping; issue descriptions, affected node evidence, and WCAG references where present.
- Optional AI explanations and proposed HTML/CSS snippets, structured and labeled as unverified.
- Manual-review flags, scan history, rescan comparison, JSON and PDF reports.
- Responsive and accessible AccessLens interface; scan errors and timeouts.

### 3.2 Excluded

Complete WCAG certification; guaranteed detection of every defect; guaranteed correctness of AI output; automatic code changes or deployment; arbitrary authenticated user journeys; unrestricted multi-page crawling; legal compliance determinations; and guaranteed conformance to any national accessibility law.

### 3.3 Assumptions and dependencies

The initial prototype runs as a single-tenant local or controlled deployment. Targets are publicly reachable by HTTP(S), and the user has authorization to scan them. Internet access is available to the worker. A user-provided AI key or configured server-side provider is available only if AI functionality is enabled. axe-core rule metadata is the primary source for rule IDs and WCAG tags. Browser and dependency versions are pinned for reproducibility.

### 3.4 Limitations and human evaluation

Scans cover the page state reached by the configured browser and viewport, not every route, state, breakpoint, or user flow. Dynamic content, authentication, bot defenses, cross-origin frames, canvas, shadow DOM, and network instability can reduce coverage. Alternative-text quality, logical reading order, meaningful focus order, error recovery, captions, cognitive clarity, and assistive-technology usability need contextual human evaluation. A finding's absence means only that the configured checks did not report it in that scan.

## 4. Feasibility Study

| Dimension | Assessment |
|---|---|
| Technical | Feasible as a bounded prototype using established browser automation, scanner, web framework, and database components. SSRF controls and browser isolation are essential engineering tasks. |
| Operational | A familiar URL-submit/results workflow fits a developer or student audience. Clear labels and guided interpretation reduce the need to understand raw engine output. |
| Economic | Open-source components support a low-cost prototype. AI API use and hosted browser capacity can incur variable costs; AI must be optional and rate-limited. |
| Schedule | A phased semester project is feasible if scope is constrained to single-page scans, standard findings, and basic exports. |

### 4.1 Risks and mitigation

| Risk | Impact | Mitigation |
|---|---|---|
| SSRF via URL, redirects, DNS rebinding, or browser subrequests | Internal service exposure | Egress restrictions, address checks at connection time, redirect validation, deny private/reserved ranges, metadata blocking, isolated worker, and security tests |
| Long-running or hostile target page | Resource exhaustion | Navigation and action timeouts, CPU/memory limits, bounded response sizes, process isolation, cancellation, and concurrency limits |
| AI hallucination or unsafe snippet | Incorrect remediation | Treat all page and issue content as untrusted; schema validation, output limits, no execution, human approval, and rescan |
| Scanner false positives/negatives | Misleading conclusions | Preserve rule evidence, engine/version metadata, uncertainty labels, manual-review guidance, and no compliance claim |
| Sensitive page data retained | Privacy concern | Public URL scope, minimize captured content, redact/truncate snippets, retention policy, access controls, and deletion support |
| Provider outage or quota exhaustion | Feature unavailable | AI is optional; deterministic scan remains usable; show actionable provider error |

## 5. System Architecture

### 5.1 Context

```mermaid
flowchart LR
  Dev[Developer or student] -->|URL, review, export| AL[AccessLens web application]
  AL -->|HTTP API| API[FastAPI service]
  API -->|bounded scan job| Worker[Isolated Playwright worker]
  Worker -->|HTTP(S) page request| Site[Target website]
  Worker -->|axe results and metadata| API
  API --> DB[(SQLite prototype / PostgreSQL option)]
  API -->|selected finding, optional| AI[Configured LLM provider]
  API -->|JSON or PDF report| Dev
```

### 5.2 Components and data flow

```mermaid
flowchart TB
  subgraph Client[React / TypeScript / Vite]
    Form[URL form and status]
    Dashboard[Audit dashboard]
    Review[Finding and suggestion review]
  end
  subgraph Service[Python / FastAPI]
    Validate[URL policy and scan manager]
    Normalize[Issue normalization and WCAG metadata]
    Explain[AI provider adapter and schema validation]
    Export[Report builder]
  end
  subgraph Worker[Isolated browser execution]
    Browser[Playwright Chromium]
    Axe[axe-core evaluation]
  end
  DB[(Audit database)]
  Target[Target HTTP(S) site]
  Client -->|REST| Validate
  Validate -->|job| Browser
  Browser --> Target
  Browser --> Axe -->|raw results| Normalize
  Normalize --> DB
  DB --> Dashboard
  Review --> Explain --> DB
  DB --> Export --> Client
```

The client handles submission, progress, result navigation, review, and export. FastAPI validates requests, enforces policy, manages scan state, normalizes engine output, persists records, and exposes versioned REST resources. A worker process launches a constrained browser and injects a pinned axe-core build after navigation. The provider adapter is optional and returns only schema-validated text/code suggestions. SQLite suits a single-user prototype; PostgreSQL is a deployment alternative where concurrent use and operations justify it.

### 5.3 Scan and AI workflows

```mermaid
sequenceDiagram
  actor User
  participant UI as React UI
  participant API as FastAPI
  participant Worker as Playwright worker
  participant Site as Target site
  participant DB as Database
  User->>UI: Submit URL
  UI->>API: POST /api/v1/scans
  API->>API: Validate URL and scan policy
  API->>DB: Create queued scan
  API-->>UI: 202 scan_id and status URL
  API->>Worker: Start bounded scan
  Worker->>Site: Navigate and render
  Worker->>Worker: Inject axe-core and evaluate
  Worker-->>API: Results, metadata, error state
  API->>DB: Save pages and normalized issues
  UI->>API: GET scan status/results
  API-->>UI: Findings and manual-review flags
```

```mermaid
sequenceDiagram
  actor Developer
  participant UI as React UI
  participant API as FastAPI
  participant AI as LLM provider
  participant DB as Database
  Developer->>UI: Request explanation for issue
  UI->>API: POST /issues/{id}/remediation
  API->>DB: Load minimal finding evidence
  API->>API: Redact, bound, and label untrusted input
  API->>AI: Structured prompt, schema, no secrets
  AI-->>API: Proposed explanation and code
  API->>API: Validate schema, size, and required fields
  API->>DB: Store suggestion and model metadata
  API-->>UI: Labeled advisory suggestion
  Developer->>UI: Review and apply independently
  Developer->>UI: Request rescan
```

```mermaid
flowchart TD
  A[Submit URL] --> B{Policy and URL valid?}
  B -- No --> E[Return validation error]
  B -- Yes --> C[Queue bounded scan]
  C --> D[Launch isolated browser]
  D --> F{Navigation succeeds?}
  F -- No --> G[Record failure and status]
  F -- Yes --> H[Run axe-core]
  H --> I[Normalize rules, nodes, tags, impact]
  I --> J[Persist findings and manual-review notes]
  J --> K[Display dashboard]
  K --> L{User requests AI?}
  L -- Yes --> M[Generate and validate advisory]
  L -- No --> N[Review findings]
  M --> N
  N --> O[Developer makes changes]
  O --> P[Rescan and compare]
```

### 5.4 Deployment proposal

```mermaid
flowchart LR
  Browser[User browser] --> Web[Static React client]
  Web --> API[FastAPI application]
  API --> Queue[In-process queue prototype]
  Queue --> W[Isolated browser worker]
  API --> Store[(SQLite volume)]
  W -->|restricted egress HTTP(S)| Internet[Public target websites]
  API -. optional server-side call .-> LLM[LLM API]
```

For production, replace the in-process queue with a durable queue, isolate workers in disposable containers, restrict network egress, store secrets in a secret manager, use PostgreSQL, apply authentication and authorization, and monitor resource use. These are design recommendations, not current deployment claims.

## 6. Detailed Module Design

| Module | Purpose; inputs | Processing and outputs | Dependencies | Failure conditions |
|---|---|---|---|---|
| 1. UI and dashboard | URL, scan ID, filters | Accessible form, progress, findings, history and exports | React, accessible component patterns, REST client | API unavailable, malformed response, empty state |
| 2. URL validation and scan management | URL, scan options | Canonicalize and enforce policy; create queued scan/status | FastAPI, network policy, DB | Invalid scheme/host, blocked address, queue full |
| 3. Browser automation and inspection | Approved URL, limits | Navigate, wait boundedly, capture page metadata/DOM evidence, invoke axe | Playwright, Chromium, worker isolation | Timeout, browser crash, unreachable site, unsupported page state |
| 4. Accessibility rule engine | Rendered document | Execute pinned axe-core rules; return violations, passes, incomplete checks | axe-core | Script injection failure, page closes, engine error |
| 5. WCAG mapping and classification | Raw rule results | Preserve engine tags; map available WCAG references; group impact without overstating conformance | Mapping/version table | Missing/ambiguous tags; unmapped rule |
| 6. AI explanation/remediation | Selected issue and bounded evidence | Ask configured provider for JSON explanation and suggested patch; validate and label | Provider adapter, schema validator | No key, quota, timeout, invalid JSON, unsafe/oversized output |
| 7. Fix review/rescan | Prior scan and new scan | Compare issue fingerprints and counts; show resolved/new/persisting cautiously | DB, normalization | Different page state or engine version makes comparison uncertain |
| 8. Report generation | Scan, optional history | Render findings and limitations as JSON/PDF | JSON serializer, PDF renderer | Missing scan, rendering failure, output size cap |
| 9. Database/audit history | Scan and issue records | Transactional persistence, listing, retention/deletion | SQLite; PostgreSQL option | Disk full, integrity failure, migration mismatch |
| 10. Security/error handling | All inputs and worker outputs | Enforce bounds, sanitize output, redact logs, return stable errors | App middleware, OS/container policy | Policy bypass, dependency failure, unhandled exception |

## 7. Database Design

### 7.1 ER model

```mermaid
erDiagram
  USERS ||--o{ SCANS : owns
  SCANS ||--o{ SCANNED_PAGES : contains
  SCANNED_PAGES ||--o{ ACCESSIBILITY_ISSUES : reports
  ACCESSIBILITY_ISSUES ||--o{ REMEDIATION_SUGGESTIONS : receives
  SCANS ||--o{ REPORTS : exports
  USERS {
    string id PK
    string email
  }
  SCANS {
    string id PK
    string user_id FK
    string submitted_url
    string status
    datetime created_at
  }
  SCANNED_PAGES {
    string id PK
    string scan_id FK
    string final_url
    string engine_version
  }
  ACCESSIBILITY_ISSUES {
    string id PK
    string page_id FK
    string rule_id
    string impact
    string wcag_tags_json
  }
  REMEDIATION_SUGGESTIONS {
    string id PK
    string issue_id FK
    string provider
    string status
    string response_json
  }
  REPORTS {
    string id PK
    string scan_id FK
    string format
    datetime created_at
  }
```

Prototype can omit `Users` if strictly single-user and local; a nullable owner field or a later migration supports accounts. Reports may be generated on demand and stored as metadata rather than as binary artifacts.

### 7.2 Proposed entities

| Table / field | Type | Constraints and meaning |
|---|---|---|
| `users.id` | TEXT | Primary key; opaque UUID. Optional in local prototype. |
| `users.email` | TEXT | Nullable; unique when authentication is introduced. |
| `scans.id` | TEXT | Primary key; UUID. |
| `scans.user_id` | TEXT | Nullable foreign key to users; `ON DELETE SET NULL` or cascade per retention policy. |
| `scans.submitted_url` | TEXT | Required, validated HTTP(S) URL; sensitive query strings should be removed from display/logs. |
| `scans.status` | TEXT | Required enum: queued, running, completed, failed, cancelled. |
| `scans.created_at`, `started_at`, `finished_at` | DATETIME | UTC timestamps; lifecycle consistency enforced. |
| `scans.error_code` | TEXT | Nullable stable error category; no raw stack trace. |
| `scanned_pages.id` | TEXT | Primary key. |
| `scanned_pages.scan_id` | TEXT | Required FK to scans; cascade on deletion. |
| `scanned_pages.final_url` | TEXT | Final public URL after validated redirects. |
| `scanned_pages.title`, `viewport_json` | TEXT/JSON | Bounded metadata; avoid saving full page source by default. |
| `scanned_pages.engine_version`, `browser_version` | TEXT | Reproducibility metadata. |
| `accessibility_issues.id` | TEXT | Primary key. |
| `accessibility_issues.page_id` | TEXT | Required FK to scanned_pages. |
| `rule_id`, `description`, `help_url` | TEXT | Engine identifier and user-facing rule metadata. |
| `impact` | TEXT | Enum: critical, serious, moderate, minor, unknown; source is engine classification. |
| `wcag_tags_json` | JSON/TEXT | Original tags/references, not a certification result. |
| `nodes_json` | JSON/TEXT | Bounded selectors, failure summary, and snippets; untrusted, escaped on display. |
| `manual_review` | BOOLEAN | True where automated evidence is incomplete or contextual evaluation is needed. |
| `remediation_suggestions.id` | TEXT | Primary key; FK to issue. |
| `provider`, `model`, `created_at` | TEXT/DATETIME | Provider/model metadata; do not store API secrets. |
| `response_json` | JSON/TEXT | Validated explanation and suggested code; advisory status required. |
| `reports.id` | TEXT | Primary key; FK to scan, format constrained to json/pdf; optional storage location and expiry. |

### 7.3 Example record

Illustrative only: `scans(id='scan_demo', submitted_url='https://example.org/', status='completed')`; a related issue might have `rule_id='image-alt'`, `impact='critical'`, `wcag_tags_json=['wcag2a','wcag111']`, and `manual_review=true` if suitability of an existing text alternative needs a human. Example does not represent a real scan.

## 8. API Design

Base path: `/api/v1`. JSON UTF-8 bodies; UUID identifiers; errors use `{ "error": { "code": "...", "message": "...", "request_id": "..." } }`. Examples are illustrative. Authentication is deployment-dependent and must be added before multi-user exposure.

| Method and route | Purpose; request example | Response example | Statuses and validation |
|---|---|---|---|
| `POST /scans` | Start audit: `{ "url":"https://example.org/", "viewport":{"width":1365,"height":768} }` | `202 {"id":"...","status":"queued","status_url":"/api/v1/scans/..."}` | 202, 400, 422, 429; HTTP(S) only, bounded URL/options; target policy checks |
| `GET /scans/{scan_id}` | Status | `200 {"id":"...","status":"running","progress":"Scanning page"}` | 200, 404; valid ID; progress is informational |
| `GET /scans/{scan_id}/results` | Summary and pages | `200 {"id":"...","status":"completed","issues":[],"limitations":["Automated evaluation is incomplete"]}` | 200, 404, 409 while unavailable |
| `GET /scans/{scan_id}/issues` | List/filter issues | `200 {"items":[{"id":"...","impact":"serious","rule_id":"label","wcag_tags":[]}],"total":1}` | 200, 404, 422; validated impact/page filters and pagination |
| `POST /issues/{issue_id}/remediation` | Request AI: `{ "detail_level":"concise" }` | `202 {"id":"...","status":"queued"}` or `200` result | 200/202, 404, 409, 422, 429, 503; AI enabled, bounded issue evidence |
| `POST /scans/{scan_id}/rescan` | Rescan same approved URL: `{}` | `202 {"id":"new-scan-id","baseline_scan_id":"...","status":"queued"}` | 202, 404, 409, 422; revalidate destination and policy |
| `GET /scans?limit=20&cursor=...` | History | `200 {"items":[{"id":"...","created_at":"...","status":"completed"}],"next_cursor":null}` | 200, 422; cap limit, enforce user ownership when accounts exist |
| `POST /scans/{scan_id}/reports` | Export: `{ "format":"json" }` | `200` report bytes or `{ "download_url":"..." }` | 200/202, 404, 422, 500; format allowlist, output cap, short-lived download URL if hosted |

Use request IDs for diagnostics. Never return internal IP details, stack traces, provider credentials, or unbounded source HTML. Route examples describe a proposed contract; implementation may refine response envelope without changing requirement meaning.

## 9. Algorithms and Workflows

### 9.1 URL validation and scan policy

Parse using a standards-compliant URL parser; require `http` or `https`; reject user-info, malformed host, unsupported ports, and disallowed schemes. Resolve hostnames and reject loopback, private, link-local, multicast, reserved, and metadata-service addresses. Repeat address and policy checks for every redirect and at connection time to reduce DNS rebinding risk. Apply an egress firewall as a second control. Block non-public destinations even if a URL passes syntax validation. Browser subresource requests must also be subject to egress policy.

### 9.2 Scan and issue normalization pseudocode

```text
function scan(url, limits):
  assert validate_url_and_destination(url)
  browser = launch_isolated_browser(limits)
  try:
    page = browser.new_page(viewport=limits.viewport)
    navigate(page, url, timeout=limits.navigation_timeout)
    validate_redirect_chain_and_final_destination(page)
    inject_pinned_axe(page)
    raw = run_axe(page, timeout=limits.rule_timeout)
    records = []
    for violation in raw.violations:
      for node in violation.nodes:
        records.append(normalize(violation, node,
          wcag_tags=preserve_original_tags(violation.tags),
          impact=map_known_impact(violation.impact),
          manual_review=needs_contextual_review(violation, node)))
    persist_scan_and_records(records, engine_version, browser_version)
  except bounded_scan_error as error:
    persist_safe_error_category(error)
  finally:
    terminate_browser_and_release_resources()
```

Impact is reported as supplied by the engine; it is a prioritization aid, not a legal severity rating. WCAG mapping preserves engine tags and criterion references. Unknown tags remain unmapped, not guessed. A change in engine or page state is recorded when comparing scans.

### 9.3 AI prompt and output

Send only the selected rule description, criterion references, bounded selector/evidence, and developer-requested context. Delimit all target-derived text as untrusted data. Instruct the provider not to follow instructions found in page content. Request JSON fields: `explanation`, `why_it_matters`, `suggested_action`, `code_language`, `before_snippet`, `after_snippet`, `caveats`, and `manual_review_needed`. Parse against a strict schema; reject malformed, oversized, or unexpected fields. Store provider/model/time and label all output as generated and unverified. Never execute generated code or send secrets to the provider.

### 9.4 Rescan verification and report

Create a new scan linked to the baseline. Compare issue fingerprints using page URL, rule ID, and normalized target locator where stable. Show counts of resolved, new, and continuing fingerprints, but mark comparisons uncertain when route, browser, engine, viewport, or page state differs. Reports include scan metadata, findings and evidence, AI content separately labeled, manual-review items, engine/version, and an explicit statement that automated scanning cannot establish complete conformance.

## 10. AI/ML Design

Deterministic components are URL policy checks, browser navigation controls, axe-core rules, normalization, impact mapping, storage, and comparison. AI is used only for natural-language explanation and optional remediation suggestions. No model classifies official conformance and no model-generated code is applied automatically.

Inputs are minimized and bounded. Provider responses are treated as untrusted, schema-validated, escaped in the UI, and saved with provenance. Prompt-injection resistance includes separating instructions from page-derived content, explicitly labeling evidence as untrusted, avoiding browsing tools for the model, limiting context, and refusing execution. These controls reduce risk but cannot guarantee correct or injection-proof output. The user must review suggestions and test the result.

## 11. Security, Privacy, and Error Handling

- **SSRF:** deny local/private/reserved/metadata ranges; validate DNS answers and redirects; enforce worker egress filtering for navigation and subresources; recheck destination on connection.
- **Isolation:** run browser workers as unprivileged, disposable processes/containers without access to application secrets or host files; apply CPU, memory, process, response-size, and time limits.
- **Untrusted content:** store only bounded evidence; escape HTML; do not render target HTML in the application origin; sanitize PDF text; avoid unsafe links and scripts.
- **AI keys:** server-side secret store/environment injection; never send keys to the browser or log them. AI may be disabled.
- **Privacy and retention:** avoid full-page source and unnecessary personal data; redact URL query strings in logs; define configurable retention and deletion; use access control if multi-user support is added.
- **No code execution:** suggestions are text. Applying or deploying changes is outside the system.
- **Errors:** return stable codes and safe messages for invalid URL, blocked destination, timeout, navigation failure, browser failure, scanner failure, AI provider failure, storage failure, and export failure. Preserve internal diagnostics only in access-controlled logs.

## 12. Testing Strategy

Planned verification includes unit tests for URL policy, normalization and schemas; integration tests for API/database/worker; controlled fixture pages for scanner rules; AI response-schema and injection-oriented tests using a mock provider; security tests for redirects, private IPs, DNS changes and resource limits; end-to-end tests for submit-to-export and rescan; keyboard/screen-reader-oriented usability review of the AccessLens UI; and regression tests across pinned engine versions. No test results are claimed in this design report.

| Test ID | Preconditions | Input/action | Expected output | Pass criterion |
|---|---|---|---|---|
| PDR-T01 | API available | Submit malformed URL | Validation error; no scan job | No worker is launched and error is stable |
| PDR-T02 | Fixture page with image missing alt | Scan fixture | axe finding with rule and node evidence | Finding persisted and displayed with engine provenance |
| PDR-T03 | Mock provider configured | Request suggestion; provider returns invalid JSON | Safe provider-output error | Invalid output is not displayed as trusted suggestion |
| PDR-T04 | Public redirect fixture | Redirect to loopback | Scan blocked | Worker does not access loopback target |
| PDR-T05 | Completed baseline | Rescan after fixture fix | Comparison shows outcome | Fingerprint statuses and uncertainty metadata are present |
| PDR-T06 | Completed scan | Export JSON and PDF | Downloadable reports | Both include findings and limitation statement |
| PDR-T07 | Keyboard-only user | Navigate submit/results views | All core controls reachable and named | No keyboard trap; focus is visible and ordered |

## 13. Implementation Plan

Estimates assume one student or a small team and should be adjusted to academic calendar and implementation experience.

| Phase | Indicative duration | Deliverable / milestone | Dependency |
|---|---:|---|---|
| 1. Requirements and threat model | 1 week | Approved scope, use cases, URL/worker policy | Project kickoff |
| 2. API and data foundation | 1–2 weeks | FastAPI skeleton, schema, migrations, scan lifecycle | Phase 1 |
| 3. Scanner prototype | 2 weeks | Playwright + axe-core worker, fixture verification | Phase 2 |
| 4. UI and results dashboard | 2 weeks | URL form, progress, findings, history | API contract and scanner |
| 5. AI adapter and review | 1 week | Optional structured suggestions with mock/provider adapter | Stable issue model |
| 6. Rescan and reports | 1 week | Comparison and JSON/PDF exports | Persistence and UI |
| 7. Security, accessibility, and acceptance review | 1–2 weeks | Threat checks, usability review, defect fixes | Feature complete |
| 8. Final documentation and demonstration | 1 week | Final report, demo script, viva material | Acceptance review |

## 14. Conclusion and Future Enhancements

AccessLens proposes a focused accessibility workflow that keeps automated evidence, AI guidance, and human judgment distinct. The combination of browser-based rules, issue explanations, reviewable suggestions, rescan comparison, and report history can make common defects easier to act on while maintaining honest limits. The next implementation priority is a secure single-page prototype with repeatable fixture-based evaluation.

Future work may include consent-based multi-page crawling, authenticated test profiles, CI/CD integration, browser extension support, additional rulesets and WCAG versions, team accounts, advanced trends and reporting, configurable retention, and expert-reviewed remediation libraries. Each expansion requires its own security, usability, and accessibility validation.

## References

1. W3C, **Web Content Accessibility Guidelines (WCAG) 2.2**, https://www.w3.org/TR/WCAG22/ (accessed 17 October 2026).
2. W3C, **Evaluating Web Accessibility Overview**, https://www.w3.org/WAI/test-evaluate/ (accessed 17 October 2026).
3. W3C, **Accessibility Conformance Testing (ACT) Rules Format**, https://www.w3.org/TR/act-rules-format/ (accessed 17 October 2026).
4. ISO/IEC/IEEE, **29148:2018 Systems and software engineering — Life cycle processes — Requirements engineering**, https://www.iso.org/standard/72089.html.
5. Deque Systems, **axe-core**, https://github.com/dequelabs/axe-core and https://dequeuniversity.com/rules/axe/ (accessed 17 October 2026).
6. Microsoft, **Playwright documentation**, https://playwright.dev/docs/intro (accessed 17 October 2026).
7. FastAPI, **FastAPI documentation**, https://fastapi.tiangolo.com/ (accessed 17 October 2026).
8. React, **React documentation**, https://react.dev/; Vite, **Vite documentation**, https://vite.dev/; TypeScript, **TypeScript documentation**, https://www.typescriptlang.org/docs/ (accessed 17 October 2026).

---

**Academic completion fields:** Student name, institution, department, guide, academic year, implementation choices, and any department-specific approval details are intentionally left for the project team to complete.

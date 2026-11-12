# AccessLens — Software Requirements Specification

**Project:** AccessLens — AI-Powered Web Accessibility Auditor and Remediation Assistant  
**Document:** Software Requirements Specification (SRS)  
**Version:** 1.0 (proposed requirements baseline)  
**Date:** 17 October 2026  
**Status:** Proposed; implementation has not been inspected because the workspace is empty.

> This specification uses a conventional IEEE-style structure aligned with ISO/IEC/IEEE 29148 where practical. All technology and targets are proposed. No implementation or verification result is implied.

## 1. Introduction

### 1.1 Purpose

This SRS defines functional, interface, data, quality, security, and acceptance requirements for the proposed AccessLens prototype. It provides a testable baseline for design, implementation, academic review, and acceptance testing.

### 1.2 Conventions

“Shall” states a mandatory requirement. Each requirement has a unique ID. Priorities are **Must**, **Should**, or **Could**. A target explicitly called a *proposed prototype target* is an initial acceptance value to be validated during implementation. The term *finding* means a result reported by the configured automated engine; it is not a legal determination or proof of nonconformance. AI content is advisory.

### 1.3 Intended audience

Student developers, project guide, reviewers, testers, maintainers, and developers integrating or operating the prototype.

### 1.4 Product scope

AccessLens accepts an eligible URL, scans the rendered page using Playwright and axe-core, presents normalized findings and available WCAG references, optionally asks a configurable LLM provider to explain a selected finding and suggest code, stores history, supports a rescan comparison, and exports JSON/PDF. Developers decide whether and how to apply changes. Automated scanning does not establish complete WCAG conformance.

### 1.5 Definitions and abbreviations

| Term | Definition |
|---|---|
| axe-core | Open-source JavaScript accessibility rule engine proposed for browser evaluation. |
| DOM | Document Object Model of a rendered web page. |
| Finding / violation | Issue reported by an automated rule engine in a scan. |
| Impact | Engine-provided prioritization category; not a legal severity. |
| LLM | Large language model used optionally to generate explanations and suggestions. |
| Manual review | Human evaluation needed because automated evidence is incomplete or contextual. |
| PDR | Project Design Report. |
| SSRF | Server-side request forgery, where a server is induced to access unintended destinations. |
| WCAG | W3C Web Content Accessibility Guidelines. |

### 1.6 References

- W3C, WCAG 2.2: https://www.w3.org/TR/WCAG22/
- W3C, Evaluating Web Accessibility: https://www.w3.org/WAI/test-evaluate/
- ISO/IEC/IEEE 29148:2018: https://www.iso.org/standard/72089.html
- axe-core: https://github.com/dequelabs/axe-core
- Playwright: https://playwright.dev/docs/intro
- FastAPI: https://fastapi.tiangolo.com/
- React: https://react.dev/; TypeScript: https://www.typescriptlang.org/docs/; Vite: https://vite.dev/

### 1.7 Document overview

Section 2 defines context and constraints; Sections 3–7 specify behavior, interfaces, quality, data, and business rules; Sections 8–10 define use cases, acceptance tests, and traceability; Sections 11–12 state exclusions and appendices.

## 2. Overall Description

### 2.1 Product perspective

AccessLens is a proposed client/server application. The client is React, TypeScript, and Vite. The REST backend is Python/FastAPI. A constrained Playwright worker opens the target page and runs axe-core. SQLite is the initial prototype database; PostgreSQL is an optional production alternative. An LLM provider is configurable and optional. These are design choices, not existing components.

```mermaid
flowchart LR
  User[Developer / student] --> UI[React client]
  UI --> API[FastAPI REST API]
  API --> Worker[Isolated Playwright + axe-core worker]
  Worker --> Target[Public HTTP(S) website]
  API --> DB[(SQLite; PostgreSQL option)]
  API -. optional .-> LLM[Configured LLM provider]
```

### 2.2 Product functions

The product validates and submits URLs; queues and reports scan status; runs browser-based checks; presents WCAG-related findings, evidence, impact and manual-review flags; optionally generates an explanation and code suggestion; stores history; supports rescan comparison; and exports reports.

### 2.3 User classes

| User | Characteristics and needs |
|---|---|
| Developer/student | Submits URLs, reviews evidence and suggestions, changes code outside AccessLens, rescans, exports results. |
| Project administrator/operator | Configures provider, limits, retention, deployment and access control. Not required for a local single-user prototype. |
| Accessibility reviewer | Interprets findings and manual-review flags; may supplement automated output with human evaluation. |

### 2.4 Operating environment

Modern desktop/mobile browser for the responsive client; server environment capable of running Python/FastAPI and an isolated Chromium/Playwright worker; network access limited to approved public HTTP(S) destinations; SQLite file storage for prototype. Exact supported browser and operating-system versions shall be fixed and documented at implementation time.

### 2.5 Constraints

- One submitted page per scan in the initial scope.
- Only HTTP(S) schemes; public destinations only.
- Automated rules detect only a subset of accessibility issues.
- AI provider availability, price, quotas, and output quality vary.
- No generated code is executed or automatically applied.
- The prototype has no assumed multi-user authentication unless explicitly implemented.

### 2.6 Assumptions and dependencies

The user is authorized to scan the submitted website. The target is reachable and compatible with a supported browser. Playwright, Chromium, and axe-core versions will be pinned. AI capability requires a server-side provider configuration and may be disabled. User-specific retention and ownership controls are required before public multi-user deployment.

## 3. Functional Requirements

Each requirement includes its acceptance criteria in measurable form. “Inputs” identifies data or events; “Outputs” identifies observable behavior. Unless stated otherwise, applicable failures shall be surfaced as safe, actionable errors.

### 3.1 URL and scan lifecycle

| ID | Requirement statement | Rationale; inputs → outputs | Preconditions / postconditions | Acceptance criteria | Priority |
|---|---|---|---|---|---|
| FR-001 | The system shall provide a field for a user to submit one website URL and optional supported viewport settings. | Begin an audit; URL/options → submission request. | Client available; after submit, request is sent once or validation feedback appears. | Keyboard and pointer users can enter a URL, submit, and see validation or accepted status. | Must |
| FR-002 | The system shall accept only syntactically valid `http` or `https` URLs and shall reject unsupported schemes, malformed hosts, user-info, and invalid options. | Prevent malformed requests; input → accepted canonical URL or field error. | FR-001; no worker job on rejection. | Tests for `javascript:`, `file:`, malformed host, and valid HTTP(S) show expected outcomes; rejected requests create no scan. | Must |
| FR-003 | The system shall check that the resolved destination and every redirect target comply with public-network scan policy before access. | SSRF protection; URL/redirects → allow or block. | Request passes syntax validation; blocked scan has no successful navigation. | Loopback, private, link-local, reserved, and metadata destinations are denied, including redirects; policy is also enforced at worker egress. | Must |
| FR-004 | The system shall create a scan record and return a unique scan identifier and status resource when a valid request is accepted. | Track asynchronous work; URL → scan ID and queued state. | Destination policy passes; one scan record exists after acceptance. | `POST /api/v1/scans` returns an identifier and status URL; duplicate transport retry behavior is documented or idempotent. | Must |
| FR-005 | The system shall expose queued, running, completed, failed, and cancelled scan states, with a safe error category for failures. | Inform the user; scan ID → state/progress. | Scan record exists; status transitions are persisted. | API/UI display a valid state; raw stack trace and secrets are never exposed. | Must |
| FR-006 | The system shall apply configurable navigation, rule-execution, CPU, memory, response-size, and concurrency limits to each scan. | Bound hostile or slow targets; policy → bounded worker. | Worker configured; on limit breach scan terminates safely. | A fixture exceeding each configured limit is terminated and recorded with a stable safe error. | Must |

### 3.2 Accessibility scanning and findings

| ID | Requirement statement | Rationale; inputs → outputs | Preconditions / postconditions | Acceptance criteria | Priority |
|---|---|---|---|---|---|
| FR-007 | The system shall use Playwright or an equivalent supported browser automation framework to load the approved target page and inspect its rendered state. | Test rendered rather than source-only content; approved URL → page metadata. | Scan running; browser is isolated. | A controlled fixture loads and records final URL, viewport, browser version, and engine outcome. | Must |
| FR-008 | The system shall execute a pinned axe-core version or documented comparable rule engine against the rendered page. | Deterministic rule evaluation; DOM → raw engine results. | Page rendered; scanner asset available. | Fixture violations produce engine results with rule IDs; engine version is stored. | Must |
| FR-009 | The system shall preserve for each reported issue its rule identifier, description, impact where provided, affected-node evidence, and help reference where available. | Make findings actionable and auditable; raw result → normalized issue. | Scanner returns result; normalized records persist. | API and UI expose source rule ID, impact/unknown, bounded node evidence, and help reference without fabricating missing values. | Must |
| FR-010 | The system shall preserve WCAG-related tags or criterion references supplied by the scanner and shall not infer a criterion when the source does not provide one. | Trace findings to criteria honestly; tags → references or unmapped. | FR-008; reference may be absent. | Tagged fixture retains original tags; untagged fixture is marked unmapped rather than guessed. | Must |
| FR-011 | The system shall present engine impact categories as prioritization metadata and shall not describe them as a legal rating or conformance decision. | Avoid overstating severity; impact → display grouping. | Findings available. | UI/report labels identify source impact; no wording equates impact with certification. | Must |
| FR-012 | The system shall provide manual-review flags and explanatory limitations for findings or criteria that cannot be conclusively evaluated automatically. | Preserve human judgment; rule metadata → review-needed state. | Results displayed. | Scan results and reports contain a visible limitation statement and manual-review section, including when automated findings are empty. | Must |
| FR-013 | The system shall display issue descriptions, affected elements/evidence, recommended action from the rule source where available, and associated references. | Enable issue interpretation. | Completed scan; no missing fields fabricated. | User can open an issue and distinguish source description, evidence, and reference fields. | Must |
| FR-014 | The system shall identify scan errors separately from a completed scan with zero reported violations. | Prevent false reassurance. | Scan reaches terminal state. | Failed scan is never shown as “no issues”; empty successful result is labeled as no findings from configured checks. | Must |

### 3.3 AI assistance and verification

| ID | Requirement statement | Rationale; inputs → outputs | Preconditions / postconditions | Acceptance criteria | Priority |
|---|---|---|---|---|---|
| FR-015 | The system shall allow a user to request an AI explanation for a selected finding only when an AI provider is configured and enabled. | Optional guided interpretation; issue ID → explanation job/result or disabled message. | Finding exists; provider configuration is server-side. | With provider disabled, no external call occurs and the UI explains availability; with mock provider, request is issued. | Should |
| FR-016 | The system shall request structured AI output containing an explanation, suggested action, optional code language/snippets, caveats, and manual-review indicator. | Keep response renderable and reviewable; bounded issue evidence → schema-shaped result. | FR-015; minimal evidence selected. | Valid response maps to required fields; missing optional code remains absent, not invented. | Should |
| FR-017 | The system shall validate AI response schema and size and shall label stored/displayed AI text and code as generated and unverified. | Limit malformed or misleading output. | Provider response received; validation completes before display/persist. | Invalid or oversized response is rejected; valid response visibly carries “AI-generated; review before use.” | Should |
| FR-018 | The system shall not execute, apply, commit, or deploy AI-generated code. | Maintain developer control. | All AI outputs. | No endpoint or workflow executes generated code; suggestion is displayed as text for user review. | Must |
| FR-019 | The system shall support a rescan that creates a new scan linked to a prior baseline scan. | Verify changes over time; baseline ID → new scan record. | Baseline exists and is accessible; target policy is rerun. | New scan has a distinct ID and baseline reference; prior result remains unchanged. | Must |
| FR-020 | The system shall compare issue fingerprints between linked scans and identify continuing, newly observed, and no-longer-observed fingerprints with comparison caveats. | Make verification understandable; two results → comparison. | Both scans completed; if not, no comparison presented as complete. | Fixture change yields expected fingerprint groups; engine/page/viewport changes are disclosed as uncertainty. | Should |

### 3.4 History, reports, and errors

| ID | Requirement statement | Rationale; inputs → outputs | Preconditions / postconditions | Acceptance criteria | Priority |
|---|---|---|---|---|---|
| FR-021 | The system shall persist scan metadata, page metadata, normalized findings, and optional AI suggestions for history retrieval. | Support audit continuity. | Storage available; defined retention applies. | Completed scan remains retrievable after API restart in prototype storage; related records remain linked. | Must |
| FR-022 | The system shall list prior scans in reverse chronological order with status and submitted URL in a bounded paginated response. | Revisit audits. | History endpoint available. | Pagination returns no more than configured maximum and ordering is newest first. | Must |
| FR-023 | The system shall generate a JSON report containing scan metadata, findings, provenance, limitations, and AI content in a separately labeled section. | Machine-readable export. | Scan result available. | Valid JSON parses and includes scan status, engine version, findings, manual review, and automated-evaluation limitation. | Must |
| FR-024 | The system shall generate a PDF report containing scan summary, issue evidence, references, manual-review items, and limitations. | Human-readable export. | Scan result available; PDF renderer available. | PDF opens and contains the same essential issue set and explicit non-certification notice as the JSON report. | Should |
| FR-025 | The system shall return stable error codes and safe user-facing messages for validation, policy, navigation, browser, scanner, AI, persistence, and export failures. | Support recovery without leaking internals. | Error occurs; request ID may be supplied. | Each tested error maps to documented code/message; response excludes credentials, stack traces, and private network details. | Must |

## 4. External Interface Requirements

### 4.1 User interface

The client shall provide URL submission, validation feedback, status/progress, scan summary, issue list/detail, manual-review flags, AI provenance labels, rescan, history, and report export. All controls shall have programmatic names, visible keyboard focus, logical focus order, and status/error announcements. The layout shall adapt to narrow and wide screens without requiring horizontal scrolling for core tasks at the supported viewport widths selected during implementation.

### 4.2 REST API

Base path is `/api/v1`; JSON uses UTF-8; IDs are opaque UUIDs. Error envelope: `{ "error": { "code": "...", "message": "...", "request_id": "..." } }`.

| Method / route | Purpose and request | Success response | Main errors |
|---|---|---|---|
| `POST /scans` | `{ "url":"https://example.org/", "viewport":{"width":1365,"height":768} }` | 202 `{ "id":"uuid", "status":"queued", "status_url":"/api/v1/scans/uuid" }` | 400/422 invalid; 403 blocked target; 429 limit |
| `GET /scans/{scan_id}` | Read status | 200 `{ "id":"uuid", "status":"running" }` | 404 unknown/not owned |
| `GET /scans/{scan_id}/results` | Read completed result | 200 summary, pages, findings, limitations | 404, 409 not ready |
| `GET /scans/{scan_id}/issues` | `?impact=serious&limit=50&cursor=...` | 200 paginated issues | 404, 422 invalid filter |
| `POST /issues/{issue_id}/remediation` | `{ "detail_level":"concise" }` | 200 result or 202 job | 404, 409 disabled, 429, 503 |
| `POST /scans/{scan_id}/rescan` | `{}` | 202 new scan ID and baseline ID | 404, 409, 422, 403 |
| `GET /scans?limit=20&cursor=...` | List history | 200 paginated records | 422 invalid pagination |
| `POST /scans/{scan_id}/reports` | `{ "format":"json" }` or `pdf` | 200 file or 202 report job | 404, 422 unsupported format, 500 |

API validation shall bound request size, page dimensions, text output, evidence length, result count, and pagination. Public deployment requires authentication, authorization, rate limiting, and ownership checks.

### 4.3 Browser and scanner interfaces

The worker shall accept only a validated scan job and bounded configuration. It shall report navigation outcome, final URL, redirect chain, viewport, browser/engine versions, axe-core raw results, and safe error category. It shall not receive AI credentials or application database credentials. The scanner interface shall preserve source rule identifiers and tags.

### 4.4 AI provider interface

An adapter shall allow provider configuration without coupling domain records to one vendor. Requests contain only selected, bounded issue data. The provider returns schema-validated JSON. Secrets remain server-side. Provider timeout, rate limit, unavailable, and invalid-output states are distinct errors.

### 4.5 Database and report interfaces

Persistence shall support transactional writes and referential integrity. SQLite is proposed initially; SQL portability should be considered for PostgreSQL. Report generation shall accept a scan identifier and an allowlisted format, and return a bounded download or file response. Binary report retention, if used, shall follow the retention policy.

## 5. Non-Functional Requirements

Prototype thresholds below are initial targets, not measured results; they shall be reviewed against the implementation environment and revised before acceptance if the target cannot be justified.

| ID | Category | Requirement and proposed acceptance criterion | Priority |
|---|---|---|---|
| NFR-001 | Performance | For a controlled fixture and local deployment, API status/result reads shall complete within 2 seconds at the 95th percentile under 10 concurrent clients, excluding target-site navigation and report generation. Validate with a repeatable load profile. | Should |
| NFR-002 | Performance | A scan shall terminate within configured navigation + rule timeout plus 30 seconds cleanup allowance; defaults shall be configurable and documented. | Must |
| NFR-003 | Reliability | A worker crash or timeout shall transition the scan to failed within 60 seconds of detection and release browser resources. | Must |
| NFR-004 | Reliability | Persistence failures shall not result in a scan marked completed without its required result records. Verify with injected database failure. | Must |
| NFR-005 | Security | The worker shall deny loopback, private, link-local, reserved, and metadata destinations for initial URL, redirects, and subresource requests. Verify with controlled network fixtures. | Must |
| NFR-006 | Security | No API key, credential, stack trace, or raw internal address shall appear in client responses or normal application logs. Verify with secret/error injection. | Must |
| NFR-007 | Security | Browser execution shall run under an unprivileged isolated process/container with resource limits and no mounted application secrets. Verify deployment configuration and a hostile fixture. | Must |
| NFR-008 | Privacy | The default design shall not persist complete page source; stored evidence shall be bounded and URL query data shall be redacted from logs. Verify persisted fields/log samples. | Must |
| NFR-009 | Privacy | The deployment shall document a retention period and provide deletion of a scan and dependent artifacts; proposed prototype default is 30 days, subject to project review. | Should |
| NFR-010 | Usability | A first-time user shall be able to submit a valid URL, locate one finding, and export a report using labeled controls; evaluate with at least three representative users or documented walkthroughs. | Should |
| NFR-011 | Maintainability | API, scanner, AI adapter, persistence, and presentation responsibilities shall be separated into documented modules; automated unit tests shall cover URL policy and result normalization. | Should |
| NFR-012 | Scalability | Scan concurrency and queue size shall be configurable; overload shall reject or defer new jobs with an actionable response rather than silently dropping them. | Must |
| NFR-013 | Compatibility | Supported client browsers and server runtime versions shall be documented in release notes; acceptance shall verify the documented versions. | Should |
| NFR-014 | Accessibility | Core AccessLens workflows shall be operable using keyboard alone and tested with an automated UI checker plus manual review of names, focus, errors, and status announcements. | Must |
| NFR-015 | Data integrity | Foreign keys shall enforce scan-page-issue-suggestion relationships; deleting a scan shall follow documented cascade/retention rules. Verify referential-integrity tests. | Must |
| NFR-016 | Availability | Local prototype availability is best-effort and has no uptime SLA. A hosted deployment shall publish a target only after operating conditions and monitoring are defined. | Could |
| NFR-017 | AI quality | AI content shall be clearly labeled as generated, schema-validated, and review-required; no accuracy percentage is claimed. Verify UI and invalid-output tests. | Must |

## 6. Data Requirements

### 6.1 Logical model

```mermaid
erDiagram
  USERS ||--o{ SCANS : owns
  SCANS ||--o{ SCANNED_PAGES : contains
  SCANNED_PAGES ||--o{ ACCESSIBILITY_ISSUES : reports
  ACCESSIBILITY_ISSUES ||--o{ REMEDIATION_SUGGESTIONS : has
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
    string response_json
  }
  REPORTS {
    string id PK
    string scan_id FK
    string format
    datetime created_at
  }
```

`Users` may be omitted for a strictly local single-user prototype. Core entities are `Scans`, `ScannedPages`, `AccessibilityIssues`, `RemediationSuggestions`, and `Reports`.

### 6.2 Validation and integrity

IDs shall be unique opaque values. Scan status and report format shall be enumerations. Timestamps shall be UTC. URLs shall be revalidated by policy before every scan/rescan. Issue impact shall allow unknown. WCAG tags shall preserve source data and remain nullable. Node evidence and AI output shall be size-bounded JSON. Foreign keys shall be enforced. Database migrations shall be versioned.

### 6.3 Retention, audit, and AI data

The system shall store engine/browser version, timestamps, safe error category, normalized finding evidence, and AI provenance (provider/model and request time). It shall not store provider secrets. Logs should avoid full URLs with query strings and page contents. Suggested initial retention is 30 days for prototype scans, configurable and subject to academic/project decision. Report binary storage is optional; if stored, it shall have an expiry. Deletion shall remove dependent scan records and artifacts according to declared retention policy.

## 7. System Constraints and Business Rules

1. Only `http` and `https` schemes are supported.
2. Targets must resolve to public addresses and pass the same checks after redirects and for browser network requests.
3. One page is scanned per job in the initial release; arbitrary crawling and authenticated interaction are excluded.
4. Scan, navigation, rule, output, memory, and concurrency limits are configurable and enforced.
5. Impact reflects engine metadata and is a prioritization aid.
6. Criterion references are shown only when supplied or explicitly mapped from a versioned, reviewed mapping table; unknown mappings remain unknown.
7. Automated findings, AI-generated recommendations, and manual-review items shall be visually and semantically distinguishable.
8. Users must review and independently apply suggestions. The system never deploys fixes.
9. A scan with zero violations is not proof of accessibility or conformance.
10. All target HTML, snippets, selectors, and model responses are untrusted input and shall be escaped/validated before display or export.

## 8. Use-Case Specification

### 8.1 Use-case diagram

```mermaid
flowchart LR
  Dev[Developer / student]
  UC1((UC-001 Submit website for audit))
  UC2((UC-002 View accessibility findings))
  UC3((UC-003 Request AI remediation))
  UC4((UC-004 Review suggested code))
  UC5((UC-005 Rescan website))
  UC6((UC-006 Export accessibility report))
  UC7((UC-007 View previous audits))
  Dev --- UC1
  Dev --- UC2
  Dev --- UC3
  Dev --- UC4
  Dev --- UC5
  Dev --- UC6
  Dev --- UC7
```

### UC-001: Submit Website for Audit

- **Actor:** Developer/student. **Preconditions:** Client is available; user has permission to scan target.
- **Main flow:** Enter URL and optional viewport; submit; client/API validate syntax and destination policy; system creates scan; UI displays ID and queued/running state; user checks progress.
- **Alternatives:** Invalid URL produces field guidance; blocked destination returns policy error; queue capacity reached returns retry guidance.
- **Exceptions:** API unavailable or storage failure returns safe error and no false accepted state.
- **Postconditions:** Accepted request has a persisted scan record; rejected request has no browser job.

### UC-002: View Accessibility Findings

- **Actor:** Developer/student. **Preconditions:** Scan completed and is accessible.
- **Main flow:** Open result; inspect summary and limitations; filter/list issues; open issue details and evidence; review references and manual-review label.
- **Alternatives:** No findings displays “no findings from configured checks” with limitation statement; failed scan shows failure, not empty results.
- **Exceptions:** Missing result returns not-ready or not-found status.
- **Postconditions:** Findings are presented with source provenance and no conformance guarantee.

### UC-003: Request AI Remediation

- **Actor:** Developer/student. **Preconditions:** Finding exists; provider enabled.
- **Main flow:** Select request; system sends minimized bounded evidence; provider returns structured response; server validates; UI displays explanation and optional suggestion with generated/unverified label.
- **Alternatives:** Provider disabled, rate-limited, or unavailable shows an actionable message; user may use deterministic finding details.
- **Exceptions:** Invalid schema or oversized output is rejected.
- **Postconditions:** Valid suggestion is stored with provider/model provenance; no code is executed.

### UC-004: Review Suggested Code

- **Actor:** Developer/student. **Preconditions:** AI suggestion is available.
- **Main flow:** Read finding, suggested action, before/after snippet and caveats; copy text if useful; inspect and adapt in the developer's own environment; decide whether to apply.
- **Alternatives:** Suggestion lacks code; user relies on explanation/action only.
- **Exceptions:** Unsafe or malformed output is withheld and reported as invalid.
- **Postconditions:** AccessLens does not modify target source or deploy code.

### UC-005: Rescan Website

- **Actor:** Developer/student. **Preconditions:** Baseline scan exists; user has made or intends to make an external change.
- **Main flow:** Request rescan; system repeats URL policy validation; creates linked scan; user views new result and comparison.
- **Alternatives:** Target is now blocked or unavailable; new scan fails and baseline remains intact.
- **Exceptions:** Differences in engine, viewport, or page state mark comparison uncertain.
- **Postconditions:** New immutable scan is linked to baseline and comparison caveats are shown.

### UC-006: Export Accessibility Report

- **Actor:** Developer/student. **Preconditions:** A scan result exists.
- **Main flow:** Choose JSON or PDF; system builds report with metadata, findings, references, manual-review list, AI labels, and limitation statement; user downloads it.
- **Alternatives:** Unsupported format is rejected; large report is bounded or generated asynchronously.
- **Exceptions:** Renderer/storage failure returns safe error.
- **Postconditions:** Report is available for download; retention policy applies to any stored artifact.

### UC-007: View Previous Audits

- **Actor:** Developer/student. **Preconditions:** History exists or empty state is available.
- **Main flow:** Open history; system returns newest-first paginated records; user opens a scan or continues to rescan/export.
- **Alternatives:** Empty history shows guidance; additional pages are requested using cursor.
- **Exceptions:** Unauthorized record access returns not-found/denied without disclosing another user's data.
- **Postconditions:** No audit data is modified by viewing history.

## 9. Acceptance Testing

Acceptance test IDs are stable identifiers and map to requirements in Section 10. These are planned tests, not completed test results.

| Test ID | Related requirements | Preconditions and input | Expected result / pass criterion |
|---|---|---|---|
| AT-001 | FR-001–FR-004 | Submit valid public fixture URL | 202 response, persisted unique queued scan; worker starts only after policy passes |
| AT-002 | FR-002 | Submit malformed, `file:`, `javascript:`, and valid HTTPS URLs | Invalid inputs rejected without job; valid syntax proceeds to destination policy |
| AT-003 | FR-003, NFR-005 | Submit loopback/private/metadata target and public redirect to blocked address | All blocked before target access; safe policy error |
| AT-004 | FR-005, FR-025 | Force navigation timeout and browser crash | Failed status and stable safe code; no raw trace/secrets |
| AT-005 | FR-007–FR-014 | Scan fixture with missing alt, unnamed button, and no detected violations fixture | Findings preserve rule/evidence/tags; empty scan is not labeled compliant; manual-review limitation visible |
| AT-006 | FR-015–FR-018, NFR-017 | Mock valid, malformed, oversized, and unavailable AI responses | Valid output labeled; invalid output rejected; provider failure does not invalidate deterministic scan; no code executes |
| AT-007 | FR-019–FR-020 | Rescan fixture before and after one controlled issue fix | New scan linked to baseline; fingerprint groups accurate; uncertainty shown on version/state mismatch |
| AT-008 | FR-021–FR-022, NFR-015 | Restart prototype service and retrieve history; test pagination and FK deletion | Records persist and order newest first; pagination bounded; referential integrity holds |
| AT-009 | FR-023–FR-024 | Export a completed scan in JSON and PDF | JSON parses; PDF opens; both include issue data, provenance, and limitation statement |
| AT-010 | NFR-001–NFR-004, NFR-012 | Run documented local load/timeout/failure profile | API target met or revised with evidence; jobs are bounded; overload is explicit; no incomplete success record |
| AT-011 | NFR-006–NFR-009 | Inject secrets and query strings; inspect responses, logs, persistence, deletion | Secrets absent; query values redacted from logs; no complete page source saved; deletion follows policy |
| AT-012 | NFR-010, NFR-014 | Keyboard-only workflow and representative user walkthrough | Core flow operable, focus/status/errors understandable; issues documented and addressed or dispositioned |
| AT-013 | NFR-013 | Run on documented browser/runtime versions | Core workflows pass on each declared supported environment |

## 10. Requirements Traceability Matrix

Design module shorthand: **M1** UI; **M2** URL/scan manager; **M3** browser worker; **M4** rule engine; **M5** mapping/classification; **M6** AI adapter; **M7** rescan comparison; **M8** reports; **M9** persistence/history; **M10** security/error handling.

| Requirement IDs | Use case | Design module(s) | Verification | Evidence |
|---|---|---|---|---|
| FR-001–FR-002 | UC-001 | M1, M2, M10 | AT-001, AT-002 | UI capture; request/validation response; no-job assertion |
| FR-003, FR-006 | UC-001 | M2, M3, M10 | AT-003, AT-010 | Egress/policy logs; resource-limit results |
| FR-004–FR-005 | UC-001 | M1, M2, M9 | AT-001, AT-004 | API response; persisted state transition |
| FR-007–FR-008 | UC-001 | M3, M4 | AT-005 | Browser/engine version and fixture output |
| FR-009–FR-014 | UC-002 | M4, M5, M1 | AT-005 | API/UI result payload; limitation and failed/empty distinction |
| FR-015–FR-018 | UC-003, UC-004 | M6, M1, M9, M10 | AT-006 | Mock-provider transcripts, schema-validation and UI evidence |
| FR-019–FR-020 | UC-005 | M2, M7, M9 | AT-007 | Linked scan records and comparison result |
| FR-021–FR-022 | UC-007 | M9, M1 | AT-008 | Database rows and paginated API result |
| FR-023–FR-024 | UC-006 | M8, M9 | AT-009 | Parsed JSON and opened PDF content |
| FR-025 | UC-001–UC-007 | M10 | AT-004, AT-006, AT-009, AT-011 | Error response samples and secret scan |
| NFR-001–NFR-004 | UC-001 | M2, M3, M9, M10 | AT-004, AT-010 | Load profile, timing and failure-injection logs |
| NFR-005–NFR-007 | UC-001 | M2, M3, M10 | AT-003, AT-011 | Network tests and worker configuration |
| NFR-008–NFR-009 | UC-007 | M9, M10 | AT-011 | Stored fields, redacted logs, deletion evidence |
| NFR-010, NFR-014 | UC-001–UC-007 | M1 | AT-012 | Walkthrough notes, keyboard and accessibility review |
| NFR-011–NFR-013 | All | M1–M10 | AT-010, AT-013 | Module documentation, test coverage, supported-version run |
| NFR-015–NFR-017 | UC-003, UC-006, UC-007 | M6, M8, M9, M10 | AT-006, AT-008, AT-009 | Integrity tests, report review, AI labels |

## 11. Out-of-Scope Requirements

The initial system does not provide complete WCAG certification, guaranteed detection of every accessibility issue, guaranteed correctness of AI-generated fixes, automatic code editing or deployment, legal compliance advice, arbitrary authenticated user-flow evaluation, or unrestricted crawling. Such capabilities require separate implementation, validation, and approval.

## 12. Appendices

### Appendix A — Assumptions requiring project-team confirmation

- Student, institution, department, guide, academic year, and required academic formatting.
- Final browser/OS support matrix and timeout/resource defaults.
- Whether the prototype has accounts or is single-user local only.
- AI provider selection, API-key ownership, budget, and whether AI is enabled in demonstration.
- Retention period, report artifact storage, and deployment environment.
- Whether PDF renderer is included in the final implementation.

### Appendix B — Glossary of output categories

| Category | Meaning |
|---|---|
| Automated finding | Rule engine reported evidence during a specific scan configuration. |
| AI suggestion | Generated explanatory or code text that has not been proven correct. |
| Manual review | Human evaluation is needed to determine accessibility in context. |
| No findings | Configured automated checks reported no violations for the observed page state; this is not compliance certification. |

### Appendix C — Activity overview

```mermaid
flowchart TD
  A[Enter URL] --> B[Validate syntax and destination]
  B -->|Rejected| C[Show actionable error]
  B -->|Accepted| D[Create scan]
  D --> E[Load page in isolated browser]
  E --> F[Run accessibility rules]
  F --> G[Normalize and store results]
  G --> H[Review findings and manual-review items]
  H --> I{Request AI?}
  I -->|Yes| J[Validate and display advisory suggestion]
  I -->|No| K[Developer reviews and changes source externally]
  J --> K
  K --> L[Rescan]
  L --> M[Compare and export]
```

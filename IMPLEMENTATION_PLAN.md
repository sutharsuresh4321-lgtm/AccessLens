# AccessLens — Implementation Plan & Requirements Checklist

## 1. Project Overview & Architecture
AccessLens is an AI-powered web accessibility auditor and remediation assistant designed according to the Project Design Report (PDR) and Software Requirements Specification (SRS).
- **Backend**: Python 3, FastAPI, SQLite (via aiosqlite / SQLAlchemy), Playwright + axe-core for isolated browser evaluation, ReportLab / FPDF for PDF report generation.
- **Security & Safety**:
  - SSRF protection: DNS resolution check before fetching, deny private/link-local/loopback/cloud-metadata (169.254.169.254, AWS/GCP/Azure metadata endpoints).
  - Protocol whitelist: strictly HTTP and HTTPS.
  - Safe browser execution with bounded timeouts, viewport config, and resource caps.
  - Test fixture bypass mechanism strictly for controlled unit/integration tests (`ALLOW_TEST_FIXTURES=true` against internal test server fixtures).
- **AI Remediation Engine**:
  - Multi-provider support via environment variables (`AI_PROVIDER`: `gemini`, `openai`, `mock`, or disabled `none`).
  - Strict output schema validation: `explanation`, `why_it_matters`, `suggested_action`, `code_language`, `before_snippet`, `after_snippet`, `caveats`, `manual_review_needed`.
  - Prominent "AI-generated advisory; review before use. Never automatically executed" disclaimers.
  - Graceful degradation when no API key is supplied.
- **Reporting & History**:
  - Structured JSON export.
  - PDF export with WCAG criteria, violation summaries, affected snippets, AI notes, and explicit disclaimer that automated scanning does not certify complete WCAG conformance.
  - Rescan & Diff engine comparing violation fingerprints (`rule_id + selector + impact`).
- **Frontend**:
  - React + TypeScript + Vite + TailwindCSS.
  - Accessible design: semantic HTML, keyboard navigation, high contrast, focus indicators, aria attributes.
  - Components: URL audit submission, real-time polling progress, summary metrics cards, WCAG findings table, issue detail drawer/modal, code remediation review (side-by-side before/after), rescan comparison panel, audit history, report download buttons.

## 2. Requirements Checklist (SRS Traceability)
- [x] **FR-001**: Single URL submission & viewport selection.
- [x] **FR-002**: Strict HTTP/HTTPS validation, reject malformed hosts, user-info, javascript/file schemes.
- [x] **FR-003**: SSRF prevention (resolve host, block 127.0.0.0/8, 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16, 169.254.0.0/16, ::1, metadata endpoints).
- [x] **FR-004**: Unique scan ID generation (UUID) and 202 Queued status with status URL.
- [x] **FR-005**: Lifecycle states: `queued`, `running`, `completed`, `failed`, `cancelled` with safe error codes.
- [x] **FR-006**: Timeout limits, max page load bounds, resource bounds.
- [x] **FR-007**: Playwright browser page navigation & rendered DOM inspection.
- [x] **FR-008**: Pinned axe-core evaluation in page context.
- [x] **FR-009**: Preserves rule ID, impact (critical/serious/moderate/minor), affected node selectors/HTML, help URL.
- [x] **FR-010**: Preserves WCAG criterion tags (`wcag2a`, `wcag111`, etc.) without fabricating guesses.
- [x] **FR-011**: Impact presented as prioritization aid, never legal certification.
- [x] **FR-012**: Manual review flags & visible limitation disclaimer on incomplete automated checks.
- [x] **FR-013**: Detailed findings view with selector, HTML snippet, failure summary, and fix guidance.
- [x] **FR-014**: Clear separation between failed scan and 0-violations scan ("No automated issues detected").
- [x] **FR-015**: AI remediation request endpoint (`POST /issues/{id}/remediation`).
- [x] **FR-016**: Structured JSON AI output schema.
- [x] **FR-017**: AI output validation, size bounding, and "Advisory / Review Required" banner.
- [x] **FR-018**: Strict no-code-execution guarantee.
- [x] **FR-019**: Rescan API linking new scan to baseline scan (`POST /scans/{id}/rescan`).
- [x] **FR-020**: Rescan diff analysis: resolved issues, recurring issues, new issues with uncertainty disclosure.
- [x] **FR-021**: Persistence in SQLite (scans, pages, issues, remediation_suggestions, reports).
- [x] **FR-022**: Scan history endpoint with pagination (`GET /api/v1/scans`).
- [x] **FR-023**: JSON report export (`POST /scans/{id}/reports` format=json).
- [x] **FR-024**: PDF report export (`POST /scans/{id}/reports` format=pdf).
- [x] **FR-025**: Standardized error envelope `{ "error": { "code": "...", "message": "...", "request_id": "..." } }`.
- [x] **Security Controls**: Egress safety, zero credentials leaked to client, untrusted HTML escaped.
- [x] **Accessible UI**: ARIA roles, keyboard focus outlines, WCAG AA contrast colors, screen-reader friendly states.

## 3. Implementation Steps
1. **Backend Core & Database**:
   - Models: Scan, ScannedPage, AccessibilityIssue, RemediationSuggestion, Report.
   - Database manager with SQLite and automatic table migrations.
2. **Security & SSRF Validator**:
   - `ssrf_validator.py` checking hostname, DNS resolutions, IP ranges, protocol.
3. **Scanner Worker**:
   - Playwright launcher, inject axe-core script, normalize axe violation structures into standard schema.
4. **AI Remediation Service**:
   - Multi-provider adapter (supports Mock, Gemini, OpenAI, or None).
   - Strict Pydantic response parsing, prompt engineering with untrusted DOM delimiter and anti-injection barriers.
5. **Report Exporters**:
   - JSON generator & PDF generator (ReportLab) formatted with professional layout and disclaimers.
6. **FastAPI Endpoints**:
   - Full REST API matching SRS specifications (`/api/v1/scans`, `/scans/{id}`, `/issues/{id}/remediation`, reports, rescan).
7. **Frontend Application**:
   - React + TypeScript + Vite.
   - Modern Tailwind UI with dark/light accessible palette, audit form, live status polling, cards, findings table, code comparison modal, diff viewer, history drawer, and export controls.
8. **Automated Testing Suite**:
   - Backend unit tests for SSRF validator, URL parsing, error formatting, AI schema validation.
   - Integration tests with local HTML test fixtures (missing alt, low contrast, button without label, accessible clean page).
   - Rescan diff test and export test (JSON & PDF).
   - Frontend build verification.

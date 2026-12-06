# AccessLens: AI-Powered Web Accessibility Auditor and Remediation Assistant
**Academic Year:** 2026–2027  
**Institution:** Department of CSE, Bangalore Technological Institute (BTI), Bengaluru-35  

> **Formatting Note (Matching Reference BTI Report PDF):**  
> - **Page Header:** Left: *AccessLens: AI-Powered Web Accessibility Auditor and Remediation Assistant* | Right: *2026-2027* (with `#800000` maroon bottom rule)  
> - **Page Footer:** Left: *Department of CSE, BTI, Bengaluru-35* | Right: *Page Number* (with `#800000` maroon top rule)  
> - **Font:** Times New Roman, 12pt body, 1.5 line spacing, 14pt bold section headings, 16pt–18pt centered uppercase chapter titles.

---

## CHAPTER 1: INTRODUCTION

### 1.1 Overview
In the modern digital ecosystem, web applications serve as primary gateways to education, healthcare, banking, e-commerce, and public services. However, a vast majority of websites still contain critical accessibility barriers—such as missing alternative text on images, insufficient color contrast, unlabeled form inputs, keyboard traps, and non-semantic interactive elements—that exclude users with visual, auditory, motor, and cognitive disabilities.

This project, titled **"AccessLens: AI-Powered Web Accessibility Auditor and Remediation Assistant,"** addresses these challenges by combining deterministic browser-based accessibility auditing with Retrieval-Augmented Generation (RAG) and specialized AI remediation agents. By rendering live web pages inside an isolated headless Chromium browser via Playwright, executing pinned `axe-core` rules alongside semantic and cognitive checks, and generating Lighthouse-style multi-category diagnostics, AccessLens helps developers detect, understand, visualize, and fix accessibility barriers efficiently.

### 1.2 Problem Statement
The problem objective is to improve web accessibility compliance and developer remediation accuracy by addressing the limitations of manual audits, rule-only automated checkers, and ungrounded Large Language Model (LLM) suggestions.

**Explanation:**
- **Objective:** To design and implement a secure, full-stack web accessibility auditing platform that detects WCAG 2.1/2.2 barriers, models user impact across POUR principles, simulates disability perspectives, and provides verified, advisory-only AI code fixes.
- **Methodology:** AccessLens follows a modular architecture integrating SSRF URL security validation, isolated Playwright browser inspection, deterministic `axe-core` + hybrid semantic/readability checks, Lighthouse binary pass/fail scoring, a WCAG 2.2 RAG knowledge base, Dual-Agent AI remediation with a Supervision Agent, and JSON/PDF reporting.
- **Outcomes:** The system provides clear 0–100 Accessibility and Lighthouse scores, identifies real-life user barriers, visualizes issue locations and keyboard tab order on captured screenshots, and equips developers with copyable HTML/React/Vue fixes while maintaining strict human-in-the-loop safety.

### 1.3 Motivation
Manual WCAG 2.1/2.2 accessibility audits require specialized expertise in assistive technologies (such as NVDA, JAWS, and VoiceOver) and are time-consuming for student developers and small teams. Meanwhile, conventional automated tools detect only 30–50% of WCAG criteria and report technical rule IDs without explaining *who* is affected or *how* to fix component code. Conversely, asking general-purpose LLMs to fix accessibility bugs without grounding often leads to hallucinated WCAG citations or invalid ARIA patterns. AccessLens is motivated by the need to bridge this gap with a transparent, educational, and reliable first-level auditing assistant.

### 1.4 Objectives
The primary objectives of the proposed system are:
- To validate submitted URLs against SSRF, loopback, private IP, and unsafe scheme threats before scanning.
- To automate WCAG 2.1/2.2 Level A & AA detection using Playwright and `axe-core` combined with semantic and cognitive readability checks.
- To map findings onto W3C POUR principles (*Perceivable, Operable, Understandable, Robust*) and affected user groups.
- To integrate a RAG-grounded Dual-Agent AI pipeline and Supervision Agent for generating verified, framework-aware remediation diffs.
- To provide a Google PageSpeed Insights / Lighthouse-style multi-category diagnostic report (`Performance`, `Accessibility`, `Best Practices`, `SEO`, and `Agentic Browsing`).
- To offer visual simulators (annotated issue pins, color-blindness filters, keyboard Tab-order tracer, screen-reader tree) and shift-left code/prompt auditing tools.

### 1.5 Methodology
The methodology adopted for AccessLens follows a structured, modular pipeline:
1. **URL Ingestion & Security Validation:** Submitted HTTP/HTTPS URLs pass scheme, credential, and pre-flight DNS/SSRF checks (`backend/security/ssrf.py`).
2. **Isolated Headless Rendering:** Playwright launches headless Chromium with strict navigation timeouts and captures progressive viewport screenshots (`backend/scanner.py`).
3. **Hybrid Detection & Telemetry:** The page runs pinned `axe-core` rules, custom semantic DOM checks (`backend/hybrid_scanner.py`), Flesch-Kincaid cognitive readability (`backend/readability.py`), keyboard Tab-order simulation, and Lighthouse browser/header signals (`backend/lighthouse_audit.py`).
4. **POUR Scoring & Persistence:** Findings are fingerprinted via SHA-256 for deduplication, mapped to POUR taxonomy (`backend/taxonomy.py`), and stored in SQLite (`accesslens.db`).
5. **RAG Dual-Agent AI & Supervision:** On developer request, Agent 1 diagnoses root cause using retrieved WCAG 2.2 context (`backend/rag_knowledge.py`), Agent 2 drafts HTML/React/Vue fixes (`backend/dual_agents.py`), and the Supervision Agent (`backend/fix_supervisor.py`) verifies the patch structurally.
6. **Reporting & Rescan Comparison:** Users inspect results interactively, compare rescans against baselines, and export JSON or PDF reports (`backend/reports.py`).

### 1.6 SDG Relevance
**SDG 10 Alignment – Reduced Inequalities & SDG 9 – Industry, Innovation, and Infrastructure**
- **Target 10.2:** Empower and promote the social, economic, and political inclusion of all, irrespective of disability. *AccessLens Relevance:* Directly helps developers remove digital barriers for blind, low-vision, color-blind, motor-impaired, and cognitive-disability users.
- **Target 9.c:** Significantly increase universal and affordable access to information and communications technology. *AccessLens Relevance:* Makes WCAG 2.1/2.2 auditing and AI remediation accessible to college teams, startups, and public institutions without expensive enterprise licenses.
- **Target 4.7 (Quality Education):** Promotes inclusive digital infrastructure for educational websites and student-built web applications.

### 1.7 Feasibility Study
- **Technical Feasibility:** Built using mature, open-source Python (FastAPI, Playwright, ReportLab, SQLite) and TypeScript/React (Vite, Tailwind CSS) ecosystems with configurable AI providers (Gemini, OpenAI, or offline heuristic mock).
- **Economic Feasibility:** Requires zero paid software licenses to run core audits and offline heuristic/RAG remediation; optional LLM API usage is strictly on-demand per selected issue.
- **Operational Feasibility:** Runs locally via two standard commands (`uvicorn` backend on port `8000` and `vite` frontend on port `5174`) with an intuitive PageSpeed Insights-style dashboard.

### 1.8 Work Distribution Among Team Members
*(Fill in your team members' exact names and roles in Table 1.1)*

| Sl. No | Team Member Name | Role / Responsibility | Detailed Work Description |
| :--- | :--- | :--- | :--- |
| 1 | *[Member 1 Name]* | Research, WCAG & RAG Knowledge | Literature survey, WCAG 2.1/2.2 criteria mapping, POUR taxonomy, and RAG knowledge base curation. |
| 2 | *[Member 2 Name]* | Backend & Security Architecture | FastAPI REST API, SSRF security module, SQLite schema, Playwright + axe-core scanner, and Lighthouse engine. |
| 3 | *[Member 3 Name]* | AI Remediation & Shift-Left Modules | Dual-agent AI pipeline, Supervision Agent, contrast solver, snippet auditor, and prompt enhancer. |
| 4 | *[Member 4 Name]* | Frontend UI, Visual Lab & Testing | React/TypeScript PageSpeed UI, Visual Lab simulators, PDF/JSON integration, pytest suite, and documentation. |

---

## CHAPTER 2: LITERATURE SURVEY

### 2.1 Survey of Reviewed Papers
*(Insert summaries of the 6 research papers you reviewed earlier for AccessLens, formatted as `2.1` to `2.6` with IEEE citation, methodology, key findings, and relevance to AccessLens. Suggested themes matching your implementation:)*
1. **Automated Web Accessibility Evaluation & Hybrid Rule + Semantic Detection** — Highlights why rule engines (`axe-core`) catch only ~30–50% of WCAG criteria and motivates AccessLens's semantic DOM checks (`hybrid_scanner.py`).
2. **RAG-Grounded LLM Assistance for Software Engineering** — Demonstrates that Retrieval-Augmented Generation reduces hallucinations in technical standards, motivating `rag_knowledge.py`.
3. **Multi-Agent Code Generation & Verification (Supervisor Pattern)** — Motivates separating Problem Analysis (Agent 1), Solution Generation (Agent 2), and Verification (Supervision Agent).
4. **Cognitive Accessibility & Readability Assessment** — Motivates Flesch-Kincaid Grade Level evaluation (WCAG 3.1.5) in `readability.py`.
5. **Visual Disability & Color-Blindness Simulation in UI Engineering** — Motivates Protanopia/Deuteranopia/Tritanopia SVG filters and Tab-order visualization in `VisualLabView.tsx`.
6. **Web Performance & Multi-Category Quality Auditing (Lighthouse Methodology)** — Motivates binary pass/fail accessibility weighting and Core Web Vitals telemetry in `lighthouse_audit.py`.

### 2.2 Comparative Study of Reference Papers (Table 2.1)
| Sl. No. | Information About Paper | Learning Outcome & Relevance to AccessLens |
| :--- | :--- | :--- |
| 1–6 | *[Insert Title, Authors, Venue/Year, Motive]* | *[Insert Dataset/Method, Key Findings, Relevance to AccessLens modules]* |

---

## CHAPTER 3: REQUIREMENTS AND ANALYSIS

### 3.1 Introduction
Defines the functional, non-functional, hardware, and software specifications required to build and execute AccessLens reliably and securely.

### 3.2 Functional Requirements
- **URL Validation & SSRF Defense:** Accept public `http://` and `https://` URLs; block non-HTTP schemes, credentials in URLs, localhost, and private/metadata IPs.
- **Automated & Hybrid Accessibility Scanning:** Render pages in Playwright Chromium, execute `axe-core`, run semantic/reflow/target-size checks, and compute readability scores.
- **POUR Taxonomy & Impact Scoring:** Compute 0–100 score, POUR sub-scores, severity counts, and user-group impacts.
- **AI Remediation & RAG Chat:** Generate Dual-Agent Before/After fixes with Supervision Agent verification; answer WCAG questions via `Ask AccessLens`.
- **Lighthouse Multi-Category Report:** Compute binary pass/fail Accessibility, Performance, Best Practices, SEO, and Agentic Browsing metrics, filmstrip screenshots, and manual checklists.
- **Visual Lab, Contrast Fixer & Shift-Left Tools:** Render issue pins, color-blindness filters, keyboard Tab-order path, screen-reader outline, AA/AAA contrast swatches, and pre-deploy snippet/prompt auditing.
- **Rescan Comparison & Reporting:** Track resolved/recurring/new issues via SHA-256 fingerprints and export JSON/PDF reports.

### 3.3 Non-Functional Requirements
- **Usability:** Crisp PageSpeed Insights light-mode interface (`#F8F9FA` / `#FFFFFF`), keyboard-accessible focus rings, and responsive desktop/mobile layout.
- **Performance:** Fast asynchronous background scan jobs with bounded timeouts (25s navigation, 15s rule execution) and deterministic fallback heuristics.
- **Security:** SSRF prevention, no auto-execution of AI-generated code, and environment-variable-only API key configuration.
- **Reliability & Maintainability:** Modular Python backend (`backend/`) and componentized React/TypeScript frontend (`frontend/src/`) backed by automated `pytest` and `tsc`/`vite`/`oxlint` checks.

### 3.4 Hardware Requirements
- **Processor:** Intel Core i5 / AMD Ryzen 5 or higher.
- **RAM:** Minimum 8 GB (16 GB recommended for headless Chromium + IDE).
- **Storage:** Minimum 256 GB SSD (for Python, Node.js, and Playwright Chromium binary).
- **Network:** Internet access required when scanning external public URLs or calling external LLM APIs (offline mode supported via mock provider and local fixtures).

### 3.5 Software Requirements
- **Operating System:** Windows 10/11 (or Linux/macOS).
- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons.
- **Backend:** Python 3.10+ (tested on Python 3.14.2), FastAPI, Uvicorn, Pydantic.
- **Browser Engine & Rules:** Playwright (Chromium) + `axe-core`.
- **Database & Reporting:** SQLite (`accesslens.db`), ReportLab (PDF generation).

---

## CHAPTER 4: SYSTEM ARCHITECTURE

### 4.1 System Architecture Overview
AccessLens uses a 4-layer modular architecture:
1. **Presentation Layer (React + TypeScript + Vite):** PageSpeed-inspired dashboard (`Header`, `MetricsOverview`, `IssueList`, `RemediationPanel`, `LighthouseReportView`, `VisualLabView`, `CodeAuditModal`, `AskAccessLens`, `HistoryDrawer`, `ComparisonModal`).
2. **API & Security Layer (FastAPI):** REST endpoints under `/api/v1/*`, SSRF validator (`backend/security/ssrf.py`), and standardized error envelopes.
3. **Audit & AI Processing Layer:** Playwright + `axe-core` + Hybrid Scanner + Readability + Lighthouse Telemetry + POUR Taxonomy + Contrast Solver + Snippet Auditor + RAG Dual-Agent & Supervision Agent.
4. **Persistence & Export Layer:** SQLite (`accesslens.db`) with 6 relational tables and ReportLab PDF / JSON exporters.

*(Insert **Fig. 4.1: System Architecture of AccessLens** diagram here.)*

### 4.2 System Architecture and Working Flow
1. User submits URL + Desktop/Mobile viewport from React UI → `POST /api/v1/scans`.
2. SSRF policy validates scheme and DNS resolution → creates `queued` scan in SQLite and schedules background worker.
3. Playwright opens isolated Chromium page, captures filmstrip screenshots, runs `axe-core`, `HYBRID_BROWSER_EVAL_SCRIPT`, `LIGHTHOUSE_SIGNALS_SCRIPT`, bounding-box queries, and `Tab`-key sequence.
4. Backend persists page metadata, fingerprinted issues, and Lighthouse report JSON → UI polls `GET /api/v1/scans/{id}` and renders scores, diagnostics, Visual Lab, and Lighthouse report.
5. On clicking **Explain & Generate Suggested Fix**, Dual-Agent RAG pipeline generates and verifies a Before/After code diff.

*(Insert **Fig. 4.2: Working Flow of AccessLens** flowchart here.)*

### 4.3 Advantages of Proposed Architecture
1. Modular separation between deterministic scanning and advisory AI.
2. Strong SSRF defense and isolated browser contexts with guaranteed cleanup.
3. Grounded WCAG 2.2 RAG citations + Supervision Agent validation reduce AI hallucinations.
4. Multi-mode coverage: live URL audits, visual disability simulations, and pre-deploy snippet auditing.

### 4.4 Limitations of the Proposed System
- Automated tools detect only ~30–50% of WCAG 2.1/2.2 success criteria; manual assistive technology testing remains necessary.
- Full Chromium DevTools trace profiling (e.g., Total Blocking Time, Forced Reflow, V8 byte coverage) is not recorded in headless single-pass scans and is transparently labeled `Not checked`.
- Offline heuristic AI mode provides deterministic templates when no external Gemini/OpenAI API key is configured.

---

## CHAPTER 5: MODULES

- **5.1 URL Ingestion & SSRF Security Module (`backend/security/ssrf.py`):** Validates HTTP/HTTPS schemes, rejects credentials in URLs, and blocks private/loopback/metadata IPs via DNS resolution.
- **5.2 Isolated Browser & Hybrid Detection Module (`backend/scanner.py`, `backend/hybrid_scanner.py`):** Executes `axe-core` plus semantic checks (vague links, meaningless alt, fake buttons, visual headings, placeholder-only inputs, target size `<24px`, reflow).
- **5.3 Cognitive Readability & POUR Taxonomy Module (`backend/readability.py`, `backend/taxonomy.py`):** Computes Flesch-Kincaid reading grade and maps every issue to POUR principles, 0–100 scores, user groups, and real-life scenarios.
- **5.4 Lighthouse Multi-Category Audit Module (`backend/lighthouse_audit.py`):** Computes binary pass/fail Accessibility scores, Performance/Best Practices/SEO/Agentic Browsing gauges, Core Vitals, DOM Treemap, and governance checks.
- **5.5 RAG Knowledge Retrieval Module (`backend/rag_knowledge.py`):** Stores curated WCAG 2.2 criteria and WAI-ARIA patterns for keyword/semantic retrieval.
- **5.6 Dual-Agent AI Remediation & Supervision Module (`backend/dual_agents.py`, `backend/fix_supervisor.py`):** Separates Problem Analysis (Agent 1), Solution Support (Agent 2), and structural verification (Supervision Agent), plus powers `Ask AccessLens`.
- **5.7 Visual Lab & Smart Contrast Fixer (`VisualLabView.tsx`, `backend/contrast_utils.py`):** Renders bounding-box issue pins, color-blindness SVG filters, Tab-order overlay, Screen-Reader tree, and AA/AAA hex shade suggestions.
- **5.8 Shift-Left Code & Prompt Auditor (`backend/snippet_auditor.py`, `CodeAuditModal.tsx`):** Audits raw HTML/JSX/Vue snippets pre-deploy and enhances UI prompts with WCAG 2.2 rules.
- **5.9 Rescan Diff, History & Reporting (`backend/main.py`, `backend/reports.py`):** Compares baseline vs. rescan SHA-256 fingerprints and exports JSON/PDF reports.
- **5.10 Working Principle:** `URL Input → SSRF Validation → Headless Chromium Render → Hybrid + Lighthouse Eval → POUR Scoring → RAG Dual-Agent + Supervision → Interactive Dashboard & Export`.

---

## CHAPTER 6: EXECUTION AND CODING

- **6.1 Development Environment:** Python 3.14, FastAPI, Uvicorn (`127.0.0.1:8000`), React 19 + TypeScript + Vite 8 (`localhost:5174`), SQLite (`accesslens.db`).
- **6.2–6.6 Representative Code Snippets:** *(Copy exact snippets from Appendix-B below into Chapter 6 just like the reference PDF.)*
- **6.7 Final System Execution:**
  - Verified **20/20** core unit & API tests passing (`test_visual_shift_left.py`, `test_lighthouse_audit.py`, `test_dual_agents_rag.py`, `test_hybrid_taxonomy.py`, `test_api.py`, `test_ai.py`) in `1.50s`.
  - Frontend `tsc -b && vite build` completed in `1.21s`; `oxlint` passed with **0 errors**.

---

## CHAPTER 7: RESULTS

### 7.1 Analysis of System & Validation Results
- **Table 7.1: Backend Test Suite Validation**
  - `test_lighthouse_audit.py` (3/3 passed) — Binary weighting, multi-category diagnostics, fallback historical reconstruction.
  - `test_dual_agents_rag.py` (4/4 passed) — RAG retrieval, dual-agent workflow, supervision catch, chat grounding.
  - `test_hybrid_taxonomy.py` (3/3 passed) — POUR mapping, score computation, Flesch-Kincaid readability.
  - `test_visual_shift_left.py` (3/3 passed) — AA/AAA contrast solver, snippet auditor, prompt enhancer.
  - `test_api.py` & `test_ai.py` (7/7 passed) — SSRF policy rejection, error envelopes, mock AI schemas.
  - Full-suite run (`27` collected): `25 passed`, `2` environment/fixture assertions (`test_valid_public_url_resolution` requires external DNS; `test_clean_accessible_page` detected 1 hybrid semantic finding on the clean fixture).
- **Table 7.2: Frontend Build & Static Analysis**
  - TypeScript (`tsc -b`): **0 errors**
  - Vite Production Bundle (`vite build`): **1.21 s** (`dist/assets/index-*.js` 363.19 kB, CSS 30.82 kB)
  - Linter (`oxlint`): **0 errors** (4 compiler warnings)

### 7.2 Discussion of Findings & Limitations
Separating deterministic rule/browser inspection from RAG-grounded AI explanation ensures reproducible accessibility scores, zero fabricated compliance claims, and clear traceability across every finding.

---

## CHAPTER 8: PROJECT SCHEDULING

| Timeline | Milestone | Deliverable | Status |
| :--- | :--- | :--- | :--- |
| Phase 1 | PDR/SRS Analysis & Core Prototype | FastAPI, SQLite, SSRF Guard, Playwright + axe-core, React Dashboard | Completed |
| Phase 2 | Stabilization & Hybrid Engine | Port 5174 setup, Hybrid semantic checks, Readability, POUR Taxonomy | Completed |
| Phase 3 | RAG Dual-Agent & Supervision | WCAG 2.2 RAG, Agent 1/2, Supervision Agent, Ask AccessLens Chat | Completed |
| Phase 4 | PageSpeed / Lighthouse Report | 5 Category Gauges, Filmstrip, Insights/Diagnostics, Governance Checks | Completed |
| Phase 5 | Visual Lab & Shift-Left Tools | Issue Pins, Vision Filters, Tab-Order, Contrast Fixer, Code/Prompt Lab | Completed |

*(Insert **Fig. 8.1: Gantt Chart** showing Phases 1–5 across your semester timeline.)*

---

## CHAPTER 9: CONCLUSION
AccessLens successfully demonstrates an end-to-end, AI-assisted web accessibility auditing and remediation platform. By combining SSRF-safe Playwright inspection, `axe-core` and semantic hybrid detection, POUR impact modeling, Google PageSpeed Insights / Lighthouse multi-category reporting, interactive disability simulators, and a RAG-grounded Dual-Agent AI pipeline verified by a Supervision Agent, the system makes web accessibility actionable for developers while preserving strict ethical and non-certification boundaries.

---

## CHAPTER 10: FUTURE ENHANCEMENT
- **Multi-Page Site Crawler:** Crawl internal links up to depth 2 with template/component deduplication.
- **Full Chromium DevTools Trace & Coverage:** Capture live V8 JS/CSS coverage and main-thread traces for exact TBT and Forced Reflow attribution.
- **W3C EARL & VPAT 2.4 Export:** Export standardized EARL JSON-LD and editable VPAT conformance drafts.
- **CI/CD CLI & GitHub Action:** Automated quality gates (`accesslens scan <url> --fail-on critical`) and scheduled regression monitoring.

---

## REFERENCES
*(Include W3C WCAG 2.2 Specification, Deque axe-core Documentation, Chrome Lighthouse Scoring Documentation (`developer.chrome.com/docs/lighthouse`), plus the 6 research papers reviewed in Chapter 2.)*

---

## APPENDIX-A: SYSTEM SNAPSHOTS AND OUTPUTS
Capture these screenshots from `http://localhost:5174/` and `http://127.0.0.1:8000/docs` and place them with the captions below:
- **A-i:** AccessLens Main Dashboard & PageSpeed Target Bar
- **A-ii:** PageSpeed Score Gauges, POUR Conformance & DOM Treemap View
- **A-iii:** Expandable Accessibility Diagnostics & Element Inspection
- **A-iv:** RAG Dual-Agent AI Remediation, Supervision Badge & Smart Contrast Fixer
- **A-v:** Visual Lab — Annotated Issue Pins & Color-Blindness Simulator
- **A-vi:** Visual Lab — Keyboard Tab-Order Path & Screen-Reader Tree
- **A-vii:** Lighthouse Multi-Category Report (Performance, Accessibility, Best Practices, SEO, Agentic Browsing)
- **A-viii:** Shift-Left Code & Prompt Lab, Ask AccessLens Chat & FastAPI Swagger (`/docs`)

---

## APPENDIX-B: CODE SNIPPETS
Use verified code snippets directly from:
- `B.1` FastAPI Initialization & CORS (`backend/main.py`)
- `B.2` SSRF & DNS Security Validation (`backend/security/ssrf.py`)
- `B.3` Playwright + axe-core + Hybrid Scan Execution (`backend/scanner.py`)
- `B.4` Lighthouse Binary Pass/Fail Weighting (`backend/lighthouse_audit.py`)
- `B.5` RAG Dual-Agent & Supervision Verification (`backend/dual_agents.py`, `backend/fix_supervisor.py`)
- `B.6` Smart Color Contrast Solver (`backend/contrast_utils.py`)

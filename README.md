clear# AccessLens: AI-Powered Web Accessibility Auditor & Remediation Assistant

AccessLens is a web accessibility audit and remediation assistant designed for developers, students, and QA engineers. It automates detectable WCAG 2.1/2.2 barrier discovery using headless browser inspection and axe-core, pairs detected findings with structured, reviewable AI remediation advice, supports rescan diff analysis, and exports audit reports in JSON and PDF formats.

---

## Architecture Overview

```mermaid
flowchart LR
  subgraph Client[Frontend (React + Vite + Tailwind)]
    UI[Audit Dashboard & Findings Table]
    Remediation[Side-by-Side Code Review]
    Diff[Rescan Diff Comparison]
  end

  subgraph Server[Backend (FastAPI REST API)]
    SSRF[SSRF & URL Policy Engine]
    Manager[Scan Job Manager]
    Worker[Playwright + axe-core Worker]
    AI[AI Remediation Engine (Gemini / OpenAI / Mock)]
    PDF[ReportLab PDF Engine]
  end

  subgraph Storage[Data Persistence]
    DB[(SQLite: accesslens.db)]
  end

  UI -->|Submit URL| SSRF
  SSRF --> Manager
  Manager --> Worker
  Worker --> DB
  Remediation --> AI
  AI --> DB
  Diff --> DB
  PDF --> DB
```

---

## Key Features

1. **Robust URL Policy & SSRF Prevention**:
   - Rejects non-HTTP/HTTPS protocols (`file:`, `javascript:`, `ftp:`, etc.).
   - Pre-flight DNS resolution prevents SSRF attacks targeting localhost, loopback (`127.0.0.0/8`, `::1`), private networks (RFC1918), link-local (`169.254.0.0/16`), and cloud metadata services.
2. **Deterministic Engine Audits**:
   - Launches an isolated Playwright Chromium instance with custom timeouts and resource caps.
   - Executes pinned axe-core rules across WCAG 2.1/2.2 Levels A and AA.
3. **Transparent Findings & Impact Categorization**:
   - Categorizes issues as `critical`, `serious`, `moderate`, or `minor` as a developer prioritization aid.
   - Extracts affected CSS selectors, bounded HTML snippets, failure summaries, and links to official W3C/Deque documentation.
4. **Advisory AI Remediation Assistant**:
   - Generates plain-language barrier explanations, WCAG rationales, and reviewable before-and-after HTML/CSS code snippets.
   - Multi-provider support: Google Gemini, OpenAI, or offline rule-based heuristic mock.
   - Strict prompt-injection delimiters and Pydantic schema validation.
   - **Zero Code Execution Guarantee**: Generated code is advisory only and never automatically executed or committed.
5. **Rescan & Diff Analysis**:
   - Initiates verification rescans linked to prior baseline audits.
   - Computes SHA-256 issue fingerprints (`rule_id + selector + impact`) to highlight resolved, recurring, and newly introduced issues.
6. **Reporting**:
   - Instant export to machine-readable **JSON** and printable **PDF** reports (rendered with ReportLab).
   - Prominently displays non-certification disclaimers stating that automated scans cover only a subset of accessibility requirements.
7. **Accessible User Interface**:
   - High-contrast, semantic HTML, visible keyboard focus indicators, and screen-reader accessible filters.

---

## Getting Started

### Prerequisites
- **Python**: Version 3.10+ (tested on Python 3.14)
- **Node.js**: Version 18+ (tested on Node v24.12)
- **Playwright Chromium**: Automatically installed via command line

### 1. Clone & Set Up Environment Variables
```bash
cp .env.example .env
```

Open `.env` to configure your preferences:
```ini
AI_PROVIDER=mock          # Options: "mock", "gemini", "openai", "none"
GEMINI_API_KEY=your_key   # If using Gemini
OPENAI_API_KEY=your_key   # If using OpenAI
```

### 2. Backend Installation & Run
```bash
# Install Python dependencies
pip install -r backend/requirements.txt

# Install Playwright browser binaries
python -m playwright install chromium

# Launch the FastAPI server
uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```
The REST API will be available at `http://127.0.0.1:8000` (API documentation at `/docs`).

### 3. Frontend Installation & Run
In a separate terminal:
```bash
cd frontend

# Install npm packages
npm install

# Start Vite development server
npm run dev
```
Open your browser at `http://localhost:5174` (configured to use port 5174 so it does not conflict with other projects like GMS on 5173).

---

## Running the Automated Test Suite

AccessLens includes comprehensive test suites covering URL policy, SSRF defense, AI schema validation, API contracts, PDF generation, and full browser scanner runs against controlled HTML fixtures.

```bash
# Run all backend unit, integration, and E2E tests
python -m pytest backend/tests -v
```

Expected result:
```
======================== 14 passed in 5.02s ========================
```

To test the frontend production build:
```bash
cd frontend
npm run build
```

---

## College Demonstration Walkthrough (Viva Script)

When demonstrating AccessLens during your project presentation:
1. **Explain the Motivation**:
   - Discuss how automated tools catch basic syntax and contrast issues, but developers often struggle to understand the WCAG rationale or craft an accessible fix.
2. **Demonstrate SSRF Protection**:
   - Type `http://127.0.0.1:8000` or `http://169.254.169.254`.
   - Show how AccessLens intercepts the address and rejects it before launching the browser worker.
3. **Run an Audit**:
   - Audit a public website (e.g. `https://example.com`) or run the local test fixture.
   - Point out the metrics cards, impact badges, affected CSS selectors, and axe failure summaries.
4. **Demonstrate AI Remediation**:
   - Click a finding and select **"Explain & Generate Suggested Fix"**.
   - Show the structured explanation, WCAG rationale, and the side-by-side Before/After code comparison. Highlight the **Advisory Only** disclaimer.
5. **Show Rescan Diff Analysis**:
   - Trigger a rescan and open the **"Rescan Diff"** modal to demonstrate automated progress tracking across audits.
6. **Download Reports**:
   - Download both the JSON and PDF reports to demonstrate deliverable exports.

---

## Limitations & Disclaimer

- Automated accessibility scanners typically detect 30% to 50% of WCAG success criteria failures.
- AccessLens **does not certify legal WCAG compliance**. Manual evaluation using keyboard-only navigation, screen readers (NVDA, JAWS, VoiceOver), and testing with people with disabilities remains mandatory.

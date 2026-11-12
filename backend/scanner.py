import os
import json
import uuid
import hashlib
from typing import Dict, Any, List, Optional
from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeoutError
from backend.config import settings
from backend.database import get_db_connection, utc_now_iso
from backend.hybrid_scanner import HYBRID_BROWSER_EVAL_SCRIPT
from backend.readability import calculate_flesch_kincaid_grade

AXE_SCRIPT_PATH = os.path.join(os.path.dirname(__file__), "static", "axe.min.js")

def load_axe_script() -> str:
    if os.path.exists(AXE_SCRIPT_PATH):
        with open(AXE_SCRIPT_PATH, "r", encoding="utf-8") as f:
            return f.read()
    raise FileNotFoundError(f"axe.min.js not found at {AXE_SCRIPT_PATH}")

def compute_issue_fingerprint(rule_id: str, selector: str, impact: str) -> str:
    raw = f"{rule_id}::{selector}::{impact}".strip().lower()
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:16]

def run_scan_job(scan_id: str, submitted_url: str, viewport_width: int, viewport_height: int):
    """
    Executes an isolated browser accessibility scan using sync_playwright, axe-core,
    and hybrid semantic/simulation analysis.
    """
    with get_db_connection() as conn:
        conn.execute(
            "UPDATE scans SET status = 'running', started_at = ? WHERE id = ?",
            (utc_now_iso(), scan_id)
        )
        conn.commit()

    axe_js = load_axe_script()
    browser = None
    context = None

    try:
        with sync_playwright() as p:
            # Launch isolated chromium without sandbox flags that compromise safety
            browser = p.chromium.launch(
                headless=True,
                args=["--disable-gpu", "--disable-dev-shm-usage"]
            )
            browser_version = browser.version
            context = browser.new_context(
                viewport={"width": viewport_width, "height": viewport_height},
                user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 AccessLens-Auditor/1.0"
            )
            page = context.new_page()

            # Navigate with strict timeout
            try:
                page.goto(
                    submitted_url,
                    wait_until="domcontentloaded",
                    timeout=settings.NAVIGATION_TIMEOUT_MS
                )
            except PlaywrightTimeoutError:
                context.close()
                browser.close()
                with get_db_connection() as conn:
                    conn.execute(
                        "UPDATE scans SET status = 'failed', finished_at = ?, error_code = 'TIMEOUT', error_message = 'Page navigation timed out' WHERE id = ?",
                        (utc_now_iso(), scan_id)
                    )
                    conn.commit()
                return
            except Exception as e:
                context.close()
                browser.close()
                with get_db_connection() as conn:
                    conn.execute(
                        "UPDATE scans SET status = 'failed', finished_at = ?, error_code = 'NAVIGATION_FAILED', error_message = ? WHERE id = ?",
                        (utc_now_iso(), str(e)[:300], scan_id)
                    )
                    conn.commit()
                return

            final_url = page.url
            title = page.title()

            # Inject axe-core
            page.evaluate(axe_js)

            # Run deterministic axe accessibility analysis
            axe_results = page.evaluate("""
                async () => {
                    return await axe.run({
                        runOnly: {
                            type: 'tag',
                            values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']
                        }
                    });
                }
            """)

            engine_version = axe_results.get("testEngine", {}).get("version", "axe-core")
            axe_violations = axe_results.get("violations", [])

            # Run Hybrid semantic, simulation, and media evaluation in page context
            hybrid_eval_raw = page.evaluate(HYBRID_BROWSER_EVAL_SCRIPT)
            hybrid_findings = hybrid_eval_raw.get("findings", []) if isinstance(hybrid_eval_raw, dict) else []
            body_text_sample = hybrid_eval_raw.get("bodyTextSample", "") if isinstance(hybrid_eval_raw, dict) else ""

            # Run cognitive readability analysis
            readability_res = calculate_flesch_kincaid_grade(body_text_sample)
            if readability_res.get("is_difficult"):
                hybrid_findings.append({
                    "rule_id": "high-reading-level",
                    "impact": "minor",
                    "description": f"Content requires approximately grade {readability_res['grade_level']} reading level (WCAG 3.1.5 recommends plain language).",
                    "selector": "body",
                    "html_snippet": "<body>...</body>",
                    "failure_summary": f"Text readability ease score is {readability_res['reading_ease']}/100. Consider using clear headings, active voice, and simpler vocabulary.",
                    "wcag_tags": ["wcag2aaa", "wcag315"],
                    "detection_method": "cognitive"
                })

            context.close()
            browser.close()
            context = None
            browser = None

            # Persist page and issues
            page_id = str(uuid.uuid4())
            now_str = utc_now_iso()

            with get_db_connection() as conn:
                conn.execute("""
                    INSERT INTO scanned_pages (
                        id, scan_id, final_url, title, viewport_width, viewport_height, browser_version, engine_version, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    page_id, scan_id, final_url, title, viewport_width, viewport_height, browser_version, f"{engine_version} + Hybrid", now_str
                ))

                recorded_fingerprints = set()

                # 1. Process deterministic axe-core violations
                for violation in axe_violations:
                    rule_id = violation.get("id", "unknown-rule")
                    impact = (violation.get("impact") or "moderate").lower()
                    description = violation.get("description", "")
                    help_url = violation.get("helpUrl")
                    tags = violation.get("tags", [])
                    tags_json = json.dumps(tags)

                    nodes = violation.get("nodes", [])
                    for node in nodes:
                        target = node.get("target", [])
                        selector = " > ".join(target) if isinstance(target, list) else str(target)
                        html_snippet = node.get("html", "")[:2000]
                        failure_summary = node.get("failureSummary", "")[:1000]
                        
                        manual_review = 1 if ("manual" in tags or "review" in failure_summary.lower()) else 0
                        fp = compute_issue_fingerprint(rule_id, selector, impact)
                        recorded_fingerprints.add(fp)

                        issue_id = str(uuid.uuid4())
                        conn.execute("""
                            INSERT INTO accessibility_issues (
                                id, page_id, scan_id, rule_id, impact, description, help_url, wcag_tags_json,
                                selector, html_snippet, failure_summary, manual_review, fingerprint, created_at
                            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """, (
                            issue_id, page_id, scan_id, rule_id, impact, description, help_url, tags_json,
                            selector, html_snippet, failure_summary, manual_review, fp, now_str
                        ))

                # 2. Process Hybrid semantic / simulation findings (De-duplicate against axe findings)
                for hf in hybrid_findings:
                    rule_id = hf.get("rule_id", "hybrid-check")
                    impact = hf.get("impact", "moderate").lower()
                    selector = hf.get("selector", "document")
                    fp = compute_issue_fingerprint(rule_id, selector, impact)

                    # Deduplication check
                    if fp in recorded_fingerprints:
                        continue
                    recorded_fingerprints.add(fp)

                    issue_id = str(uuid.uuid4())
                    tags = hf.get("wcag_tags", ["wcag2aa"])
                    conn.execute("""
                        INSERT INTO accessibility_issues (
                            id, page_id, scan_id, rule_id, impact, description, help_url, wcag_tags_json,
                            selector, html_snippet, failure_summary, manual_review, fingerprint, created_at
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """, (
                        issue_id, page_id, scan_id, rule_id, impact,
                        hf.get("description", ""),
                        f"https://www.w3.org/WAI/WCAG22/quickref/",
                        json.dumps(tags),
                        selector,
                        hf.get("html_snippet", "")[:2000],
                        hf.get("failure_summary", "")[:1000],
                        0,
                        fp,
                        now_str
                    ))

                conn.execute(
                    "UPDATE scans SET status = 'completed', finished_at = ? WHERE id = ?",
                    (now_str, scan_id)
                )
                conn.commit()

    except Exception as e:
        if context:
            try:
                context.close()
            except Exception:
                pass
        if browser:
            try:
                browser.close()
            except Exception:
                pass

        import traceback
        import sys
        tb = traceback.format_exc()
        print(f"[SCANNER ERROR for {scan_id}]\n{tb}", file=sys.stderr)
        lines = [line.strip() for line in tb.splitlines() if line.strip()]
        short_err = lines[-1] if lines else str(e)
        
        with get_db_connection() as conn:
            conn.execute(
                "UPDATE scans SET status = 'failed', finished_at = ?, error_code = 'SCANNER_ERROR', error_message = ? WHERE id = ?",
                (utc_now_iso(), short_err[:300], scan_id)
            )
            conn.commit()

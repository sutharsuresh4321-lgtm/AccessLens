import json
import uuid
from typing import List, Optional
from contextlib import asynccontextmanager
from fastapi import FastAPI, BackgroundTasks, HTTPException, Query, status, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response

from backend.config import settings
from backend.database import init_db, get_db_connection, utc_now_iso
from backend.models import (
    ScanCreateRequest, ScanCreateResponse, ScanDetailResponse,
    IssueItem, ScannedPageInfo, ScanSummary, RemediationRequest,
    RemediationResponse, RescanComparisonResponse, ReportExportRequest
)
from backend.security.ssrf import validate_url_security
from backend.scanner import run_scan_job
from backend.ai_engine import generate_ai_remediation
from backend.reports import build_pdf_report
from backend.taxonomy import calculate_pour_scores, get_taxonomy_entry
from backend.dual_agents import generate_dual_agent_remediation, answer_ask_accesslens_chat
from backend.lighthouse_audit import build_fallback_lighthouse_from_issues
from backend.contrast_utils import analyze_contrast_from_failure_summary
from backend.snippet_auditor import audit_code_snippet, enhance_accessibility_prompt
from backend.models import (
    ChatRequest, ChatResponse,
    SnippetAuditRequest, SnippetAuditResponse,
    PromptEnhanceRequest, PromptEnhanceResponse
)

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield

app = FastAPI(
    title=settings.APP_NAME,
    description="AI-Powered Web Accessibility Auditor and Remediation Assistant REST API",
    version="1.0.0",
    lifespan=lifespan
)

# Enable CORS for local Vite development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def make_error_envelope(code: str, message: str, status_code: int = 400):
    return JSONResponse(
        status_code=status_code,
        content={"error": {"code": code, "message": message, "request_id": str(uuid.uuid4())}}
    )

# ----------------- Scans Endpoints -----------------

@app.post(
    f"{settings.API_V1_PREFIX}/scans",
    status_code=status.HTTP_202_ACCEPTED,
    response_model=ScanCreateResponse
)
def create_scan(req: ScanCreateRequest, background_tasks: BackgroundTasks):
    is_valid, error_msg = validate_url_security(req.url, allow_test_fixtures=settings.ALLOW_TEST_FIXTURES)
    if not is_valid:
        return make_error_envelope("POLICY_VIOLATION", error_msg or "URL violates scan policy", 400)

    scan_id = str(uuid.uuid4())
    now_str = utc_now_iso()

    with get_db_connection() as conn:
        conn.execute("""
            INSERT INTO scans (id, submitted_url, status, created_at)
            VALUES (?, ?, 'queued', ?)
        """, (scan_id, req.url.strip(), now_str))
        conn.commit()

    vp_w = req.viewport.width if req.viewport else settings.DEFAULT_VIEWPORT_WIDTH
    vp_h = req.viewport.height if req.viewport else settings.DEFAULT_VIEWPORT_HEIGHT

    background_tasks.add_task(run_scan_job, scan_id, req.url.strip(), vp_w, vp_h)

    return ScanCreateResponse(
        id=scan_id,
        status="queued",
        status_url=f"{settings.API_V1_PREFIX}/scans/{scan_id}",
        submitted_url=req.url.strip(),
        created_at=now_str
    )

@app.get(f"{settings.API_V1_PREFIX}/scans")
def list_scans(limit: int = Query(default=20, ge=1, le=100)):
    with get_db_connection() as conn:
        cursor = conn.execute(
            "SELECT id, submitted_url, status, created_at, finished_at, error_code, baseline_scan_id FROM scans ORDER BY created_at DESC LIMIT ?",
            (limit,)
        )
        rows = cursor.fetchall()
        items = [dict(r) for r in rows]
    return {"items": items, "total": len(items)}

@app.get(f"{settings.API_V1_PREFIX}/scans/{{scan_id}}")
def get_scan_status(scan_id: str):
    with get_db_connection() as conn:
        c = conn.execute("SELECT * FROM scans WHERE id = ?", (scan_id,))
        scan_row = c.fetchone()
        if not scan_row:
            return make_error_envelope("NOT_FOUND", f"Scan {scan_id} not found", 404)

        # Scanned page
        cp = conn.execute("SELECT * FROM scanned_pages WHERE scan_id = ?", (scan_id,))
        page_row = cp.fetchone()
        page_info = dict(page_row) if page_row else None

        # Count issues for summary
        ci = conn.execute(
            "SELECT rule_id, impact, description, help_url, selector, manual_review FROM accessibility_issues WHERE scan_id = ?",
            (scan_id,),
        )
        issues_rows = [dict(r) for r in ci.fetchall()]

        # Fetch persisted Lighthouse multi-category report if present
        clh = conn.execute("SELECT report_json FROM lighthouse_reports WHERE scan_id = ?", (scan_id,))
        lh_row = clh.fetchone()

    crit = sum(1 for r in issues_rows if r["impact"] == "critical")
    ser = sum(1 for r in issues_rows if r["impact"] == "serious")
    mod = sum(1 for r in issues_rows if r["impact"] == "moderate")
    minr = sum(1 for r in issues_rows if r["impact"] == "minor")
    man = sum(1 for r in issues_rows if r["manual_review"] == 1)

    pour_metrics = calculate_pour_scores(issues_rows)

    summary = ScanSummary(
        total_issues=len(issues_rows),
        critical=crit,
        serious=ser,
        moderate=mod,
        minor=minr,
        manual_review_items=man,
        overall_score=pour_metrics["overall_score"],
        principle_scores=pour_metrics["principle_scores"],
        user_group_scores=pour_metrics["user_group_scores"],
        user_group_counts=pour_metrics["user_group_counts"]
    ) if scan_row["status"] == "completed" else None

    lighthouse_data = None
    if scan_row["status"] == "completed":
        if lh_row and lh_row["report_json"]:
            try:
                lighthouse_data = json.loads(lh_row["report_json"])
            except Exception:
                lighthouse_data = None
        if lighthouse_data is None:
            target_url = page_info["final_url"] if page_info else scan_row["submitted_url"]
            lighthouse_data = build_fallback_lighthouse_from_issues(target_url, issues_rows)

    limitations = [
        "Automated accessibility scanning tests only a subset of WCAG 2.1/2.2 success criteria.",
        "Zero automated violations does not imply or certify full WCAG conformance.",
        "Human testing with keyboard, screen readers, and real users with disabilities is essential."
    ]

    return {
        "id": scan_row["id"],
        "submitted_url": scan_row["submitted_url"],
        "status": scan_row["status"],
        "created_at": scan_row["created_at"],
        "started_at": scan_row["started_at"],
        "finished_at": scan_row["finished_at"],
        "error_code": scan_row["error_code"],
        "error_message": scan_row["error_message"],
        "baseline_scan_id": scan_row["baseline_scan_id"],
        "page": page_info,
        "summary": summary.model_dump() if summary else None,
        "lighthouse": lighthouse_data,
        "limitations": limitations
    }

@app.get(f"{settings.API_V1_PREFIX}/scans/{{scan_id}}/issues")
def get_scan_issues(
    scan_id: str,
    impact: Optional[str] = Query(None),
    rule_id: Optional[str] = Query(None),
    limit: int = Query(default=100, ge=1, le=500)
):
    query = "SELECT * FROM accessibility_issues WHERE scan_id = ?"
    params = [scan_id]

    if impact:
        query += " AND impact = ?"
        params.append(impact.lower())
    if rule_id:
        query += " AND rule_id = ?"
        params.append(rule_id)

    query += " ORDER BY created_at ASC LIMIT ?"
    params.append(limit)

    with get_db_connection() as conn:
        cursor = conn.execute(query, tuple(params))
        rows = cursor.fetchall()
        
    items = []
    for r in rows:
        d = dict(r)
        d["wcag_tags"] = json.loads(d["wcag_tags_json"])
        d["manual_review"] = bool(d["manual_review"])
        # Enrich with POUR taxonomy, real-life scenario, and user groups
        tax = get_taxonomy_entry(d["rule_id"])
        d["taxonomy"] = tax
        if "contrast" in d["rule_id"]:
            d["contrast_analysis"] = analyze_contrast_from_failure_summary(d.get("failure_summary") or "")
        items.append(d)

    return {"items": items, "total": len(items)}

# ----------------- AI Remediation Endpoints -----------------

@app.post(f"{settings.API_V1_PREFIX}/issues/{{issue_id}}/remediation", response_model=RemediationResponse)
async def request_issue_remediation(issue_id: str, req: RemediationRequest):
    with get_db_connection() as conn:
        ci = conn.execute("SELECT * FROM accessibility_issues WHERE id = ?", (issue_id,))
        issue = ci.fetchone()
        if not issue:
            return make_error_envelope("NOT_FOUND", f"Issue {issue_id} not found", 404)

        # Check existing suggestion
        cs = conn.execute("SELECT * FROM remediation_suggestions WHERE issue_id = ?", (issue_id,))
        existing = cs.fetchone()
        if existing:
            ed = dict(existing)
            return RemediationResponse(
                id=ed["id"],
                issue_id=ed["issue_id"],
                scan_id=ed["scan_id"],
                provider=ed["provider"],
                model=ed["model"],
                status=ed["status"],
                explanation=ed["explanation"],
                why_it_matters=ed["why_it_matters"],
                suggested_action=ed["suggested_action"],
                code_language=ed["code_language"],
                before_snippet=ed["before_snippet"],
                after_snippet=ed["after_snippet"],
                caveats=ed["caveats"],
                manual_review_needed=bool(ed["manual_review_needed"]),
                created_at=ed["created_at"]
            )

    try:
        tags = json.loads(issue["wcag_tags_json"])
        ai_result = await generate_dual_agent_remediation(
            rule_id=issue["rule_id"],
            description=issue["description"],
            selector=issue["selector"],
            html_snippet=issue["html_snippet"],
            failure_summary=issue["failure_summary"] or "",
            wcag_tags=tags
        )
    except ValueError as ve:
        return make_error_envelope("AI_CONFIG_ERROR", str(ve), 503)
    except Exception as e:
        return make_error_envelope("AI_GENERATION_FAILED", f"AI remediation failed: {str(e)}", 500)

    suggestion_id = str(uuid.uuid4())
    now_str = utc_now_iso()
    pdata = ai_result["solution"]

    with get_db_connection() as conn:
        conn.execute("""
            INSERT INTO remediation_suggestions (
                id, issue_id, scan_id, provider, model, status, explanation, why_it_matters,
                suggested_action, code_language, before_snippet, after_snippet, caveats,
                manual_review_needed, created_at
            ) VALUES (?, ?, ?, ?, ?, 'ready', ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            suggestion_id, issue_id, issue["scan_id"], ai_result["provider"], ai_result["model"],
            pdata["explanation"], pdata["why_it_matters"], pdata["suggested_action"],
            pdata.get("code_language", "html"), pdata.get("before_snippet"), pdata.get("after_snippet"),
            pdata.get("caveats"), 1 if pdata.get("manual_review_needed") else 0, now_str
        ))
        conn.commit()

    return RemediationResponse(
        id=suggestion_id,
        issue_id=issue_id,
        scan_id=issue["scan_id"],
        provider=ai_result["provider"],
        model=ai_result["model"],
        status="ready",
        explanation=pdata["explanation"],
        why_it_matters=pdata["why_it_matters"],
        suggested_action=pdata["suggested_action"],
        code_language=pdata.get("code_language", "html"),
        before_snippet=pdata.get("before_snippet"),
        after_snippet=pdata.get("after_snippet"),
        framework_variants=pdata.get("framework_variants", {}),
        testing_steps=pdata.get("testing_steps"),
        caveats=pdata.get("caveats"),
        manual_review_needed=bool(pdata.get("manual_review_needed", True)),
        verification_status=pdata.get("verification_status", "verified"),
        verification_reason=pdata.get("verification_reason"),
        created_at=now_str
    )

# ----------------- Ask AccessLens RAG Chat Endpoint -----------------

@app.post(f"{settings.API_V1_PREFIX}/chat", response_model=ChatResponse)
def ask_accesslens(req: ChatRequest):
    result = answer_ask_accesslens_chat(req.question)
    return ChatResponse(
        answer=result["answer"],
        citations=result["citations"],
        found=result["found"]
    )

@app.post(f"{settings.API_V1_PREFIX}/audit/snippet", response_model=SnippetAuditResponse)
def audit_snippet_endpoint(req: SnippetAuditRequest):
    return audit_code_snippet(req.code, req.framework)

@app.post(f"{settings.API_V1_PREFIX}/prompt/enhance", response_model=PromptEnhanceResponse)
def enhance_prompt_endpoint(req: PromptEnhanceRequest):
    return enhance_accessibility_prompt(req.prompt, req.target_stack)

# ----------------- Rescan & Diff Endpoints -----------------

@app.post(f"{settings.API_V1_PREFIX}/scans/{{scan_id}}/rescan", status_code=status.HTTP_202_ACCEPTED)
def rescan_target(scan_id: str, background_tasks: BackgroundTasks):
    with get_db_connection() as conn:
        c = conn.execute("SELECT * FROM scans WHERE id = ?", (scan_id,))
        baseline = c.fetchone()
        if not baseline:
            return make_error_envelope("NOT_FOUND", f"Baseline scan {scan_id} not found", 404)

        target_url = baseline["submitted_url"]
        is_valid, error_msg = validate_url_security(target_url, allow_test_fixtures=settings.ALLOW_TEST_FIXTURES)
        if not is_valid:
            return make_error_envelope("POLICY_VIOLATION", f"Target no longer passes policy: {error_msg}", 400)

        new_scan_id = str(uuid.uuid4())
        now_str = utc_now_iso()

        conn.execute("""
            INSERT INTO scans (id, submitted_url, status, created_at, baseline_scan_id)
            VALUES (?, ?, 'queued', ?, ?)
        """, (new_scan_id, target_url, now_str, scan_id))
        conn.commit()

    background_tasks.add_task(
        run_scan_job,
        new_scan_id,
        target_url,
        settings.DEFAULT_VIEWPORT_WIDTH,
        settings.DEFAULT_VIEWPORT_HEIGHT
    )

    return {
        "id": new_scan_id,
        "baseline_scan_id": scan_id,
        "status": "queued",
        "status_url": f"{settings.API_V1_PREFIX}/scans/{new_scan_id}"
    }

@app.get(f"{settings.API_V1_PREFIX}/scans/{{scan_id}}/compare/{{baseline_id}}")
def compare_scans(scan_id: str, baseline_id: str):
    with get_db_connection() as conn:
        # Fetch current issues
        cur = conn.execute("SELECT * FROM accessibility_issues WHERE scan_id = ?", (scan_id,))
        current_rows = [dict(r) for r in cur.fetchall()]

        # Fetch baseline issues
        base = conn.execute("SELECT * FROM accessibility_issues WHERE scan_id = ?", (baseline_id,))
        baseline_rows = [dict(r) for r in base.fetchall()]

    baseline_fps = {r["fingerprint"]: r for r in baseline_rows}
    current_fps = {r["fingerprint"]: r for r in current_rows}

    resolved = [v for k, v in baseline_fps.items() if k not in current_fps]
    new_issues = [v for k, v in current_fps.items() if k not in baseline_fps]
    recurring = [v for k, v in current_fps.items() if k in baseline_fps]

    return {
        "baseline_scan_id": baseline_id,
        "current_scan_id": scan_id,
        "resolved_count": len(resolved),
        "recurring_count": len(recurring),
        "new_count": len(new_issues),
        "resolved_issues": resolved,
        "recurring_issues": recurring,
        "new_issues": new_issues,
        "uncertainty_note": (
            "Comparisons assume consistent page state and viewport. Dynamic DOM elements, "
            "responsive changes, or network timing can produce differing findings unrelated to code fixes."
        )
    }

# ----------------- Reports Export Endpoints -----------------

@app.post(f"{settings.API_V1_PREFIX}/scans/{{scan_id}}/reports")
def export_report(scan_id: str, req: ReportExportRequest):
    with get_db_connection() as conn:
        cs = conn.execute("SELECT * FROM scans WHERE id = ?", (scan_id,))
        scan_row = cs.fetchone()
        if not scan_row:
            return make_error_envelope("NOT_FOUND", f"Scan {scan_id} not found", 404)

        if scan_row["status"] != "completed":
            return make_error_envelope("CONFLICT", f"Scan is {scan_row['status']}, report only available when completed", 409)

        ci = conn.execute("SELECT * FROM accessibility_issues WHERE scan_id = ?", (scan_id,))
        issues_rows = [dict(r) for r in ci.fetchall()]
        for r in issues_rows:
            r["wcag_tags"] = json.loads(r["wcag_tags_json"])

        cai = conn.execute("SELECT * FROM remediation_suggestions WHERE scan_id = ?", (scan_id,))
        ai_rows = [dict(r) for r in cai.fetchall()]

    scan_data = dict(scan_row)
    scan_data["summary"] = {
        "total_issues": len(issues_rows),
        "critical": sum(1 for r in issues_rows if r["impact"] == "critical"),
        "serious": sum(1 for r in issues_rows if r["impact"] == "serious"),
        "moderate": sum(1 for r in issues_rows if r["impact"] == "moderate"),
        "minor": sum(1 for r in issues_rows if r["impact"] == "minor"),
        "manual_review_items": sum(1 for r in issues_rows if r["manual_review"] == 1),
    }

    if req.format.lower() == "json":
        full_report = {
            "application": settings.APP_NAME,
            "scan": scan_data,
            "issues": issues_rows,
            "ai_remediations": ai_rows,
            "compliance_disclaimer": (
                "Automated accessibility tools test only a partial subset of WCAG criteria. "
                "This report does NOT constitute official conformance certification."
            )
        }
        return JSONResponse(
            content=full_report,
            headers={"Content-Disposition": f"attachment; filename=accesslens_report_{scan_id}.json"}
        )

    elif req.format.lower() == "pdf":
        pdf_bytes = build_pdf_report(scan_data, issues_rows, ai_rows)
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename=accesslens_report_{scan_id}.pdf"}
        )

    return make_error_envelope("UNSUPPORTED_FORMAT", "Allowed formats: json, pdf", 422)
from pathlib import Path
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

FRONTEND_DIST = (
    Path(__file__).resolve().parent.parent
    / "frontend"
    / "dist"
)

if FRONTEND_DIST.exists():

    assets_dir = FRONTEND_DIST / "assets"

    if assets_dir.exists():
        app.mount(
            "/assets",
            StaticFiles(directory=assets_dir),
            name="assets"
        )

    @app.get("/{full_path:path}")
    async def serve_react_app(full_path: str):
        requested = FRONTEND_DIST / full_path

        if full_path and requested.is_file():
            return FileResponse(requested)

        return FileResponse(FRONTEND_DIST / "index.html")
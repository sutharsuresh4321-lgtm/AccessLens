import pytest
import os
import time
import threading
import http.server
import socketserver
from fastapi.testclient import TestClient
from backend.main import app
from backend.config import settings
from backend.database import init_db, get_db_connection
from backend.scanner import run_scan_job

FIXTURES_PORT = 9876

class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass # suppress console logging

@pytest.fixture(scope="module")
def fixture_server():
    fixtures_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "fixtures"))
    os.chdir(fixtures_dir)
    handler = QuietHandler
    httpd = socketserver.TCPServer(("127.0.0.1", FIXTURES_PORT), handler)
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    yield f"http://127.0.0.1:{FIXTURES_PORT}"
    httpd.shutdown()

def test_full_scanner_and_rescan_workflow(fixture_server):
    settings.ALLOW_TEST_FIXTURES = True
    init_db()

    # 1. Scan Inaccessible Page
    scan_id_1 = "test-scan-inaccessible"
    target_url = f"{fixture_server}/inaccessible.html"
    
    with get_db_connection() as conn:
        conn.execute("INSERT OR REPLACE INTO scans (id, submitted_url, status, created_at) VALUES (?, ?, 'queued', '2026-10-17T00:00:00Z')", (scan_id_1, target_url))
        conn.commit()

    # Run scanner directly
    run_scan_job(scan_id_1, target_url, 1366, 768)

    with get_db_connection() as conn:
        c = conn.execute("SELECT status, error_code FROM scans WHERE id = ?", (scan_id_1,))
        row = c.fetchone()
        assert row["status"] == "completed", f"Scan 1 failed with error: {row['error_code']}"

        issues = conn.execute("SELECT * FROM accessibility_issues WHERE scan_id = ?", (scan_id_1,)).fetchall()
        assert len(issues) > 0, "Expected accessibility violations on inaccessible page"
        rule_ids = [i["rule_id"] for i in issues]
        assert any("image-alt" in r for r in rule_ids)
        assert any("button-name" in r for r in rule_ids)

    # 2. Test AI Remediation on an issue
    with TestClient(app) as client:
        first_issue = issues[0]
        resp = client.post(f"/api/v1/issues/{first_issue['id']}/remediation", json={"detail_level": "concise"})
        assert resp.status_code == 200
        ai_data = resp.json()
        assert ai_data["status"] == "ready"
        assert ai_data["suggested_action"] != ""
        assert "advisory" in ai_data["advisory_warning"].lower()

    # 3. Test Report Exports (JSON & PDF)
    with TestClient(app) as client:
        # JSON Report
        json_resp = client.post(f"/api/v1/scans/{scan_id_1}/reports", json={"format": "json"})
        assert json_resp.status_code == 200
        json_data = json_resp.json()
        assert json_data["application"] == "AccessLens"
        assert "compliance_disclaimer" in json_data

        # PDF Report
        pdf_resp = client.post(f"/api/v1/scans/{scan_id_1}/reports", json={"format": "pdf"})
        assert pdf_resp.status_code == 200
        assert pdf_resp.headers["content-type"] == "application/pdf"
        assert len(pdf_resp.content) > 1000 # Valid generated PDF binary

    # 4. Scan Remediated Page and perform Rescan Comparison
    scan_id_2 = "test-scan-remediated"
    target_url_2 = f"{fixture_server}/inaccessible_remediated.html"
    
    with get_db_connection() as conn:
        conn.execute("INSERT OR REPLACE INTO scans (id, submitted_url, status, created_at, baseline_scan_id) VALUES (?, ?, 'queued', '2026-10-17T00:00:00Z', ?)", (scan_id_2, target_url_2, scan_id_1))
        conn.commit()

    run_scan_job(scan_id_2, target_url_2, 1366, 768)

    with TestClient(app) as client:
        cmp_resp = client.get(f"/api/v1/scans/{scan_id_2}/compare/{scan_id_1}")
        assert cmp_resp.status_code == 200
        cmp_data = cmp_resp.json()
        assert cmp_data["resolved_count"] >= 1, "Expected at least 1 resolved issue after remediation"
        assert "uncertainty_note" in cmp_data

def test_clean_accessible_page(fixture_server):
    settings.ALLOW_TEST_FIXTURES = True
    init_db()

    scan_id = "test-scan-clean"
    target_url = f"{fixture_server}/accessible_clean.html"
    
    with get_db_connection() as conn:
        conn.execute("INSERT OR REPLACE INTO scans (id, submitted_url, status, created_at) VALUES (?, ?, 'queued', '2026-10-17T00:00:00Z')", (scan_id, target_url))
        conn.commit()

    run_scan_job(scan_id, target_url, 1366, 768)

    with get_db_connection() as conn:
        c = conn.execute("SELECT status FROM scans WHERE id = ?", (scan_id,))
        row = c.fetchone()
        assert row["status"] == "completed"

        issues = conn.execute("SELECT * FROM accessibility_issues WHERE scan_id = ?", (scan_id,)).fetchall()
        assert len(issues) == 0, "Clean accessible fixture should have 0 violations"

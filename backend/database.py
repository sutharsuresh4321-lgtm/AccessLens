import sqlite3
import json
import os
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
from backend.config import settings

def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()

def get_db_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(settings.SQLITE_FILE)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn

def init_db():
    with get_db_connection() as conn:
        conn.execute("""
        CREATE TABLE IF NOT EXISTS scans (
            id TEXT PRIMARY KEY,
            user_id TEXT,
            submitted_url TEXT NOT NULL,
            status TEXT NOT NULL,
            created_at TEXT NOT NULL,
            started_at TEXT,
            finished_at TEXT,
            error_code TEXT,
            error_message TEXT,
            baseline_scan_id TEXT,
            FOREIGN KEY (baseline_scan_id) REFERENCES scans (id) ON DELETE SET NULL
        );
        """)

        conn.execute("""
        CREATE TABLE IF NOT EXISTS scanned_pages (
            id TEXT PRIMARY KEY,
            scan_id TEXT NOT NULL,
            final_url TEXT NOT NULL,
            title TEXT,
            viewport_width INTEGER,
            viewport_height INTEGER,
            browser_version TEXT,
            engine_version TEXT,
            created_at TEXT NOT NULL,
            FOREIGN KEY (scan_id) REFERENCES scans (id) ON DELETE CASCADE
        );
        """)

        conn.execute("""
        CREATE TABLE IF NOT EXISTS accessibility_issues (
            id TEXT PRIMARY KEY,
            page_id TEXT NOT NULL,
            scan_id TEXT NOT NULL,
            rule_id TEXT NOT NULL,
            impact TEXT NOT NULL,
            description TEXT NOT NULL,
            help_url TEXT,
            wcag_tags_json TEXT NOT NULL,
            selector TEXT NOT NULL,
            html_snippet TEXT NOT NULL,
            failure_summary TEXT,
            manual_review INTEGER NOT NULL DEFAULT 0,
            fingerprint TEXT NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY (page_id) REFERENCES scanned_pages (id) ON DELETE CASCADE,
            FOREIGN KEY (scan_id) REFERENCES scans (id) ON DELETE CASCADE
        );
        """)

        conn.execute("""
        CREATE TABLE IF NOT EXISTS remediation_suggestions (
            id TEXT PRIMARY KEY,
            issue_id TEXT NOT NULL,
            scan_id TEXT NOT NULL,
            provider TEXT NOT NULL,
            model TEXT NOT NULL,
            status TEXT NOT NULL,
            explanation TEXT NOT NULL,
            why_it_matters TEXT NOT NULL,
            suggested_action TEXT NOT NULL,
            code_language TEXT,
            before_snippet TEXT,
            after_snippet TEXT,
            caveats TEXT,
            manual_review_needed INTEGER NOT NULL DEFAULT 1,
            created_at TEXT NOT NULL,
            FOREIGN KEY (issue_id) REFERENCES accessibility_issues (id) ON DELETE CASCADE,
            FOREIGN KEY (scan_id) REFERENCES scans (id) ON DELETE CASCADE
        );
        """)

        conn.execute("""
        CREATE TABLE IF NOT EXISTS reports (
            id TEXT PRIMARY KEY,
            scan_id TEXT NOT NULL,
            format TEXT NOT NULL,
            file_path TEXT,
            created_at TEXT NOT NULL,
            FOREIGN KEY (scan_id) REFERENCES scans (id) ON DELETE CASCADE
        );
        """)

        conn.execute("""
        CREATE TABLE IF NOT EXISTS lighthouse_reports (
            scan_id TEXT PRIMARY KEY,
            report_json TEXT NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY (scan_id) REFERENCES scans (id) ON DELETE CASCADE
        );
        """)

        conn.commit()

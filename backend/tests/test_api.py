import pytest
import os
import io
from fastapi.testclient import TestClient
from backend.main import app
from backend.config import settings
from backend.database import init_db

@pytest.fixture(autouse=True)
def setup_settings():
    settings.ALLOW_TEST_FIXTURES = True
    init_db()

def test_create_scan_policy_blocked():
    with TestClient(app) as client:
        # Without allow_test_fixtures it should block localhost
        settings.ALLOW_TEST_FIXTURES = False
        resp = client.post("/api/v1/scans", json={"url": "http://127.0.0.1:8000/inaccessible.html"})
        assert resp.status_code == 400
        data = resp.json()
        assert "error" in data
        assert data["error"]["code"] == "POLICY_VIOLATION"

def test_create_scan_invalid_scheme():
    with TestClient(app) as client:
        resp = client.post("/api/v1/scans", json={"url": "javascript:alert(1)"})
        assert resp.status_code == 400
        data = resp.json()
        assert "error" in data
        assert data["error"]["code"] == "POLICY_VIOLATION"

def test_get_scan_not_found():
    with TestClient(app) as client:
        resp = client.get("/api/v1/scans/non-existent-uuid")
        assert resp.status_code == 404
        data = resp.json()
        assert data["error"]["code"] == "NOT_FOUND"

def test_list_scans():
    with TestClient(app) as client:
        resp = client.get("/api/v1/scans?limit=10")
        assert resp.status_code == 200
        data = resp.json()
        assert "items" in data
        assert "total" in data

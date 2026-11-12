import pytest
from backend.security.ssrf import validate_url_security

def test_reject_unsupported_schemes():
    bad_urls = [
        "ftp://example.com",
        "file:///etc/passwd",
        "javascript:alert(1)",
        "data:text/html,<h1>Hello</h1>",
        "gopher://evil.com",
        "ssh://git@github.com",
    ]
    for u in bad_urls:
        valid, msg = validate_url_security(u)
        assert not valid, f"Should reject {u}"
        assert "scheme" in msg.lower() or "unsupported" in msg.lower()

def test_reject_userinfo_credentials():
    url = "https://admin:secret@example.com/dashboard"
    valid, msg = validate_url_security(url)
    assert not valid
    assert "userinfo" in msg.lower() or "credentials" in msg.lower()

def test_reject_loopback_and_private_hostnames():
    targets = [
        "http://localhost:8000",
        "http://127.0.0.1:8080",
        "http://169.254.169.254/latest/meta-data/",
        "http://metadata.google.internal/computeMetadata/v1/",
    ]
    for t in targets:
        valid, msg = validate_url_security(t, allow_test_fixtures=False)
        assert not valid, f"Should block {t}"
        assert "policy" in msg.lower() or "restricted" in msg.lower() or "blocked" in msg.lower()

def test_allow_test_fixtures_flag():
    valid, msg = validate_url_security("http://127.0.0.1:8080/test", allow_test_fixtures=True)
    assert valid
    assert msg is None

def test_valid_public_url_resolution():
    # Public domain that resolves
    valid, msg = validate_url_security("https://example.com")
    assert valid, f"Expected example.com to pass, got: {msg}"

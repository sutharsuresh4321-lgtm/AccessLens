import pytest
from backend.ai_engine import generate_mock_remediation, AISuggestionPayload

def test_mock_image_alt_remediation():
    payload = generate_mock_remediation(
        rule_id="image-alt",
        html_snippet='<img src="logo.png">',
        failure_summary="Element does not have an alt attribute"
    )
    assert isinstance(payload, AISuggestionPayload)
    assert "alt" in payload.after_snippet
    assert "WCAG 1.1.1" in payload.why_it_matters
    assert payload.manual_review_needed is True

def test_mock_color_contrast_remediation():
    payload = generate_mock_remediation(
        rule_id="color-contrast",
        html_snippet='<span style="color: #ccc;">text</span>',
        failure_summary="Element has insufficient color contrast of 2.1:1"
    )
    assert isinstance(payload, AISuggestionPayload)
    assert "contrast" in payload.explanation.lower()
    assert "WCAG 1.4.3" in payload.why_it_matters
    assert payload.code_language == "css"

def test_mock_button_name_remediation():
    payload = generate_mock_remediation(
        rule_id="button-name",
        html_snippet='<button><svg></svg></button>',
        failure_summary="Element does not have an accessible name"
    )
    assert isinstance(payload, AISuggestionPayload)
    assert "aria-label" in payload.after_snippet or "button" in payload.after_snippet
    assert "WCAG 4.1.2" in payload.why_it_matters

from backend.contrast_utils import analyze_contrast_from_failure_summary, contrast_ratio
from backend.snippet_auditor import audit_code_snippet, enhance_accessibility_prompt


def test_contrast_solver_computes_aa_and_aaa_shades():
    summary = "Element has insufficient color contrast of 2.54 (foreground color: #999999, background color: #ffffff, font size: 12.0pt)"
    res = analyze_contrast_from_failure_summary(summary)
    assert res is not None
    assert res["foreground"] == "#999999"
    assert res["background"] == "#ffffff"
    assert res["passes_aa"] is False
    assert res["suggested_aa_foreground"] is not None
    assert res["suggested_aaa_foreground"] is not None

    # Verify suggested AA hex actually meets >= 4.5:1 against #ffffff
    aa_hex = res["suggested_aa_foreground"].lstrip("#")
    aa_rgb = (int(aa_hex[0:2], 16), int(aa_hex[2:4], 16), int(aa_hex[4:6], 16))
    assert contrast_ratio(aa_rgb, (255, 255, 255)) >= 4.5


def test_snippet_auditor_catches_common_anti_patterns():
    bad_html = """
    <div onclick="go()">Click</div>
    <img src="banner.png">
    <button><svg></svg></button>
    <input type="text" placeholder="Name">
    <a href="/next">click here</a>
    """
    res = audit_code_snippet(bad_html, "html")
    rule_ids = {f["rule_id"] for f in res["findings"]}
    assert "fake-button" in rule_ids
    assert "image-alt" in rule_ids
    assert "button-name" in rule_ids
    assert "label" in rule_ids
    assert "vague-link-text" in rule_ids
    assert res["snippet_score"] < 100


def test_prompt_enhancer_injects_wcag_constraints():
    res = enhance_accessibility_prompt("Build a login form", "React + Tailwind")
    assert "WCAG 2.2" in res["enhanced_prompt"]
    assert len(res["checklist_injected"]) >= 5

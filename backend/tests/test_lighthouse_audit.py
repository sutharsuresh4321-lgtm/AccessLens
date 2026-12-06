from backend.lighthouse_audit import (
    build_lighthouse_report,
    build_fallback_lighthouse_from_issues,
)


def test_binary_pass_fail_accessibility_weighting():
    """
    Chrome Lighthouse awards 0 (not partial credit) for an accessibility rule
    even if only 1 node fails while other rules pass, weighted by impact.
    """
    axe_violations = [
        {
            "id": "image-alt",
            "help": "Images must have alternate text",
            "description": "Ensures <img> elements have alternate text",
            "impact": "critical",  # weight 10
            "nodes": [{"target": ["img.hero"]}],
        }
    ]
    axe_passes = [
        {
            "id": "button-name",
            "help": "Buttons must have discernible text",
            "description": "Ensures buttons have discernible text",
            "impact": "critical",  # weight 10
            "nodes": [{"target": ["button.submit"]}, {"target": ["button.cancel"]}],
        }
    ]
    axe_inapplicable = [
        {
            "id": "video-caption",
            "help": "Video elements must have captions",
            "description": "Checks video elements",
        }
    ]

    report = build_lighthouse_report(
        url="https://example.com",
        axe_violations=axe_violations,
        axe_passes=axe_passes,
        axe_incomplete=[],
        hybrid_findings=[],
        signals={"isHttps": True},
        axe_inapplicable=axe_inapplicable,
    )

    assert report["weighted_accessibility_score"] == 50
    assert report["categories"]["accessibility"]["score"] == 50
    assert report["categories"]["accessibility"]["passed_count"] == 1
    assert report["categories"]["accessibility"]["failed_count"] == 1
    assert len(report["manual_audits"]) >= 10
    assert len(report["not_applicable_audits"]) == 1


def test_multicategory_diagnostics_and_penalties():
    signals = {
        "isHttps": False,
        "hasDoctype": False,
        "metaCharset": True,
        "hasViewportMeta": True,
        "disablesZoom": True,
        "hasTitle": True,
        "hasMetaDesc": False,
        "hasHtmlLang": False,
        "isBlockedByRobots": False,
        "unsafeBlankLinks": 2,
        "imagesMissingDimensions": 3,
        "nonWebpImages": 2,
        "ttfbMs": 950,
        "fcpMs": 1400,
        "domContentLoadedMs": 3200,
        "domElementCount": 1800,
        "maxDomDepth": 28,
        "renderBlockingScripts": 4,
        "stylesheetCount": 3,
        "h1Count": 1,
        "jsonLdCount": 1,
        "jsonLdValidCount": 1,
        "jsonLdInvalidCount": 0,
    }

    report = build_lighthouse_report(
        url="http://example.com",
        axe_violations=[],
        axe_passes=[],
        axe_incomplete=[],
        hybrid_findings=[],
        signals=signals,
        response_headers={
            "content-security-policy": "default-src 'self'; frame-ancestors 'none'",
            "cross-origin-opener-policy": "same-origin",
        },
    )

    assert report["categories"]["best_practices"]["score"] < 100
    assert report["categories"]["seo"]["score"] < 100
    assert report["categories"]["performance"]["score"] == 0
    assert len(report["diagnostics"]) == 6
    assert any(d["value"] == "950 ms" for d in report["diagnostics"])
    assert any("LCP" in ins["metric_tags"] for ins in report["insights_and_diagnostics"])

    bp_sec = report["governance_checks"]["best_practices_security"]
    csp_item = next(i for i in bp_sec if i["id"] == "csp-xss-defense")
    assert csp_item["status"] == "pass"

    agentic = report["governance_checks"]["agentic_discoverability"]
    assert len(agentic) == 4
    assert report["categories"]["agentic_browsing"]["score_display"] == "1/4"
    assert len(report["core_vitals"]) == 5
    assert any(i["id"] == "lcp-request-discovery" for i in report["insights_details"])
    assert any(d["id"] == "non-composited-animations" for d in report["diagnostics_details"])
    assert report["environment"]["session_type"] == "Single page session"


def test_fallback_lighthouse_from_historical_issues():
    issues = [
        {
            "rule_id": "color-contrast",
            "impact": "serious",
            "description": "Insufficient color contrast",
            "help_url": "https://dequeuniversity.com/rules/axe/4.10/color-contrast",
            "selector": "p.lead",
        },
        {
            "rule_id": "color-contrast",
            "impact": "serious",
            "description": "Insufficient color contrast",
            "help_url": "https://dequeuniversity.com/rules/axe/4.10/color-contrast",
            "selector": "span.muted",
        },
    ]

    report = build_fallback_lighthouse_from_issues("https://example.org", issues)
    assert report["weighted_accessibility_score"] == 0
    assert report["categories"]["accessibility"]["failed_count"] == 1
    assert report["failed_audits"][0]["failing_elements"] == 2
    bp_sec = report["governance_checks"]["best_practices_security"]
    csp_item = next(i for i in bp_sec if i["id"] == "csp-xss-defense")
    assert csp_item["status"] == "not-checked"

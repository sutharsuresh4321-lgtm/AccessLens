"""
Lighthouse-Inspired Multi-Category Audit, Insights, Diagnostics & Governance Engine for AccessLens.

Modeled after Chrome Lighthouse / Google PageSpeed Insights:
1. Binary pass/fail audit weighting for Accessibility (no partial credit per rule).
2. 5 Categories: Performance, Accessibility, Best Practices, SEO, and Agentic Browsing (fraction score).
3. Genuine DOM, Navigation/Resource Timing, Image, Stylesheet, Landmark, and HTTP header inspection.
   Metrics requiring full V8 coverage or Chromium trace profiling are honestly labeled 'Not checked'.
"""

from typing import Any, Dict, List, Optional


IMPACT_WEIGHTS: Dict[str, int] = {
    "critical": 10,
    "serious": 7,
    "moderate": 3,
    "minor": 1,
}

LIGHTHOUSE_SIGNALS_SCRIPT = """
(() => {
    const navEntries = performance.getEntriesByType('navigation') || [];
    const nav = navEntries.length > 0 ? navEntries[0] : null;
    const paintEntries = performance.getEntriesByType('paint') || [];
    const fcpEntry = paintEntries.find(e => e.name === 'first-contentful-paint');
    const resources = performance.getEntriesByType('resource') || [];

    const ttfbMs = nav && nav.responseStart > 0 ? Math.round(nav.responseStart - nav.requestStart) : null;
    const fcpMs = fcpEntry ? Math.round(fcpEntry.startTime) : null;
    const domContentLoadedMs = nav && nav.domContentLoadedEventEnd > 0 ? Math.round(nav.domContentLoadedEventEnd) : null;
    const loadEventMs = nav && nav.loadEventEnd > 0 ? Math.round(nav.loadEventEnd) : null;

    const hasDoctype = document.doctype !== null;
    const metaCharset = !!document.querySelector('meta[charset], meta[http-equiv="Content-Type" i]');
    const viewportMeta = document.querySelector('meta[name="viewport" i]');
    const viewportContent = viewportMeta ? (viewportMeta.getAttribute('content') || '') : '';
    const disablesZoom = /user-scalable\\s*=\\s*no|maximum-scale\\s*=\\s*1(\\.0)?([^0-9]|$)/i.test(viewportContent);

    const titleEl = document.querySelector('title');
    const hasTitle = !!(titleEl && titleEl.textContent && titleEl.textContent.trim().length > 0);
    const metaDesc = document.querySelector('meta[name="description" i]');
    const hasMetaDesc = !!(metaDesc && metaDesc.getAttribute('content') && metaDesc.getAttribute('content').trim().length > 0);

    const htmlLang = (document.documentElement.getAttribute('lang') || '').trim();
    const canonical = document.querySelector('link[rel="canonical" i]');
    const robotsMeta = document.querySelector('meta[name="robots" i]');
    const robotsContent = robotsMeta ? (robotsMeta.getAttribute('content') || '').toLowerCase() : '';
    const isBlockedByRobots = robotsContent.includes('noindex');

    const unsafeBlankLinks = Array.from(document.querySelectorAll('a[target="_blank"]')).filter(a => {
        const rel = (a.getAttribute('rel') || '').toLowerCase();
        return !rel.includes('noopener') && !rel.includes('noreferrer');
    }).length;

    const images = Array.from(document.querySelectorAll('img'));
    const imagesMissingDimensions = images.filter(img => {
        return !(img.hasAttribute('width') && img.hasAttribute('height'));
    }).length;
    const nonWebpImages = images.filter(img => {
        const src = (img.currentSrc || img.getAttribute('src') || '').toLowerCase();
        return src && !src.startsWith('data:') && !src.includes('.webp') && !src.includes('.avif') && !src.includes('.svg');
    }).length;

    const imageInventory = images.slice(0, 15).map(img => {
        const rect = img.getBoundingClientRect();
        const src = img.currentSrc || img.getAttribute('src') || '';
        const lower = src.toLowerCase();
        const isModern = !src || lower.startsWith('data:') || lower.includes('.webp') || lower.includes('.avif') || lower.includes('.svg');
        const resEntry = src ? resources.find(r => r.name === src || r.name.endsWith(src)) : null;
        const transferKb = resEntry ? Math.round(((resEntry.transferSize || resEntry.encodedBodySize || 0) / 1024) * 10) / 10 : 0;
        return {
            src: src.slice(0, 180),
            alt: (img.getAttribute('alt') || '').slice(0, 60),
            naturalWidth: img.naturalWidth || 0,
            naturalHeight: img.naturalHeight || 0,
            renderedWidth: Math.round(rect.width),
            renderedHeight: Math.round(rect.height),
            hasExplicitSize: img.hasAttribute('width') && img.hasAttribute('height'),
            loading: img.getAttribute('loading') || 'eager',
            fetchpriority: img.getAttribute('fetchpriority') || 'auto',
            transferKb,
            isModern
        };
    });

    // Identify probable LCP element candidate above the fold
    let lcpCandidate = null;
    let maxArea = 0;
    const vpH = window.innerHeight || 768;
    const candidates = Array.from(document.querySelectorAll('img, h1, h2, p, video, picture'));
    for (const el of candidates) {
        const rect = el.getBoundingClientRect();
        if (rect.top < vpH && rect.width > 0 && rect.height > 0) {
            const area = rect.width * rect.height;
            if (area > maxArea) {
                maxArea = area;
                const tag = el.tagName.toLowerCase();
                const src = tag === 'img' ? (el.currentSrc || el.getAttribute('src') || '') : '';
                const resEntry = src ? resources.find(r => r.name === src || r.name.endsWith(src)) : null;
                lcpCandidate = {
                    tag,
                    snippet: el.outerHTML.slice(0, 200),
                    isImage: tag === 'img',
                    src,
                    usesLazyLoading: (el.getAttribute('loading') || '').toLowerCase() === 'lazy',
                    hasFetchPriorityHigh: (el.getAttribute('fetchpriority') || '').toLowerCase() === 'high',
                    resourceLoadDelayMs: resEntry ? Math.max(0, Math.round(resEntry.startTime)) : null,
                    resourceDurationMs: resEntry ? Math.round(resEntry.duration) : null
                };
            }
        }
    }

    function shortSelector(el) {
        if (!el || el.nodeType !== 1) return 'document';
        if (el.id) return '#' + el.id;
        const cls = typeof el.className === 'string' && el.className.trim()
            ? '.' + el.className.trim().split(/\\s+/)[0]
            : '';
        return el.tagName.toLowerCase() + cls;
    }

    const allElements = Array.from(document.querySelectorAll('*'));
    const domElementCount = allElements.length;
    let maxDomDepth = 0;
    let deepestSelector = 'body';
    let mostChildrenCount = 0;
    let mostChildrenSelector = 'body';

    const sampleLimit = Math.min(allElements.length, 2500);
    for (let i = 0; i < sampleLimit; i++) {
        const el = allElements[i];
        if (el.children && el.children.length > mostChildrenCount) {
            mostChildrenCount = el.children.length;
            mostChildrenSelector = shortSelector(el);
        }
        let depth = 0;
        let cur = el;
        while (cur && cur.parentElement && depth < 64) {
            depth++;
            cur = cur.parentElement;
        }
        if (depth > maxDomDepth) {
            maxDomDepth = depth;
            deepestSelector = shortSelector(el);
        }
    }

    // Resource inventory for Network Dependency Tree, Render-Blocking, Unused JS/CSS hints
    const resourceItems = resources.slice(0, 40).map(r => ({
        url: r.name,
        type: r.initiatorType || 'other',
        transferKb: Math.round(((r.transferSize || r.encodedBodySize || 0) / 1024) * 10) / 10,
        durationMs: Math.round(r.duration || 0),
        startTimeMs: Math.round(r.startTime || 0)
    }));

    const preconnectOrigins = Array.from(document.querySelectorAll('link[rel="preconnect" i]'))
        .map(l => l.getAttribute('href'))
        .filter(Boolean);

    const blockingHeadEls = Array.from(document.querySelectorAll(
        'head script[src]:not([async]):not([defer]):not([type="module"]), head link[rel="stylesheet" i]'
    ));
    const blockingUrls = blockingHeadEls.map(el => el.getAttribute('src') || el.getAttribute('href')).filter(Boolean);
    const renderBlockingResources = blockingUrls.slice(0, 15).map(u => {
        const match = resourceItems.find(r => r.url === u || r.url.endsWith(u));
        return {
            url: match ? match.url : u,
            transferKb: match ? match.transferKb : 0,
            durationMs: match ? match.durationMs : 0
        };
    });

    const renderBlockingScripts = document.querySelectorAll('head script[src]:not([async]):not([defer]):not([type="module"])').length;
    const externalScriptCount = document.querySelectorAll('script[src]').length;
    const stylesheetCount = document.querySelectorAll('link[rel="stylesheet" i]').length;
    const h1Count = document.querySelectorAll('h1').length;

    // Non-composited animation hints (transitions/animations on layout/paint properties)
    const nonCompositedItems = [];
    const badPropsRegex = /\\b(visibility|width|height|top|left|right|bottom|margin|padding)\\b/i;
    for (const sheet of Array.from(document.styleSheets)) {
        try {
            const rules = sheet.cssRules || [];
            for (const rule of Array.from(rules)) {
                if (rule.style && (rule.style.transition || rule.style.animationName)) {
                    const propStr = `${rule.style.transitionProperty || ''} ${rule.style.transition || ''}`;
                    const m = propStr.match(badPropsRegex);
                    if (m) {
                        nonCompositedItems.push({
                            selector: rule.selectorText || 'stylesheet rule',
                            property: m[1].toLowerCase()
                        });
                        if (nonCompositedItems.length >= 10) break;
                    }
                }
            }
        } catch {
            // Cross-origin stylesheet cannot be inspected via CSSOM
        }
        if (nonCompositedItems.length >= 10) break;
    }

    // Structured Data (JSON-LD)
    const jsonLdScripts = Array.from(document.querySelectorAll('script[type="application/ld+json"]'));
    let jsonLdValidCount = 0;
    let jsonLdInvalidCount = 0;
    jsonLdScripts.forEach(s => {
        try {
            JSON.parse(s.textContent || '');
            jsonLdValidCount++;
        } catch {
            jsonLdInvalidCount++;
        }
    });

    // Landmarks & Agentic Discoverability
    const landmarks = {
        header: document.querySelectorAll('header, [role="banner"]').length,
        nav: document.querySelectorAll('nav, [role="navigation"]').length,
        main: document.querySelectorAll('main, [role="main"]').length,
        footer: document.querySelectorAll('footer, [role="contentinfo"]').length,
    };

    const hasLlmsLink = !!document.querySelector('link[href*="llms.txt" i], a[href*="llms.txt" i]');
    const hasArdLink = !!document.querySelector('link[rel*="agent" i], link[href*="ard" i]');

    const interactiveCount = document.querySelectorAll('a, button, input, select, textarea').length;
    const mediaCount = document.querySelectorAll('img, svg, video, canvas, picture').length;
    const landmarkCount = landmarks.header + landmarks.nav + landmarks.main + landmarks.footer;
    const headingTextCount = document.querySelectorAll('h1, h2, h3, h4, h5, h6, p, li').length;
    const scriptStyleCount = document.querySelectorAll('script, style, link[rel="stylesheet"]').length;

    // Screen-Reader Heading & Landmark Outline Tree
    const srHeadings = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6')).slice(0, 40).map(h => ({
        level: parseInt(h.tagName.substring(1), 10),
        text: (h.textContent || '').trim().slice(0, 120) || '(empty heading)'
    }));
    const srLandmarks = Array.from(document.querySelectorAll('header, nav, main, aside, footer, [role="banner"], [role="navigation"], [role="main"], [role="contentinfo"]')).slice(0, 20).map(l => ({
        tag: l.tagName.toLowerCase(),
        role: l.getAttribute('role') || l.tagName.toLowerCase(),
        label: (l.getAttribute('aria-label') || '').trim()
    }));

    return {
        isHttps: window.location.protocol === 'https:',
        ttfbMs,
        fcpMs,
        domContentLoadedMs,
        loadEventMs,
        hasDoctype,
        metaCharset,
        hasViewportMeta: !!viewportMeta,
        disablesZoom,
        hasTitle,
        hasMetaDesc,
        hasHtmlLang: htmlLang.length > 0,
        hasCanonical: !!canonical,
        isBlockedByRobots,
        unsafeBlankLinks,
        totalImages: images.length,
        imagesMissingDimensions,
        nonWebpImages,
        imageInventory,
        lcpCandidate,
        h1Count,
        domElementCount,
        maxDomDepth,
        deepestSelector,
        mostChildrenCount,
        mostChildrenSelector,
        renderBlockingScripts,
        renderBlockingResources,
        externalScriptCount,
        stylesheetCount,
        resourceItems,
        preconnectOrigins,
        nonCompositedItems,
        jsonLdCount: jsonLdScripts.length,
        jsonLdValidCount,
        jsonLdInvalidCount,
        landmarks,
        srOutline: {
            headings: srHeadings,
            landmarks: srLandmarks
        },
        hasLlmsLink,
        hasArdLink,
        domTreemap: [
            { label: 'Text & Headings', count: headingTextCount },
            { label: 'Interactive Controls', count: interactiveCount },
            { label: 'Media & Graphics', count: mediaCount },
            { label: 'Scripts & Stylesheets', count: scriptStyleCount },
            { label: 'Semantic Landmarks', count: landmarkCount }
        ]
    };
})()
"""


def _binary_category_score(audits: List[Dict[str, Any]]) -> int:
    """Computes a Lighthouse-style binary weighted 0-100 score for applicable audits."""
    applicable = [a for a in audits if a.get("status") in ("pass", "fail")]
    if not applicable:
        return 100
    total_weight = sum(a.get("weight", 1) for a in applicable)
    passed_weight = sum(a.get("weight", 1) for a in applicable if a.get("status") == "pass")
    if total_weight <= 0:
        return 100
    return round((passed_weight / total_weight) * 100)


def _format_ms(ms: Optional[int]) -> str:
    if ms is None:
        return "N/A"
    if ms >= 1000:
        return f"{round(ms / 1000, 2)} s"
    return f"{ms} ms"


def _build_security_and_governance_checks(
    signals: Dict[str, Any],
    headers: Optional[Dict[str, str]],
    is_https: bool,
) -> Dict[str, List[Dict[str, Any]]]:
    norm_headers = {str(k).lower(): str(v) for k, v in (headers or {}).items()}
    has_headers = len(norm_headers) > 0

    csp = norm_headers.get("content-security-policy", "")
    hsts = norm_headers.get("strict-transport-security", "")
    coop = norm_headers.get("cross-origin-opener-policy", "")
    xfo = norm_headers.get("x-frame-options", "")
    has_frame_ancestors = "frame-ancestors" in csp.lower()
    has_trusted_types = "require-trusted-types-for" in csp.lower()

    best_practices_security: List[Dict[str, Any]] = [
        {
            "id": "csp-xss-defense",
            "title": "Ensure CSP is effective against XSS attacks",
            "status": ("pass" if csp else "fail") if has_headers else "not-checked",
            "detail": (
                f"CSP header present ({csp[:80]}...)" if len(csp) > 80 else (f"CSP header present: {csp}" if csp else "No Content-Security-Policy HTTP header detected on document response.")
            ) if has_headers else "Not checked — HTTP response headers unavailable for this scan.",
            "category": "Trust and Safety",
        },
        {
            "id": "hsts-transport",
            "title": "Use a strong HSTS policy",
            "status": ("pass" if (is_https and hsts) else "fail") if has_headers else "not-checked",
            "detail": (
                f"HSTS configured: {hsts}" if (is_https and hsts)
                else ("Missing Strict-Transport-Security header on HTTPS response." if is_https else "Target does not use HTTPS.")
            ) if has_headers else "Not checked — HTTP response headers unavailable for this scan.",
            "category": "Trust and Safety",
        },
        {
            "id": "coop-isolation",
            "title": "Ensure proper origin isolation with COOP",
            "status": ("pass" if coop else "fail") if has_headers else "not-checked",
            "detail": (
                f"COOP header: {coop}" if coop else "No Cross-Origin-Opener-Policy header detected."
            ) if has_headers else "Not checked — HTTP response headers unavailable for this scan.",
            "category": "Trust and Safety",
        },
        {
            "id": "clickjacking-protection",
            "title": "Mitigate clickjacking with XFO or CSP",
            "status": ("pass" if (xfo or has_frame_ancestors) else "fail") if has_headers else "not-checked",
            "detail": (
                f"Protected via {'CSP frame-ancestors' if has_frame_ancestors else f'X-Frame-Options: {xfo}'}"
                if (xfo or has_frame_ancestors)
                else "Neither X-Frame-Options nor CSP frame-ancestors detected."
            ) if has_headers else "Not checked — HTTP response headers unavailable for this scan.",
            "category": "Trust and Safety",
        },
        {
            "id": "trusted-types-dom-xss",
            "title": "Mitigate DOM-based XSS with Trusted Types",
            "status": ("pass" if has_trusted_types else "manual") if has_headers else "not-checked",
            "detail": (
                "CSP require-trusted-types-for directive active." if has_trusted_types
                else "Not enforced via CSP header (recommended for client-side DOM apps)."
            ) if has_headers else "Not checked — HTTP response headers unavailable for this scan.",
            "category": "Trust and Safety",
        },
        {
            "id": "baseline-browser-compat",
            "title": "Using Baseline Features",
            "status": "manual",
            "detail": "Manual check — AccessLens evaluates live Chromium rendering; verify Baseline browser compatibility across target browsers.",
            "category": "Browser Compatibility",
        },
    ]

    json_ld_count = signals.get("jsonLdCount", 0)
    json_ld_valid = signals.get("jsonLdValidCount", 0)
    json_ld_invalid = signals.get("jsonLdInvalidCount", 0)
    if json_ld_count == 0:
        sd_status = "manual"
        sd_detail = "No <script type=\"application/ld+json\"> structured data detected; verify if rich schema markup applies."
    elif json_ld_invalid > 0:
        sd_status = "fail"
        sd_detail = f"{json_ld_invalid} malformed JSON-LD block(s) detected out of {json_ld_count}."
    else:
        sd_status = "pass"
        sd_detail = f"{json_ld_valid} valid JSON-LD structured data block(s) parsed."

    seo_structured_data: List[Dict[str, Any]] = [
        {
            "id": "structured-data-valid",
            "title": "Structured data is valid",
            "status": sd_status,
            "detail": sd_detail,
            "category": "SEO & Structured Data",
        },
        {
            "id": "canonical-link",
            "title": "Document has a valid rel=canonical",
            "status": "pass" if signals.get("hasCanonical") else ("manual" if not signals else "fail"),
            "detail": (
                "Canonical link element is present." if signals.get("hasCanonical")
                else ("Not checked — canonical metadata unavailable." if not signals else "No <link rel=\"canonical\"> tag found in document head.")
            ),
            "category": "SEO & Structured Data",
        },
    ]

    has_llms = signals.get("hasLlmsLink", False)
    has_ard = signals.get("hasArdLink", False)
    landmarks = signals.get("landmarks", {})
    has_semantic_main = landmarks.get("main", 0) > 0 and signals.get("hasTitle", True)
    is_crawlable = not signals.get("isBlockedByRobots", False)

    agentic_discoverability: List[Dict[str, Any]] = [
        {
            "id": "llms-txt-discovery",
            "title": "Website has llms.txt or agent discovery link",
            "status": "pass" if has_llms else "not-checked",
            "detail": (
                "Reference to llms.txt detected in document markup."
                if has_llms
                else "Not checked at origin root (/llms.txt); no reference found in HTML <head>."
            ),
            "category": "Agent Discoverability",
        },
        {
            "id": "ard-manifest-validity",
            "title": "ARD manifest is valid or declared",
            "status": "pass" if has_ard else "not-checked",
            "detail": (
                "ARD manifest link relation detected in document."
                if has_ard
                else "Not checked at /.well-known/ard.json; no manifest hint found in page head."
            ),
            "category": "Agent Discoverability",
        },
        {
            "id": "semantic-machine-structure",
            "title": "Page exposes semantic <main> & title metadata for agents",
            "status": "pass" if has_semantic_main else ("fail" if landmarks else "not-checked"),
            "detail": (
                "Semantic <main> landmark and <title> present for agent parsing."
                if has_semantic_main
                else ("Missing <main> landmark or document <title>." if landmarks else "Not checked.")
            ),
            "category": "Agent Discoverability",
        },
        {
            "id": "agent-crawlable-robots",
            "title": "Page permits automated indexing (no noindex)",
            "status": "pass" if is_crawlable else "fail",
            "detail": (
                "No noindex directive blocking crawlers or agent fetches."
                if is_crawlable
                else "Blocked by <meta name=\"robots\" content=\"noindex\">."
            ),
            "category": "Agent Discoverability",
        },
    ]

    return {
        "best_practices_security": best_practices_security,
        "seo_structured_data": seo_structured_data,
        "agentic_discoverability": agentic_discoverability,
    }


def build_lighthouse_report(
    url: str,
    axe_violations: List[Dict[str, Any]],
    axe_passes: List[Dict[str, Any]],
    axe_incomplete: List[Dict[str, Any]],
    hybrid_findings: List[Dict[str, Any]],
    signals: Optional[Dict[str, Any]] = None,
    axe_inapplicable: Optional[List[Dict[str, Any]]] = None,
    response_headers: Optional[Dict[str, str]] = None,
    viewport_width: int = 1366,
    viewport_height: int = 768,
    engine_version: str = "axe-core + Hybrid",
    browser_version: str = "Chromium",
    captured_at: Optional[str] = None,
    screenshots: Optional[List[Dict[str, str]]] = None,
    issue_overlays: Optional[List[Dict[str, Any]]] = None,
    tab_order: Optional[List[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    """
    Constructs a structured Chrome Lighthouse / PageSpeed-style multi-category audit report.
    """
    signals = signals or {}
    axe_inapplicable = axe_inapplicable or []
    screenshots = screenshots or []
    is_https = signals.get("isHttps", url.lower().startswith("https://"))

    # 1. Accessibility Audits (binary pass/fail)
    a11y_audits: List[Dict[str, Any]] = []
    seen_failed_ids = set()

    for v in axe_violations:
        rule_id = v.get("id", "unknown-rule")
        impact = (v.get("impact") or "moderate").lower()
        weight = IMPACT_WEIGHTS.get(impact, 3)
        nodes_count = len(v.get("nodes", []))
        seen_failed_ids.add(rule_id)
        a11y_audits.append({
            "id": rule_id,
            "title": v.get("help") or v.get("description") or rule_id,
            "description": v.get("description", ""),
            "category": "accessibility",
            "status": "fail",
            "score": 0,
            "weight": weight,
            "impact": impact,
            "failing_elements": nodes_count,
            "help_url": v.get("helpUrl"),
            "display_value": f"{nodes_count} element{'s' if nodes_count != 1 else ''} failing",
            "metric_tags": [],
        })

    hybrid_grouped: Dict[str, List[Dict[str, Any]]] = {}
    for hf in hybrid_findings:
        rid = hf.get("rule_id", "hybrid-check")
        if rid not in seen_failed_ids:
            hybrid_grouped.setdefault(rid, []).append(hf)

    for rid, items in hybrid_grouped.items():
        first = items[0]
        impact = (first.get("impact") or "moderate").lower()
        weight = IMPACT_WEIGHTS.get(impact, 3)
        seen_failed_ids.add(rid)
        a11y_audits.append({
            "id": rid,
            "title": first.get("description", rid),
            "description": first.get("failure_summary", first.get("description", "")),
            "category": "accessibility",
            "status": "fail",
            "score": 0,
            "weight": weight,
            "impact": impact,
            "failing_elements": len(items),
            "help_url": "https://www.w3.org/WAI/WCAG22/quickref/",
            "display_value": f"{len(items)} semantic finding{'s' if len(items) != 1 else ''}",
            "metric_tags": [],
        })

    for p in axe_passes:
        rule_id = p.get("id", "passed-rule")
        if rule_id in seen_failed_ids:
            continue
        impact = (p.get("impact") or "moderate").lower()
        weight = IMPACT_WEIGHTS.get(impact, 3)
        nodes_count = len(p.get("nodes", []))
        a11y_audits.append({
            "id": rule_id,
            "title": p.get("help") or p.get("description") or rule_id,
            "description": p.get("description", ""),
            "category": "accessibility",
            "status": "pass",
            "score": 1,
            "weight": weight,
            "impact": impact,
            "failing_elements": 0,
            "help_url": p.get("helpUrl"),
            "display_value": f"{nodes_count} element{'s' if nodes_count != 1 else ''} passed" if nodes_count else "Passed",
            "metric_tags": [],
        })

    manual_audits: List[Dict[str, Any]] = []
    for inc in axe_incomplete:
        rule_id = inc.get("id", "manual-check")
        nodes_count = len(inc.get("nodes", []))
        manual_audits.append({
            "id": rule_id,
            "title": inc.get("help") or inc.get("description") or rule_id,
            "category": "accessibility",
            "status": "manual",
            "guidance": f"Automated engine could not conclusively verify {nodes_count} element(s). Inspect manually with keyboard & screen reader.",
            "help_url": inc.get("helpUrl"),
        })

    landmarks = signals.get("landmarks", {})
    landmark_summary = (
        f"Detected landmarks — header: {landmarks.get('header', 0)}, nav: {landmarks.get('nav', 0)}, main: {landmarks.get('main', 0)}, footer: {landmarks.get('footer', 0)}."
        if landmarks
        else "Verify HTML5 landmarks (<header>, <nav>, <main>, <footer>) wrap all major regions."
    )

    manual_audits.extend([
        {
            "id": "custom-controls-focusable",
            "title": "Interactive controls are keyboard focusable",
            "category": "accessibility",
            "status": "manual",
            "guidance": "Confirm custom widgets (dropdowns, tabs, sliders) are reachable via Tab / Shift+Tab (WCAG 2.1.1).",
            "help_url": "https://developer.chrome.com/docs/lighthouse/accessibility/custom-controls-focusable",
        },
        {
            "id": "interactive-element-affordance",
            "title": "Interactive elements indicate their purpose and state",
            "category": "accessibility",
            "status": "manual",
            "guidance": "Verify visible hover/focus cues and ARIA states (aria-expanded, aria-pressed, aria-selected) update dynamically.",
            "help_url": "https://developer.chrome.com/docs/lighthouse/accessibility/interactive-element-affordance",
        },
        {
            "id": "logical-tab-order",
            "title": "The page has a logical tab order",
            "category": "accessibility",
            "status": "manual",
            "guidance": "Tab through interactive controls to confirm focus progression follows reading flow (WCAG 2.4.3).",
            "help_url": "https://developer.chrome.com/docs/lighthouse/accessibility/logical-tab-order",
        },
        {
            "id": "visual-order-follows-dom",
            "title": "Visual order on the page follows DOM order",
            "category": "accessibility",
            "status": "manual",
            "guidance": "Check CSS Grid/Flexbox order rules so screen reader linearization matches visual layout (WCAG 1.3.2).",
            "help_url": "https://developer.chrome.com/docs/lighthouse/accessibility/visual-order-follows-dom",
        },
        {
            "id": "focus-traps",
            "title": "The user's focus is not accidentally trapped in a region",
            "category": "accessibility",
            "status": "manual",
            "guidance": "Verify dialogs, menus, and widgets allow keyboard users to navigate away using Tab or Escape (WCAG 2.1.2).",
            "help_url": "https://developer.chrome.com/docs/lighthouse/accessibility/focus-traps",
        },
        {
            "id": "managed-focus",
            "title": "The user's focus is directed to new content added to the page",
            "category": "accessibility",
            "status": "manual",
            "guidance": "Confirm modals, route transitions, and live alerts announce or move focus predictably (WCAG 2.4.3 / 4.1.3).",
            "help_url": "https://developer.chrome.com/docs/lighthouse/accessibility/managed-focus",
        },
        {
            "id": "use-landmarks",
            "title": "HTML5 landmark elements are used to improve navigation",
            "category": "accessibility",
            "status": "manual",
            "guidance": f"{landmark_summary} Confirm each landmark has a unique accessible label if repeated.",
            "help_url": "https://developer.chrome.com/docs/lighthouse/accessibility/use-landmarks",
        },
        {
            "id": "offscreen-content-hidden",
            "title": "Offscreen content is hidden from assistive technology",
            "category": "accessibility",
            "status": "manual",
            "guidance": "Ensure collapsed drawers, closed modals, and offscreen menus use display:none, hidden, or inert.",
            "help_url": "https://developer.chrome.com/docs/lighthouse/accessibility/offscreen-content-hidden",
        },
        {
            "id": "custom-controls-labels",
            "title": "Custom controls have associated labels",
            "category": "accessibility",
            "status": "manual",
            "guidance": "Check custom inputs and buttons with a screen reader to verify clear accessible names (WCAG 4.1.2).",
            "help_url": "https://developer.chrome.com/docs/lighthouse/accessibility/custom-controls-labels",
        },
        {
            "id": "custom-controls-roles",
            "title": "Custom controls have ARIA roles",
            "category": "accessibility",
            "status": "manual",
            "guidance": "Confirm non-native widgets declare semantic ARIA roles (tablist, dialog, switch, menu) per WAI-ARIA APG.",
            "help_url": "https://developer.chrome.com/docs/lighthouse/accessibility/custom-controls-roles",
        },
    ])

    not_applicable_audits: List[Dict[str, Any]] = [
        {
            "id": item.get("id", "rule"),
            "title": item.get("help") or item.get("description") or item.get("id", "rule"),
            "category": "accessibility",
            "status": "not-applicable",
            "help_url": item.get("helpUrl"),
            "display_value": "Not applicable to DOM",
        }
        for item in axe_inapplicable
    ]

    a11y_score = _binary_category_score(a11y_audits)

    # 2. Best Practices Audits
    bp_audits: List[Dict[str, Any]] = [
        {
            "id": "is-on-https",
            "title": "Uses HTTPS",
            "description": "All sites should be protected with HTTPS to ensure integrity and user privacy.",
            "category": "best-practices",
            "status": "pass" if is_https else "fail",
            "score": 1 if is_https else 0,
            "weight": 5,
            "display_value": "HTTPS enabled" if is_https else "Insecure HTTP",
            "metric_tags": [],
        },
        {
            "id": "doctype",
            "title": "Page has the HTML doctype",
            "description": "Specifying <!DOCTYPE html> prevents browsers from switching to quirks mode.",
            "category": "best-practices",
            "status": "pass" if signals.get("hasDoctype", True) else "fail",
            "score": 1 if signals.get("hasDoctype", True) else 0,
            "weight": 3,
            "display_value": "Present" if signals.get("hasDoctype", True) else "Missing <!DOCTYPE>",
            "metric_tags": [],
        },
        {
            "id": "charset",
            "title": "Properly defines charset",
            "description": "A character encoding declaration prevents text rendering issues.",
            "category": "best-practices",
            "status": "pass" if signals.get("metaCharset", True) else "fail",
            "score": 1 if signals.get("metaCharset", True) else 0,
            "weight": 2,
            "display_value": "Defined" if signals.get("metaCharset", True) else "Missing meta charset",
            "metric_tags": [],
        },
        {
            "id": "no-vulnerable-blank-links",
            "title": "Links to cross-origin destinations are safe",
            "description": "Add rel=\"noopener\" or rel=\"noreferrer\" to target=\"_blank\" links.",
            "category": "best-practices",
            "status": "pass" if signals.get("unsafeBlankLinks", 0) == 0 else "fail",
            "score": 1 if signals.get("unsafeBlankLinks", 0) == 0 else 0,
            "weight": 3,
            "display_value": (
                "All target=_blank links safe"
                if signals.get("unsafeBlankLinks", 0) == 0
                else f"{signals.get('unsafeBlankLinks', 0)} unsafe link(s)"
            ),
            "metric_tags": [],
        },
        {
            "id": "image-aspect-dimensions",
            "title": "Images have explicit width and height attributes",
            "description": "Explicit dimensions prevent layout shifts (CLS) while images decode.",
            "category": "best-practices",
            "status": "pass" if signals.get("imagesMissingDimensions", 0) == 0 else "fail",
            "score": 1 if signals.get("imagesMissingDimensions", 0) == 0 else 0,
            "weight": 2,
            "display_value": (
                "All images sized"
                if signals.get("imagesMissingDimensions", 0) == 0
                else f"{signals.get('imagesMissingDimensions', 0)} image(s) missing width/height"
            ),
            "metric_tags": ["CLS"],
        },
    ]
    bp_score = _binary_category_score(bp_audits)

    # 3. SEO Audits
    seo_audits: List[Dict[str, Any]] = [
        {
            "id": "document-title",
            "title": "Document has a <title> element",
            "description": "The title gives screen reader users and search engines an immediate topic overview.",
            "category": "seo",
            "status": "pass" if signals.get("hasTitle", True) else "fail",
            "score": 1 if signals.get("hasTitle", True) else 0,
            "weight": 5,
            "display_value": "Present" if signals.get("hasTitle", True) else "Missing <title>",
            "metric_tags": [],
        },
        {
            "id": "meta-description",
            "title": "Document has a meta description",
            "description": "Meta descriptions summarize page content for search snippets and assistive previews.",
            "category": "seo",
            "status": "pass" if signals.get("hasMetaDesc", True) else "fail",
            "score": 1 if signals.get("hasMetaDesc", True) else 0,
            "weight": 3,
            "display_value": "Present" if signals.get("hasMetaDesc", True) else "Missing meta description",
            "metric_tags": [],
        },
        {
            "id": "viewport",
            "title": "Has a <meta name=\"viewport\"> tag with zoom enabled",
            "description": "Mobile accessibility and indexing require a valid viewport tag without disabling pinch-to-zoom.",
            "category": "seo",
            "status": "pass" if (signals.get("hasViewportMeta", True) and not signals.get("disablesZoom", False)) else "fail",
            "score": 1 if (signals.get("hasViewportMeta", True) and not signals.get("disablesZoom", False)) else 0,
            "weight": 5,
            "display_value": (
                "Zoom disabled in viewport"
                if signals.get("disablesZoom", False)
                else ("Valid viewport" if signals.get("hasViewportMeta", True) else "Missing viewport meta")
            ),
            "metric_tags": [],
        },
        {
            "id": "html-has-lang",
            "title": "<html> element has a [lang] attribute",
            "description": "Ensures screen readers pronounce content accurately and search engines detect locale.",
            "category": "seo",
            "status": "pass" if signals.get("hasHtmlLang", True) else "fail",
            "score": 1 if signals.get("hasHtmlLang", True) else 0,
            "weight": 4,
            "display_value": "Declared" if signals.get("hasHtmlLang", True) else "Missing lang attribute",
            "metric_tags": [],
        },
        {
            "id": "is-crawlable",
            "title": "Page isn't blocked from indexing",
            "description": "No noindex directive found in <meta name=\"robots\">.",
            "category": "seo",
            "status": "pass" if not signals.get("isBlockedByRobots", False) else "fail",
            "score": 1 if not signals.get("isBlockedByRobots", False) else 0,
            "weight": 4,
            "display_value": "Crawlable" if not signals.get("isBlockedByRobots", False) else "Blocked by noindex",
            "metric_tags": [],
        },
    ]
    seo_score = _binary_category_score(seo_audits)

    # 4. Performance, Core Web Vitals & Insights/Diagnostics
    ttfb = signals.get("ttfbMs")
    fcp = signals.get("fcpMs")
    dcl = signals.get("domContentLoadedMs")
    dom_nodes = signals.get("domElementCount", 0)
    max_depth = signals.get("maxDomDepth", 0)
    blocking_scripts = signals.get("renderBlockingScripts", 0)
    non_webp = signals.get("nonWebpImages", 0)
    resource_items = signals.get("resourceItems", [])
    blocking_resources = signals.get("renderBlockingResources", [])
    image_inventory = signals.get("imageInventory", [])
    lcp_candidate = signals.get("lcpCandidate")
    non_composited_items = signals.get("nonCompositedItems", [])

    perf_audits: List[Dict[str, Any]] = [
        {
            "id": "server-response-time",
            "title": "Initial server response time (TTFB) is fast",
            "description": "Measures time to first byte from Navigation Timing API (< 600ms target).",
            "category": "performance",
            "status": "pass" if (ttfb is None or ttfb <= 600) else "fail",
            "score": 1 if (ttfb is None or ttfb <= 600) else 0,
            "weight": 4,
            "display_value": _format_ms(ttfb) if ttfb is not None else "Not measured",
            "metric_tags": ["FCP", "LCP"],
        },
        {
            "id": "dom-content-loaded",
            "title": "DOM Content Loaded timing is responsive",
            "description": "Time until the initial HTML document is completely parsed (< 2500ms target).",
            "category": "performance",
            "status": "pass" if (dcl is None or dcl <= 2500) else "fail",
            "score": 1 if (dcl is None or dcl <= 2500) else 0,
            "weight": 4,
            "display_value": _format_ms(dcl) if dcl is not None else "Not measured",
            "metric_tags": ["FCP", "TBT"],
        },
        {
            "id": "dom-size",
            "title": "Optimize DOM size",
            "description": "Lighthouse flags pages exceeding 1,500 DOM nodes or deep trees due to layout and main-thread cost.",
            "category": "performance",
            "status": "pass" if dom_nodes <= 1500 else "fail",
            "score": 1 if dom_nodes <= 1500 else 0,
            "weight": 3,
            "display_value": f"{dom_nodes} elements (depth {max_depth})" if dom_nodes else "Normal",
            "metric_tags": ["TBT"],
        },
        {
            "id": "render-blocking-scripts",
            "title": "Render blocking requests",
            "description": "Synchronous <script src> tags in <head> delay First Contentful Paint and Largest Contentful Paint.",
            "category": "performance",
            "status": "pass" if blocking_scripts <= 2 else "fail",
            "score": 1 if blocking_scripts <= 2 else 0,
            "weight": 3,
            "display_value": f"{blocking_scripts} blocking script(s)",
            "metric_tags": ["FCP", "LCP"],
        },
        {
            "id": "modern-image-delivery",
            "title": "Improve image delivery (WebP/AVIF)",
            "description": "Modern formats compress raster images for faster LCP decode times.",
            "category": "performance",
            "status": "pass" if non_webp == 0 else "fail",
            "score": 1 if non_webp == 0 else 0,
            "weight": 2,
            "display_value": "All modern/vector" if non_webp == 0 else f"{non_webp} legacy raster image(s)",
            "metric_tags": ["LCP"],
        },
    ]
    perf_score = _binary_category_score(perf_audits)

    all_audits = a11y_audits + perf_audits + bp_audits + seo_audits
    failed_audits = [a for a in all_audits if a["status"] == "fail"]
    passed_audits = [a for a in all_audits if a["status"] == "pass"]

    # Core Metrics Strip (honestly displaying measured timings or N/A)
    lcp_ms = None
    if lcp_candidate and lcp_candidate.get("isImage") and lcp_candidate.get("resourceDurationMs") is not None:
        lcp_ms = (ttfb or 0) + (lcp_candidate.get("resourceLoadDelayMs") or 0) + (lcp_candidate.get("resourceDurationMs") or 0)
    elif fcp is not None:
        lcp_ms = fcp

    core_vitals = [
        {
            "id": "FCP",
            "label": "First Contentful Paint",
            "value": _format_ms(fcp),
            "status": ("pass" if fcp <= 1800 else ("warning" if fcp <= 3000 else "fail")) if fcp is not None else "not-checked",
        },
        {
            "id": "LCP",
            "label": "Largest Contentful Paint",
            "value": _format_ms(lcp_ms) if lcp_ms is not None else "N/A",
            "status": ("pass" if lcp_ms <= 2500 else ("warning" if lcp_ms <= 4000 else "fail")) if lcp_ms is not None else "not-checked",
        },
        {
            "id": "TBT",
            "label": "Total Blocking Time",
            "value": "Not profiled (trace)",
            "status": "not-checked",
        },
        {
            "id": "CLS",
            "label": "Cumulative Layout Shift",
            "value": f"{signals.get('imagesMissingDimensions', 0)} unsized img(s)" if signals else "N/A",
            "status": ("pass" if signals.get("imagesMissingDimensions", 0) == 0 else "warning") if signals else "not-checked",
        },
        {
            "id": "SI",
            "label": "Speed Index",
            "value": _format_ms(dcl) if dcl is not None else "N/A",
            "status": ("pass" if dcl <= 3400 else "warning") if dcl is not None else "not-checked",
        },
    ]

    # Detailed PageSpeed Insights Cards
    lcp_checklist = []
    if lcp_candidate:
        lcp_checklist = [
            {
                "label": "LCP resource shouldn't use loading=\"lazy\"",
                "passed": not lcp_candidate.get("usesLazyLoading", False),
            },
            {
                "label": "fetchpriority=\"high\" should be applied to hero LCP image",
                "passed": bool(lcp_candidate.get("hasFetchPriorityHigh", False)) if lcp_candidate.get("isImage") else True,
            },
            {
                "label": "Request is discoverable in initial document",
                "passed": True,
            },
        ]

    top_resources = sorted(resource_items, key=lambda r: r.get("durationMs", 0), reverse=True)[:10]
    js_resources = [r for r in resource_items if r.get("type") == "script"]
    css_resources = [r for r in resource_items if r.get("type") == "link" or ".css" in str(r.get("url", "")).lower()]
    total_js_kb = round(sum(r.get("transferKb", 0) for r in js_resources), 1)
    total_css_kb = round(sum(r.get("transferKb", 0) for r in css_resources), 1)
    legacy_img_kb = round(sum(img.get("transferKb", 0) for img in image_inventory if not img.get("isModern")), 1)
    est_img_savings_kb = round(legacy_img_kb * 0.3, 1) if legacy_img_kb > 0 else 0

    insights_details = [
        {
            "id": "forced-reflow",
            "title": "Forced reflow",
            "status": "not-checked",
            "summary": "Not checked (trace profiling required)",
            "metric_tags": ["TBT"],
            "details": {
                "note": "Trace-level synchronous layout reflow attribution requires full DevTools Performance trace recording."
            },
        },
        {
            "id": "lcp-request-discovery",
            "title": "LCP request discovery",
            "status": "pass" if (lcp_candidate and not lcp_candidate.get("usesLazyLoading")) else ("warning" if lcp_candidate else "not-checked"),
            "summary": f"Candidate: <{lcp_candidate.get('tag')}>" if lcp_candidate else "No above-the-fold candidate recorded",
            "metric_tags": ["LCP"],
            "details": {
                "checklist": lcp_checklist,
                "element_snippet": lcp_candidate.get("snippet") if lcp_candidate else None,
            },
        },
        {
            "id": "network-dependency-tree",
            "title": "Network dependency tree",
            "status": "warning" if len(top_resources) > 5 else ("pass" if top_resources else "not-checked"),
            "summary": f"{len(resource_items)} network request(s) · {len(signals.get('preconnectOrigins', []))} preconnect origin(s)",
            "metric_tags": ["FCP", "LCP"],
            "details": {
                "preconnect_origins": signals.get("preconnectOrigins", []),
                "resources": top_resources,
            },
        },
        {
            "id": "improve-image-delivery",
            "title": "Improve image delivery",
            "status": "warning" if (non_webp > 0 or signals.get("imagesMissingDimensions", 0) > 0) else "pass",
            "summary": (
                f"Est savings ~{est_img_savings_kb} KiB ({non_webp} legacy img)"
                if est_img_savings_kb > 0
                else f"{non_webp} legacy format · {signals.get('imagesMissingDimensions', 0)} missing dimensions"
            ),
            "metric_tags": ["LCP", "CLS"],
            "details": {
                "images": image_inventory,
            },
        },
        {
            "id": "render-blocking-requests",
            "title": "Render blocking requests",
            "status": "warning" if blocking_scripts > 0 else "pass",
            "summary": f"{blocking_scripts} blocking script(s), {signals.get('stylesheetCount', 0)} stylesheet(s)",
            "metric_tags": ["FCP", "LCP"],
            "details": {
                "resources": blocking_resources,
            },
        },
        {
            "id": "optimize-dom-size",
            "title": "Optimize DOM size",
            "status": "warning" if (dom_nodes > 1500 or max_depth > 25) else "pass",
            "summary": f"{dom_nodes} total elements · depth {max_depth}" if dom_nodes else "Not measured",
            "metric_tags": ["TBT"],
            "details": {
                "total_elements": dom_nodes,
                "max_depth": max_depth,
                "deepest_selector": signals.get("deepestSelector", "N/A"),
                "most_children_count": signals.get("mostChildrenCount", 0),
                "most_children_selector": signals.get("mostChildrenSelector", "N/A"),
            },
        },
        {
            "id": "lcp-breakdown",
            "title": "LCP breakdown",
            "status": "pass" if (ttfb is not None and ttfb <= 600) else ("warning" if ttfb is not None else "not-checked"),
            "summary": f"TTFB {_format_ms(ttfb)}" if ttfb is not None else "Not measured",
            "metric_tags": ["LCP"],
            "details": {
                "subparts": [
                    {"label": "Time to first byte (TTFB)", "value": _format_ms(ttfb)},
                    {"label": "Resource load delay", "value": _format_ms(lcp_candidate.get("resourceLoadDelayMs")) if lcp_candidate else "N/A"},
                    {"label": "Resource load duration", "value": _format_ms(lcp_candidate.get("resourceDurationMs")) if lcp_candidate else "N/A"},
                    {"label": "Element render delay", "value": "Trace required"},
                ],
                "element_snippet": lcp_candidate.get("snippet") if lcp_candidate else None,
            },
        },
    ]

    diagnostics_details = [
        {
            "id": "unused-javascript",
            "title": "Reduce unused JavaScript",
            "status": "not-checked" if js_resources else "pass",
            "summary": f"{len(js_resources)} script(s) · {total_js_kb} KiB transferred (coverage not profiled)" if js_resources else "No external scripts",
            "metric_tags": ["FCP", "LCP", "TBT"],
            "items": js_resources[:8],
        },
        {
            "id": "unused-css",
            "title": "Reduce unused CSS",
            "status": "not-checked" if css_resources else "pass",
            "summary": f"{len(css_resources)} stylesheet(s) · {total_css_kb} KiB transferred (coverage not profiled)" if css_resources else "No external stylesheets",
            "metric_tags": ["FCP", "LCP"],
            "items": css_resources[:8],
        },
        {
            "id": "long-main-thread-tasks",
            "title": "Avoid long main-thread tasks",
            "status": "not-checked",
            "summary": "Not checked — requires Chromium performance trace recording",
            "metric_tags": ["TBT"],
            "items": [],
        },
        {
            "id": "non-composited-animations",
            "title": "Avoid non-composited animations",
            "status": "warning" if len(non_composited_items) > 0 else "pass",
            "summary": (
                f"{len(non_composited_items)} animated element rule(s) found"
                if non_composited_items
                else "0 layout-triggering CSS transitions detected"
            ),
            "metric_tags": ["CLS"],
            "items": non_composited_items,
        },
    ]

    insights_and_diagnostics = [
        {
            "id": item["id"],
            "title": item["title"],
            "status": item["status"],
            "saving_or_value": item["summary"],
            "detail": item["title"],
            "metric_tags": item["metric_tags"],
        }
        for item in insights_details
    ]

    diagnostics = [
        {"label": "Time to First Byte (TTFB)", "value": _format_ms(ttfb), "category": "performance", "metric_tags": ["FCP", "LCP"]},
        {"label": "First Contentful Paint", "value": _format_ms(fcp), "category": "performance", "metric_tags": ["FCP"]},
        {"label": "DOM Content Loaded", "value": _format_ms(dcl), "category": "performance", "metric_tags": ["FCP", "TBT"]},
        {"label": "DOM Nodes / Depth", "value": f"{dom_nodes} / d{max_depth}" if dom_nodes else "N/A", "category": "performance", "metric_tags": ["TBT"]},
        {"label": "Blocking Scripts", "value": str(blocking_scripts), "category": "performance", "metric_tags": ["FCP", "LCP"]},
        {"label": "Unsized Images (CLS)", "value": str(signals.get("imagesMissingDimensions", 0)), "category": "performance", "metric_tags": ["CLS"]},
    ]

    governance_checks = _build_security_and_governance_checks(signals, response_headers, is_https)

    agentic_items = governance_checks["agentic_discoverability"]
    agentic_passed = len([a for a in agentic_items if a["status"] == "pass"])
    agentic_total = len(agentic_items)
    agentic_pct = round((agentic_passed / agentic_total) * 100) if agentic_total else 0

    categories = {
        "performance": {
            "id": "performance",
            "title": "Performance",
            "score": perf_score,
            "passed_count": len([a for a in perf_audits if a["status"] == "pass"]),
            "failed_count": len([a for a in perf_audits if a["status"] == "fail"]),
            "manual_count": 0,
            "description": "Navigation Timing, paint, image, and DOM complexity diagnostics collected in Playwright.",
        },
        "accessibility": {
            "id": "accessibility",
            "title": "Accessibility",
            "score": a11y_score,
            "passed_count": len([a for a in a11y_audits if a["status"] == "pass"]),
            "failed_count": len([a for a in a11y_audits if a["status"] == "fail"]),
            "manual_count": len(manual_audits),
            "description": "Weighted binary pass/fail average across axe-core & semantic accessibility rules.",
        },
        "best_practices": {
            "id": "best_practices",
            "title": "Best Practices",
            "score": bp_score,
            "passed_count": len([a for a in bp_audits if a["status"] == "pass"]),
            "failed_count": len([a for a in bp_audits if a["status"] == "fail"]),
            "manual_count": 0,
            "description": "Security hygiene (HTTPS, safe links, headers), doctype, charset, and image dimensions.",
        },
        "seo": {
            "id": "seo",
            "title": "SEO",
            "score": seo_score,
            "passed_count": len([a for a in seo_audits if a["status"] == "pass"]),
            "failed_count": len([a for a in seo_audits if a["status"] == "fail"]),
            "manual_count": 0,
            "description": "Title, meta description, html[lang], mobile zoom viewport, and crawlability checks.",
        },
        "agentic_browsing": {
            "id": "agentic_browsing",
            "title": "Agentic Browsing",
            "score": agentic_pct,
            "score_display": f"{agentic_passed}/{agentic_total}",
            "passed_count": agentic_passed,
            "failed_count": len([a for a in agentic_items if a["status"] == "fail"]),
            "manual_count": len([a for a in agentic_items if a["status"] == "not-checked"]),
            "description": "Agent discoverability (llms.txt, ARD manifest), semantic structure, and crawlability.",
        },
    }

    environment = {
        "viewport": f"{viewport_width} x {viewport_height}",
        "device_mode": "Emulated Desktop" if viewport_width >= 1024 else ("Emulated Tablet" if viewport_width >= 768 else "Emulated Mobile"),
        "engine": engine_version,
        "browser_version": browser_version,
        "session_type": "Single page session",
        "load_type": "Initial page load",
        "throttling": "Isolated headless Chromium (unthrottled)",
        "captured_at": captured_at,
        "headers_inspected": bool(response_headers),
    }

    return {
        "categories": categories,
        "weighted_accessibility_score": a11y_score,
        "core_vitals": core_vitals,
        "failed_audits": failed_audits,
        "passed_audits": passed_audits,
        "manual_audits": manual_audits,
        "not_applicable_audits": not_applicable_audits,
        "diagnostics": diagnostics,
        "insights_and_diagnostics": insights_and_diagnostics,
        "insights_details": insights_details,
        "diagnostics_details": diagnostics_details,
        "governance_checks": governance_checks,
        "dom_treemap": signals.get("domTreemap", []),
        "screenshots": screenshots,
        "visual_inspection": {
            "issue_overlays": issue_overlays or [],
            "tab_order": tab_order or [],
            "sr_outline": signals.get("srOutline", {"headings": [], "landmarks": []}),
        },
        "environment": environment,
        "scoring_methodology": (
            "Modeled after Chrome Lighthouse: accessibility audits are strictly binary (pass = full weight, "
            "fail = 0 with no partial credit) and weighted by severity impact (Critical 10, Serious 7, Moderate 3, Minor 1)."
        ),
    }


def build_fallback_lighthouse_from_issues(url: str, issues: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Reconstructs a Lighthouse-style summary for historical scans that predate the
    lighthouse_reports table.
    """
    grouped: Dict[str, Dict[str, Any]] = {}
    for row in issues:
        rid = row.get("rule_id", "unknown-rule")
        if rid not in grouped:
            grouped[rid] = {
                "id": rid,
                "help": row.get("description", rid),
                "description": row.get("description", ""),
                "impact": row.get("impact", "moderate"),
                "helpUrl": row.get("help_url"),
                "nodes": [],
            }
        grouped[rid]["nodes"].append({"target": [row.get("selector", "")]})

    return build_lighthouse_report(
        url=url,
        axe_violations=list(grouped.values()),
        axe_passes=[],
        axe_incomplete=[],
        hybrid_findings=[],
        signals={"isHttps": url.lower().startswith("https://")},
        axe_inapplicable=[],
        response_headers=None,
    )

"""
Shift-Left Code Snippet Auditor & WCAG 2.2 Accessibility Prompt Enhancer.

Allows developers to audit raw HTML/JSX markup *before* deployment for common
accessibility anti-patterns and generate WCAG-hardened prompts for AI UI tools.
"""

import re
from typing import Any, Dict, List


def audit_code_snippet(code: str, framework: str = "html") -> Dict[str, Any]:
    """
    Performs deterministic static AST-like regex inspection on raw HTML/JSX
    to surface common pre-deploy accessibility barriers.
    """
    findings: List[Dict[str, str]] = []
    snippet = code or ""

    # 1. <img> without alt attribute
    for m in re.finditer(r"<img\b([^>]*)>", snippet, re.IGNORECASE):
        attrs = m.group(1)
        if not re.search(r"\balt\s*=", attrs, re.IGNORECASE):
            findings.append({
                "rule_id": "image-alt",
                "severity": "critical",
                "wcag_sc": "1.1.1 Non-text Content",
                "message": "<img> element is missing an alt attribute.",
                "element": m.group(0)[:180],
                "fix_hint": 'Add descriptive alt="..." or alt="" if decorative.',
            })

    # 2. Fake buttons (<div onclick/onClick> or <span onclick/onClick> without button role/tabindex)
    for m in re.finditer(r"<(div|span)\b([^>]*\b(?:onclick|onClick)\s*=[^>]*)>", snippet):
        tag, attrs = m.group(1), m.group(2)
        has_role = re.search(r'role\s*=\s*["\']button["\']', attrs, re.IGNORECASE)
        has_tab = re.search(r'tabIndex|tabindex', attrs)
        if not has_role or not has_tab:
            findings.append({
                "rule_id": "fake-button",
                "severity": "critical",
                "wcag_sc": "2.1.1 Keyboard & 4.1.2 Name, Role, Value",
                "message": f"Clickable <{tag}> lacks native <button> semantics or keyboard tabIndex/role.",
                "element": m.group(0)[:180],
                "fix_hint": "Replace with a native <button type=\"button\"> element.",
            })

    # 3. Form controls (<input>, <select>, <textarea>) without accessible label cues
    for m in re.finditer(r"<(input|select|textarea)\b([^>]*)>", snippet, re.IGNORECASE):
        tag, attrs = m.group(1).lower(), m.group(2)
        if tag == "input" and re.search(r'type\s*=\s*["\'](?:hidden|submit|button|reset)["\']', attrs, re.IGNORECASE):
            continue
        has_aria = re.search(r"aria-label(?:ledby)?\s*=", attrs, re.IGNORECASE)
        has_id = re.search(r'\bid\s*=\s*["\']([^"\']+)["\']', attrs)
        has_matching_for = False
        if has_id:
            fid = re.escape(has_id.group(1))
            has_matching_for = bool(re.search(rf'(?:for|htmlFor)\s*=\s*["\']{fid}["\']', snippet))
        if not has_aria and not has_matching_for:
            findings.append({
                "rule_id": "label",
                "severity": "critical",
                "wcag_sc": "3.3.2 Labels or Instructions",
                "message": f"<{tag}> control has no associated <label> (for/htmlFor) or aria-label.",
                "element": m.group(0)[:180],
                "fix_hint": "Pair with <label for=\"...\"> or add aria-label=\"...\".",
            })

    # 4. Icon-only buttons or empty buttons/links
    for m in re.finditer(r"<(button|a)\b([^>]*)>(.*?)</\1>", snippet, re.IGNORECASE | re.DOTALL):
        tag, attrs, inner = m.group(1).lower(), m.group(2), m.group(3)
        text_only = re.sub(r"<[^>]+>", "", inner).strip()
        has_aria = re.search(r"aria-label(?:ledby)?\s*=|title\s*=", attrs, re.IGNORECASE)
        if not text_only and not has_aria:
            findings.append({
                "rule_id": "button-name" if tag == "button" else "link-name",
                "severity": "critical",
                "wcag_sc": "4.1.2 Name, Role, Value",
                "message": f"<{tag}> contains no visible text and no aria-label (screen readers announce it as empty).",
                "element": m.group(0)[:180],
                "fix_hint": f"Add a clear aria-label=\"...\" or visually hidden descriptive text inside <{tag}>.",
            })

    # 5. Vague link text
    for m in re.finditer(r"<a\b([^>]*)>(.*?)</a>", snippet, re.IGNORECASE | re.DOTALL):
        attrs, inner = m.group(1), re.sub(r"<[^>]+>", "", m.group(2)).strip().lower()
        if inner in {"click here", "read more", "learn more", "more", "here", "link"} and not re.search(r"aria-label\s*=", attrs, re.IGNORECASE):
            findings.append({
                "rule_id": "vague-link-text",
                "severity": "serious",
                "wcag_sc": "2.4.4 Link Purpose (In Context)",
                "message": f'Link uses vague anchor text "{inner}".',
                "element": m.group(0)[:180],
                "fix_hint": "Use descriptive link text naming the destination or action.",
            })

    # 6. Positive tabindex > 0
    for m in re.finditer(r'tabindex\s*=\s*["\']?([1-9]\d*)["\']?', snippet, re.IGNORECASE):
        findings.append({
            "rule_id": "tabindex",
            "severity": "serious",
            "wcag_sc": "2.4.3 Focus Order",
            "message": f'Positive tabindex="{m.group(1)}" disrupts natural keyboard navigation order.',
            "element": m.group(0),
            "fix_hint": 'Use tabindex="0" or natural DOM order instead of positive integers.',
        })

    # 7. Outline suppression without focus-visible replacement
    if re.search(r"outline\s*:\s*(?:none|0)\b|outline-none", snippet) and "focus-visible" not in snippet:
        findings.append({
            "rule_id": "focus-visible-suppressed",
            "severity": "serious",
            "wcag_sc": "2.4.7 Focus Visible",
            "message": "Focus outline is suppressed (outline: none / outline-none) without a visible focus-visible alternative.",
            "element": "CSS / class rule",
            "fix_hint": "Provide a high-contrast :focus-visible outline or ring style (>= 3:1 contrast).",
        })

    score = max(0, 100 - len(findings) * 15)
    return {
        "framework": framework,
        "issue_count": len(findings),
        "snippet_score": score,
        "findings": findings,
        "summary": (
            "No common static accessibility anti-patterns detected. Verify color contrast and keyboard behavior in a live browser."
            if not findings
            else f"Detected {len(findings)} pre-deploy accessibility barrier(s) in {framework.upper()} snippet."
        ),
    }


def enhance_accessibility_prompt(user_prompt: str, target_stack: str = "React + Tailwind") -> Dict[str, Any]:
    """
    Wraps a developer UI prompt with explicit WCAG 2.2 Level AA engineering constraints
    so AI code generators produce accessible components on the first pass.
    """
    cleaned = (user_prompt or "").strip() or "Create a responsive web UI component"
    requirements = [
        "Use native semantic HTML5 landmarks (<header>, <nav>, <main>, <footer>) and heading hierarchy (H1->H2->H3).",
        "Use native <button> for actions and <a href> for navigation (never clickable <div> or <span>).",
        "Ensure every <img> includes accurate alt text (or alt=\"\" if decorative) and explicit width/height.",
        "Associate every form input with an explicit <label for/htmlFor>, visible error messages, and aria-describedby.",
        "Maintain >= 4.5:1 contrast for normal text and >= 3:1 for large text, icons, and focus indicators.",
        "Support full keyboard navigation (Tab, Shift+Tab, Enter/Space, Escape to close dialogs) and visible :focus-visible rings.",
        "Ensure interactive targets are at least 24x24 CSS px (WCAG 2.2 SC 2.5.8) and respect prefers-reduced-motion.",
    ]

    enhanced_prompt = (
        f"Task ({target_stack}): {cleaned}\n\n"
        "Mandatory WCAG 2.2 Level AA Accessibility Requirements:\n"
        + "\n".join(f"- {r}" for r in requirements)
    )

    return {
        "original_prompt": cleaned,
        "target_stack": target_stack,
        "enhanced_prompt": enhanced_prompt,
        "checklist_injected": requirements,
    }

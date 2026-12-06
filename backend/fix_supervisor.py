import re
from typing import Dict, Any

def verify_remediation_snippet(original_rule_id: str, before_snippet: str, after_snippet: str) -> Dict[str, Any]:
    """
    Supervision Agent:
    Validates that the generated remediation directly addresses the target rule violation
    without introducing common invalid ARIA syntax or empty attributes.
    """
    if not after_snippet or len(after_snippet.strip()) < 5:
        return {
            "verified": False,
            "verification_status": "unverified",
            "reason": "After snippet is empty or too short to validate."
        }

    rule_lower = original_rule_id.lower()
    after_lower = after_snippet.lower()

    # Rule-specific structural checks
    if "alt" in rule_lower:
        if "alt=" not in after_lower:
            return {
                "verified": False,
                "verification_status": "failed",
                "reason": "Patch did not include required 'alt' attribute on image."
            }
        if re.search(r'alt=["\']\s*(image|photo|graphic|picture|\.jpg|\.png)\s*["\']', after_lower):
            return {
                "verified": False,
                "verification_status": "warning",
                "reason": "Alt attribute contains generic placeholder text rather than descriptive context."
            }

    if "button-name" in rule_lower or "name" in rule_lower:
        has_aria_label = bool(re.search(r'aria-label=["\'][^"\']+["\']', after_snippet))
        has_visible_text = bool(re.search(r'>\s*[\w\d]+.*?</button>', after_snippet, re.IGNORECASE))
        if not (has_aria_label or has_visible_text):
            return {
                "verified": False,
                "verification_status": "failed",
                "reason": "Button control still lacks a discernible accessible name (missing text or aria-label)."
            }

    if "fake-button" in rule_lower:
        if "<button" not in after_lower and "role=\"button\"" not in after_lower:
            return {
                "verified": False,
                "verification_status": "failed",
                "reason": "Element lacks native <button> or role='button'."
            }
        if "<button" not in after_lower and "tabindex" not in after_lower:
            return {
                "verified": False,
                "verification_status": "failed",
                "reason": "Custom button element lacks tabindex='0' for keyboard accessibility."
            }

    if "link" in rule_lower:
        if "click here" in after_lower or "read more" in after_lower:
            if "aria-label=" not in after_lower:
                return {
                    "verified": False,
                    "verification_status": "warning",
                    "reason": "Anchor text remains non-descriptive without disambiguating aria-label."
                }

    # Common anti-pattern checks
    if "role=\"none\"" in after_lower and "role=\"presentation\"" in after_lower:
        return {
            "verified": False,
            "verification_status": "failed",
            "reason": "Redundant/conflicting ARIA role attributes detected."
        }

    return {
        "verified": True,
        "verification_status": "verified",
        "reason": "Supervision validation passed: Target barrier successfully resolved with accessible semantics."
    }

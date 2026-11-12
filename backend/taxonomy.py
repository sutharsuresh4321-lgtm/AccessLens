import json
from typing import Dict, Any, List, Optional

# Structured taxonomy mapping rules to POUR principles, WCAG SCs, User Groups, and Impact scenarios
POUR_TAXONOMY: Dict[str, Dict[str, Any]] = {
    "image-alt": {
        "wcag_sc": "1.1.1",
        "sc_name": "Non-text Content",
        "level": "A",
        "principle": "Perceivable",
        "repair_type": "suggestion-only",
        "user_groups": ["Blind", "Low vision", "Older adults", "Cognitive/reading disabilities"],
        "why_it_matters": "Screen readers announce the file path or remain silent if an image has no text alternative.",
        "real_life_scenario": "A blind user hears 'graphic banner-492.jpg' instead of understanding that the image contains a 50% discount announcement."
    },
    "meaningless-alt": {
        "wcag_sc": "1.1.1",
        "sc_name": "Non-text Content",
        "level": "A",
        "principle": "Perceivable",
        "repair_type": "suggestion-only",
        "user_groups": ["Blind", "Low vision", "Older adults"],
        "why_it_matters": "Placeholder or filename alt text conveys no informational value and confuses assistive tech users.",
        "real_life_scenario": "A screen reader reads 'image' or 'photo', leaving the user wondering what content was actually shown."
    },
    "color-contrast": {
        "wcag_sc": "1.4.3",
        "sc_name": "Contrast (Minimum)",
        "level": "AA",
        "principle": "Perceivable",
        "repair_type": "auto-fixable",
        "user_groups": ["Low vision", "Colour-blind", "Older adults", "Situational (glare/sunlight)"],
        "why_it_matters": "Low-contrast text washes into the background, making it unreadable without zooming or eye strain.",
        "real_life_scenario": "A user with moderate visual impairment or viewing under bright sunlight cannot read light gray text on a white card."
    },
    "button-name": {
        "wcag_sc": "4.1.2",
        "sc_name": "Name, Role, Value",
        "level": "A",
        "principle": "Robust",
        "repair_type": "suggestion-only",
        "user_groups": ["Blind", "Voice-control", "Keyboard-only"],
        "why_it_matters": "Interactive elements must communicate their identity and purpose to accessibility APIs.",
        "real_life_scenario": "A user relying on voice commands speaks 'Click close', but the icon-only button lacks a name, so nothing happens."
    },
    "fake-button": {
        "wcag_sc": "4.1.2",
        "sc_name": "Name, Role, Value",
        "level": "A",
        "principle": "Robust",
        "repair_type": "suggestion-only",
        "user_groups": ["Keyboard-only", "Blind", "Voice-control"],
        "why_it_matters": "Non-semantic <div> or <span> elements with click handlers cannot be tabbed to with a keyboard unless explicitly made focusable and given a role.",
        "real_life_scenario": "A keyboard-only user with fine-motor limitations presses Tab, but the interactive element is skipped entirely."
    },
    "vague-link-text": {
        "wcag_sc": "2.4.4",
        "sc_name": "Link Purpose (In Context)",
        "level": "A",
        "principle": "Operable",
        "repair_type": "suggestion-only",
        "user_groups": ["Blind", "Low vision", "Cognitive/reading disabilities"],
        "why_it_matters": "Screen reader users often navigate by pulling up a list of all links on the page.",
        "real_life_scenario": "A blind user hears ten consecutive links named 'click here' or 'read more' with zero clue which destination each link points to."
    },
    "heading-order": {
        "wcag_sc": "1.3.1",
        "sc_name": "Info and Relationships",
        "level": "A",
        "principle": "Perceivable",
        "repair_type": "suggestion-only",
        "user_groups": ["Blind", "Screen-reader users", "Cognitive/reading disabilities"],
        "why_it_matters": "Heading levels provide an architectural outline of the page contents.",
        "real_life_scenario": "Skipping from H2 directly to H5 confuses users who navigate by heading level to find specific topics."
    },
    "visual-heading": {
        "wcag_sc": "1.3.1",
        "sc_name": "Info and Relationships",
        "level": "A",
        "principle": "Perceivable",
        "repair_type": "suggestion-only",
        "user_groups": ["Blind", "Keyboard-only", "Cognitive/reading disabilities"],
        "why_it_matters": "Text styled visually as a heading without semantic <h1>-<h6> tags cannot be navigated by heading shortcuts.",
        "real_life_scenario": "A sighted user sees a section title, but a screen reader user has no heading key to jump directly there."
    },
    "label": {
        "wcag_sc": "3.3.2",
        "sc_name": "Labels or Instructions",
        "level": "A",
        "principle": "Understandable",
        "repair_type": "suggestion-only",
        "user_groups": ["Blind", "Low vision", "Cognitive/reading disabilities", "Voice-control"],
        "why_it_matters": "Form inputs require associated labels so users know what information is expected.",
        "real_life_scenario": "A screen reader announces 'edit text, blank' when focusing an input field, without stating whether it asks for username or password."
    },
    "placeholder-only-label": {
        "wcag_sc": "3.3.2",
        "sc_name": "Labels or Instructions",
        "level": "A",
        "principle": "Understandable",
        "repair_type": "suggestion-only",
        "user_groups": ["Cognitive/reading disabilities", "Memory impairments", "Low vision"],
        "why_it_matters": "Placeholders disappear once the user begins typing, leaving users with memory or cognitive challenges uncertain of what was requested.",
        "real_life_scenario": "A user with short-term memory impairment forgets which field they were filling because the prompt disappeared after typing one letter."
    },
    "keyboard-trap": {
        "wcag_sc": "2.1.2",
        "sc_name": "No Keyboard Trap",
        "level": "A",
        "principle": "Operable",
        "repair_type": "manual",
        "user_groups": ["Keyboard-only", "Blind", "Limited fine-motor"],
        "why_it_matters": "Keyboard focus must never be caught in an inescapable loop inside a widget or component.",
        "real_life_scenario": "A user tabs into a chat widget or video player and can never tab out to reach the rest of the web page."
    },
    "target-size-minimum": {
        "wcag_sc": "2.5.8",
        "sc_name": "Target Size (Minimum)",
        "level": "AA",
        "principle": "Operable",
        "repair_type": "suggestion-only",
        "user_groups": ["Limited fine-motor", "Older adults", "Mobile / Touch users"],
        "why_it_matters": "Buttons and links under 24x24 CSS pixels frequently cause accidental clicks on adjacent controls.",
        "real_life_scenario": "A user with hand tremors tries to tap a tiny icon button and accidentally triggers the wrong action."
    },
    "reflow-horizontal-scroll": {
        "wcag_sc": "1.4.10",
        "sc_name": "Reflow",
        "level": "AA",
        "principle": "Perceivable",
        "repair_type": "suggestion-only",
        "user_groups": ["Low vision", "Mobile users", "Older adults"],
        "why_it_matters": "Content should flow in a single column at 320px width without requiring two-dimensional scrolling.",
        "real_life_scenario": "A user zoomed to 400% has to pan back and forth on every single line of text just to read an article."
    },
    "media-missing-captions": {
        "wcag_sc": "1.2.2",
        "sc_name": "Captions (Prerecorded)",
        "level": "A",
        "principle": "Perceivable",
        "repair_type": "manual",
        "user_groups": ["Deaf/HoH", "Situational (quiet environments)", "Older adults"],
        "why_it_matters": "Video content must include synchronized closed captions for dialogue and sound effects.",
        "real_life_scenario": "A deaf student watching a college lecture video has no subtitles to follow the instructor's explanation."
    },
    "media-autoplay": {
        "wcag_sc": "2.2.2",
        "sc_name": "Pause, Stop, Hide",
        "level": "A",
        "principle": "Operable",
        "repair_type": "suggestion-only",
        "user_groups": ["Screen-reader users", "Cognitive/reading disabilities", "Attention disorders"],
        "why_it_matters": "Audio playing automatically drowns out the screen reader's synthesized speech.",
        "real_life_scenario": "A blind user lands on a site where audio starts blaring, preventing them from hearing the shortcut commands needed to find the pause button."
    },
    "high-reading-level": {
        "wcag_sc": "3.1.5",
        "sc_name": "Reading Level",
        "level": "AAA",
        "principle": "Understandable",
        "repair_type": "suggestion-only",
        "user_groups": ["Cognitive/reading disabilities", "Non-native speakers", "Older adults"],
        "why_it_matters": "Dense academic or bureaucratic prose creates significant barriers for users with cognitive or reading difficulties.",
        "real_life_scenario": "A citizen seeking municipal services is confronted with convoluted 40-word sentences and legal jargon."
    }
}

# Fallback default taxonomy entry for unknown axe rules
DEFAULT_TAXONOMY = {
    "wcag_sc": "4.1.2",
    "sc_name": "Accessibility Guidelines",
    "level": "A",
    "principle": "Robust",
    "repair_type": "suggestion-only",
    "user_groups": ["Assistive technology users"],
    "why_it_matters": "Following standard accessibility guidelines ensures that all assistive technologies can reliably interpret web content.",
    "real_life_scenario": "Users relying on specialized software encounter unexpected behavior or unannounced elements."
}

def get_taxonomy_entry(rule_id: str) -> Dict[str, Any]:
    """Retrieves taxonomy entry matching rule_id, with fallback to partial pattern matching."""
    if rule_id in POUR_TAXONOMY:
        return POUR_TAXONOMY[rule_id]
    
    # Try fuzzy key match (e.g. 'color-contrast-enhanced' -> 'color-contrast')
    for key, data in POUR_TAXONOMY.items():
        if key in rule_id:
            return data
            
    return DEFAULT_TAXONOMY

def calculate_pour_scores(issues: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Computes an overall 0-100 accessibility score, per-POUR principle sub-scores,
    and per-user-group barrier indices based on detected findings.
    """
    principle_penalties = {
        "Perceivable": 0,
        "Operable": 0,
        "Understandable": 0,
        "Robust": 0
    }
    
    user_group_counts: Dict[str, int] = {
        "Blind": 0,
        "Low vision": 0,
        "Colour-blind": 0,
        "Deaf/HoH": 0,
        "Keyboard-only": 0,
        "Limited fine-motor": 0,
        "Voice-control": 0,
        "Cognitive/reading disabilities": 0,
        "Older adults": 0
    }
    
    impact_weights = {
        "critical": 12,
        "serious": 7,
        "moderate": 4,
        "minor": 1
    }
    
    total_penalty = 0
    
    for issue in issues:
        rule_id = issue.get("rule_id", "")
        impact = issue.get("impact", "moderate").lower()
        weight = impact_weights.get(impact, 4)
        
        tax = get_taxonomy_entry(rule_id)
        principle = tax.get("principle", "Robust")
        if principle in principle_penalties:
            principle_penalties[principle] += weight
            
        for ug in tax.get("user_groups", []):
            if ug in user_group_counts:
                user_group_counts[ug] += 1
                
        total_penalty += weight

    # Calculate overall score out of 100
    overall_score = max(0, min(100, 100 - total_penalty))
    
    # Sub-scores per principle (start at 100, deduct proportional to principle penalty capped at 0)
    principle_scores = {
        p: max(0, min(100, 100 - (pen * 2))) for p, pen in principle_penalties.items()
    }
    
    # User group scores
    user_group_scores = {
        ug: max(0, 100 - (count * 10)) for ug, count in user_group_counts.items()
    }
    
    return {
        "overall_score": overall_score,
        "principle_scores": principle_scores,
        "user_group_scores": user_group_scores,
        "user_group_counts": user_group_counts
    }

"""
Curated knowledge base of WCAG 2.2 Success Criteria, Understanding docs, WAI-ARIA Authoring Practices (APG),
and violation -> fix patterns for semantic RAG retrieval.
"""

from typing import List, Dict, Any
import math
import re

WCAG_KNOWLEDGE_DOCS: List[Dict[str, Any]] = [
    {
        "id": "wcag-1.1.1-non-text",
        "sc": "1.1.1",
        "name": "Non-text Content",
        "level": "A",
        "principle": "Perceivable",
        "summary": "All non-text content presented to the user has a text alternative that serves the equivalent purpose.",
        "techniques": ["H37: Using alt attributes on img elements", "ARIA10: Using aria-labelledby to provide a text alternative", "H67: Using empty alt='' for decorative images"],
        "keywords": ["alt", "image", "graphic", "photo", "svg", "icon", "non-text", "decorative"],
        "framework_patterns": {
            "html": '<img src="banner.jpg" alt="Students collaborating in engineering laboratory">',
            "react": '<img src={bannerImg} alt="Students collaborating in engineering laboratory" />',
            "vue": '<img :src="bannerImg" alt="Students collaborating in engineering laboratory" />'
        },
        "testing_steps": "Inspect elements with DevTools or screen reader (NVDA/VoiceOver). Verify the image announces meaningful context or is ignored if decorative (alt='')."
    },
    {
        "id": "wcag-1.4.3-contrast",
        "sc": "1.4.3",
        "name": "Contrast (Minimum)",
        "level": "AA",
        "principle": "Perceivable",
        "summary": "Visual presentation of text and images of text has a contrast ratio of at least 4.5:1 (3:1 for large text >= 18pt or 14pt bold).",
        "techniques": ["G18: Ensuring that a contrast ratio of at least 4.5:1 exists between text and background", "G145: Ensuring contrast for large text"],
        "keywords": ["contrast", "color", "background", "foreground", "ratio", "readability", "4.5:1"],
        "framework_patterns": {
            "html": '<p style="color: #1e293b; background-color: #f8fafc;">High contrast accessible text</p>',
            "react": '<p className="text-slate-900 bg-slate-50">High contrast accessible text</p>',
            "vue": '<p class="text-slate-900 bg-slate-50">High contrast accessible text</p>'
        },
        "testing_steps": "Use Chrome DevTools color picker or WebAIM Contrast Checker to verify the ratio between foreground and background colors meets at least 4.5:1."
    },
    {
        "id": "wcag-4.1.2-name-role-value",
        "sc": "4.1.2",
        "name": "Name, Role, Value",
        "level": "A",
        "principle": "Robust",
        "summary": "For all user interface components, the name and role can be programmatically determined; states, properties, and values can be set programmatically.",
        "techniques": ["ARIA14: Using aria-label to provide an invisible label", "ARIA5: Using the button role on non-button elements with keyboard handlers", "H91: Using HTML form controls and links"],
        "keywords": ["button", "name", "role", "aria-label", "tabindex", "interactive", "clickable", "fake button"],
        "framework_patterns": {
            "html": '<button type="button" aria-label="Close dialogue window"><svg aria-hidden="true">...</svg></button>',
            "react": '<button type="button" aria-label="Close dialogue window" onClick={handleClose}><svg aria-hidden="true">...</svg></button>',
            "vue": '<button type="button" aria-label="Close dialogue window" @click="handleClose"><svg aria-hidden="true">...</svg></button>'
        },
        "testing_steps": "Navigate using Tab key. Verify focus reaches control, announces role 'button' and name 'Close dialogue window', and activates with Space or Enter."
    },
    {
        "id": "wcag-2.4.4-link-purpose",
        "sc": "2.4.4",
        "name": "Link Purpose (In Context)",
        "level": "A",
        "principle": "Operable",
        "summary": "The purpose of each link can be determined from the link text alone or from the link text together with its programmatically determined link context.",
        "techniques": ["ARIA8: Using aria-label for link purpose", "H30: Providing link text that describes the purpose of a link", "H77: Using in-context list items"],
        "keywords": ["link", "click here", "read more", "anchor", "url", "destination", "context"],
        "framework_patterns": {
            "html": '<a href="/admissions" aria-label="Read more about college admissions guidelines">Read more</a>',
            "react": '<a href="/admissions" aria-label="Read more about college admissions guidelines">Read more</a>',
            "vue": '<router-link to="/admissions" aria-label="Read more about college admissions guidelines">Read more</router-link>'
        },
        "testing_steps": "Use screen reader link-list shortcut (NVDA: Insert+F7, VoiceOver: Rotor Links). Verify link purpose is unambiguous without reading surrounding body text."
    },
    {
        "id": "wcag-3.3.2-labels",
        "sc": "3.3.2",
        "name": "Labels or Instructions",
        "level": "A",
        "principle": "Understandable",
        "summary": "Labels or instructions are provided when content requires user input.",
        "techniques": ["H44: Using label elements to associate text labels with form controls", "ARIA16: Using aria-labelledby to provide a name for user interface controls"],
        "keywords": ["label", "input", "form", "instruction", "placeholder", "associated", "field"],
        "framework_patterns": {
            "html": '<label for="student-email">Email Address</label>\n<input type="email" id="student-email" name="email" required>',
            "react": '<label htmlFor="student-email">Email Address</label>\n<input type="email" id="student-email" name="email" required />',
            "vue": '<label for="student-email">Email Address</label>\n<input type="email" id="student-email" v-model="email" required />'
        },
        "testing_steps": "Click the text label. Verify that cursor focus automatically transfers to the corresponding input box."
    },
    {
        "id": "wcag-2.1.2-no-keyboard-trap",
        "sc": "2.1.2",
        "name": "No Keyboard Trap",
        "level": "A",
        "principle": "Operable",
        "summary": "If keyboard focus can be moved to a component of the page using a keyboard interface, then focus can be moved away from that component using only a keyboard interface.",
        "techniques": ["G21: Ensuring that users are not trapped in content", "ARIA: APG Modal Dialog pattern with Escape key handling"],
        "keywords": ["keyboard", "trap", "tab", "focus", "modal", "dialog", "escape"],
        "framework_patterns": {
            "html": '<div role="dialog" aria-modal="true" aria-labelledby="modal-title" onkeydown="if(event.key===\'Escape\') closeModal()">...</div>',
            "react": '<div role="dialog" aria-modal="true" aria-labelledby="modal-title" onKeyDown={(e) => e.key === "Escape" && onClose()}>...</div>',
            "vue": '<div role="dialog" aria-modal="true" aria-labelledby="modal-title" @keydown.esc="onClose">...</div>'
        },
        "testing_steps": "Tab into the modal. Press Escape to verify it dismisses and returns focus to the button that originally opened it."
    },
    {
        "id": "wcag-2.5.8-target-size",
        "sc": "2.5.8",
        "name": "Target Size (Minimum)",
        "level": "AA",
        "principle": "Operable",
        "summary": "The size of the target for pointer inputs is at least 24 by 24 CSS pixels, except where spacing or inline content exempts it.",
        "techniques": ["CSS: Ensuring minimum width and height of 24px with padding", "C42: Using min-height and min-width to ensure target size"],
        "keywords": ["target", "size", "touch", "pointer", "24px", "tap", "click"],
        "framework_patterns": {
            "html": '<button type="button" style="min-width: 24px; min-height: 24px; padding: 6px;">Action</button>',
            "react": '<button type="button" className="min-w-6 min-h-6 p-2">Action</button>',
            "vue": '<button type="button" class="min-w-6 min-h-6 p-2">Action</button>'
        },
        "testing_steps": "Inspect the button bounding client rect dimensions in DevTools to ensure rendered width and height are at least 24x24 CSS pixels."
    },
    {
        "id": "wcag-1.2.2-captions",
        "sc": "1.2.2",
        "name": "Captions (Prerecorded)",
        "level": "A",
        "principle": "Perceivable",
        "summary": "Captions are provided for all prerecorded audio content in synchronized media.",
        "techniques": ["H95: Using the track element to provide English captions", "G87: Providing closed captions"],
        "keywords": ["video", "caption", "track", "subtitles", "audio", "multimedia"],
        "framework_patterns": {
            "html": '<video controls>\n  <source src="presentation.mp4" type="video/mp4">\n  <track kind="captions" src="captions.vtt" srclang="en" label="English" default>\n</video>',
            "react": '<video controls>\n  <source src={videoSrc} type="video/mp4" />\n  <track kind="captions" src={captionSrc} srcLang="en" label="English" default />\n</video>',
            "vue": '<video controls>\n  <source :src="videoSrc" type="video/mp4">\n  <track kind="captions" :src="captionSrc" srclang="en" label="English" default>\n</video>'
        },
        "testing_steps": "Play video and activate the CC button. Verify captions appear synchronized with spoken dialogue."
    }
]

def tokenize(text: str) -> List[str]:
    return [w.lower() for w in re.findall(r'\b[a-zA-Z0-9_\-\.]+\b', text) if len(w) > 1]

def retrieve_guidelines(query: str, top_k: int = 2) -> List[Dict[str, Any]]:
    """
    RAG semantic retrieval: calculates BM25-style term overlap and keyword relevance score
    between the query/issue metadata and curated WCAG 2.2 guideline documentation.
    """
    query_tokens = set(tokenize(query))
    if not query_tokens:
        return []

    scored_docs = []
    for doc in WCAG_KNOWLEDGE_DOCS:
        score = 0.0
        doc_tokens = set(tokenize(doc["name"] + " " + doc["summary"] + " " + " ".join(doc["keywords"]) + " " + doc["sc"]))
        
        # Exact SC match (e.g. "1.1.1")
        if any(sc in query for sc in [doc["sc"], doc["id"]]):
            score += 15.0
            
        # Keyword matches
        for kw in doc["keywords"]:
            if kw in query.lower():
                score += 4.0
                
        # Token overlap
        overlap = query_tokens.intersection(doc_tokens)
        score += len(overlap) * 1.5

        if score > 0:
            scored_docs.append((score, doc))

    scored_docs.sort(key=lambda x: x[0], reverse=True)
    return [doc for _, doc in scored_docs[:top_k]]

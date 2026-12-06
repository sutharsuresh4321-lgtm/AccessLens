import json
import re
import uuid
import httpx
from typing import Dict, Any, Optional, List
from pydantic import BaseModel, Field
from backend.config import settings
from backend.rag_knowledge import retrieve_guidelines
from backend.fix_supervisor import verify_remediation_snippet

class AnalysisAgentOutput(BaseModel):
    root_cause: str
    wcag_sc: str
    sc_name: str
    user_impact: str
    priority: str
    retrieved_citation: str
    uncertainty_level: str = "low"

class SolutionAgentOutput(BaseModel):
    explanation: str
    why_it_matters: str
    suggested_action: str
    code_language: str = "html"
    before_snippet: Optional[str] = None
    after_snippet: Optional[str] = None
    framework_variants: Dict[str, str] = Field(default_factory=dict)
    testing_steps: str
    caveats: Optional[str] = None
    manual_review_needed: bool = True
    verification_status: str = "unverified"
    verification_reason: Optional[str] = None

def run_agent1_problem_analysis(
    rule_id: str,
    description: str,
    selector: str,
    html_snippet: str,
    failure_summary: str,
    wcag_tags: list
) -> AnalysisAgentOutput:
    """
    Agent 1 (Problem Analysis Agent):
    Examines the DOM element, retrieves grounded WCAG 2.2 references from RAG knowledge base,
    and identifies the technical root cause and user impact without hallucination.
    """
    query = f"{rule_id} {description} {failure_summary}"
    rag_docs = retrieve_guidelines(query, top_k=1)
    
    if rag_docs:
        doc = rag_docs[0]
        wcag_sc = doc["sc"]
        sc_name = doc["name"]
        citation = f"WCAG 2.2 SC {wcag_sc} ({sc_name}) [{doc['level']}] - {doc['techniques'][0]}"
    else:
        wcag_sc = "4.1.2"
        sc_name = "Name, Role, Value"
        citation = "WCAG 2.2 Level AA Standard Specification"

    # Analyze root cause
    if "alt" in rule_id or "image" in rule_id:
        root_cause = "Missing or meaningless alternative text on graphical element prevents screen reader announcement."
        impact = "Screen reader users cannot perceive the content or meaning of the image."
        priority = "Critical"
    elif "contrast" in rule_id:
        root_cause = "Insufficient visual luminance ratio between foreground text and underlying background color."
        impact = "Users with low vision, color blindness, or situational glare cannot read the text."
        priority = "Serious"
    elif "button" in rule_id or "name" in rule_id:
        root_cause = "Interactive control has no discernible programmatic accessible name in accessibility tree."
        impact = "Speech-control and screen-reader users cannot target or identify the control."
        priority = "Critical"
    elif "link" in rule_id:
        root_cause = "Anchor tag uses ambiguous anchor text lacking context when read outside the paragraph."
        impact = "Screen reader users navigating by link lists cannot tell where the link leads."
        priority = "Serious"
    elif "label" in rule_id:
        root_cause = "Form input control has no associated permanent <label> element or aria-label attribute."
        impact = "Assistive technology users do not know what data is required in this input field."
        priority = "Serious"
    else:
        root_cause = f"Element markup violates {rule_id} structural conformance specification."
        impact = "Assistive technologies may fail to render or interact with this component predictably."
        priority = "Moderate"

    return AnalysisAgentOutput(
        root_cause=root_cause,
        wcag_sc=wcag_sc,
        sc_name=sc_name,
        user_impact=impact,
        priority=priority,
        retrieved_citation=citation,
        uncertainty_level="low" if html_snippet else "medium"
    )

def run_agent2_solution_support(
    analysis: AnalysisAgentOutput,
    rule_id: str,
    selector: str,
    html_snippet: str,
    failure_summary: str
) -> SolutionAgentOutput:
    """
    Agent 2 (Solution Support Agent):
    Receives verified analysis from Agent 1, crafts framework-aware accessible implementations
    (Plain HTML, React JSX, Vue), and specifies exact manual testing steps.
    """
    query = f"{rule_id} {analysis.wcag_sc}"
    rag_docs = retrieve_guidelines(query, top_k=1)
    doc = rag_docs[0] if rag_docs else None

    framework_variants = doc.get("framework_patterns", {}) if doc else {}
    testing_steps = doc.get("testing_steps", "Navigate with keyboard Tab and verify with NVDA or VoiceOver.") if doc else "Verify element accessible name and keyboard operation."

    rule_lower = rule_id.lower()
    before = html_snippet if html_snippet else "<div>...</div>"

    if "alt" in rule_lower or "image" in rule_lower:
        explanation = "Add a concise, informative alt attribute describing the image content or purpose."
        action = "Ensure all <img> elements include an alt attribute. If decorative, set alt=\"\"."
        after = before.replace("<img", '<img alt="Descriptive summary of the image"') if "alt=" not in before else re.sub(r'alt=["\'][^"\']*["\']', 'alt="Descriptive summary of the image"', before)
        caveats = "Do not use 'image of' or filename as the alt text."
        lang = "html"
    elif "contrast" in rule_lower:
        explanation = "Adjust CSS color values to achieve at least a 4.5:1 contrast ratio against the background."
        action = "Update foreground color to a darker shade or background color to a lighter shade."
        after = '<span style="color: #0f172a; background-color: #f8fafc;">Accessible high-contrast text</span>'
        caveats = "Ensure contrast compliance remains across hover and focus pseudo-states."
        lang = "css"
    elif "button" in rule_lower or "name" in rule_lower:
        explanation = "Supply an explicit accessible name using text content or aria-label."
        action = "Add visible button text, aria-label, or an associated label element."
        after = '<button type="button" aria-label="Perform action">' + (before if "<button" not in before else "Confirm Action") + '</button>'
        caveats = "Prefer native <button> elements over <div> or <span> with click handlers."
        lang = "html"
    elif "link" in rule_lower:
        explanation = "Make anchor text descriptive so it can be understood out of context."
        action = "Replace ambiguous phrases like 'click here' with the specific document or destination name."
        after = re.sub(r'>.*?</a\b', '>View Detailed Course Guidelines</a>', before, flags=re.DOTALL) if "</a>" in before else '<a href="#" aria-label="Detailed Course Guidelines">Read more</a>'
        caveats = "Ensure destination is clear when read independently in screen reader link dialogs."
        lang = "html"
    else:
        explanation = f"Correct markup to comply with {analysis.wcag_sc} {analysis.sc_name}."
        action = f"Apply APG pattern recommended for {rule_id}."
        after = f"<!-- Accessible implementation for {rule_id} -->\n" + before
        caveats = "Check keyboard navigation and ARIA attributes in DevTools."
        lang = "html"

    # Step 3: Supervision Agent verification
    verification = verify_remediation_snippet(rule_id, before, after)

    return SolutionAgentOutput(
        explanation=explanation,
        why_it_matters=analysis.user_impact,
        suggested_action=action,
        code_language=lang,
        before_snippet=before,
        after_snippet=after,
        framework_variants=framework_variants,
        testing_steps=testing_steps,
        caveats=caveats,
        manual_review_needed=True,
        verification_status=verification["verification_status"],
        verification_reason=verification["reason"]
    )

async def generate_dual_agent_remediation(
    rule_id: str,
    description: str,
    selector: str,
    html_snippet: str,
    failure_summary: str,
    wcag_tags: list
) -> Dict[str, Any]:
    """
    Coordinates Agent 1 (Problem Analysis), Agent 2 (Solution Support),
    and Supervision Agent (Automated verification).
    """
    provider = settings.AI_PROVIDER.lower().strip()
    
    if provider == "none":
        raise ValueError("AI remediation is disabled in system configuration (AI_PROVIDER=none).")

    # Step 1: Agent 1 - Problem Analysis (Grounded in RAG)
    analysis = run_agent1_problem_analysis(rule_id, description, selector, html_snippet, failure_summary, wcag_tags)

    # Step 2: Agent 2 - Solution Support (Framework-aware)
    solution = run_agent2_solution_support(analysis, rule_id, selector, html_snippet, failure_summary)

    # If external LLM is configured (Gemini/OpenAI), enrich explanation while keeping groundings
    if provider == "gemini" and settings.GEMINI_API_KEY:
        try:
            prompt = f"""You are an accessibility remediation engineer. Refine this fix advice:
Rule: {rule_id} ({analysis.sc_name} SC {analysis.wcag_sc})
Root cause: {analysis.root_cause}
Snippet: {html_snippet[:800]}

Respond ONLY in JSON matching:
{{"explanation": "...", "suggested_action": "...", "caveats": "..."}}"""
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.GEMINI_MODEL}:generateContent?key={settings.GEMINI_API_KEY}"
            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.post(url, json={
                    "contents": [{"parts": [{"text": prompt}]}],
                    "generationConfig": {"response_mime_type": "application/json"}
                })
                if resp.status_code == 200:
                    data = resp.json()
                    res_json = json.loads(data["candidates"][0]["content"]["parts"][0]["text"])
                    solution.explanation = res_json.get("explanation", solution.explanation)
                    solution.suggested_action = res_json.get("suggested_action", solution.suggested_action)
                    solution.caveats = res_json.get("caveats", solution.caveats)
        except Exception:
            pass  # Fallback to verified local synthesis safely

    return {
        "provider": provider,
        "model": "dual-agent-rag-v2",
        "analysis": analysis.model_dump(),
        "solution": solution.model_dump()
    }

def answer_ask_accesslens_chat(question: str) -> Dict[str, Any]:
    """
    Conversational 'Ask AccessLens' assistant grounded in RAG WCAG knowledge base.
    """
    matched_docs = retrieve_guidelines(question, top_k=2)
    
    if not matched_docs:
        return {
            "answer": "AccessLens could not locate an exact WCAG 2.2 Success Criterion matching your question. Please refer to https://www.w3.org/WAI/WCAG22/quickref/ for full guidelines.",
            "citations": [],
            "found": False
        }

    doc = matched_docs[0]
    answer = (
        f"**WCAG 2.2 Success Criterion {doc['sc']} ({doc['name']}) [Level {doc['level']}]**\n\n"
        f"**Requirement:** {doc['summary']}\n\n"
        f"**Recommended W3C Techniques:**\n" + "\n".join([f"- {t}" for t in doc["techniques"]]) + "\n\n"
        f"**Testing Instruction:** {doc['testing_steps']}"
    )

    citations = [f"W3C WCAG 2.2 SC {d['sc']} - {d['name']}" for d in matched_docs]

    return {
        "answer": answer,
        "citations": citations,
        "found": True
    }

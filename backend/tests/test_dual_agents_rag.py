import pytest
from backend.rag_knowledge import retrieve_guidelines
from backend.dual_agents import (
    run_agent1_problem_analysis,
    run_agent2_solution_support,
    answer_ask_accesslens_chat
)
from backend.fix_supervisor import verify_remediation_snippet

def test_rag_guideline_retrieval():
    docs_alt = retrieve_guidelines("missing image alt text", top_k=1)
    assert len(docs_alt) > 0
    assert docs_alt[0]["sc"] == "1.1.1"
    assert "alt" in docs_alt[0]["keywords"]

    docs_contrast = retrieve_guidelines("color contrast 1.4.3", top_k=1)
    assert len(docs_contrast) > 0
    assert docs_contrast[0]["sc"] == "1.4.3"

    docs_target = retrieve_guidelines("touch target size 24px", top_k=1)
    assert len(docs_target) > 0
    assert docs_target[0]["sc"] == "2.5.8"

def test_dual_agent_workflow():
    # Agent 1 Analysis
    analysis = run_agent1_problem_analysis(
        rule_id="image-alt",
        description="Images must have alternate text",
        selector="#hero-img",
        html_snippet='<img src="banner.jpg">',
        failure_summary="Element does not have an alt attribute",
        wcag_tags=["wcag2a", "wcag111"]
    )
    assert analysis.wcag_sc == "1.1.1"
    assert "screen reader" in analysis.user_impact.lower()
    assert analysis.priority == "Critical"

    # Agent 2 Solution Support
    solution = run_agent2_solution_support(
        analysis=analysis,
        rule_id="image-alt",
        selector="#hero-img",
        html_snippet='<img src="banner.jpg">',
        failure_summary="Element does not have an alt attribute"
    )
    assert "alt=" in solution.after_snippet
    assert "html" in solution.framework_variants
    assert "react" in solution.framework_variants
    assert "testing_steps" in solution.model_dump()
    assert solution.verification_status in ["verified", "verified_heuristically"]

def test_supervision_agent_catches_incomplete_fix():
    # If after_snippet is completely empty, it should flag as unverified
    res_empty = verify_remediation_snippet("image-alt", '<img src="a.jpg">', '')
    assert not res_empty["verified"]
    assert res_empty["verification_status"] == "unverified"

def test_ask_accesslens_chat_grounding():
    resp = answer_ask_accesslens_chat("What does target size 2.5.8 mean?")
    assert resp["found"] is True
    assert "2.5.8" in resp["answer"]
    assert len(resp["citations"]) > 0

    resp_unknown = answer_ask_accesslens_chat("xyz unknown query non-existent-term-123456")
    assert resp_unknown["found"] is False

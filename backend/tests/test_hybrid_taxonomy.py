import pytest
from backend.taxonomy import get_taxonomy_entry, calculate_pour_scores
from backend.readability import count_syllables, calculate_flesch_kincaid_grade

def test_pour_taxonomy_mapping():
    tax = get_taxonomy_entry("image-alt")
    assert tax["principle"] == "Perceivable"
    assert tax["wcag_sc"] == "1.1.1"
    assert "Blind" in tax["user_groups"]
    assert "real_life_scenario" in tax

    tax_fake = get_taxonomy_entry("fake-button")
    assert tax_fake["principle"] == "Robust"
    assert "Keyboard-only" in tax_fake["user_groups"]

    tax_vague = get_taxonomy_entry("vague-link-text")
    assert tax_vague["wcag_sc"] == "2.4.4"
    assert tax_vague["principle"] == "Operable"

def test_calculate_pour_scores():
    mock_issues = [
        {"rule_id": "image-alt", "impact": "critical"},
        {"rule_id": "button-name", "impact": "serious"},
        {"rule_id": "color-contrast", "impact": "moderate"},
    ]
    scores = calculate_pour_scores(mock_issues)
    assert "overall_score" in scores
    assert 0 <= scores["overall_score"] <= 100
    assert "principle_scores" in scores
    assert "Perceivable" in scores["principle_scores"]
    assert "user_group_scores" in scores
    assert "Blind" in scores["user_group_scores"]
    assert scores["overall_score"] < 100

def test_readability_calculation():
    easy_text = "This is a simple sentence. We like clean code. It is very easy to read and understand."
    res_easy = calculate_flesch_kincaid_grade(easy_text)
    assert res_easy["grade_level"] < 8.0
    assert not res_easy["is_difficult"]

    hard_text = (
        "In accordance with multidisciplinary sociotechnical paradigms, the epistemological formulation "
        "of contemporary ontological frameworks necessitates an exhaustive categorization of pedagogical hermeneutics. "
        "Consequently, the contextualization of institutional infrastructure demands unprecedented bureaucratic scrutiny."
    )
    res_hard = calculate_flesch_kincaid_grade(hard_text)
    assert res_hard["grade_level"] >= 10.0
    assert res_hard["is_difficult"]

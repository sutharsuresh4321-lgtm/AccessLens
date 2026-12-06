from pydantic import BaseModel, HttpUrl, Field
from typing import Optional, List, Dict, Any

class ViewportConfig(BaseModel):
    width: int = Field(default=1366, ge=320, le=3840)
    height: int = Field(default=768, ge=240, le=2160)

class ScanCreateRequest(BaseModel):
    url: str
    viewport: Optional[ViewportConfig] = Field(default_factory=ViewportConfig)

class ScanCreateResponse(BaseModel):
    id: str
    status: str
    status_url: str
    submitted_url: str
    created_at: str

class IssueItem(BaseModel):
    id: str
    page_id: str
    scan_id: str
    rule_id: str
    impact: str
    description: str
    help_url: Optional[str]
    wcag_tags: List[str]
    selector: str
    html_snippet: str
    failure_summary: Optional[str]
    manual_review: bool
    fingerprint: str
    created_at: str

class ScannedPageInfo(BaseModel):
    id: str
    scan_id: str
    final_url: str
    title: Optional[str]
    viewport_width: int
    viewport_height: int
    browser_version: str
    engine_version: str

class ScanSummary(BaseModel):
    total_issues: int
    critical: int
    serious: int
    moderate: int
    minor: int
    manual_review_items: int
    overall_score: int = 100
    principle_scores: Dict[str, int] = Field(default_factory=dict)
    user_group_scores: Dict[str, int] = Field(default_factory=dict)
    user_group_counts: Dict[str, int] = Field(default_factory=dict)

class ScanDetailResponse(BaseModel):
    id: str
    submitted_url: str
    status: str
    created_at: str
    started_at: Optional[str] = None
    finished_at: Optional[str] = None
    error_code: Optional[str] = None
    error_message: Optional[str] = None
    baseline_scan_id: Optional[str] = None
    page: Optional[ScannedPageInfo] = None
    summary: Optional[ScanSummary] = None
    lighthouse: Optional[Dict[str, Any]] = None
    limitations: List[str] = []

class RemediationRequest(BaseModel):
    detail_level: Optional[str] = "concise"

class RemediationResponse(BaseModel):
    id: str
    issue_id: str
    scan_id: str
    provider: str
    model: str
    status: str
    explanation: str
    why_it_matters: str
    suggested_action: str
    code_language: Optional[str] = "html"
    before_snippet: Optional[str] = None
    after_snippet: Optional[str] = None
    framework_variants: Dict[str, str] = Field(default_factory=dict)
    testing_steps: Optional[str] = None
    caveats: Optional[str] = None
    manual_review_needed: bool = True
    verification_status: str = "unverified"
    verification_reason: Optional[str] = None
    advisory_warning: str = "AI-generated advisory; review before use. Never automatically applied or executed."
    created_at: str

class ChatRequest(BaseModel):
    question: str

class ChatResponse(BaseModel):
    answer: str
    citations: List[str]
    found: bool

class RescanComparisonResponse(BaseModel):
    baseline_scan_id: str
    current_scan_id: str
    resolved_count: int
    recurring_count: int
    new_count: int
    resolved_issues: List[Dict[str, Any]]
    recurring_issues: List[Dict[str, Any]]
    new_issues: List[Dict[str, Any]]
    uncertainty_note: str

class ReportExportRequest(BaseModel):
    format: str = Field(pattern="^(json|pdf)$")

class SnippetAuditRequest(BaseModel):
    code: str
    framework: str = "html"

class SnippetAuditResponse(BaseModel):
    framework: str
    issue_count: int
    snippet_score: int
    findings: List[Dict[str, str]]
    summary: str

class PromptEnhanceRequest(BaseModel):
    prompt: str
    target_stack: str = "React + Tailwind"

class PromptEnhanceResponse(BaseModel):
    original_prompt: str
    target_stack: str
    enhanced_prompt: str
    checklist_injected: List[str]

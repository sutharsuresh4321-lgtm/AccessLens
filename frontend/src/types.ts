export interface TaxonomyInfo {
  wcag_sc: string;
  sc_name: string;
  level: string;
  principle: 'Perceivable' | 'Operable' | 'Understandable' | 'Robust';
  repair_type: string;
  user_groups: string[];
  why_it_matters: string;
  real_life_scenario: string;
}

export interface ScanSummary {
  total_issues: number;
  critical: number;
  serious: number;
  moderate: number;
  minor: number;
  manual_review_items: number;
  overall_score?: number;
  principle_scores?: Record<string, number>;
  user_group_scores?: Record<string, number>;
  user_group_counts?: Record<string, number>;
}

export interface ScannedPageInfo {
  id: string;
  scan_id: string;
  final_url: string;
  title: string | null;
  viewport_width: number;
  viewport_height: number;
  browser_version: string;
  engine_version: string;
}

export interface LighthouseCategory {
  id: 'performance' | 'accessibility' | 'best_practices' | 'seo' | 'agentic_browsing';
  title: string;
  score: number;
  score_display?: string;
  passed_count: number;
  failed_count: number;
  manual_count: number;
  description: string;
}

export interface LighthouseAuditItem {
  id: string;
  title: string;
  description?: string;
  category: string;
  status: 'pass' | 'fail' | 'manual' | 'not-applicable';
  score?: number;
  weight?: number;
  impact?: string;
  failing_elements?: number;
  help_url?: string | null;
  display_value?: string;
  guidance?: string;
  metric_tags?: string[];
}

export interface LighthouseDiagnostic {
  label: string;
  value: string;
  category: string;
  metric_tags?: string[];
}

export interface LighthouseInsightItem {
  id: string;
  title: string;
  status: 'pass' | 'warning' | 'fail' | 'not-checked';
  saving_or_value: string;
  detail: string;
  metric_tags: string[];
}

export interface LighthouseInsightDetailCard {
  id: string;
  title: string;
  status: 'pass' | 'warning' | 'fail' | 'not-checked';
  summary: string;
  metric_tags: string[];
  details: {
    note?: string;
    checklist?: Array<{ label: string; passed: boolean }>;
    element_snippet?: string | null;
    preconnect_origins?: string[];
    resources?: Array<{ url: string; type?: string; transferKb: number; durationMs: number; startTimeMs?: number }>;
    images?: Array<{
      src: string;
      alt: string;
      naturalWidth: number;
      naturalHeight: number;
      renderedWidth: number;
      renderedHeight: number;
      hasExplicitSize: boolean;
      loading: string;
      fetchpriority: string;
      transferKb?: number;
      isModern: boolean;
    }>;
    total_elements?: number;
    max_depth?: number;
    deepest_selector?: string;
    most_children_count?: number;
    most_children_selector?: string;
    subparts?: Array<{ label: string; value: string }>;
  };
}

export interface LighthouseDiagnosticDetailCard {
  id: string;
  title: string;
  status: 'pass' | 'warning' | 'fail' | 'not-checked';
  summary: string;
  metric_tags: string[];
  items: Array<Record<string, unknown>>;
}

export interface LighthouseCoreVital {
  id: string;
  label: string;
  value: string;
  status: 'pass' | 'warning' | 'fail' | 'not-checked';
}

export interface LighthouseGovernanceItem {
  id: string;
  title: string;
  status: 'pass' | 'fail' | 'manual' | 'not-checked';
  detail: string;
  category: string;
}

export interface LighthouseTreemapNode {
  label: string;
  count: number;
}

export interface LighthouseScreenshot {
  label: string;
  data_url: string;
}

export interface VisualIssueOverlay {
  rule_id: string;
  impact: string;
  selector: string;
  x_pct: number;
  y_pct: number;
  w_pct: number;
  h_pct: number;
}

export interface TabOrderStop {
  step: number;
  tag: string;
  role: string;
  label: string;
  hasVisibleFocus: boolean;
  x_pct: number;
  y_pct: number;
  inViewport: boolean;
}

export interface SrOutline {
  headings: Array<{ level: number; text: string }>;
  landmarks: Array<{ tag: string; role: string; label: string }>;
}

export interface VisualInspection {
  issue_overlays: VisualIssueOverlay[];
  tab_order: TabOrderStop[];
  sr_outline: SrOutline;
}

export interface ContrastAnalysis {
  foreground: string;
  background: string;
  current_ratio: number;
  passes_aa: boolean;
  passes_aa_large: boolean;
  passes_aaa: boolean;
  suggested_aa_foreground: string | null;
  suggested_aa_large_foreground: string | null;
  suggested_aaa_foreground: string | null;
}

export interface SnippetAuditFinding {
  rule_id: string;
  severity: string;
  wcag_sc: string;
  message: string;
  element: string;
  fix_hint: string;
}

export interface SnippetAuditResult {
  framework: string;
  issue_count: number;
  snippet_score: number;
  findings: SnippetAuditFinding[];
  summary: string;
}

export interface PromptEnhanceResult {
  original_prompt: string;
  target_stack: string;
  enhanced_prompt: string;
  checklist_injected: string[];
}

export interface LighthouseEnvironment {
  viewport: string;
  device_mode: string;
  engine: string;
  browser_version?: string;
  session_type?: string;
  load_type?: string;
  throttling?: string;
  captured_at?: string | null;
  headers_inspected?: boolean;
}

export interface LighthouseReport {
  categories: Record<string, LighthouseCategory>;
  weighted_accessibility_score: number;
  core_vitals?: LighthouseCoreVital[];
  failed_audits: LighthouseAuditItem[];
  passed_audits: LighthouseAuditItem[];
  manual_audits: LighthouseAuditItem[];
  not_applicable_audits?: LighthouseAuditItem[];
  diagnostics: LighthouseDiagnostic[];
  insights_and_diagnostics?: LighthouseInsightItem[];
  insights_details?: LighthouseInsightDetailCard[];
  diagnostics_details?: LighthouseDiagnosticDetailCard[];
  governance_checks?: {
    best_practices_security?: LighthouseGovernanceItem[];
    seo_structured_data?: LighthouseGovernanceItem[];
    agentic_discoverability?: LighthouseGovernanceItem[];
  };
  dom_treemap?: LighthouseTreemapNode[];
  screenshots?: LighthouseScreenshot[];
  visual_inspection?: VisualInspection;
  environment?: LighthouseEnvironment;
  scoring_methodology: string;
}

export interface ScanDetail {
  id: string;
  submitted_url: string;
  status: 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';
  created_at: string;
  started_at: string | null;
  finished_at: string | null;
  error_code: string | null;
  error_message: string | null;
  baseline_scan_id: string | null;
  page: ScannedPageInfo | null;
  summary: ScanSummary | null;
  lighthouse?: LighthouseReport | null;
  limitations: string[];
}

export interface AccessibilityIssue {
  id: string;
  page_id: string;
  scan_id: string;
  rule_id: string;
  impact: 'critical' | 'serious' | 'moderate' | 'minor' | 'unknown';
  description: string;
  help_url: string | null;
  wcag_tags: string[];
  selector: string;
  html_snippet: string;
  failure_summary: string | null;
  manual_review: boolean;
  fingerprint: string;
  created_at: string;
  taxonomy?: TaxonomyInfo;
  contrast_analysis?: ContrastAnalysis | null;
}

export interface RemediationSuggestion {
  id: string;
  issue_id: string;
  scan_id: string;
  provider: string;
  model: string;
  status: string;
  explanation: string;
  why_it_matters: string;
  suggested_action: string;
  code_language: string;
  before_snippet: string | null;
  after_snippet: string | null;
  framework_variants?: Record<string, string>;
  testing_steps?: string;
  caveats: string | null;
  manual_review_needed: boolean;
  verification_status?: string;
  verification_reason?: string;
  advisory_warning: string;
  created_at: string;
}

export interface ChatMessage {
  sender: 'user' | 'assistant';
  text: string;
  citations?: string[];
  timestamp: string;
}

export interface RescanComparison {
  baseline_scan_id: string;
  current_scan_id: string;
  resolved_count: number;
  recurring_count: number;
  new_count: number;
  resolved_issues: AccessibilityIssue[];
  recurring_issues: AccessibilityIssue[];
  new_issues: AccessibilityIssue[];
  uncertainty_note: string;
}

export interface ScanHistoryItem {
  id: string;
  submitted_url: string;
  status: string;
  created_at: string;
  finished_at: string | null;
  error_code: string | null;
  baseline_scan_id: string | null;
}

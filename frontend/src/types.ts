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
  caveats: string | null;
  manual_review_needed: boolean;
  advisory_warning: string;
  created_at: string;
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

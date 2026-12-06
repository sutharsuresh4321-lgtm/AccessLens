import { useState } from 'react';
import {
  Sparkles,
  ExternalLink,
  Code2,
  AlertCircle,
  Copy,
  Check,
  ShieldCheck,
  FileQuestion,
  Users
} from 'lucide-react';
import type { AccessibilityIssue, RemediationSuggestion } from '../types';

interface RemediationPanelProps {
  issue: AccessibilityIssue | null;
  suggestion: RemediationSuggestion | null;
  isLoading: boolean;
  onRequestRemediation: (issueId: string) => void;
  error: string | null;
}

export const RemediationPanel = ({
  issue,
  suggestion,
  isLoading,
  onRequestRemediation,
  error
}: RemediationPanelProps) => {
  const [copiedBefore, setCopiedBefore] = useState(false);
  const [copiedAfter, setCopiedAfter] = useState(false);

  if (!issue) {
    return (
      <div className="bg-[#FFFFFF] border border-[#DADCE0] rounded-[8px] p-8 text-center">
        <FileQuestion className="w-10 h-10 mx-auto text-[#5F6368] mb-3" />
        <h3 className="text-sm font-semibold text-[#202124]">No Diagnostic Selected</h3>
        <p className="text-xs text-[#5F6368] mt-1 leading-relaxed">
          Select any finding from Accessibility Diagnostics to inspect affected DOM elements and generate AI remediation guidance.
        </p>
      </div>
    );
  }

  const copyToClipboard = (text: string, isAfter: boolean) => {
    navigator.clipboard.writeText(text);
    if (isAfter) {
      setCopiedAfter(true);
      setTimeout(() => setCopiedAfter(false), 2000);
    } else {
      setCopiedBefore(true);
      setTimeout(() => setCopiedBefore(false), 2000);
    }
  };

  return (
    <section
      aria-label="Finding Details and AI Remediation"
      className="bg-[#FFFFFF] border border-[#DADCE0] rounded-[8px] overflow-hidden flex flex-col"
    >
      {/* Header */}
      <div className="p-4 border-b border-[#DADCE0] bg-[#FFFFFF] flex items-center justify-between gap-3">
        <div className="min-w-0">
          <span className="text-xs font-mono text-[#1967D2] font-semibold block">
            {issue.rule_id}
          </span>
          <h3 className="text-base font-semibold text-[#202124] mt-0.5">
            Element Inspection &amp; Remediation
          </h3>
        </div>
        {issue.help_url && (
          <a
            href={issue.help_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-[#1967D2] hover:bg-[#E8F0FE] font-medium bg-[#FFFFFF] px-3 py-1.5 rounded-full border border-[#DADCE0] shrink-0 transition-colors"
          >
            WCAG Docs <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>

      <div className="p-5 space-y-5 overflow-y-auto max-h-[680px]">
        {/* DOM Snippet & Target */}
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#5F6368] mb-1.5">
            Affected DOM Node
          </label>
          <div className="bg-[#F8F9FA] p-3 rounded-[6px] border border-[#E0E2E6] font-mono text-xs text-[#202124] break-all overflow-x-auto">
            {issue.html_snippet || '<no html snippet recorded>'}
          </div>
          <div className="mt-2 text-xs text-[#5F6368] flex flex-wrap items-baseline gap-1.5">
            <span className="font-medium">Selector:</span>
            <code className="font-mono text-[#202124] bg-[#F1F3F4] px-2 py-0.5 rounded-[4px] border border-[#E0E2E6] break-all">
              {issue.selector}
            </code>
          </div>
        </div>

        {/* Failure Summary */}
        {issue.failure_summary && (
          <div className="bg-[#F8F9FA] p-3 rounded-[6px] border border-[#E0E2E6]">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#5F6368] mb-1">
              Diagnostic Failure Summary
            </div>
            <p className="text-xs text-[#202124] font-mono whitespace-pre-wrap leading-relaxed">
              {issue.failure_summary}
            </p>
          </div>
        )}

        {/* Smart Color Contrast Fixer & Accessible Shade Matcher */}
        {issue.contrast_analysis && (
          <div className="bg-[#F8F9FA] p-3.5 rounded-[6px] border border-[#DADCE0] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#202124]">
                Smart Color Contrast Fixer
              </span>
              <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-[4px] bg-[#FCE8E6] text-[#A50E0E] border border-[#FAD2CF]">
                {issue.contrast_analysis.current_ratio}:1 (Fails AA 4.5:1)
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-[#FFFFFF] border border-[#DADCE0] p-2 rounded-[6px] flex items-center gap-2">
                <span
                  className="w-5 h-5 rounded-[4px] border border-[#DADCE0] shrink-0"
                  style={{ backgroundColor: issue.contrast_analysis.foreground }}
                />
                <div className="min-w-0">
                  <span className="text-[10px] text-[#5F6368] block">Current FG</span>
                  <span className="font-mono font-semibold text-[#202124]">
                    {issue.contrast_analysis.foreground}
                  </span>
                </div>
              </div>
              <div className="bg-[#FFFFFF] border border-[#DADCE0] p-2 rounded-[6px] flex items-center gap-2">
                <span
                  className="w-5 h-5 rounded-[4px] border border-[#DADCE0] shrink-0"
                  style={{ backgroundColor: issue.contrast_analysis.background }}
                />
                <div className="min-w-0">
                  <span className="text-[10px] text-[#5F6368] block">Background</span>
                  <span className="font-mono font-semibold text-[#202124]">
                    {issue.contrast_analysis.background}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-[#5F6368] block">
                Closest Hue-Preserving Accessible Shades:
              </span>
              <div className="grid grid-cols-3 gap-2 text-[11px]">
                {issue.contrast_analysis.suggested_aa_large_foreground && (
                  <button
                    type="button"
                    onClick={() => navigator.clipboard.writeText(issue.contrast_analysis?.suggested_aa_large_foreground || '')}
                    className="bg-[#FFFFFF] hover:bg-[#E6F4EA] border border-[#CEEAD6] p-2 rounded-[6px] flex items-center gap-1.5 cursor-pointer"
                    title="Click to copy hex"
                  >
                    <span
                      className="w-4 h-4 rounded-[3px] border border-[#DADCE0] shrink-0"
                      style={{ backgroundColor: issue.contrast_analysis.suggested_aa_large_foreground }}
                    />
                    <span className="font-mono text-[#0D652D] truncate">
                      3:1 {issue.contrast_analysis.suggested_aa_large_foreground}
                    </span>
                  </button>
                )}
                {issue.contrast_analysis.suggested_aa_foreground && (
                  <button
                    type="button"
                    onClick={() => navigator.clipboard.writeText(issue.contrast_analysis?.suggested_aa_foreground || '')}
                    className="bg-[#FFFFFF] hover:bg-[#E6F4EA] border border-[#CEEAD6] p-2 rounded-[6px] flex items-center gap-1.5 cursor-pointer"
                    title="Click to copy hex"
                  >
                    <span
                      className="w-4 h-4 rounded-[3px] border border-[#DADCE0] shrink-0"
                      style={{ backgroundColor: issue.contrast_analysis.suggested_aa_foreground }}
                    />
                    <span className="font-mono text-[#0D652D] font-semibold truncate">
                      AA {issue.contrast_analysis.suggested_aa_foreground}
                    </span>
                  </button>
                )}
                {issue.contrast_analysis.suggested_aaa_foreground && (
                  <button
                    type="button"
                    onClick={() => navigator.clipboard.writeText(issue.contrast_analysis?.suggested_aaa_foreground || '')}
                    className="bg-[#FFFFFF] hover:bg-[#E6F4EA] border border-[#CEEAD6] p-2 rounded-[6px] flex items-center gap-1.5 cursor-pointer"
                    title="Click to copy hex"
                  >
                    <span
                      className="w-4 h-4 rounded-[3px] border border-[#DADCE0] shrink-0"
                      style={{ backgroundColor: issue.contrast_analysis.suggested_aaa_foreground }}
                    />
                    <span className="font-mono text-[#0D652D] truncate">
                      AAA {issue.contrast_analysis.suggested_aaa_foreground}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Real-Life Scenario & WCAG Guidance */}
        {issue.taxonomy && (
          <div className="bg-[#F8F9FA] p-3.5 rounded-[6px] border border-[#E0E2E6] space-y-3">
            <div>
              <span className="text-[11px] font-semibold text-[#B06000] uppercase tracking-wider block">
                User Impact Scenario
              </span>
              <p className="text-xs text-[#202124] mt-1 leading-relaxed italic">
                &ldquo;{issue.taxonomy.real_life_scenario}&rdquo;
              </p>
            </div>
            <div>
              <span className="text-[11px] font-semibold text-[#1967D2] uppercase tracking-wider block">
                WCAG 2.1 / 2.2 Guidance ({issue.taxonomy.principle} &mdash; SC{' '}
                <span className="font-mono">{issue.taxonomy.wcag_sc}</span> Level{' '}
                {issue.taxonomy.level})
              </span>
              <p className="text-xs text-[#5F6368] mt-1 leading-relaxed">
                {issue.taxonomy.why_it_matters}
              </p>
            </div>
            {issue.taxonomy.user_groups && issue.taxonomy.user_groups.length > 0 && (
              <div className="pt-1 flex flex-wrap gap-1.5">
                {issue.taxonomy.user_groups.map((ug: string) => (
                  <span
                    key={ug}
                    className="inline-flex items-center gap-1 text-[11px] bg-[#FFFFFF] text-[#3C4043] px-2 py-0.5 rounded-full border border-[#DADCE0]"
                  >
                    <Users className="w-3 h-3 text-[#1A73E8]" />
                    {ug}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* AI Action Button / Status */}
        {!suggestion && !isLoading && (
          <div className="bg-[#E8F0FE]/60 p-4 rounded-[8px] border border-[#D2E3FC]">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-[6px] bg-[#FFFFFF] border border-[#D2E3FC] flex items-center justify-center shrink-0 mt-0.5">
                <Sparkles className="w-4 h-4 text-[#1A73E8]" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-semibold text-[#202124]">AI Remediation Assistant</h4>
                <p className="text-xs text-[#5F6368] mt-0.5 leading-relaxed">
                  Generate a structured WCAG explanation, root-cause diagnosis, and verified code fix.
                </p>
                <button
                  type="button"
                  onClick={() => onRequestRemediation(issue.id)}
                  className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 bg-[#1A73E8] hover:bg-[#1557B0] text-[#FFFFFF] text-xs font-medium rounded-[6px] transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Explain &amp; Generate Suggested Fix
                </button>
              </div>
            </div>
          </div>
        )}

        {isLoading && (
          <div className="p-6 text-center bg-[#F8F9FA] rounded-[8px] border border-[#DADCE0]">
            <Sparkles className="w-5 h-5 text-[#1A73E8] mx-auto animate-spin mb-2" />
            <p className="text-xs font-medium text-[#202124]">
              Synthesizing accessible remediation suggestion...
            </p>
            <p className="text-[11px] text-[#5F6368] mt-1">
              Analyzing WCAG criteria and target markup
            </p>
          </div>
        )}

        {error && (
          <div className="p-3 bg-[#FCE8E6] border border-[#FAD2CF] rounded-[6px] flex items-start gap-2 text-xs text-[#A50E0E]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">AI Generation Notice:</span> {error}
            </div>
          </div>
        )}

        {/* Remediation Details */}
        {suggestion && (
          <div className="space-y-4 pt-4 border-t border-[#E8EAED]">
            {/* Supervision Agent Verification Banner */}
            {suggestion.verification_status && (
              <div
                className={`p-3 rounded-[6px] border text-xs flex items-start gap-2 ${
                  suggestion.verification_status === 'verified'
                    ? 'bg-[#E6F4EA] border-[#CEEAD6] text-[#0D652D]'
                    : 'bg-[#FEF7E0] border-[#FEEFC3] text-[#B06000]'
                }`}
              >
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold uppercase tracking-wider text-[10px] block mb-0.5">
                    Supervision Agent: {suggestion.verification_status.toUpperCase()}
                  </span>
                  {suggestion.verification_reason || 'Verified semantic accessibility.'}
                </div>
              </div>
            )}

            {/* Advisory Disclaimer */}
            <div className="p-3 bg-[#F8F9FA] border border-[#DADCE0] border-l-[3px] border-l-[#5F6368] rounded-[6px] text-xs text-[#3C4043] flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#5F6368] shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold uppercase tracking-wider text-[10px] block text-[#202124] mb-0.5">
                  Advisory Only
                </span>
                {suggestion.advisory_warning}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-[#202124]">Explanation</div>
              <p className="text-xs text-[#202124] leading-relaxed bg-[#F8F9FA] p-3 rounded-[6px] border border-[#E0E2E6]">
                {suggestion.explanation}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-[#202124]">
                Why It Matters (WCAG Rationale)
              </div>
              <p className="text-xs text-[#202124] leading-relaxed bg-[#F8F9FA] p-3 rounded-[6px] border border-[#E0E2E6]">
                {suggestion.why_it_matters}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-[#202124]">Suggested Action</div>
              <p className="text-xs text-[#202124] leading-relaxed bg-[#F8F9FA] p-3 rounded-[6px] border border-[#E0E2E6]">
                {suggestion.suggested_action}
              </p>
            </div>

            {/* Code Comparison (Before vs After) */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#202124] flex items-center gap-1.5">
                  <Code2 className="w-4 h-4 text-[#1A73E8]" /> Proposed Code Diff
                </span>
                <span className="text-[11px] text-[#3C4043] font-mono uppercase bg-[#F1F3F4] px-2 py-0.5 rounded-[4px] border border-[#DADCE0]">
                  {suggestion.code_language || 'HTML'}
                </span>
              </div>

              {suggestion.before_snippet && (
                <div>
                  <div className="flex items-center justify-between text-[11px] text-[#A50E0E] font-mono mb-1">
                    <span className="font-medium">Original Snippet</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(suggestion.before_snippet || '', false)}
                      className="inline-flex items-center gap-1 text-[11px] font-sans text-[#202124] bg-[#FFFFFF] hover:bg-[#F8F9FA] px-2 py-0.5 rounded-[4px] border border-[#DADCE0] cursor-pointer"
                    >
                      {copiedBefore ? (
                        <Check className="w-3 h-3 text-[#0D652D]" />
                      ) : (
                        <Copy className="w-3 h-3 text-[#5F6368]" />
                      )}
                      {copiedBefore ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <pre className="bg-[#FCE8E6]/60 border border-[#FAD2CF] p-3 rounded-[6px] text-xs font-mono text-[#A50E0E] overflow-x-auto whitespace-pre-wrap">
                    {suggestion.before_snippet}
                  </pre>
                </div>
              )}

              {suggestion.after_snippet && (
                <div>
                  <div className="flex items-center justify-between text-[11px] text-[#0D652D] font-mono mb-1">
                    <span className="font-medium">Suggested Accessible Replacement</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(suggestion.after_snippet || '', true)}
                      className="inline-flex items-center gap-1 text-[11px] font-sans text-[#202124] bg-[#FFFFFF] hover:bg-[#F8F9FA] px-2 py-0.5 rounded-[4px] border border-[#DADCE0] cursor-pointer"
                    >
                      {copiedAfter ? (
                        <Check className="w-3 h-3 text-[#0D652D]" />
                      ) : (
                        <Copy className="w-3 h-3 text-[#5F6368]" />
                      )}
                      {copiedAfter ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <pre className="bg-[#E6F4EA]/70 border border-[#CEEAD6] p-3 rounded-[6px] text-xs font-mono text-[#0D652D] overflow-x-auto whitespace-pre-wrap">
                    {suggestion.after_snippet}
                  </pre>
                </div>
              )}
            </div>

            {suggestion.testing_steps && (
              <div className="text-xs text-[#202124] bg-[#F8F9FA] p-3 rounded-[6px] border border-[#E0E2E6]">
                <span className="font-semibold text-[#1967D2] block mb-1">
                  Testing &amp; Validation Instructions
                </span>
                <span className="text-[#5F6368] leading-relaxed">{suggestion.testing_steps}</span>
              </div>
            )}

            {suggestion.framework_variants &&
              Object.keys(suggestion.framework_variants).length > 0 && (
                <div className="space-y-2 pt-3 border-t border-[#E8EAED]">
                  <span className="text-xs font-semibold text-[#202124] block">
                    Framework-Specific Implementations
                  </span>
                  <div className="space-y-2">
                    {Object.entries(suggestion.framework_variants).map(([framework, codeSnippet]) => (
                      <div
                        key={framework}
                        className="bg-[#F8F9FA] p-3 rounded-[6px] border border-[#E0E2E6]"
                      >
                        <span className="text-[11px] font-mono uppercase text-[#1967D2] font-semibold block mb-1">
                          {framework}
                        </span>
                        <pre className="text-xs font-mono text-[#202124] overflow-x-auto whitespace-pre-wrap">
                          {codeSnippet}
                        </pre>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {suggestion.caveats && (
              <div className="text-xs text-[#5F6368] bg-[#F8F9FA] p-3 rounded-[6px] border border-[#E0E2E6]">
                <span className="font-semibold text-[#202124] block mb-1">
                  Implementation Caveats
                </span>
                {suggestion.caveats}
              </div>
            )}

            <div className="text-[11px] text-[#5F6368] pt-2 border-t border-[#E8EAED] flex flex-wrap items-center justify-between gap-2 font-mono">
              <span>
                Provider: {suggestion.provider} ({suggestion.model})
              </span>
              <span>Generated: {new Date(suggestion.created_at).toLocaleTimeString()}</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

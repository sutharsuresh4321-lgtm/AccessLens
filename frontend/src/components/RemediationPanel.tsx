import { useState } from 'react';
import {
  Sparkles,
  ExternalLink,
  Code2,
  AlertCircle,
  Copy,
  Check,
  ShieldCheck,
  FileQuestion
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
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-400">
        <FileQuestion className="w-12 h-12 mx-auto text-slate-600 mb-3" />
        <h3 className="text-base font-semibold text-slate-200">No Finding Selected</h3>
        <p className="text-xs text-slate-400 mt-1">
          Click any accessibility finding from the list to view affected DOM elements and review AI-powered fix suggestions.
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
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-slate-800 bg-slate-900/80 flex items-center justify-between">
        <div>
          <span className="text-xs font-mono text-sky-400 font-semibold">{issue.rule_id}</span>
          <h3 className="text-base font-semibold text-white mt-0.5">Finding Details &amp; Remediation</h3>
        </div>
        {issue.help_url && (
          <a
            href={issue.help_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300 font-medium bg-slate-800 px-2.5 py-1.5 rounded-lg border border-slate-700"
          >
            WCAG Guide <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>

      <div className="p-5 space-y-5 overflow-y-auto max-h-[640px]">
        {/* DOM Snippet & Target */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
            Affected DOM Element
          </label>
          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 font-mono text-xs text-amber-300 break-all overflow-x-auto">
            {issue.html_snippet || '<no html snippet recorded>'}
          </div>
          <div className="mt-2 text-xs text-slate-400 font-mono">
            <span className="text-slate-500 font-sans">CSS Selector:</span> {issue.selector}
          </div>
        </div>

        {/* Failure Summary */}
        {issue.failure_summary && (
          <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-800/80">
            <div className="text-xs font-semibold text-slate-300 mb-1">Axe Engine Failure Summary</div>
            <p className="text-xs text-slate-400 font-mono whitespace-pre-wrap">{issue.failure_summary}</p>
          </div>
        )}

        {/* Real-Life Scenario and Who is Affected (Taxonomy & Impact Engine) */}
        {issue.taxonomy && (
          <div className="bg-slate-950/70 p-3.5 rounded-lg border border-slate-800 space-y-2.5">
            <div>
              <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block">
                Real-Life User Scenario
              </span>
              <p className="text-xs text-slate-300 mt-0.5 leading-relaxed italic">
                "{issue.taxonomy.real_life_scenario}"
              </p>
            </div>
            <div>
              <span className="text-[10px] font-bold text-sky-400 uppercase tracking-wider block">
                Why this matters ({issue.taxonomy.principle} — SC {issue.taxonomy.wcag_sc} Level {issue.taxonomy.level})
              </span>
              <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                {issue.taxonomy.why_it_matters}
              </p>
            </div>
            {issue.taxonomy.user_groups && (
              <div className="pt-1 flex flex-wrap gap-1">
                {issue.taxonomy.user_groups.map((ug: string) => (
                  <span key={ug} className="text-[10px] bg-slate-900 text-sky-300 px-2 py-0.5 rounded border border-slate-800">
                    👤 {ug}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* AI Action Button / Status */}
        {!suggestion && !isLoading && (
          <div className="bg-gradient-to-r from-sky-950/40 via-indigo-950/40 to-slate-900 p-4 rounded-xl border border-sky-800/50">
            <div className="flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-sky-400 mt-0.5 shrink-0" />
              <div className="flex-1">
                <h4 className="text-sm font-semibold text-white">AI Remediation Assistant</h4>
                <p className="text-xs text-slate-300 mt-0.5">
                  Request an AI-generated explanation, user impact analysis, and code recommendation.
                </p>
                <button
                  type="button"
                  onClick={() => onRequestRemediation(issue.id)}
                  className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold rounded-lg shadow transition-all cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Explain &amp; Generate Suggested Fix
                </button>
              </div>
            </div>
          </div>
        )}

        {isLoading && (
          <div className="p-6 text-center bg-slate-950/40 rounded-xl border border-slate-800 animate-pulse">
            <Sparkles className="w-6 h-6 text-sky-400 mx-auto animate-spin mb-2" />
            <p className="text-xs font-medium text-slate-300">Synthesizing accessible remediation suggestion...</p>
            <p className="text-[11px] text-slate-500 mt-1">Analyzing WCAG criteria and target markup</p>
          </div>
        )}

        {error && (
          <div className="p-3 bg-red-950/40 border border-red-800 rounded-lg flex items-start gap-2.5 text-xs text-red-200">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">AI Generation Notice:</span> {error}
            </div>
          </div>
        )}

        {/* Remediation Details */}
        {suggestion && (
          <div className="space-y-4 pt-2 border-t border-slate-800">
            {/* Advisory Disclaimer */}
            <div className="p-3 bg-amber-950/30 border border-amber-800/60 rounded-lg text-xs text-amber-200 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold uppercase tracking-wider text-[10px] block text-amber-300 mb-0.5">
                  Advisory Only
                </span>
                {suggestion.advisory_warning}
              </div>
            </div>

            {/* Explanation & Why it matters */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-300">Explanation</div>
              <p className="text-xs text-slate-300 leading-relaxed bg-slate-950 p-3 rounded-lg border border-slate-800/80">
                {suggestion.explanation}
              </p>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-300">Why It Matters (WCAG Rationale)</div>
              <p className="text-xs text-slate-300 leading-relaxed bg-slate-950 p-3 rounded-lg border border-slate-800/80">
                {suggestion.why_it_matters}
              </p>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-300">Suggested Action</div>
              <p className="text-xs text-slate-300 leading-relaxed bg-slate-950 p-3 rounded-lg border border-slate-800/80">
                {suggestion.suggested_action}
              </p>
            </div>

            {/* Code Comparison (Before vs After) */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Code2 className="w-4 h-4 text-sky-400" /> Proposed Code Diff
                </span>
                <span className="text-[10px] text-slate-500 font-mono uppercase bg-slate-800 px-2 py-0.5 rounded">
                  {suggestion.code_language || 'HTML'}
                </span>
              </div>

              {suggestion.before_snippet && (
                <div>
                  <div className="flex items-center justify-between text-[11px] text-rose-300 font-mono mb-1">
                    <span>Original Snippet:</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(suggestion.before_snippet || '', false)}
                      className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-slate-200 cursor-pointer"
                    >
                      {copiedBefore ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      {copiedBefore ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <pre className="bg-rose-950/30 border border-rose-900/60 p-3 rounded-lg text-xs font-mono text-rose-200 overflow-x-auto whitespace-pre-wrap">
                    {suggestion.before_snippet}
                  </pre>
                </div>
              )}

              {suggestion.after_snippet && (
                <div>
                  <div className="flex items-center justify-between text-[11px] text-emerald-300 font-mono mb-1">
                    <span>Suggested Accessible Replacement:</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(suggestion.after_snippet || '', true)}
                      className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-slate-200 cursor-pointer"
                    >
                      {copiedAfter ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      {copiedAfter ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <pre className="bg-emerald-950/30 border border-emerald-900/60 p-3 rounded-lg text-xs font-mono text-emerald-200 overflow-x-auto whitespace-pre-wrap">
                    {suggestion.after_snippet}
                  </pre>
                </div>
              )}
            </div>

            {/* Caveats */}
            {suggestion.caveats && (
              <div className="text-[11px] text-slate-400 bg-slate-950 p-3 rounded-lg border border-slate-800">
                <span className="font-semibold text-slate-300 block mb-1">Implementation Caveats:</span>
                {suggestion.caveats}
              </div>
            )}

            {/* Provenance Footer */}
            <div className="text-[10px] text-slate-500 pt-2 flex items-center justify-between font-mono">
              <span>Provider: {suggestion.provider} ({suggestion.model})</span>
              <span>Generated: {new Date(suggestion.created_at).toLocaleTimeString()}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

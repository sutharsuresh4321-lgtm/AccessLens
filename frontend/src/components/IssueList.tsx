import { useState } from 'react';
import {
  CheckCircle,
  ChevronRight,
  Users,
  Sparkles,
  ExternalLink
} from 'lucide-react';
import type { AccessibilityIssue } from '../types';

interface IssueListProps {
  issues: AccessibilityIssue[];
  selectedIssueId: string | null;
  onSelectIssue: (issue: AccessibilityIssue) => void;
  activeFilter: string;
  onFilterChange: (filter: string) => void;
  onRequestRemediation?: (issueId: string) => void;
  onJumpToRemediation?: () => void;
}

export const IssueList = ({
  issues,
  selectedIssueId,
  onSelectIssue,
  activeFilter,
  onFilterChange,
  onRequestRemediation,
  onJumpToRemediation
}: IssueListProps) => {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const filteredIssues = issues.filter((issue) => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'manual') return issue.manual_review;
    return issue.impact.toLowerCase() === activeFilter.toLowerCase();
  });

  const filterCounts: Record<string, number> = {
    all: issues.length,
    critical: issues.filter((i) => i.impact.toLowerCase() === 'critical').length,
    serious: issues.filter((i) => i.impact.toLowerCase() === 'serious').length,
    moderate: issues.filter((i) => i.impact.toLowerCase() === 'moderate').length,
    minor: issues.filter((i) => i.impact.toLowerCase() === 'minor').length,
    manual: issues.filter((i) => i.manual_review).length
  };

  const toggleRow = (issue: AccessibilityIssue) => {
    const currentlyExpanded = !!expandedIds[issue.id];
    setExpandedIds((prev) => ({
      ...prev,
      [issue.id]: !currentlyExpanded
    }));
    onSelectIssue(issue);
  };

  const getLighthouseShape = (impact: string) => {
    const lvl = impact.toLowerCase();
    if (lvl === 'critical') {
      return (
        <span
          title="Critical impact"
          className="inline-block w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-b-[9px] border-b-[#FF4E42] shrink-0 mt-1.5"
        />
      );
    }
    if (lvl === 'serious') {
      return (
        <span
          title="Serious impact"
          className="inline-block w-2.5 h-2.5 bg-[#FFA400] rounded-[2px] shrink-0 mt-1.5"
        />
      );
    }
    if (lvl === 'moderate') {
      return (
        <span
          title="Moderate impact"
          className="inline-block w-2.5 h-2.5 bg-[#1A73E8] rounded-full shrink-0 mt-1.5"
        />
      );
    }
    return (
      <span
        title="Minor impact"
        className="inline-block w-2.5 h-2.5 bg-[#9AA0A6] rounded-full shrink-0 mt-1.5"
      />
    );
  };

  const getImpactBadge = (impact: string) => {
    switch (impact.toLowerCase()) {
      case 'critical':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] text-[10px] font-semibold tracking-wide bg-[#FCE8E6] text-[#A50E0E] border border-[#FAD2CF]">
            CRITICAL
          </span>
        );
      case 'serious':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] text-[10px] font-semibold tracking-wide bg-[#FEF7E0] text-[#B06000] border border-[#FEEFC3]">
            SERIOUS
          </span>
        );
      case 'moderate':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] text-[10px] font-semibold tracking-wide bg-[#E8F0FE] text-[#1967D2] border border-[#D2E3FC]">
            MODERATE
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] text-[10px] font-semibold tracking-wide bg-[#F1F3F4] text-[#3C4043] border border-[#DADCE0]">
            MINOR
          </span>
        );
    }
  };

  const filterLabels: Record<string, string> = {
    all: 'All',
    critical: 'Critical',
    serious: 'Serious',
    moderate: 'Moderate',
    minor: 'Minor',
    manual: 'Manual Review'
  };

  return (
    <section
      aria-label="Accessibility Diagnostics and Findings"
      className="bg-[#FFFFFF] border border-[#DADCE0] rounded-[8px] overflow-hidden"
    >
      <div className="p-4 border-b border-[#DADCE0] flex flex-col gap-3 bg-[#FFFFFF]">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#202124]">
              Accessibility Diagnostics
            </h2>
            <p className="text-xs text-[#5F6368] mt-0.5">
              Expand any audit row to inspect the DOM node, WCAG criterion, and trigger AI remediation.
            </p>
          </div>
          <span className="text-xs font-mono text-[#5F6368]">
            {filteredIssues.length} {filteredIssues.length === 1 ? 'audit item' : 'audit items'}
          </span>
        </div>

        {/* PageSpeed-style Pill Filters */}
        <div
          className="flex flex-wrap gap-1.5"
          role="toolbar"
          aria-label="Filter findings by impact"
        >
          {['all', 'critical', 'serious', 'moderate', 'minor', 'manual'].map((filter) => {
            const isActive = activeFilter === filter;
            return (
              <button
                key={filter}
                type="button"
                onClick={() => onFilterChange(filter)}
                aria-pressed={isActive}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#E8F0FE] border-[#D2E3FC] text-[#1967D2] font-semibold'
                    : 'bg-[#FFFFFF] border-[#DADCE0] text-[#5F6368] hover:bg-[#F8F9FA] hover:text-[#202124] font-medium'
                }`}
              >
                <span>{filterLabels[filter]}</span>
                <span
                  className={`font-mono text-[10px] px-1.5 py-0.2 rounded-full ${
                    isActive
                      ? 'bg-[#FFFFFF] text-[#1967D2]'
                      : 'bg-[#F1F3F4] text-[#5F6368]'
                  }`}
                >
                  {filterCounts[filter]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {filteredIssues.length === 0 ? (
        <div className="p-8 text-center">
          <CheckCircle className="w-9 h-9 mx-auto text-[#018642] mb-2" />
          <p className="text-sm font-medium text-[#202124]">No findings matching active filter</p>
          <p className="text-xs mt-1 text-[#5F6368]">
            Try switching filters or remember that automated rules check only a subset of WCAG criteria.
          </p>
        </div>
      ) : (
        <ul
          className="divide-y divide-[#E8EAED] max-h-[680px] overflow-y-auto"
          tabIndex={0}
          aria-label="Findings list"
        >
          {filteredIssues.map((issue) => {
            const isSelected = selectedIssueId === issue.id;
            const isExpanded = !!expandedIds[issue.id];
            return (
              <li
                key={issue.id}
                className={`transition-colors ${
                  isSelected
                    ? 'bg-[#E8F0FE]/30 border-l-[3px] border-l-[#1A73E8]'
                    : 'bg-[#FFFFFF] border-l-[3px] border-l-transparent'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleRow(issue)}
                  aria-expanded={isExpanded}
                  className="w-full text-left p-4 hover:bg-[#F8F9FA] transition-colors flex items-start gap-3 cursor-pointer"
                >
                  {getLighthouseShape(issue.impact)}

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                      {getImpactBadge(issue.impact)}
                      <span className="font-mono text-[11px] font-semibold text-[#202124] bg-[#F1F3F4] px-2 py-0.5 rounded-[4px] border border-[#DADCE0]">
                        {issue.rule_id}
                      </span>
                      {issue.manual_review && (
                        <span className="text-[10px] font-semibold tracking-wide uppercase text-[#681DA8] bg-[#F3E8FD] px-2 py-0.5 rounded-[4px] border border-[#E9D2FD]">
                          Manual Review
                        </span>
                      )}
                      {issue.taxonomy?.principle && (
                        <span className="text-[11px] font-medium text-[#0D652D] bg-[#E6F4EA] px-2 py-0.5 rounded-[4px] border border-[#CEEAD6]">
                          {issue.taxonomy.principle} &middot; SC{' '}
                          <span className="font-mono">{issue.taxonomy.wcag_sc}</span>
                        </span>
                      )}
                    </div>

                    <p className="text-sm font-medium text-[#202124] mb-1.5 leading-snug">
                      {issue.description}
                    </p>

                    <div className="flex items-center gap-2 text-xs min-w-0">
                      <span className="text-[#5F6368] shrink-0">Target:</span>
                      <span className="font-mono truncate bg-[#F8F9FA] px-2 py-0.5 rounded-[4px] text-[#3C4043] border border-[#E0E2E6]">
                        {issue.selector}
                      </span>
                    </div>
                  </div>

                  <ChevronRight
                    className={`w-4 h-4 mt-1 shrink-0 transition-transform ${
                      isExpanded ? 'text-[#1A73E8] rotate-90' : 'text-[#5F6368]'
                    }`}
                  />
                </button>

                {/* Inline Expanded Diagnostic Details (PageSpeed Insights Style) */}
                {isExpanded && (
                  <div className="px-4 pb-4 pt-1 pl-9 space-y-3 border-t border-[#E8EAED] bg-[#F8F9FA]">
                    <div>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#5F6368] block mb-1">
                        Affected DOM Node
                      </span>
                      <pre className="bg-[#FFFFFF] border border-[#DADCE0] p-2.5 rounded-[6px] text-xs font-mono text-[#202124] overflow-x-auto whitespace-pre-wrap break-all">
                        {issue.html_snippet || '<no html snippet recorded>'}
                      </pre>
                    </div>

                    {issue.failure_summary && (
                      <div className="text-xs text-[#3C4043] bg-[#FFFFFF] border border-[#DADCE0] p-2.5 rounded-[6px]">
                        <span className="font-semibold text-[#202124] block mb-0.5">
                          Diagnostic Summary:
                        </span>
                        <span className="font-mono text-[11px]">{issue.failure_summary}</span>
                      </div>
                    )}

                    {issue.taxonomy?.user_groups && issue.taxonomy.user_groups.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] text-[#5F6368] mr-1">Impacted Users:</span>
                        {issue.taxonomy.user_groups.map((ug: string) => (
                          <span
                            key={ug}
                            className="inline-flex items-center gap-1 text-[11px] text-[#3C4043] bg-[#FFFFFF] px-2 py-0.5 rounded-full border border-[#DADCE0]"
                          >
                            <Users className="w-2.5 h-2.5 text-[#1A73E8]" />
                            {ug}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      {onRequestRemediation && (
                        <button
                          type="button"
                          onClick={() => {
                            onSelectIssue(issue);
                            onRequestRemediation(issue.id);
                            if (onJumpToRemediation) onJumpToRemediation();
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1A73E8] hover:bg-[#1557B0] text-[#FFFFFF] text-xs font-medium rounded-[6px] transition-colors cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          Explain &amp; Generate AI Fix
                        </button>
                      )}
                      {issue.help_url && (
                        <a
                          href={issue.help_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-[#1967D2] hover:underline"
                        >
                          WCAG Criterion Docs <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

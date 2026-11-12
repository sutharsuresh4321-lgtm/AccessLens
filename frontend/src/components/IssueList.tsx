import {
  ShieldAlert,
  AlertTriangle,
  Info,
  CheckCircle,
  HelpCircle,
  ChevronRight
} from 'lucide-react';
import type { AccessibilityIssue } from '../types';

interface IssueListProps {
  issues: AccessibilityIssue[];
  selectedIssueId: string | null;
  onSelectIssue: (issue: AccessibilityIssue) => void;
  activeFilter: string;
  onFilterChange: (filter: string) => void;
}

export const IssueList = ({
  issues,
  selectedIssueId,
  onSelectIssue,
  activeFilter,
  onFilterChange
}: IssueListProps) => {
  const filteredIssues = issues.filter((issue) => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'manual') return issue.manual_review;
    return issue.impact.toLowerCase() === activeFilter.toLowerCase();
  });

  const getImpactBadge = (impact: string) => {
    switch (impact.toLowerCase()) {
      case 'critical':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-950 text-red-300 border border-red-800">
            <ShieldAlert className="w-3.5 h-3.5" /> CRITICAL
          </span>
        );
      case 'serious':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-orange-950 text-orange-300 border border-orange-800">
            <AlertTriangle className="w-3.5 h-3.5" /> SERIOUS
          </span>
        );
      case 'moderate':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-950 text-amber-300 border border-amber-800">
            <Info className="w-3.5 h-3.5" /> MODERATE
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-950 text-blue-300 border border-blue-800">
            <HelpCircle className="w-3.5 h-3.5" /> MINOR
          </span>
        );
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
      <div className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-900/60">
        <div>
          <h2 className="text-lg font-semibold text-white">Accessibility Findings</h2>
          <p className="text-xs text-slate-400">
            Select a finding to inspect affected DOM node and request AI remediation.
          </p>
        </div>

        {/* Filter Badges */}
        <div className="flex flex-wrap gap-1.5" role="toolbar" aria-label="Filter findings by impact">
          {['all', 'critical', 'serious', 'moderate', 'minor', 'manual'].map((filter) => (
            <button
              key={filter}
              onClick={() => onFilterChange(filter)}
              aria-pressed={activeFilter === filter}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors capitalize ${
                activeFilter === filter
                  ? 'bg-sky-500 text-white font-semibold'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
              }`}
            >
              {filter === 'manual' ? 'Manual Review' : filter}
            </button>
          ))}
        </div>
      </div>

      {filteredIssues.length === 0 ? (
        <div className="p-8 text-center text-slate-400">
          <CheckCircle className="w-10 h-10 mx-auto text-emerald-400 mb-2" />
          <p className="font-medium text-slate-200">No findings matching active filter</p>
          <p className="text-xs mt-1 text-slate-500">
            Try switching filters or remember that automated rules check only a subset of WCAG criteria.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-800/80 max-h-[620px] overflow-y-auto" tabIndex={0} aria-label="Findings list">
          {filteredIssues.map((issue) => {
            const isSelected = selectedIssueId === issue.id;
            return (
              <li key={issue.id}>
                <button
                  type="button"
                  onClick={() => onSelectIssue(issue)}
                  aria-expanded={isSelected}
                  className={`w-full text-left p-4 transition-colors flex items-start gap-3.5 focus:outline-none ${
                    isSelected
                      ? 'bg-sky-950/40 border-l-4 border-sky-400'
                      : 'hover:bg-slate-800/40 border-l-4 border-transparent'
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      {getImpactBadge(issue.impact)}
                      <span className="font-mono text-xs font-bold text-sky-300 bg-sky-950/70 px-2 py-0.5 rounded border border-sky-900">
                        {issue.rule_id}
                      </span>
                      {issue.manual_review && (
                        <span className="text-[11px] font-medium text-purple-300 bg-purple-950/70 px-2 py-0.5 rounded border border-purple-800">
                          Needs Manual Review
                        </span>
                      )}
                      {issue.taxonomy?.principle && (
                        <span className="text-[11px] font-semibold text-emerald-300 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800">
                          {issue.taxonomy.principle} (SC {issue.taxonomy.wcag_sc})
                        </span>
                      )}
                    </div>

                    <p className="text-sm font-medium text-slate-200 mb-1">{issue.description}</p>

                    {issue.taxonomy?.user_groups && (
                      <div className="flex flex-wrap gap-1 mb-1.5">
                        {issue.taxonomy.user_groups.slice(0, 3).map((ug: string) => (
                          <span key={ug} className="text-[10px] text-sky-300/90 bg-slate-800/80 px-1.5 py-0.2 rounded">
                            👤 {ug}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center gap-2 text-xs font-mono text-slate-400 truncate">
                      <span className="text-slate-500 font-sans">Selector:</span>
                      <span className="truncate bg-slate-950/80 px-2 py-0.5 rounded text-amber-200/90 border border-slate-800">
                        {issue.selector}
                      </span>
                    </div>

                    {issue.wcag_tags && issue.wcag_tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {issue.wcag_tags.slice(0, 4).map((t: string) => (
                          <span key={t} className="text-[10px] text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded">
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <ChevronRight className={`w-5 h-5 mt-1 transition-transform ${isSelected ? 'text-sky-400 rotate-90' : 'text-slate-500'}`} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

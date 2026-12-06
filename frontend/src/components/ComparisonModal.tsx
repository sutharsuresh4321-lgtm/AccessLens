import { GitCompare, CheckCircle2, PlusCircle, X } from 'lucide-react';
import type { RescanComparison } from '../types';

interface ComparisonModalProps {
  comparison: RescanComparison;
  onClose: () => void;
}

export const ComparisonModal = ({ comparison, onClose }: ComparisonModalProps) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#202124]/40"
      role="dialog"
      aria-modal="true"
      aria-labelledby="diff-title"
    >
      <div className="bg-[#FFFFFF] border border-[#DADCE0] rounded-[8px] w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-[#DADCE0] flex items-center justify-between bg-[#FFFFFF]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[6px] bg-[#E8F0FE] border border-[#D2E3FC] flex items-center justify-center">
              <GitCompare className="w-4 h-4 text-[#1A73E8]" />
            </div>
            <div>
              <h2 id="diff-title" className="text-base font-semibold text-[#202124]">
                Rescan Diff Comparison
              </h2>
              <p className="text-xs text-[#5F6368]">
                Comparing current scan with baseline audit findings
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close diff modal"
            className="p-1.5 rounded-full bg-[#FFFFFF] border border-[#DADCE0] text-[#5F6368] hover:bg-[#F8F9FA] hover:text-[#202124] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Counts summary */}
        <div className="p-4 bg-[#F8F9FA] border-b border-[#DADCE0] grid grid-cols-3 gap-3 text-center">
          <div className="p-3 bg-[#E6F4EA] border border-[#CEEAD6] rounded-[6px]">
            <span className="text-xs text-[#0D652D] font-medium block">Resolved Findings</span>
            <span className="text-2xl font-mono font-semibold text-[#0D652D]">
              {comparison.resolved_count}
            </span>
          </div>
          <div className="p-3 bg-[#FEF7E0] border border-[#FEEFC3] rounded-[6px]">
            <span className="text-xs text-[#B06000] font-medium block">Recurring Findings</span>
            <span className="text-2xl font-mono font-semibold text-[#B06000]">
              {comparison.recurring_count}
            </span>
          </div>
          <div className="p-3 bg-[#FCE8E6] border border-[#FAD2CF] rounded-[6px]">
            <span className="text-xs text-[#A50E0E] font-medium block">New Findings</span>
            <span className="text-2xl font-mono font-semibold text-[#A50E0E]">
              {comparison.new_count}
            </span>
          </div>
        </div>

        {/* Uncertainty Note */}
        <div className="p-3 bg-[#F8F9FA] border-b border-[#DADCE0] border-l-[3px] border-l-[#5F6368] text-xs text-[#3C4043]">
          <span className="font-semibold text-[#202124]">Comparison Caveat:</span>{' '}
          {comparison.uncertainty_note}
        </div>

        {/* Content list */}
        <div className="p-4 overflow-y-auto space-y-4 flex-1 bg-[#FFFFFF]">
          {/* Resolved List */}
          <div>
            <h3 className="text-xs font-semibold text-[#0D652D] uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> Resolved Findings (
              <span className="font-mono">{comparison.resolved_issues.length}</span>)
            </h3>
            {comparison.resolved_issues.length === 0 ? (
              <p className="text-xs text-[#5F6368] italic pl-5">No baseline issues resolved yet.</p>
            ) : (
              <div className="space-y-2">
                {comparison.resolved_issues.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-[#E6F4EA]/60 border border-[#CEEAD6] rounded-[6px] text-xs"
                  >
                    <span className="font-mono font-semibold text-[#0D652D]">{item.rule_id}</span>
                    <span className="text-[#202124] ml-2">{item.description}</span>
                    <div className="font-mono text-[#0D652D] mt-1 truncate">{item.selector}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* New List */}
          <div>
            <h3 className="text-xs font-semibold text-[#A50E0E] uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <PlusCircle className="w-4 h-4" /> Newly Detected Findings (
              <span className="font-mono">{comparison.new_issues.length}</span>)
            </h3>
            {comparison.new_issues.length === 0 ? (
              <p className="text-xs text-[#5F6368] italic pl-5">No new issues detected.</p>
            ) : (
              <div className="space-y-2">
                {comparison.new_issues.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-[#FCE8E6]/60 border border-[#FAD2CF] rounded-[6px] text-xs"
                  >
                    <span className="font-mono font-semibold text-[#A50E0E]">{item.rule_id}</span>
                    <span className="text-[#202124] ml-2">{item.description}</span>
                    <div className="font-mono text-[#A50E0E] mt-1 truncate">{item.selector}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="p-4 border-t border-[#DADCE0] bg-[#F8F9FA] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-[#FFFFFF] hover:bg-[#F1F3F4] text-[#202124] border border-[#DADCE0] text-xs font-medium rounded-full cursor-pointer"
          >
            Close Diff View
          </button>
        </div>
      </div>
    </div>
  );
};

import { GitCompare, CheckCircle2, PlusCircle, X } from 'lucide-react';
import type { RescanComparison } from '../types';

interface ComparisonModalProps {
  comparison: RescanComparison;
  onClose: () => void;
}

export const ComparisonModal = ({ comparison, onClose }: ComparisonModalProps) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="diff-title">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950">
          <div className="flex items-center gap-2.5">
            <GitCompare className="w-5 h-5 text-indigo-400" />
            <div>
              <h2 id="diff-title" className="text-base font-semibold text-white">Rescan Diff Comparison</h2>
              <p className="text-xs text-slate-400">Comparing current scan with baseline audit findings</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close diff modal"
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Counts summary */}
        <div className="p-4 bg-slate-950/60 border-b border-slate-800 grid grid-cols-3 gap-3 text-center">
          <div className="p-3 bg-emerald-950/40 border border-emerald-900 rounded-xl">
            <span className="text-xs text-emerald-400 font-medium block">Resolved Findings</span>
            <span className="text-2xl font-bold text-emerald-300">{comparison.resolved_count}</span>
          </div>
          <div className="p-3 bg-amber-950/40 border border-amber-900 rounded-xl">
            <span className="text-xs text-amber-400 font-medium block">Recurring Findings</span>
            <span className="text-2xl font-bold text-amber-300">{comparison.recurring_count}</span>
          </div>
          <div className="p-3 bg-red-950/40 border border-red-900 rounded-xl">
            <span className="text-xs text-red-400 font-medium block">New Findings</span>
            <span className="text-2xl font-bold text-red-300">{comparison.new_count}</span>
          </div>
        </div>

        {/* Uncertainty Note */}
        <div className="p-3 bg-slate-950 text-xs text-slate-400 border-b border-slate-800">
          <span className="font-semibold text-slate-300">Comparison Caveat:</span> {comparison.uncertainty_note}
        </div>

        {/* Content list */}
        <div className="p-4 overflow-y-auto space-y-4 flex-1">
          {/* Resolved List */}
          <div>
            <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> Resolved Findings ({comparison.resolved_issues.length})
            </h3>
            {comparison.resolved_issues.length === 0 ? (
              <p className="text-xs text-slate-500 italic pl-5">No baseline issues resolved yet.</p>
            ) : (
              <div className="space-y-2">
                {comparison.resolved_issues.map((item, idx) => (
                  <div key={idx} className="p-3 bg-emerald-950/20 border border-emerald-900/60 rounded-lg text-xs">
                    <span className="font-mono font-bold text-emerald-400">{item.rule_id}</span>
                    <span className="text-slate-300 ml-2">{item.description}</span>
                    <div className="font-mono text-slate-400 mt-1 truncate">{item.selector}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* New List */}
          <div>
            <h3 className="text-xs font-bold text-red-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <PlusCircle className="w-4 h-4" /> Newly Detected Findings ({comparison.new_issues.length})
            </h3>
            {comparison.new_issues.length === 0 ? (
              <p className="text-xs text-slate-500 italic pl-5">No new issues detected.</p>
            ) : (
              <div className="space-y-2">
                {comparison.new_issues.map((item, idx) => (
                  <div key={idx} className="p-3 bg-red-950/20 border border-red-900/60 rounded-lg text-xs">
                    <span className="font-mono font-bold text-red-400">{item.rule_id}</span>
                    <span className="text-slate-300 ml-2">{item.description}</span>
                    <div className="font-mono text-slate-400 mt-1 truncate">{item.selector}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="p-4 border-t border-slate-800 bg-slate-950 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg cursor-pointer"
          >
            Close Diff View
          </button>
        </div>
      </div>
    </div>
  );
};

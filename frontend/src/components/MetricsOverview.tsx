import {
  ShieldAlert,
  AlertTriangle,
  Info,
  HelpCircle,
  Clock,
  Layers,
  Globe
} from 'lucide-react';
import type { ScanDetail } from '../types';

interface MetricsOverviewProps {
  scan: ScanDetail;
}

export const MetricsOverview = ({ scan }: MetricsOverviewProps) => {
  const summary = scan.summary;

  return (
    <div className="space-y-4">
      {/* Target & Execution Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Globe className="w-5 h-5 text-sky-400 shrink-0" />
          <div className="min-w-0">
            <span className="text-xs text-slate-400">Audited Target:</span>
            <div className="text-sm font-semibold text-white truncate max-w-lg">
              {scan.page?.final_url || scan.submitted_url}
            </div>
            {scan.page?.title && (
              <div className="text-xs text-slate-400 truncate">
                Title: <span className="text-slate-300">{scan.page.title}</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono text-slate-400">
          <div>
            <span className="text-slate-500 font-sans block text-[10px]">Viewport</span>
            <span className="text-slate-200">
              {scan.page?.viewport_width || 1366} x {scan.page?.viewport_height || 768}
            </span>
          </div>
          <div>
            <span className="text-slate-500 font-sans block text-[10px]">Rule Engine</span>
            <span className="text-slate-200">{scan.page?.engine_version || 'axe-core'}</span>
          </div>
          <div>
            <span className="text-slate-500 font-sans block text-[10px]">Status</span>
            <span className="text-emerald-400 font-semibold uppercase">{scan.status}</span>
          </div>
        </div>
      </div>

      {/* Metrics Cards */}
      {summary && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            <div className="bg-slate-900 border border-sky-800/80 p-3.5 rounded-xl col-span-2 sm:col-span-2">
              <div className="text-xs text-sky-400 font-semibold flex items-center justify-between">
                <span>Accessibility Score</span>
                <span className="text-[10px] bg-sky-950 px-2 py-0.5 rounded border border-sky-800">0-100</span>
              </div>
              <div className="text-3xl font-extrabold text-white mt-1">
                {summary.overall_score ?? 100}
                <span className="text-xs text-slate-400 font-normal"> / 100</span>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl">
              <div className="text-xs text-slate-400 flex items-center justify-between">
                <span>Total Issues</span>
                <Layers className="w-3.5 h-3.5 text-slate-500" />
              </div>
              <div className="text-xl font-bold text-white mt-1">{summary.total_issues}</div>
            </div>

            <div className="bg-slate-900 border border-red-950/80 p-3.5 rounded-xl">
              <div className="text-xs text-red-400 flex items-center justify-between">
                <span>Critical</span>
                <ShieldAlert className="w-3.5 h-3.5 text-red-400" />
              </div>
              <div className="text-xl font-bold text-red-400 mt-1">{summary.critical}</div>
            </div>

            <div className="bg-slate-900 border border-orange-950/80 p-3.5 rounded-xl">
              <div className="text-xs text-orange-400 flex items-center justify-between">
                <span>Serious</span>
                <AlertTriangle className="w-3.5 h-3.5 text-orange-400" />
              </div>
              <div className="text-xl font-bold text-orange-400 mt-1">{summary.serious}</div>
            </div>

            <div className="bg-slate-900 border border-amber-950/80 p-3.5 rounded-xl">
              <div className="text-xs text-amber-400 flex items-center justify-between">
                <span>Moderate</span>
                <Info className="w-3.5 h-3.5 text-amber-400" />
              </div>
              <div className="text-xl font-bold text-amber-400 mt-1">{summary.moderate}</div>
            </div>

            <div className="bg-slate-900 border border-blue-950/80 p-3.5 rounded-xl">
              <div className="text-xs text-blue-400 flex items-center justify-between">
                <span>Minor</span>
                <HelpCircle className="w-3.5 h-3.5 text-blue-400" />
              </div>
              <div className="text-xl font-bold text-blue-400 mt-1">{summary.minor}</div>
            </div>

            <div className="bg-slate-900 border border-purple-950/80 p-3.5 rounded-xl">
              <div className="text-xs text-purple-400 flex items-center justify-between">
                <span>Manual Flags</span>
                <Clock className="w-3.5 h-3.5 text-purple-400" />
              </div>
              <div className="text-xl font-bold text-purple-300 mt-1">{summary.manual_review_items}</div>
            </div>
          </div>

          {/* POUR Principles Breakdown */}
          {summary.principle_scores && (
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
              <div className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-3">
                POUR Principle Conformance Sub-Scores
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {Object.entries(summary.principle_scores).map(([principle, score]) => (
                  <div key={principle} className="bg-slate-950 p-2.5 rounded-lg border border-slate-800/80">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>{principle}</span>
                      <span className={`font-semibold ${score >= 80 ? 'text-emerald-400' : score >= 50 ? 'text-amber-400' : 'text-red-400'}`}>
                        {score}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
                      <div
                        className={`h-full ${score >= 80 ? 'bg-emerald-500' : score >= 50 ? 'bg-amber-500' : 'bg-red-500'}`}
                        style={{ width: `${score}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Limitations Banner */}
      {scan.limitations && scan.limitations.length > 0 && (
        <div className="bg-amber-950/30 border border-amber-800/50 rounded-xl p-3.5 text-xs text-amber-200/90 space-y-1">
          <div className="font-semibold text-amber-300 uppercase tracking-wider text-[10px]">
            Notice &amp; Conformance Limitations:
          </div>
          <ul className="list-disc pl-4 space-y-0.5 text-slate-300">
            {scan.limitations.map((lim, idx) => (
              <li key={idx}>{lim}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

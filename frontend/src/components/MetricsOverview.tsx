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
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
            <div className="text-xs text-slate-400 flex items-center justify-between">
              <span>Total Issues</span>
              <Layers className="w-4 h-4 text-slate-500" />
            </div>
            <div className="text-2xl font-bold text-white mt-1">{summary.total_issues}</div>
          </div>

          <div className="bg-slate-900 border border-red-950/80 p-4 rounded-xl">
            <div className="text-xs text-red-400 flex items-center justify-between">
              <span>Critical</span>
              <ShieldAlert className="w-4 h-4 text-red-400" />
            </div>
            <div className="text-2xl font-bold text-red-400 mt-1">{summary.critical}</div>
          </div>

          <div className="bg-slate-900 border border-orange-950/80 p-4 rounded-xl">
            <div className="text-xs text-orange-400 flex items-center justify-between">
              <span>Serious</span>
              <AlertTriangle className="w-4 h-4 text-orange-400" />
            </div>
            <div className="text-2xl font-bold text-orange-400 mt-1">{summary.serious}</div>
          </div>

          <div className="bg-slate-900 border border-amber-950/80 p-4 rounded-xl">
            <div className="text-xs text-amber-400 flex items-center justify-between">
              <span>Moderate</span>
              <Info className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-2xl font-bold text-amber-400 mt-1">{summary.moderate}</div>
          </div>

          <div className="bg-slate-900 border border-blue-950/80 p-4 rounded-xl">
            <div className="text-xs text-blue-400 flex items-center justify-between">
              <span>Minor</span>
              <HelpCircle className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-2xl font-bold text-blue-400 mt-1">{summary.minor}</div>
          </div>

          <div className="bg-slate-900 border border-purple-950/80 p-4 rounded-xl">
            <div className="text-xs text-purple-400 flex items-center justify-between">
              <span>Manual Flags</span>
              <Clock className="w-4 h-4 text-purple-400" />
            </div>
            <div className="text-2xl font-bold text-purple-300 mt-1">{summary.manual_review_items}</div>
          </div>
        </div>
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

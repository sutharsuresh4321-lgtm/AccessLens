import { useState } from 'react';
import {
  Search,
  Sliders,
  Loader2,
  RotateCw,
  GitCompare,
  History,
  Shield
} from 'lucide-react';
import type { ScanDetail, RescanComparison } from '../types';

interface HeaderProps {
  onStartScan: (url: string, width: number, height: number) => void;
  isScanning: boolean;
  scanDetail: ScanDetail | null;
  onRescan: () => void;
  onExport: (format: 'json' | 'pdf') => void;
  onToggleHistory: () => void;
  comparison: RescanComparison | null;
  onShowComparison: () => void;
}

export const Header = ({
  onStartScan,
  isScanning,
  scanDetail,
  onRescan,
  onExport,
  onToggleHistory,
  comparison,
  onShowComparison
}: HeaderProps) => {
  const [url, setUrl] = useState('');
  const [viewportWidth, setViewportWidth] = useState(1366);
  const [viewportHeight, setViewportHeight] = useState(768);
  const [showViewportOptions, setShowViewportOptions] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    onStartScan(url.trim(), viewportWidth, viewportHeight);
  };

  return (
    <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Logo & Tagline */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-sky-500/20">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-white">AccessLens</h1>
                <span className="text-[10px] font-semibold bg-sky-950 text-sky-400 border border-sky-800 px-2 py-0.5 rounded-full">
                  WCAG 2.1/2.2 Auditor
                </span>
              </div>
              <p className="text-xs text-slate-400">
                AI-Powered Web Accessibility Auditor &amp; Remediation Assistant
              </p>
            </div>
          </div>

          {/* Quick Actions & Navigation */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleHistory}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-medium rounded-lg border border-slate-800 cursor-pointer"
            >
              <History className="w-4 h-4 text-slate-400" /> Audit History
            </button>

            {comparison && (
              <button
                type="button"
                onClick={onShowComparison}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-950/80 hover:bg-indigo-900 text-indigo-300 text-xs font-medium rounded-lg border border-indigo-800 cursor-pointer"
              >
                <GitCompare className="w-4 h-4 text-indigo-400" /> Rescan Diff ({comparison.resolved_count} fixed)
              </button>
            )}

            {scanDetail && scanDetail.status === 'completed' && (
              <>
                <button
                  type="button"
                  onClick={onRescan}
                  disabled={isScanning}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-950/80 hover:bg-sky-900 text-sky-300 text-xs font-medium rounded-lg border border-sky-800 disabled:opacity-50 cursor-pointer"
                >
                  <RotateCw className="w-4 h-4 text-sky-400" /> Rescan
                </button>

                <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 p-0.5">
                  <button
                    type="button"
                    onClick={() => onExport('json')}
                    title="Export JSON Report"
                    className="px-2.5 py-1 text-xs text-slate-300 hover:text-white hover:bg-slate-800 rounded cursor-pointer"
                  >
                    JSON
                  </button>
                  <span className="text-slate-700">|</span>
                  <button
                    type="button"
                    onClick={() => onExport('pdf')}
                    title="Export PDF Report"
                    className="px-2.5 py-1 text-xs text-slate-300 hover:text-white hover:bg-slate-800 rounded cursor-pointer"
                  >
                    PDF
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* URL Input Form */}
        <form onSubmit={handleSubmit} className="mt-3">
          <div className="flex flex-col sm:flex-row items-stretch gap-2">
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <Search className="w-4 h-4 text-slate-500" />
              </div>
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com or submit a website URL..."
                aria-label="Website URL to audit"
                required
                className="w-full pl-10 pr-4 py-2.5 bg-slate-900/90 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowViewportOptions(!showViewportOptions)}
              aria-label="Toggle viewport settings"
              className="px-3.5 py-2.5 bg-slate-900 border border-slate-800 hover:bg-slate-850 rounded-xl text-xs font-medium text-slate-300 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sliders className="w-4 h-4 text-slate-400" />
              <span>{viewportWidth}x{viewportHeight}</span>
            </button>

            <button
              type="submit"
              disabled={isScanning || !url.trim()}
              className="px-6 py-2.5 bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-sm rounded-xl shadow-lg shadow-sky-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              {isScanning ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Scanning...</span>
                </>
              ) : (
                <>
                  <span>Audit Website</span>
                </>
              )}
            </button>
          </div>

          {/* Viewport drawer */}
          {showViewportOptions && (
            <div className="mt-2 p-3 bg-slate-900/95 border border-slate-800 rounded-xl flex flex-wrap items-center gap-4 text-xs">
              <span className="text-slate-400 font-medium">Viewport Presets:</span>
              <button
                type="button"
                onClick={() => { setViewportWidth(1366); setViewportHeight(768); }}
                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 rounded text-slate-200 cursor-pointer"
              >
                Desktop (1366x768)
              </button>
              <button
                type="button"
                onClick={() => { setViewportWidth(768); setViewportHeight(1024); }}
                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 rounded text-slate-200 cursor-pointer"
              >
                Tablet (768x1024)
              </button>
              <button
                type="button"
                onClick={() => { setViewportWidth(375); setViewportHeight(667); }}
                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 rounded text-slate-200 cursor-pointer"
              >
                Mobile (375x667)
              </button>
            </div>
          )}
        </form>
      </div>
    </header>
  );
};

import { useState } from 'react';
import {
  Search,
  Sliders,
  Loader2,
  RotateCw,
  GitCompare,
  History,
  Shield,
  Sparkles,
  Download,
  Monitor,
  Smartphone,
  Link2,
  Check,
  BookOpen,
  Code2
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
  onOpenChat: () => void;
  onOpenCodeLab: () => void;
}

export const Header = ({
  onStartScan,
  isScanning,
  scanDetail,
  onRescan,
  onExport,
  onToggleHistory,
  comparison,
  onShowComparison,
  onOpenChat,
  onOpenCodeLab
}: HeaderProps) => {
  const [url, setUrl] = useState('');
  const [viewportWidth, setViewportWidth] = useState(1366);
  const [viewportHeight, setViewportHeight] = useState(768);
  const [showViewportOptions, setShowViewportOptions] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const isMobileFormFactor = viewportWidth < 768;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    onStartScan(url.trim(), viewportWidth, viewportHeight);
  };

  const handleCopyLink = () => {
    if (!scanDetail) return;
    const shareUrl = `${window.location.origin}/?scan=${encodeURIComponent(scanDetail.id)}`;
    navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <header className="bg-[#FFFFFF] border-b border-[#DADCE0] sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 py-3 sm:px-6 lg:px-8 space-y-3">
        {/* Top Brand, Docs Links & Utility Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-[8px] bg-[#E8F0FE] border border-[#D2E3FC] flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5 text-[#1A73E8]" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-semibold tracking-tight text-[#202124]">AccessLens</h1>
                <span className="text-[11px] font-mono font-medium bg-[#F1F3F4] text-[#3C4043] border border-[#DADCE0] px-2 py-0.5 rounded-full">
                  WCAG 2.1 / 2.2
                </span>
                <a
                  href="https://developer.chrome.com/docs/lighthouse"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden sm:inline-flex items-center gap-1 text-[11px] text-[#5F6368] hover:text-[#1A73E8] ml-1"
                >
                  <BookOpen className="w-3 h-3" /> Docs
                </a>
              </div>
              <p className="text-xs text-[#5F6368] truncate">
                Web Accessibility Auditor &amp; PageSpeed-Style Diagnostic Report
              </p>
            </div>
          </div>

          {/* Utility & Report Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenCodeLab}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFFFFF] hover:bg-[#F8F9FA] text-[#202124] text-xs font-medium rounded-full border border-[#DADCE0] transition-colors cursor-pointer"
            >
              <Code2 className="w-3.5 h-3.5 text-[#1A73E8]" /> Code &amp; Prompt Lab
            </button>

            <button
              type="button"
              onClick={onOpenChat}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFFFFF] hover:bg-[#F8F9FA] text-[#202124] text-xs font-medium rounded-full border border-[#DADCE0] transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#1A73E8]" /> Ask AccessLens
            </button>

            <button
              type="button"
              onClick={onToggleHistory}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFFFFF] hover:bg-[#F8F9FA] text-[#202124] text-xs font-medium rounded-full border border-[#DADCE0] transition-colors cursor-pointer"
            >
              <History className="w-3.5 h-3.5 text-[#5F6368]" /> Audit History
            </button>

            {comparison && (
              <button
                type="button"
                onClick={onShowComparison}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#E8F0FE] hover:bg-[#D2E3FC] text-[#1967D2] text-xs font-medium rounded-full border border-[#D2E3FC] transition-colors cursor-pointer"
              >
                <GitCompare className="w-3.5 h-3.5" /> Rescan Diff ({comparison.resolved_count} fixed)
              </button>
            )}

            {scanDetail && scanDetail.status === 'completed' && (
              <>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFFFFF] hover:bg-[#F8F9FA] text-[#202124] text-xs font-medium rounded-full border border-[#DADCE0] transition-colors cursor-pointer"
                >
                  {copiedLink ? (
                    <Check className="w-3.5 h-3.5 text-[#018642]" />
                  ) : (
                    <Link2 className="w-3.5 h-3.5 text-[#5F6368]" />
                  )}
                  {copiedLink ? 'Copied' : 'Copy Link'}
                </button>

                <button
                  type="button"
                  onClick={onRescan}
                  disabled={isScanning}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFFFFF] hover:bg-[#F8F9FA] text-[#202124] text-xs font-medium rounded-full border border-[#DADCE0] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5 text-[#5F6368]" /> Rescan
                </button>

                <div className="inline-flex items-center rounded-full border border-[#DADCE0] bg-[#FFFFFF] overflow-hidden divide-x divide-[#DADCE0]">
                  <button
                    type="button"
                    onClick={() => onExport('json')}
                    title="Export JSON Report"
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-mono font-medium text-[#202124] bg-[#FFFFFF] hover:bg-[#F1F3F4] transition-colors cursor-pointer"
                  >
                    <Download className="w-3 h-3 text-[#5F6368]" />
                    JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => onExport('pdf')}
                    title="Export PDF Report"
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-mono font-medium text-[#202124] bg-[#FFFFFF] hover:bg-[#F1F3F4] transition-colors cursor-pointer"
                  >
                    <Download className="w-3 h-3 text-[#5F6368]" />
                    PDF
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* PageSpeed-style Target URL Input Bar + Form-Factor Switcher */}
        <form onSubmit={handleSubmit}>
          <div className="flex flex-col sm:flex-row items-stretch gap-2">
            <div className="relative flex-1 min-w-0">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <Search className="w-4 h-4 text-[#5F6368]" />
              </div>
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Enter a web page URL (e.g. https://example.com)"
                aria-label="Website URL to audit"
                required
                className="w-full pl-10 pr-3.5 py-2 bg-[#F8F9FA] focus:bg-[#FFFFFF] border border-[#DADCE0] focus:border-[#1A73E8] rounded-[6px] text-sm font-mono text-[#202124] placeholder:text-[#5F6368] focus:outline-none transition-colors"
              />
            </div>

            {/* Mobile / Desktop Form-Factor Switcher */}
            <div
              className="inline-flex items-center rounded-[6px] border border-[#DADCE0] bg-[#F1F3F4] p-0.5 shrink-0"
              role="group"
              aria-label="Form factor mode"
            >
              <button
                type="button"
                onClick={() => {
                  setViewportWidth(375);
                  setViewportHeight(667);
                }}
                aria-pressed={isMobileFormFactor}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] text-xs transition-colors cursor-pointer ${
                  isMobileFormFactor
                    ? 'bg-[#FFFFFF] text-[#1967D2] font-semibold'
                    : 'text-[#5F6368] hover:text-[#202124]'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                Mobile
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewportWidth(1366);
                  setViewportHeight(768);
                }}
                aria-pressed={!isMobileFormFactor}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] text-xs transition-colors cursor-pointer ${
                  !isMobileFormFactor
                    ? 'bg-[#FFFFFF] text-[#1967D2] font-semibold'
                    : 'text-[#5F6368] hover:text-[#202124]'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                Desktop
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowViewportOptions(!showViewportOptions)}
              aria-label="Toggle viewport settings"
              aria-expanded={showViewportOptions}
              className="px-3 py-2 bg-[#FFFFFF] border border-[#DADCE0] hover:bg-[#F8F9FA] rounded-[6px] text-xs font-mono font-medium text-[#3C4043] flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <Sliders className="w-3.5 h-3.5 text-[#5F6368]" />
              <span>{viewportWidth} x {viewportHeight}</span>
            </button>

            <button
              type="submit"
              disabled={isScanning || !url.trim()}
              className="px-5 py-2 bg-[#1A73E8] hover:bg-[#1557B0] disabled:bg-[#DADCE0] disabled:text-[#5F6368] text-[#FFFFFF] font-medium text-sm rounded-[6px] flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
            >
              {isScanning ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Auditing...</span>
                </>
              ) : (
                <span>Audit Website</span>
              )}
            </button>
          </div>

          {showViewportOptions && (
            <div className="mt-2 p-2.5 bg-[#F8F9FA] border border-[#DADCE0] rounded-[6px] flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#5F6368] font-medium mr-1">Viewport Presets:</span>
              <button
                type="button"
                onClick={() => { setViewportWidth(1366); setViewportHeight(768); }}
                className={`px-2.5 py-1 rounded-full border text-xs font-mono transition-colors cursor-pointer ${
                  viewportWidth === 1366 && viewportHeight === 768
                    ? 'bg-[#E8F0FE] border-[#D2E3FC] text-[#1967D2] font-semibold'
                    : 'bg-[#FFFFFF] border-[#DADCE0] text-[#3C4043] hover:bg-[#F1F3F4]'
                }`}
              >
                Desktop 1366x768
              </button>
              <button
                type="button"
                onClick={() => { setViewportWidth(768); setViewportHeight(1024); }}
                className={`px-2.5 py-1 rounded-full border text-xs font-mono transition-colors cursor-pointer ${
                  viewportWidth === 768 && viewportHeight === 1024
                    ? 'bg-[#E8F0FE] border-[#D2E3FC] text-[#1967D2] font-semibold'
                    : 'bg-[#FFFFFF] border-[#DADCE0] text-[#3C4043] hover:bg-[#F1F3F4]'
                }`}
              >
                Tablet 768x1024
              </button>
              <button
                type="button"
                onClick={() => { setViewportWidth(375); setViewportHeight(667); }}
                className={`px-2.5 py-1 rounded-full border text-xs font-mono transition-colors cursor-pointer ${
                  viewportWidth === 375 && viewportHeight === 667
                    ? 'bg-[#E8F0FE] border-[#D2E3FC] text-[#1967D2] font-semibold'
                    : 'bg-[#FFFFFF] border-[#DADCE0] text-[#3C4043] hover:bg-[#F1F3F4]'
                }`}
              >
                Mobile 375x667
              </button>
            </div>
          )}
        </form>
      </div>
    </header>
  );
};

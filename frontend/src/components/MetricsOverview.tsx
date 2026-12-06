import { useState } from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  Info,
  HelpCircle,
  Clock,
  Layers,
  Globe,
  ChevronDown,
  ChevronRight,
  LayoutGrid,
  Monitor,
  Camera
} from 'lucide-react';
import type { ScanDetail } from '../types';

interface MetricsOverviewProps {
  scan: ScanDetail;
  onSelectCategory?: (categoryId: string) => void;
}

function getGaugeTheme(score: number) {
  if (score >= 90) {
    return {
      stroke: '#0CCE6B',
      fillBg: '#E6F4EA',
      ink: 'text-[#0D652D]',
      bar: 'bg-[#018642]',
      label: 'Good'
    };
  }
  if (score >= 50) {
    return {
      stroke: '#FFA400',
      fillBg: '#FEF7E0',
      ink: 'text-[#B06000]',
      bar: 'bg-[#E37400]',
      label: 'Needs Improvement'
    };
  }
  return {
    stroke: '#FF4E42',
    fillBg: '#FCE8E6',
    ink: 'text-[#C5221F]',
    bar: 'bg-[#C5221F]',
    label: 'Poor'
  };
}

const MiniCategoryRing = ({
  score,
  displayText,
  title,
  onClick
}: {
  score: number;
  displayText?: string;
  title: string;
  onClick?: () => void;
}) => {
  const clamped = Math.max(0, Math.min(100, score));
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;
  const theme = getGaugeTheme(clamped);

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-center p-2.5 rounded-[8px] hover:bg-[#F8F9FA] border border-transparent hover:border-[#DADCE0] transition-colors cursor-pointer"
    >
      <div className="relative w-14 h-14 flex items-center justify-center">
        <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
          <circle
            cx="28"
            cy="28"
            r={radius}
            fill={theme.fillBg}
            stroke="#E8EAED"
            strokeWidth="4.5"
          />
          <circle
            cx="28"
            cy="28"
            r={radius}
            fill="none"
            stroke={theme.stroke}
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
          />
        </svg>
        <span className={`absolute font-mono text-xs font-semibold ${theme.ink}`}>
          {displayText || clamped}
        </span>
      </div>
      <span className="text-xs font-medium text-[#202124] mt-1.5 text-center">{title}</span>
    </button>
  );
};

const CircularScoreDial = ({
  score,
  title,
  subtitle,
  onClick
}: {
  score: number;
  title: string;
  subtitle: string;
  onClick?: () => void;
}) => {
  const clamped = Math.max(0, Math.min(100, score));
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;
  const theme = getGaugeTheme(clamped);

  const inner = (
    <div className="flex flex-col items-center text-center">
      <div className="relative w-28 h-28 flex items-center justify-center">
        <svg className="w-28 h-28 -rotate-90" viewBox="0 0 104 104" aria-hidden="true">
          <circle
            cx="52"
            cy="52"
            r={radius}
            fill={theme.fillBg}
            stroke="#E8EAED"
            strokeWidth="7"
          />
          <circle
            cx="52"
            cy="52"
            r={radius}
            fill="none"
            stroke={theme.stroke}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-[stroke-dashoffset] duration-300"
          />
        </svg>
        <span className={`absolute font-mono text-2xl font-semibold ${theme.ink}`}>
          {clamped}
        </span>
      </div>
      <div className="mt-2.5">
        <div className="text-sm font-semibold text-[#202124]">{title}</div>
        <div className="text-[11px] text-[#5F6368] mt-0.5">{subtitle}</div>
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="p-3 rounded-[8px] hover:bg-[#F8F9FA] transition-colors cursor-pointer"
      >
        {inner}
      </button>
    );
  }

  return <div className="p-3">{inner}</div>;
};

export const MetricsOverview = ({ scan, onSelectCategory }: MetricsOverviewProps) => {
  const [showLimitations, setShowLimitations] = useState(false);
  const [showTreemap, setShowTreemap] = useState(false);
  const summary = scan.summary;
  const lh = scan.lighthouse;
  const domTreemap = lh?.dom_treemap || [];
  const totalTreemapNodes = domTreemap.reduce((acc, item) => acc + item.count, 0);
  const env = lh?.environment;
  const screenshots = lh?.screenshots || [];
  const previewShot = screenshots.length > 0 ? screenshots[screenshots.length - 1] : null;
  const coreVitals = lh?.core_vitals || [];

  const capturedTime = env?.captured_at || scan.finished_at || scan.created_at;

  const getStatusBadgeClasses = (status: string) => {
    const normalized = status.toLowerCase();
    if (normalized === 'completed') {
      return 'bg-[#E6F4EA] text-[#0D652D] border border-[#CEEAD6]';
    }
    if (normalized === 'failed') {
      return 'bg-[#FCE8E6] text-[#A50E0E] border border-[#FAD2CF]';
    }
    return 'bg-[#F1F3F4] text-[#3C4043] border border-[#DADCE0]';
  };

  const categoryOrder: Array<'performance' | 'accessibility' | 'best_practices' | 'seo' | 'agentic_browsing'> = [
    'performance',
    'accessibility',
    'best_practices',
    'seo',
    'agentic_browsing'
  ];

  return (
    <section aria-label="Audit Summary and Score Gauges" className="space-y-4">
      {/* PageSpeed Report & Environment Metadata Strip */}
      <div className="bg-[#FFFFFF] border border-[#DADCE0] rounded-[8px] px-4 py-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-8 h-8 rounded-[6px] bg-[#F1F3F4] border border-[#E0E2E6] flex items-center justify-center shrink-0">
              <Globe className="w-4 h-4 text-[#1A73E8]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#5F6368]">
                  Report from {capturedTime ? new Date(capturedTime).toLocaleString() : 'N/A'}
                </span>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase ${getStatusBadgeClasses(
                    scan.status
                  )}`}
                >
                  {scan.status}
                </span>
              </div>
              <div className="text-sm font-mono font-medium text-[#202124] truncate mt-0.5">
                {scan.page?.final_url || scan.submitted_url}
              </div>
              {scan.page?.title && (
                <div className="text-xs text-[#5F6368] truncate">{scan.page.title}</div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {domTreemap.length > 0 && (
              <button
                type="button"
                onClick={() => setShowTreemap(!showTreemap)}
                aria-expanded={showTreemap}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                  showTreemap
                    ? 'bg-[#E8F0FE] border-[#D2E3FC] text-[#1967D2]'
                    : 'bg-[#FFFFFF] border-[#DADCE0] text-[#202124] hover:bg-[#F8F9FA]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                View Treemap
              </button>
            )}
          </div>
        </div>

        {/* Capture & Runtime Environment Strip */}
        <div className="pt-2.5 border-t border-[#E8EAED] flex flex-wrap items-center gap-x-6 gap-y-1.5 text-[11px] text-[#5F6368]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#3C4043]">
            <Monitor className="w-3.5 h-3.5 text-[#1A73E8]" />
            {env?.device_mode || 'Emulated Desktop'} ({scan.page?.viewport_width || 1366} x {scan.page?.viewport_height || 768})
          </span>
          <span className="font-mono">
            Engine: {scan.page?.engine_version || 'axe-core'}
          </span>
          <span>{env?.session_type || 'Single page session'}</span>
          <span>{env?.load_type || 'Initial page load'}</span>
          <span>{env?.throttling || 'Isolated Chromium'}</span>
          {scan.page?.browser_version && (
            <span className="font-mono">Chromium {scan.page.browser_version}</span>
          )}
        </div>

        {/* Interactive DOM Treemap Distribution */}
        {showTreemap && domTreemap.length > 0 && (
          <div className="pt-3 border-t border-[#E8EAED]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5F6368]">
                DOM Element Treemap Breakdown
              </span>
              <span className="text-[11px] font-mono text-[#5F6368]">
                {totalTreemapNodes} categorized elements
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {domTreemap.map((node, idx) => {
                const pct = totalTreemapNodes > 0 ? Math.round((node.count / totalTreemapNodes) * 100) : 0;
                const colors = [
                  'bg-[#E8F0FE] border-[#D2E3FC] text-[#1967D2]',
                  'bg-[#E6F4EA] border-[#CEEAD6] text-[#0D652D]',
                  'bg-[#FEF7E0] border-[#FEEFC3] text-[#B06000]',
                  'bg-[#F3E8FD] border-[#E9D2FD] text-[#681DA8]',
                  'bg-[#F1F3F4] border-[#DADCE0] text-[#3C4043]'
                ];
                return (
                  <div
                    key={node.label}
                    className={`p-2.5 rounded-[6px] border ${colors[idx % colors.length]}`}
                  >
                    <div className="text-[11px] font-medium truncate">{node.label}</div>
                    <div className="mt-1 flex items-baseline justify-between font-mono">
                      <span className="text-base font-semibold">{node.count}</span>
                      <span className="text-[11px]">{pct}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 5 Top Category Score Gauges Bar (PageSpeed Insights Strip) */}
      {lh?.categories && (
        <div className="bg-[#FFFFFF] border border-[#DADCE0] rounded-[8px] px-4 py-3">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {categoryOrder.map((key) => {
              const cat = lh.categories[key];
              if (!cat) return null;
              return (
                <MiniCategoryRing
                  key={key}
                  score={cat.score}
                  displayText={cat.score_display}
                  title={cat.title}
                  onClick={() => onSelectCategory && onSelectCategory(key)}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* Main Score Dials + Screenshot Preview + POUR Conformance + Core Vitals */}
      {summary && (
        <div className="bg-[#FFFFFF] border border-[#DADCE0] rounded-[8px] overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#DADCE0]">
            {/* Left: Primary Circular Score Gauges & Screenshot Thumbnail */}
            <div className="lg:col-span-5 p-5 flex flex-col justify-between bg-[#FFFFFF] space-y-4">
              <div className="flex flex-wrap items-center justify-around gap-3">
                <CircularScoreDial
                  score={summary.overall_score ?? 100}
                  title="Accessibility Score"
                  subtitle="Weighted POUR & Severity"
                />
                {typeof lh?.weighted_accessibility_score === 'number' && (
                  <CircularScoreDial
                    score={lh.weighted_accessibility_score}
                    title="Lighthouse Score"
                    subtitle="Binary Rule Audit"
                    onClick={() => onSelectCategory && onSelectCategory('accessibility')}
                  />
                )}
              </div>

              {/* Captured Viewport Screenshot Preview */}
              {previewShot && (
                <div className="bg-[#F8F9FA] border border-[#DADCE0] rounded-[6px] p-2.5 flex items-center gap-3">
                  <img
                    src={previewShot.data_url}
                    alt={`Captured viewport screenshot of ${scan.submitted_url}`}
                    className="w-24 h-16 object-cover rounded-[4px] border border-[#DADCE0] shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#202124]">
                      <Camera className="w-3 h-3 text-[#1A73E8]" />
                      {previewShot.label}
                    </span>
                    <p className="text-[11px] text-[#5F6368] mt-0.5 truncate">
                      {scan.page?.viewport_width || 1366} x {scan.page?.viewport_height || 768} rendered viewport
                    </p>
                  </div>
                </div>
              )}

              {/* PageSpeed Score Scale Legend */}
              <div className="pt-3 border-t border-[#E8EAED] flex flex-wrap items-center justify-center gap-4 text-[11px] font-mono text-[#5F6368]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-b-[9px] border-b-[#FF4E42]" />
                  0–49
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-[#FFA400] rounded-[2px]" />
                  50–89
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-[#0CCE6B] rounded-full" />
                  90–100
                </span>
              </div>
            </div>

            {/* Right: Core Web Vitals + POUR Principle Conformance + Findings Breakdown */}
            <div className="lg:col-span-7 p-5 space-y-5">
              {/* Core Web Vitals Strip */}
              {coreVitals.length > 0 && (
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5F6368] mb-2.5">
                    Metrics
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {coreVitals.map((vital) => {
                      const dotColor =
                        vital.status === 'pass'
                          ? 'bg-[#0CCE6B]'
                          : vital.status === 'warning'
                          ? 'bg-[#FFA400]'
                          : vital.status === 'fail'
                          ? 'bg-[#FF4E42]'
                          : 'bg-[#9AA0A6]';
                      return (
                        <div
                          key={vital.id}
                          className="bg-[#F8F9FA] border border-[#E0E2E6] rounded-[6px] p-2.5"
                        >
                          <div className="flex items-center gap-1.5 text-[11px] text-[#5F6368]">
                            <span className={`w-2 h-2 rounded-full shrink-0 ${dotColor}`} />
                            <span className="truncate">{vital.label}</span>
                          </div>
                          <div className="text-sm font-mono font-semibold text-[#202124] mt-1 truncate">
                            {vital.value}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* POUR Principle Breakdown */}
              {summary.principle_scores && (
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5F6368]">
                      POUR Principle Conformance
                    </h2>
                    <span className="text-[11px] font-mono text-[#5F6368]">WCAG 2.1 / 2.2 AA</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {Object.entries(summary.principle_scores).map(([principle, score]) => {
                      const theme = getGaugeTheme(score);
                      return (
                        <div
                          key={principle}
                          className="bg-[#F8F9FA] border border-[#E0E2E6] rounded-[6px] p-3"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-[#202124]">{principle}</span>
                            <span className={`font-mono font-semibold ${theme.ink}`}>
                              {score}%
                            </span>
                          </div>
                          <div className="w-full bg-[#E8EAED] h-1.5 rounded-full mt-2 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${theme.bar}`}
                              style={{ width: `${score}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Severity & Issue Breakdown Strip */}
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5F6368] mb-2.5">
                  Findings Breakdown
                </h2>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  <div className="bg-[#F8F9FA] border border-[#E0E2E6] rounded-[6px] p-2.5">
                    <div className="flex items-center justify-between text-[11px] text-[#5F6368]">
                      <span>Total</span>
                      <Layers className="w-3 h-3" />
                    </div>
                    <div className="text-lg font-mono font-semibold text-[#202124] mt-1">
                      {summary.total_issues}
                    </div>
                  </div>

                  <div className="bg-[#FCE8E6]/60 border border-[#FAD2CF] rounded-[6px] p-2.5">
                    <div className="flex items-center justify-between text-[11px] font-medium text-[#A50E0E]">
                      <span>Critical</span>
                      <ShieldAlert className="w-3 h-3" />
                    </div>
                    <div className="text-lg font-mono font-semibold text-[#A50E0E] mt-1">
                      {summary.critical}
                    </div>
                  </div>

                  <div className="bg-[#FEF7E0]/70 border border-[#FEEFC3] rounded-[6px] p-2.5">
                    <div className="flex items-center justify-between text-[11px] font-medium text-[#B06000]">
                      <span>Serious</span>
                      <AlertTriangle className="w-3 h-3" />
                    </div>
                    <div className="text-lg font-mono font-semibold text-[#B06000] mt-1">
                      {summary.serious}
                    </div>
                  </div>

                  <div className="bg-[#E8F0FE]/70 border border-[#D2E3FC] rounded-[6px] p-2.5">
                    <div className="flex items-center justify-between text-[11px] font-medium text-[#1967D2]">
                      <span>Moderate</span>
                      <Info className="w-3 h-3" />
                    </div>
                    <div className="text-lg font-mono font-semibold text-[#1967D2] mt-1">
                      {summary.moderate}
                    </div>
                  </div>

                  <div className="bg-[#F1F3F4] border border-[#DADCE0] rounded-[6px] p-2.5">
                    <div className="flex items-center justify-between text-[11px] font-medium text-[#3C4043]">
                      <span>Minor</span>
                      <HelpCircle className="w-3 h-3" />
                    </div>
                    <div className="text-lg font-mono font-semibold text-[#3C4043] mt-1">
                      {summary.minor}
                    </div>
                  </div>

                  <div className="bg-[#F8F9FA] border border-[#E0E2E6] rounded-[6px] p-2.5">
                    <div className="flex items-center justify-between text-[11px] text-[#5F6368]">
                      <span>Manual</span>
                      <Clock className="w-3 h-3" />
                    </div>
                    <div className="text-lg font-mono font-semibold text-[#202124] mt-1">
                      {summary.manual_review_items}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Compact Collapsible Conformance Limitations Note */}
      {scan.limitations && scan.limitations.length > 0 && (
        <div className="bg-[#FFFFFF] border border-[#DADCE0] rounded-[8px] text-xs text-[#5F6368]">
          <button
            type="button"
            onClick={() => setShowLimitations(!showLimitations)}
            aria-expanded={showLimitations}
            className="w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-[#F8F9FA] rounded-[8px] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Info className="w-3.5 h-3.5 text-[#5F6368] shrink-0" />
              <span className="font-medium text-[#3C4043] truncate">
                Automated scanning covers a subset of WCAG 2.1/2.2 criteria &mdash; manual verification required
              </span>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1A73E8] shrink-0 ml-2">
              {showLimitations ? 'Hide details' : 'Scope & limitations'}
              {showLimitations ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </span>
          </button>
          {showLimitations && (
            <div className="px-4 pb-3 pt-1 border-t border-[#E8EAED]">
              <ul className="list-disc pl-5 space-y-1 text-[#5F6368]">
                {scan.limitations.map((lim, idx) => (
                  <li key={idx}>{lim}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
};

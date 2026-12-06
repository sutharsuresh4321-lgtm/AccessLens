import { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Calendar,
  Monitor,
  Smartphone,
  Cpu,
  Wifi,
  Clock,
  Layers,
  LayoutGrid,
  ArrowRight
} from 'lucide-react';
import type {
  LighthouseReport,
  LighthouseCategory,
  LighthouseAuditItem,
  LighthouseGovernanceItem,
  LighthouseInsightDetailCard,
  LighthouseDiagnosticDetailCard
} from '../types';

interface LighthouseReportViewProps {
  report: LighthouseReport;
  onInspectRule?: (ruleId: string) => void;
  focusedCategory?: string | null;
}

const CATEGORY_ORDER: Array<'performance' | 'accessibility' | 'best_practices' | 'seo' | 'agentic_browsing'> = [
  'performance',
  'accessibility',
  'best_practices',
  'seo',
  'agentic_browsing'
];

const VITAL_FILTERS = ['All', 'FCP', 'LCP', 'TBT', 'CLS'] as const;

const METRIC_DESCRIPTIONS: Record<string, string> = {
  FCP: 'First Contentful Paint marks the time at which the first text or image is painted.',
  LCP: 'Largest Contentful Paint marks the time at which the largest text or image is painted.',
  TBT: 'Sum of all time periods between FCP and Time to Interactive when task length exceeded 50ms.',
  CLS: 'Cumulative Layout Shift measures the movement of visible elements within the viewport.',
  SI: 'Speed Index shows how quickly the contents of a page are visibly populated.'
};

function getScoreStyle(score: number) {
  if (score >= 90) {
    return {
      stroke: '#0CCE6B',
      fillBg: '#E6F4EA',
      text: 'text-[#0D652D]',
      pillBg: 'bg-[#E6F4EA] text-[#0D652D] border-[#CEEAD6]',
      dot: 'bg-[#0CCE6B]'
    };
  }
  if (score >= 50) {
    return {
      stroke: '#FFA400',
      fillBg: '#FEF7E0',
      text: 'text-[#B06000]',
      pillBg: 'bg-[#FEF7E0] text-[#B06000] border-[#FEEFC3]',
      dot: 'bg-[#FFA400]'
    };
  }
  return {
    stroke: '#FF4E42',
    fillBg: '#FCE8E6',
    text: 'text-[#C5221F]',
    pillBg: 'bg-[#FCE8E6] text-[#A50E0E] border-[#FAD2CF]',
    dot: 'bg-[#FF4E42]'
  };
}

const LHIndicator = ({ status }: { status: string }) => {
  if (status === 'fail') {
    return (
      <span
        aria-hidden="true"
        className="inline-block w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-b-[9px] border-b-[#FF4E42] shrink-0"
      />
    );
  }
  if (status === 'warning') {
    return (
      <span
        aria-hidden="true"
        className="inline-block w-2.5 h-2.5 bg-[#FFA400] rounded-[1px] shrink-0"
      />
    );
  }
  if (status === 'pass') {
    return (
      <span
        aria-hidden="true"
        className="inline-block w-2.5 h-2.5 bg-[#0CCE6B] rounded-full shrink-0"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="inline-block w-2.5 h-2.5 border-2 border-[#9AA0A6] rounded-full shrink-0"
    />
  );
};

function getGovernanceBadge(status: LighthouseGovernanceItem['status']) {
  switch (status) {
    case 'pass':
      return 'bg-[#E6F4EA] text-[#0D652D] border-[#CEEAD6]';
    case 'fail':
      return 'bg-[#FCE8E6] text-[#A50E0E] border-[#FAD2CF]';
    case 'manual':
      return 'bg-[#FEF7E0] text-[#B06000] border-[#FEEFC3]';
    default:
      return 'bg-[#F1F3F4] text-[#3C4043] border-[#DADCE0]';
  }
}

function getGovernanceLabel(status: LighthouseGovernanceItem['status']) {
  switch (status) {
    case 'pass':
      return 'PASS';
    case 'fail':
      return 'FAIL';
    case 'manual':
      return 'MANUAL CHECK';
    default:
      return 'NOT CHECKED';
  }
}

const MiniTopGauge = ({
  category,
  isActive,
  onSelect
}: {
  category: LighthouseCategory;
  isActive: boolean;
  onSelect: () => void;
}) => {
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, category.score));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;
  const style = getScoreStyle(clamped);

  if (category.id === 'agentic_browsing') {
    return (
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={isActive}
        className={`flex flex-col items-center justify-center p-3 rounded-[8px] border transition-colors cursor-pointer ${
          isActive
            ? 'border-[#1A73E8] bg-[#E8F0FE]/40'
            : 'border-transparent hover:bg-[#F8F9FA] hover:border-[#DADCE0]'
        }`}
      >
        <span
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border font-mono text-sm font-semibold ${style.pillBg}`}
        >
          <span className={`w-2.5 h-2.5 rounded-[2px] ${style.dot}`} />
          {category.score_display || `${category.passed_count}/4`}
        </span>
        <span className="text-xs font-medium text-[#202124] mt-2 text-center">
          {category.title}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isActive}
      className={`flex flex-col items-center p-3 rounded-[8px] border transition-colors cursor-pointer ${
        isActive
          ? 'border-[#1A73E8] bg-[#E8F0FE]/40'
          : 'border-transparent hover:bg-[#F8F9FA] hover:border-[#DADCE0]'
      }`}
    >
      <div className="relative w-14 h-14 flex items-center justify-center">
        <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
          <circle cx="28" cy="28" r={radius} fill={style.fillBg} stroke="#E8EAED" strokeWidth="4.5" />
          <circle
            cx="28"
            cy="28"
            r={radius}
            fill="none"
            stroke={style.stroke}
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
          />
        </svg>
        <span className={`absolute font-mono text-sm font-semibold ${style.text}`}>{clamped}</span>
      </div>
      <span className="text-xs font-medium text-[#202124] mt-1.5 text-center">{category.title}</span>
    </button>
  );
};

const CenteredCategoryDial = ({ score, size = 96 }: { score: number; size?: number }) => {
  const clamped = Math.max(0, Math.min(100, score));
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;
  const style = getScoreStyle(clamped);

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg className="w-full h-full -rotate-90" viewBox="0 0 96 96" aria-hidden="true">
        <circle cx="48" cy="48" r={radius} fill={style.fillBg} stroke="#E8EAED" strokeWidth="6.5" />
        <circle
          cx="48"
          cy="48"
          r={radius}
          fill="none"
          stroke={style.stroke}
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
        />
      </svg>
      <span className={`absolute font-mono text-2xl font-semibold ${style.text}`}>{clamped}</span>
    </div>
  );
};

export const LighthouseReportView = ({
  report,
  onInspectRule,
  focusedCategory
}: LighthouseReportViewProps) => {
  const [selectedCategory, setSelectedCategory] = useState<string>(focusedCategory || 'all');
  const [vitalFilter, setVitalFilter] = useState<string>('All');
  const [expandMetrics, setExpandMetrics] = useState(false);
  const [showTreemap, setShowTreemap] = useState(false);
  const [expandedInsights, setExpandedInsights] = useState<Record<string, boolean>>({});
  const [expandedDiagnostics, setExpandedDiagnostics] = useState<Record<string, boolean>>({});
  const [expandedGov, setExpandedGov] = useState<Record<string, boolean>>({});
  const [showPerfPassed, setShowPerfPassed] = useState(false);
  const [showA11yPassed, setShowA11yPassed] = useState(false);
  const [showA11yManual, setShowA11yManual] = useState(true);
  const [showA11yNA, setShowA11yNA] = useState(false);
  const [showBpPassed, setShowBpPassed] = useState(false);
  const [showSeoManual, setShowSeoManual] = useState(true);
  const [showSeoPassed, setShowSeoPassed] = useState(false);
  const [showAgenticPassed, setShowAgenticPassed] = useState(false);
  const [checkedManualIds, setCheckedManualIds] = useState<Record<string, boolean>>({});

  const toggleInsight = (id: string) => setExpandedInsights((p) => ({ ...p, [id]: !p[id] }));
  const toggleDiagnostic = (id: string) => setExpandedDiagnostics((p) => ({ ...p, [id]: !p[id] }));
  const toggleGov = (id: string) => setExpandedGov((p) => ({ ...p, [id]: !p[id] }));
  const toggleManualCheck = (id: string) => setCheckedManualIds((p) => ({ ...p, [id]: !p[id] }));

  const insightsList: LighthouseInsightDetailCard[] = (report.insights_details || []).filter((item) =>
    vitalFilter === 'All' ? true : item.metric_tags.includes(vitalFilter)
  );
  const diagnosticsList: LighthouseDiagnosticDetailCard[] = (report.diagnostics_details || []).filter((item) =>
    vitalFilter === 'All' ? true : item.metric_tags.includes(vitalFilter)
  );

  const a11yFailed = report.failed_audits.filter((a) => a.category === 'accessibility');
  const a11yPassed = report.passed_audits.filter((a) => a.category === 'accessibility');
  const a11yManual = report.manual_audits;
  const a11yNA = report.not_applicable_audits || [];

  const perfPassed = report.passed_audits.filter((a) => a.category === 'performance');
  const bpFailed = report.failed_audits.filter((a) => a.category === 'best-practices');
  const bpPassed = report.passed_audits.filter((a) => a.category === 'best-practices');
  const seoFailed = report.failed_audits.filter((a) => a.category === 'seo');
  const seoPassed = report.passed_audits.filter((a) => a.category === 'seo');

  const verifiedCount = a11yManual.filter((m) => checkedManualIds[m.id]).length;
  const governance = report.governance_checks;
  const agenticPassedList = (governance?.agentic_discoverability || []).filter((g) => g.status === 'pass');
  const agenticPendingList = (governance?.agentic_discoverability || []).filter((g) => g.status !== 'pass');
  const screenshots = report.screenshots || [];
  const mainPreview = screenshots.length > 0 ? screenshots[screenshots.length - 1] : null;
  const env = report.environment;
  const domTreemap = report.dom_treemap || [];
  const totalTreemapNodes = domTreemap.reduce((acc, n) => acc + n.count, 0);
  const coreVitals = report.core_vitals || [];

  const showSection = (catKey: string) => selectedCategory === 'all' || selectedCategory === catKey;

  return (
    <div className="space-y-6">
      {/* Top 5 Category Summary Bar */}
      <section className="bg-[#FFFFFF] border border-[#DADCE0] rounded-[8px] px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5F6368]">
            Lighthouse Categories
          </span>
          {selectedCategory !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className="text-xs font-medium text-[#1A73E8] hover:underline cursor-pointer"
            >
              Show all categories
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {CATEGORY_ORDER.map((key) => {
            const cat = report.categories[key];
            if (!cat) return null;
            return (
              <MiniTopGauge
                key={key}
                category={cat}
                isActive={selectedCategory === key}
                onSelect={() => setSelectedCategory((prev) => (prev === key ? 'all' : key))}
              />
            );
          })}
        </div>
      </section>

      {/* ==================== 1. PERFORMANCE REPORT SHEET ==================== */}
      {showSection('performance') && (
        <section id="lh-section-performance" className="bg-[#FFFFFF] border border-[#DADCE0] rounded-[8px] overflow-hidden">
          {/* Performance Dial + Screenshot Split Hero (Image 1) */}
          <div className="p-6 border-b border-[#E8EAED]">
            <div className="grid grid-cols-1 md:grid-cols-12 items-center gap-6">
              <div className={`${mainPreview ? 'md:col-span-6 md:border-r md:border-[#E8EAED] md:pr-6' : 'md:col-span-12'} flex flex-col items-center text-center`}>
                <CenteredCategoryDial score={report.categories.performance?.score ?? 100} size={108} />
                <h2 className="text-lg font-medium text-[#202124] mt-3">Performance</h2>
                <p className="text-xs text-[#5F6368] max-w-sm mt-1 leading-relaxed">
                  Values are measured from the live Playwright Chromium session and may vary with network conditions.
                </p>
                <div className="mt-3 flex items-center justify-center gap-4 text-[11px] font-mono text-[#5F6368]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-b-[9px] border-b-[#FF4E42]" />
                    0–49
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 bg-[#FFA400] rounded-[1px]" />
                    50–89
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 bg-[#0CCE6B] rounded-full" />
                    90–100
                  </span>
                </div>
              </div>

              {mainPreview && (
                <div className="md:col-span-6 flex justify-center">
                  <div className="bg-[#F8F9FA] border border-[#DADCE0] rounded-[6px] p-2 max-w-sm w-full">
                    <img
                      src={mainPreview.data_url}
                      alt="Captured page viewport preview"
                      className="w-full h-44 object-cover object-top rounded-[4px] border border-[#E8EAED]"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* METRICS 2-Column Table + Expand view (Image 1) */}
          {coreVitals.length > 0 && (
            <div className="px-6 py-4 border-b border-[#E8EAED]">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5F6368]">
                  Metrics
                </span>
                <button
                  type="button"
                  onClick={() => setExpandMetrics(!expandMetrics)}
                  className="text-xs font-medium text-[#5F6368] hover:text-[#1A73E8] cursor-pointer"
                >
                  {expandMetrics ? 'Collapse view' : 'Expand view'}
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 divide-y divide-[#E8EAED] border-t border-b border-[#E8EAED]">
                {coreVitals.map((vital) => {
                  const valueColor =
                    vital.status === 'pass'
                      ? 'text-[#0D652D]'
                      : vital.status === 'warning'
                      ? 'text-[#B06000]'
                      : vital.status === 'fail'
                      ? 'text-[#C5221F]'
                      : 'text-[#5F6368]';
                  return (
                    <div key={vital.id} className="py-3 space-y-1">
                      <div className="flex items-center gap-2 text-xs text-[#202124]">
                        <LHIndicator status={vital.status} />
                        <span className="font-medium">{vital.label}</span>
                      </div>
                      <div className={`text-xl font-mono font-semibold pl-4 ${valueColor}`}>
                        {vital.value}
                      </div>
                      {expandMetrics && METRIC_DESCRIPTIONS[vital.id] && (
                        <p className="text-[11px] text-[#5F6368] pl-4 leading-relaxed">
                          {METRIC_DESCRIPTIONS[vital.id]}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Captured Environment Gray Bar + View Treemap + Filmstrip (Image 2) */}
          <div className="px-6 py-4 space-y-4 border-b border-[#E8EAED]">
            {env && (
              <div className="bg-[#F8F9FA] border border-[#E8EAED] rounded-[6px] p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px] text-[#5F6368]">
                <div className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-[#5F6368] shrink-0" />
                  <span>
                    Captured at{' '}
                    {env.captured_at ? new Date(env.captured_at).toLocaleString() : 'N/A'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {env.device_mode.includes('Mobile') ? (
                    <Smartphone className="w-3.5 h-3.5 text-[#5F6368] shrink-0" />
                  ) : (
                    <Monitor className="w-3.5 h-3.5 text-[#5F6368] shrink-0" />
                  )}
                  <span className="truncate">
                    {env.device_mode} ({env.viewport})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5 text-[#5F6368] shrink-0" />
                  <span>{env.session_type || 'Single page session'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-[#5F6368] shrink-0" />
                  <span>{env.load_type || 'Initial page load'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Wifi className="w-3.5 h-3.5 text-[#5F6368] shrink-0" />
                  <span>{env.throttling || 'Isolated Chromium'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Cpu className="w-3.5 h-3.5 text-[#5F6368] shrink-0" />
                  <span className="truncate font-mono">
                    Chromium {env.browser_version || 'Headless'}
                  </span>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              {domTreemap.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowTreemap(!showTreemap)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFFFFF] hover:bg-[#F8F9FA] text-[#1A73E8] border border-[#DADCE0] rounded-[4px] text-xs font-medium cursor-pointer"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  View Treemap
                </button>
              )}
            </div>

            {showTreemap && domTreemap.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {domTreemap.map((node, i) => (
                  <div key={i} className="bg-[#F8F9FA] border border-[#DADCE0] rounded-[6px] p-2.5">
                    <div className="text-[11px] text-[#5F6368] truncate">{node.label}</div>
                    <div className="text-sm font-mono font-semibold text-[#202124] mt-0.5">
                      {node.count}{' '}
                      <span className="text-[11px] font-normal text-[#5F6368]">
                        ({totalTreemapNodes > 0 ? Math.round((node.count / totalTreemapNodes) * 100) : 0}%)
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Horizontal Filmstrip */}
            {screenshots.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 border border-[#E8EAED] bg-[#F8F9FA] p-2 rounded-[6px]">
                {screenshots.map((shot, idx) => (
                  <div key={idx} className="bg-[#FFFFFF] border border-[#DADCE0] rounded-[4px] overflow-hidden">
                    <img
                      src={shot.data_url}
                      alt={shot.label}
                      className="w-full h-20 object-cover object-top"
                    />
                    <span className="text-[10px] font-mono text-[#5F6368] block text-center py-0.5 border-t border-[#E8EAED]">
                      {shot.label}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Show audits relevant to: All FCP LCP TBT CLS */}
            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <span className="text-xs text-[#5F6368]">Show audits relevant to:</span>
              <div className="inline-flex items-center gap-1" role="toolbar" aria-label="Filter insights and diagnostics by metric">
                {VITAL_FILTERS.map((vital) => {
                  const active = vitalFilter === vital;
                  return (
                    <button
                      key={vital}
                      type="button"
                      onClick={() => setVitalFilter(vital)}
                      aria-pressed={active}
                      className={`px-2.5 py-0.5 rounded-[4px] text-xs font-mono transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#1A73E8] text-[#FFFFFF] font-semibold'
                          : 'bg-transparent text-[#5F6368] hover:bg-[#F1F3F4] underline decoration-dotted'
                      }`}
                    >
                      {vital}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* INSIGHTS Section (Images 2 & 3) */}
          <div className="border-b border-[#E8EAED]">
            <div className="px-6 py-2.5 bg-[#FFFFFF] border-b border-[#E8EAED] text-[11px] font-semibold uppercase tracking-wider text-[#5F6368]">
              Insights
            </div>
            <ul className="divide-y divide-[#E8EAED]">
              {insightsList.map((insight) => {
                const isOpen = !!expandedInsights[insight.id];
                const summaryColor =
                  insight.status === 'fail'
                    ? 'text-[#C5221F]'
                    : insight.status === 'warning'
                    ? 'text-[#B06000]'
                    : 'text-[#5F6368]';
                return (
                  <li key={insight.id}>
                    <button
                      type="button"
                      onClick={() => toggleInsight(insight.id)}
                      aria-expanded={isOpen}
                      className="w-full px-6 py-3 text-left hover:bg-[#F8F9FA] flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                        <LHIndicator status={insight.status} />
                        <span className="text-sm text-[#202124]">{insight.title}</span>
                        <span className={`text-xs font-mono ${summaryColor}`}>
                          &mdash; {insight.summary}
                        </span>
                      </div>
                      {isOpen ? (
                        <ChevronDown className="w-4 h-4 text-[#5F6368] shrink-0" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-[#5F6368] shrink-0" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="px-6 pb-4 pt-2 pl-12 bg-[#F8F9FA] border-t border-[#E8EAED] space-y-3 text-xs">
                        {insight.details.note && <p className="text-[#5F6368]">{insight.details.note}</p>}

                        {insight.details.checklist && insight.details.checklist.length > 0 && (
                          <ul className="space-y-1.5">
                            {insight.details.checklist.map((chk, idx) => (
                              <li key={idx} className="flex items-center gap-2">
                                {chk.passed ? (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-[#018642] shrink-0" />
                                ) : (
                                  <XCircle className="w-3.5 h-3.5 text-[#C5221F] shrink-0" />
                                )}
                                <span className="text-[#202124]">{chk.label}</span>
                              </li>
                            ))}
                          </ul>
                        )}

                        {insight.details.subparts && (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {insight.details.subparts.map((sp, i) => (
                              <div key={i} className="bg-[#FFFFFF] border border-[#DADCE0] p-2.5 rounded-[6px]">
                                <span className="text-[11px] text-[#5F6368] block">{sp.label}</span>
                                <span className="font-mono font-semibold text-[#202124] mt-0.5 block">{sp.value}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {insight.details.element_snippet && (
                          <div>
                            <span className="text-[10px] font-semibold uppercase text-[#5F6368] block mb-1">
                              LCP Candidate Element
                            </span>
                            <pre className="bg-[#FFFFFF] border border-[#DADCE0] p-2 rounded-[6px] font-mono text-[11px] text-[#202124] overflow-x-auto whitespace-pre-wrap">
                              {insight.details.element_snippet}
                            </pre>
                          </div>
                        )}

                        {insight.details.total_elements !== undefined && (
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <div className="bg-[#FFFFFF] border border-[#DADCE0] p-2.5 rounded-[6px]">
                              <span className="text-[11px] text-[#5F6368] block">Total Elements</span>
                              <span className="font-mono font-semibold text-[#202124]">{insight.details.total_elements}</span>
                            </div>
                            <div className="bg-[#FFFFFF] border border-[#DADCE0] p-2.5 rounded-[6px]">
                              <span className="text-[11px] text-[#5F6368] block">Max DOM Depth</span>
                              <span className="font-mono font-semibold text-[#202124]">
                                {insight.details.max_depth} ({insight.details.deepest_selector})
                              </span>
                            </div>
                            <div className="bg-[#FFFFFF] border border-[#DADCE0] p-2.5 rounded-[6px]">
                              <span className="text-[11px] text-[#5F6368] block">Most Children</span>
                              <span className="font-mono font-semibold text-[#202124]">
                                {insight.details.most_children_count} ({insight.details.most_children_selector})
                              </span>
                            </div>
                          </div>
                        )}

                        {insight.details.preconnect_origins && (
                          <div className="text-[11px] text-[#5F6368]">
                            <span className="font-semibold text-[#202124]">Preconnected Origins: </span>
                            {insight.details.preconnect_origins.length > 0
                              ? insight.details.preconnect_origins.join(', ')
                              : 'None declared via <link rel="preconnect">'}
                          </div>
                        )}

                        {insight.details.resources && insight.details.resources.length > 0 && (
                          <div className="overflow-x-auto bg-[#FFFFFF] border border-[#DADCE0] rounded-[6px]">
                            <table className="w-full text-left text-[11px]">
                              <thead className="bg-[#F1F3F4] text-[#5F6368] border-b border-[#DADCE0]">
                                <tr>
                                  <th className="p-2 font-medium">Resource URL</th>
                                  <th className="p-2 font-medium">Type</th>
                                  <th className="p-2 font-medium text-right">Transfer Size</th>
                                  <th className="p-2 font-medium text-right">Duration</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#E8EAED]">
                                {insight.details.resources.map((res, rIdx) => (
                                  <tr key={rIdx}>
                                    <td className="p-2 font-mono text-[#202124] max-w-xs truncate">{res.url}</td>
                                    <td className="p-2 font-mono text-[#5F6368]">{res.type || 'resource'}</td>
                                    <td className="p-2 font-mono text-right text-[#202124]">{res.transferKb} KiB</td>
                                    <td className="p-2 font-mono text-right text-[#202124]">{res.durationMs} ms</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}

                        {insight.details.images && insight.details.images.length > 0 && (
                          <div className="overflow-x-auto bg-[#FFFFFF] border border-[#DADCE0] rounded-[6px]">
                            <table className="w-full text-left text-[11px]">
                              <thead className="bg-[#F1F3F4] text-[#5F6368] border-b border-[#DADCE0]">
                                <tr>
                                  <th className="p-2 font-medium">URL</th>
                                  <th className="p-2 font-medium">Rendered</th>
                                  <th className="p-2 font-medium">Natural</th>
                                  <th className="p-2 font-medium text-right">Transfer</th>
                                  <th className="p-2 font-medium">Notes</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#E8EAED]">
                                {insight.details.images.map((img, iIdx) => (
                                  <tr key={iIdx}>
                                    <td className="p-2 font-mono text-[#202124] max-w-xs truncate">{img.src || '(inline)'}</td>
                                    <td className="p-2 font-mono text-[#5F6368]">{img.renderedWidth}x{img.renderedHeight}</td>
                                    <td className="p-2 font-mono text-[#5F6368]">{img.naturalWidth}x{img.naturalHeight}</td>
                                    <td className="p-2 font-mono text-right text-[#5F6368]">
                                      {img.transferKb ? `${img.transferKb} KiB` : '—'}
                                    </td>
                                    <td className="p-2 font-mono">
                                      {!img.isModern && <span className="text-[#B06000] mr-2">Non-WebP/AVIF</span>}
                                      {!img.hasExplicitSize && <span className="text-[#C5221F]">No width/height</span>}
                                      {img.isModern && img.hasExplicitSize && <span className="text-[#0D652D]">OK</span>}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="px-6 py-2.5 text-[11px] text-[#5F6368] bg-[#FFFFFF] border-t border-[#E8EAED]">
              These insights align with Chrome DevTools Performance diagnostics.
            </div>
          </div>

          {/* DIAGNOSTICS Section (Image 3) */}
          <div className="border-b border-[#E8EAED]">
            <div className="px-6 py-2.5 bg-[#FFFFFF] border-b border-[#E8EAED] text-[11px] font-semibold uppercase tracking-wider text-[#5F6368]">
              Diagnostics
            </div>
            <ul className="divide-y divide-[#E8EAED]">
              {diagnosticsList.map((diag) => {
                const isOpen = !!expandedDiagnostics[diag.id];
                const summaryColor =
                  diag.status === 'fail'
                    ? 'text-[#C5221F]'
                    : diag.status === 'warning'
                    ? 'text-[#B06000]'
                    : 'text-[#5F6368]';
                return (
                  <li key={diag.id}>
                    <button
                      type="button"
                      onClick={() => toggleDiagnostic(diag.id)}
                      aria-expanded={isOpen}
                      className="w-full px-6 py-3 text-left hover:bg-[#F8F9FA] flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                        <LHIndicator status={diag.status} />
                        <span className="text-sm text-[#202124]">{diag.title}</span>
                        <span className={`text-xs font-mono ${summaryColor}`}>&mdash; {diag.summary}</span>
                      </div>
                      {isOpen ? (
                        <ChevronDown className="w-4 h-4 text-[#5F6368] shrink-0" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-[#5F6368] shrink-0" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-4 pt-2 pl-12 bg-[#F8F9FA] border-t border-[#E8EAED] text-xs">
                        {diag.items.length === 0 ? (
                          <p className="text-[#5F6368]">{diag.summary}</p>
                        ) : (
                          <ul className="space-y-1.5">
                            {diag.items.map((row, idx) => (
                              <li key={idx} className="bg-[#FFFFFF] border border-[#DADCE0] p-2 rounded-[6px] font-mono text-[11px] flex flex-wrap justify-between gap-2">
                                <span className="truncate max-w-md text-[#202124]">
                                  {String(row.url || row.selector || 'item')}
                                </span>
                                <span className="text-[#5F6368]">
                                  {row.transferKb !== undefined ? `${row.transferKb} KiB` : `property: ${String(row.property || '')}`}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          {/* PASSED AUDITS Toggle */}
          <button
            type="button"
            onClick={() => setShowPerfPassed(!showPerfPassed)}
            aria-expanded={showPerfPassed}
            className="w-full px-6 py-3.5 flex items-center justify-between text-left hover:bg-[#F8F9FA] transition-colors cursor-pointer"
          >
            <span className="text-xs font-semibold uppercase tracking-wider text-[#5F6368]">
              Passed audits (<span className="font-mono">{perfPassed.length}</span>)
            </span>
            <span className="text-xs text-[#5F6368]">{showPerfPassed ? 'Hide' : 'Show'}</span>
          </button>
          {showPerfPassed && (
            <AuditItemList items={perfPassed} emptyText="No passed performance checks recorded." />
          )}
        </section>
      )}

      {/* ==================== 2. ACCESSIBILITY SECTION (Images 4, 5, 6) ==================== */}
      {showSection('accessibility') && (
        <section id="lh-section-accessibility" className="bg-[#FFFFFF] border border-[#DADCE0] rounded-[8px] overflow-hidden">
          {/* Centered Category Header */}
          <div className="p-6 border-b border-[#E8EAED] flex flex-col items-center text-center">
            <CenteredCategoryDial score={report.categories.accessibility?.score ?? 100} />
            <h2 className="text-lg font-medium text-[#202124] mt-3">Accessibility</h2>
            <p className="text-xs text-[#5F6368] max-w-lg mt-1 leading-relaxed">
              These checks highlight opportunities to{' '}
              <a
                href="https://developer.chrome.com/docs/lighthouse/accessibility"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#1A73E8] hover:underline"
              >
                improve the accessibility of your web app
              </a>
              . Automatic detection can only detect a subset of issues and does not guarantee full conformance, so{' '}
              <a
                href="https://developer.chrome.com/docs/lighthouse/accessibility/scoring"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#1A73E8] hover:underline"
              >
                manual testing
              </a>{' '}
              is also encouraged.
            </p>
          </div>

          {a11yFailed.length > 0 && (
            <div className="border-b border-[#E8EAED]">
              <div className="px-6 py-2.5 bg-[#FCE8E6]/40 border-b border-[#FAD2CF] text-[11px] font-semibold uppercase tracking-wider text-[#A50E0E]">
                Failed Accessibility Audits ({a11yFailed.length})
              </div>
              <ul className="divide-y divide-[#E8EAED]">
                {a11yFailed.map((audit) => (
                  <li key={audit.id} className="px-6 py-3.5 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <LHIndicator status="fail" />
                        <span className="font-mono text-xs font-semibold text-[#A50E0E]">{audit.id}</span>
                        <span className="text-xs font-mono text-[#5F6368]">weight: {audit.weight}</span>
                      </div>
                      <span className="text-xs font-mono text-[#C5221F]">{audit.display_value}</span>
                    </div>
                    <div className="text-sm text-[#202124] pl-5">{audit.title}</div>
                    <div className="pt-1 pl-5 flex flex-wrap items-center gap-4">
                      {onInspectRule && (
                        <button
                          type="button"
                          onClick={() => onInspectRule(audit.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#1A73E8] hover:underline cursor-pointer"
                        >
                          Inspect affected nodes &amp; AI fix <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {audit.help_url && (
                        <a
                          href={audit.help_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-[#5F6368] hover:text-[#202124]"
                        >
                          WCAG Docs <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* ADDITIONAL ITEMS TO MANUALLY CHECK (10) */}
          <div className="border-b border-[#E8EAED]">
            <button
              type="button"
              onClick={() => setShowA11yManual(!showA11yManual)}
              aria-expanded={showA11yManual}
              className="w-full px-6 py-3.5 flex items-center justify-between text-left hover:bg-[#F8F9FA] cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#5F6368]">
                  Additional items to manually check (<span className="font-mono">{a11yManual.length}</span>)
                </span>
                <span className="text-[11px] font-mono bg-[#F1F3F4] text-[#3C4043] px-2 py-0.5 rounded-full border border-[#DADCE0]">
                  {verifiedCount}/{a11yManual.length} verified
                </span>
              </div>
              <span className="text-xs text-[#5F6368]">{showA11yManual ? 'Hide' : 'Show'}</span>
            </button>

            {showA11yManual && (
              <div>
                <ul className="border-t border-[#E8EAED] divide-y divide-[#E8EAED]">
                  {a11yManual.map((item) => {
                    const checked = !!checkedManualIds[item.id];
                    return (
                      <li key={item.id} className="px-6 py-3 flex items-start gap-3 hover:bg-[#F8F9FA]">
                        <input
                          id={`lh-manual-${item.id}`}
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleManualCheck(item.id)}
                          className="mt-1 h-4 w-4 rounded border-[#DADCE0] text-[#1A73E8] cursor-pointer"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label htmlFor={`lh-manual-${item.id}`} className="flex items-center gap-2 cursor-pointer">
                              <LHIndicator status={checked ? 'pass' : 'manual'} />
                              <span className={`text-sm ${checked ? 'line-through text-[#5F6368]' : 'text-[#202124]'}`}>
                                {item.title}
                              </span>
                            </label>
                            {item.help_url && (
                              <a href={item.help_url} target="_blank" rel="noopener noreferrer" className="text-xs text-[#1A73E8] hover:underline inline-flex items-center gap-1">
                                Guide <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                          {item.guidance && <p className="text-xs text-[#5F6368] mt-1 pl-4">{item.guidance}</p>}
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <div className="px-6 py-2.5 text-[11px] text-[#5F6368] border-t border-[#E8EAED]">
                  These items address areas which an automated testing tool cannot cover. Learn more in our guide on{' '}
                  <a
                    href="https://web.dev/articles/how-to-review"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#1A73E8] hover:underline"
                  >
                    conducting an accessibility review
                  </a>
                  .
                </div>
              </div>
            )}
          </div>

          <div className="border-b border-[#E8EAED]">
            <button
              type="button"
              onClick={() => setShowA11yPassed(!showA11yPassed)}
              aria-expanded={showA11yPassed}
              className="w-full px-6 py-3.5 flex items-center justify-between text-left hover:bg-[#F8F9FA] cursor-pointer"
            >
              <span className="text-xs font-semibold uppercase tracking-wider text-[#5F6368]">
                Passed audits (<span className="font-mono">{a11yPassed.length}</span>)
              </span>
              <span className="text-xs text-[#5F6368]">{showA11yPassed ? 'Hide' : 'Show'}</span>
            </button>
            {showA11yPassed && (
              <AuditItemList items={a11yPassed} emptyText="No passed accessibility rules recorded." />
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowA11yNA(!showA11yNA)}
            aria-expanded={showA11yNA}
            className="w-full px-6 py-3.5 flex items-center justify-between text-left hover:bg-[#F8F9FA] cursor-pointer"
          >
            <span className="text-xs font-semibold uppercase tracking-wider text-[#5F6368]">
              Not applicable (<span className="font-mono">{a11yNA.length}</span>)
            </span>
            <span className="text-xs text-[#5F6368]">{showA11yNA ? 'Hide' : 'Show'}</span>
          </button>
          {showA11yNA && (
            <AuditItemList items={a11yNA} emptyText="No inapplicable rules recorded." neutral />
          )}
        </section>
      )}

      {/* ==================== 3. BEST PRACTICES SECTION (Images 6 & 9) ==================== */}
      {showSection('best_practices') && (
        <section id="lh-section-best_practices" className="bg-[#FFFFFF] border border-[#DADCE0] rounded-[8px] overflow-hidden">
          <div className="p-6 border-b border-[#E8EAED] flex flex-col items-center text-center">
            <CenteredCategoryDial score={report.categories.best_practices?.score ?? 100} />
            <h2 className="text-lg font-medium text-[#202124] mt-3">Best Practices</h2>
          </div>

          {bpFailed.length > 0 && <AuditItemList items={bpFailed} emptyText="" isFail />}

          {governance?.best_practices_security && (
            <>
              <div className="px-6 py-2.5 bg-[#FFFFFF] border-b border-[#E8EAED] text-[11px] font-semibold uppercase tracking-wider text-[#5F6368]">
                Trust and Safety
              </div>
              <ul className="divide-y divide-[#E8EAED] border-b border-[#E8EAED]">
                {governance.best_practices_security
                  .filter((g) => g.category === 'Trust and Safety')
                  .map((item) => {
                    const isOpen = !!expandedGov[item.id];
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => toggleGov(item.id)}
                          aria-expanded={isOpen}
                          className="w-full px-6 py-3 text-left hover:bg-[#F8F9FA] flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <LHIndicator status={item.status} />
                            <span className="text-sm text-[#202124]">{item.title}</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className={`font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-[4px] border ${getGovernanceBadge(item.status)}`}>
                              {getGovernanceLabel(item.status)}
                            </span>
                            {isOpen ? <ChevronDown className="w-4 h-4 text-[#5F6368]" /> : <ChevronRight className="w-4 h-4 text-[#5F6368]" />}
                          </div>
                        </button>
                        {isOpen && (
                          <div className="px-6 pb-3 pt-1 pl-12 bg-[#F8F9FA] border-t border-[#E8EAED] text-xs text-[#5F6368]">
                            {item.detail}
                          </div>
                        )}
                      </li>
                    );
                  })}
              </ul>

              <div className="px-6 py-2.5 bg-[#FFFFFF] border-b border-[#E8EAED] text-[11px] font-semibold uppercase tracking-wider text-[#5F6368]">
                Browser Compatibility
              </div>
              <ul className="divide-y divide-[#E8EAED] border-b border-[#E8EAED]">
                {governance.best_practices_security
                  .filter((g) => g.category === 'Browser Compatibility')
                  .map((item) => {
                    const isOpen = !!expandedGov[item.id];
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => toggleGov(item.id)}
                          aria-expanded={isOpen}
                          className="w-full px-6 py-3 text-left hover:bg-[#F8F9FA] flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <LHIndicator status={item.status} />
                            <span className="text-sm text-[#202124]">{item.title}</span>
                          </div>
                          {isOpen ? <ChevronDown className="w-4 h-4 text-[#5F6368]" /> : <ChevronRight className="w-4 h-4 text-[#5F6368]" />}
                        </button>
                        {isOpen && (
                          <div className="px-6 pb-3 pt-1 pl-12 bg-[#F8F9FA] border-t border-[#E8EAED] text-xs text-[#5F6368]">
                            {item.detail}
                          </div>
                        )}
                      </li>
                    );
                  })}
              </ul>
            </>
          )}

          <button
            type="button"
            onClick={() => setShowBpPassed(!showBpPassed)}
            aria-expanded={showBpPassed}
            className="w-full px-6 py-3.5 flex items-center justify-between text-left hover:bg-[#F8F9FA] cursor-pointer"
          >
            <span className="text-xs font-semibold uppercase tracking-wider text-[#5F6368]">
              Passed audits (<span className="font-mono">{bpPassed.length}</span>)
            </span>
            <span className="text-xs text-[#5F6368]">{showBpPassed ? 'Hide' : 'Show'}</span>
          </button>
          {showBpPassed && <AuditItemList items={bpPassed} emptyText="No passed Best Practices checks." />}
        </section>
      )}

      {/* ==================== 4. SEO SECTION (Image 7) ==================== */}
      {showSection('seo') && (
        <section id="lh-section-seo" className="bg-[#FFFFFF] border border-[#DADCE0] rounded-[8px] overflow-hidden">
          <div className="p-6 border-b border-[#E8EAED] flex flex-col items-center text-center">
            <CenteredCategoryDial score={report.categories.seo?.score ?? 100} />
            <h2 className="text-lg font-medium text-[#202124] mt-3">SEO</h2>
            <p className="text-xs text-[#5F6368] max-w-lg mt-1 leading-relaxed">
              These checks ensure that your page is following basic search engine optimization advice.
            </p>
          </div>

          {seoFailed.length > 0 && <AuditItemList items={seoFailed} emptyText="" isFail />}

          {governance?.seo_structured_data && (
            <div className="border-b border-[#E8EAED]">
              <button
                type="button"
                onClick={() => setShowSeoManual(!showSeoManual)}
                aria-expanded={showSeoManual}
                className="w-full px-6 py-3.5 flex items-center justify-between text-left hover:bg-[#F8F9FA] cursor-pointer"
              >
                <span className="text-xs font-semibold uppercase tracking-wider text-[#5F6368]">
                  Additional items to manually check &amp; structured data (<span className="font-mono">{governance.seo_structured_data.length}</span>)
                </span>
                <span className="text-xs text-[#5F6368]">{showSeoManual ? 'Hide' : 'Show'}</span>
              </button>
              {showSeoManual && (
                <ul className="border-t border-[#E8EAED] divide-y divide-[#E8EAED]">
                  {governance.seo_structured_data.map((item) => {
                    const isOpen = !!expandedGov[item.id];
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => toggleGov(item.id)}
                          aria-expanded={isOpen}
                          className="w-full px-6 py-3 text-left hover:bg-[#F8F9FA] flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <LHIndicator status={item.status} />
                            <span className="text-sm text-[#202124]">{item.title}</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className={`font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-[4px] border ${getGovernanceBadge(item.status)}`}>
                              {getGovernanceLabel(item.status)}
                            </span>
                            {isOpen ? <ChevronDown className="w-4 h-4 text-[#5F6368]" /> : <ChevronRight className="w-4 h-4 text-[#5F6368]" />}
                          </div>
                        </button>
                        {isOpen && (
                          <div className="px-6 pb-3 pt-1 pl-12 bg-[#F8F9FA] border-t border-[#E8EAED] text-xs text-[#5F6368]">
                            {item.detail}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowSeoPassed(!showSeoPassed)}
            aria-expanded={showSeoPassed}
            className="w-full px-6 py-3.5 flex items-center justify-between text-left hover:bg-[#F8F9FA] cursor-pointer"
          >
            <span className="text-xs font-semibold uppercase tracking-wider text-[#5F6368]">
              Passed audits (<span className="font-mono">{seoPassed.length}</span>)
            </span>
            <span className="text-xs text-[#5F6368]">{showSeoPassed ? 'Hide' : 'Show'}</span>
          </button>
          {showSeoPassed && <AuditItemList items={seoPassed} emptyText="No passed SEO checks." />}
        </section>
      )}

      {/* ==================== 5. AGENTIC BROWSING SECTION (Image 8) ==================== */}
      {showSection('agentic_browsing') && governance?.agentic_discoverability && (
        <section id="lh-section-agentic_browsing" className="bg-[#FFFFFF] border border-[#DADCE0] rounded-[8px] overflow-hidden">
          <div className="p-6 border-b border-[#E8EAED] flex flex-col items-center text-center">
            {(() => {
              const cat = report.categories.agentic_browsing;
              const style = getScoreStyle(cat?.score ?? 50);
              return (
                <span className={`inline-flex items-center gap-2.5 px-6 py-2.5 rounded-full border font-mono text-2xl font-semibold ${style.pillBg}`}>
                  <span className={`w-3.5 h-3.5 rounded-[2px] ${style.dot}`} />
                  {cat?.score_display || `${agenticPassedList.length}/4`}
                </span>
              );
            })()}
            <h2 className="text-lg font-medium text-[#202124] mt-3">Agentic Browsing</h2>
            <p className="text-xs text-[#5F6368] max-w-lg mt-1 leading-relaxed">
              These checks evaluate machine-readable metadata and browsable structure for AI agents and web descriptors.
            </p>
          </div>

          <div className="px-6 py-2.5 bg-[#FFFFFF] border-b border-[#E8EAED] text-[11px] font-semibold uppercase tracking-wider text-[#5F6368]">
            Agent Discoverability
          </div>
          <ul className="divide-y divide-[#E8EAED] border-b border-[#E8EAED]">
            {agenticPendingList.map((item) => {
              const isOpen = !!expandedGov[item.id];
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => toggleGov(item.id)}
                    aria-expanded={isOpen}
                    className="w-full px-6 py-3 text-left hover:bg-[#F8F9FA] flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <LHIndicator status={item.status === 'fail' ? 'fail' : 'fail'} />
                      <span className="text-sm text-[#202124]">{item.title}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-[4px] border ${getGovernanceBadge(item.status)}`}>
                        {getGovernanceLabel(item.status)}
                      </span>
                      {isOpen ? <ChevronDown className="w-4 h-4 text-[#5F6368]" /> : <ChevronRight className="w-4 h-4 text-[#5F6368]" />}
                    </div>
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-3 pt-1 pl-12 bg-[#F8F9FA] border-t border-[#E8EAED] text-xs text-[#5F6368]">
                      {item.detail}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          <button
            type="button"
            onClick={() => setShowAgenticPassed(!showAgenticPassed)}
            aria-expanded={showAgenticPassed}
            className="w-full px-6 py-3.5 flex items-center justify-between text-left hover:bg-[#F8F9FA] cursor-pointer"
          >
            <span className="text-xs font-semibold uppercase tracking-wider text-[#5F6368]">
              Passed audits (<span className="font-mono">{agenticPassedList.length}</span>)
            </span>
            <span className="text-xs text-[#5F6368]">{showAgenticPassed ? 'Hide' : 'Show'}</span>
          </button>
          {showAgenticPassed && (
            <ul className="border-t border-[#E8EAED] divide-y divide-[#E8EAED]">
              {agenticPassedList.map((item) => (
                <li key={item.id} className="px-6 py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <LHIndicator status="pass" />
                    <span className="text-[#202124]">{item.title}</span>
                  </div>
                  <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-[4px] bg-[#E6F4EA] text-[#0D652D] border border-[#CEEAD6]">
                    PASS
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
};

const AuditItemList = ({
  items,
  emptyText,
  neutral = false,
  isFail = false
}: {
  items: LighthouseAuditItem[];
  emptyText: string;
  neutral?: boolean;
  isFail?: boolean;
}) => {
  if (items.length === 0) {
    return emptyText ? <div className="px-6 py-4 border-t border-[#E8EAED] text-xs text-[#5F6368]">{emptyText}</div> : null;
  }

  return (
    <ul className="border-t border-[#E8EAED] divide-y divide-[#E8EAED] max-h-[360px] overflow-y-auto">
      {items.map((audit) => (
        <li
          key={`${audit.status}-${audit.id}`}
          className="px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <LHIndicator status={isFail ? 'fail' : neutral ? 'manual' : 'pass'} />
            <span className="font-mono font-medium text-[#202124] bg-[#F1F3F4] px-1.5 py-0.5 rounded-[4px] border border-[#DADCE0]">
              {audit.id}
            </span>
            <span className="text-[#202124] truncate">{audit.title}</span>
          </div>
          <span
            className={`font-mono text-[11px] px-2 py-0.5 rounded-[4px] border ${
              isFail
                ? 'text-[#A50E0E] bg-[#FCE8E6] border-[#FAD2CF]'
                : neutral
                ? 'text-[#5F6368] bg-[#F1F3F4] border-[#DADCE0]'
                : 'text-[#0D652D] bg-[#E6F4EA] border-[#CEEAD6]'
            }`}
          >
            {audit.display_value || (isFail ? 'Failed' : neutral ? 'N/A' : 'Passed')}
          </span>
        </li>
      ))}
    </ul>
  );
};

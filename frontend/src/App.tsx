import { useState, useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { MetricsOverview } from './components/MetricsOverview';
import { IssueList } from './components/IssueList';
import { RemediationPanel } from './components/RemediationPanel';
import { ComparisonModal } from './components/ComparisonModal';
import { HistoryDrawer } from './components/HistoryDrawer';
import { AskAccessLens } from './components/AskAccessLens';
import { LighthouseReportView } from './components/LighthouseReportView';
import { VisualLabView } from './components/VisualLabView';
import { CodeAuditModal } from './components/CodeAuditModal';
import type {
  ScanDetail,
  AccessibilityIssue,
  RemediationSuggestion,
  RescanComparison,
  ScanHistoryItem
} from './types';
import { Loader2, ShieldCheck, AlertCircle, ListChecks, Gauge, Eye } from 'lucide-react';

export function App() {
  const [currentScanId, setCurrentScanId] = useState<string | null>(null);
  const [scanDetail, setScanDetail] = useState<ScanDetail | null>(null);
  const [issues, setIssues] = useState<AccessibilityIssue[]>([]);
  const [selectedIssue, setSelectedIssue] = useState<AccessibilityIssue | null>(null);
  const [remediationSuggestion, setRemediationSuggestion] = useState<RemediationSuggestion | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isLoadingRemediation, setIsLoadingRemediation] = useState(false);
  const [remediationError, setRemediationError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState('all');

  const [historyItems, setHistoryItems] = useState<ScanHistoryItem[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const [comparison, setComparison] = useState<RescanComparison | null>(null);
  const [isComparisonOpen, setIsComparisonOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isCodeLabOpen, setIsCodeLabOpen] = useState(false);
  const [activeView, setActiveView] = useState<'findings' | 'visual' | 'lighthouse'>('findings');
  const [focusedLhCategory, setFocusedLhCategory] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const remediationRef = useRef<HTMLDivElement | null>(null);

  // Load audit history and auto-load shared ?scan=<id> link if present
  const loadHistory = async () => {
    try {
      const resp = await fetch('/api/v1/scans?limit=30');
      if (resp.ok) {
        const data = await resp.json();
        setHistoryItems(data.items || []);
      }
    } catch (e) {
      console.error('Failed to load scan history:', e);
    }
  };

  useEffect(() => {
    loadHistory();
    const params = new URLSearchParams(window.location.search);
    const sharedScanId = params.get('scan');
    if (sharedScanId) {
      setCurrentScanId(sharedScanId);
    }
  }, []);

  // Poll scan status while running
  useEffect(() => {
    if (!currentScanId) return;

    let intervalId: ReturnType<typeof setInterval>;

    const pollStatus = async () => {
      try {
        const resp = await fetch(`/api/v1/scans/${currentScanId}`);
        if (!resp.ok) return;
        const data: ScanDetail = await resp.json();
        setScanDetail(data);

        if (data.status === 'completed') {
          setIsScanning(false);
          clearInterval(intervalId);
          loadIssues(currentScanId);
          loadHistory();

          // If this was a rescan, automatically fetch comparison
          if (data.baseline_scan_id) {
            fetchComparison(currentScanId, data.baseline_scan_id);
          }
        } else if (data.status === 'failed') {
          setIsScanning(false);
          clearInterval(intervalId);
          setErrorBanner(`Scan failed: ${data.error_message || data.error_code || 'Unknown error'}`);
          loadHistory();
        }
      } catch (err) {
        console.error('Polling error:', err);
      }
    };

    pollStatus();
    intervalId = setInterval(pollStatus, 1500);

    return () => clearInterval(intervalId);
  }, [currentScanId]);

  const loadIssues = async (scanId: string) => {
    try {
      const resp = await fetch(`/api/v1/scans/${scanId}/issues?limit=200`);
      if (resp.ok) {
        const data = await resp.json();
        setIssues(data.items || []);
        if (data.items && data.items.length > 0) {
          handleSelectIssue(data.items[0]);
        } else {
          setSelectedIssue(null);
          setRemediationSuggestion(null);
        }
      }
    } catch (e) {
      console.error('Failed to load issues:', e);
    }
  };

  const fetchComparison = async (currentId: string, baselineId: string) => {
    try {
      const resp = await fetch(`/api/v1/scans/${currentId}/compare/${baselineId}`);
      if (resp.ok) {
        const data: RescanComparison = await resp.json();
        setComparison(data);
      }
    } catch (e) {
      console.error('Failed to fetch rescan comparison:', e);
    }
  };

  const handleStartScan = async (url: string, width: number, height: number) => {
    setErrorBanner(null);
    setIsScanning(true);
    setScanDetail(null);
    setIssues([]);
    setSelectedIssue(null);
    setRemediationSuggestion(null);
    setComparison(null);

    try {
      const resp = await fetch('/api/v1/scans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url,
          viewport: { width, height }
        })
      });

      if (!resp.ok) {
        let errMessage = 'Failed to submit URL for audit';
        try {
          const err = await resp.json();
          errMessage = err.error?.message || errMessage;
        } catch {
          if (resp.status === 502 || resp.status === 504) {
            errMessage = 'Backend server is not running on http://127.0.0.1:8000. Please start the backend.';
          } else {
            errMessage = `Server returned error (${resp.status} ${resp.statusText})`;
          }
        }
        setIsScanning(false);
        setErrorBanner(errMessage);
        return;
      }

      const data = await resp.json();
      setCurrentScanId(data.id);
    } catch (err: unknown) {
      setIsScanning(false);
      const message = err instanceof Error ? err.message : String(err);
      setErrorBanner(`Network error: ${message}`);
    }
  };

  const handleRescan = async () => {
    if (!currentScanId) return;
    setIsScanning(true);
    setErrorBanner(null);

    try {
      const resp = await fetch(`/api/v1/scans/${currentScanId}/rescan`, {
        method: 'POST'
      });

      if (!resp.ok) {
        const err = await resp.json();
        setIsScanning(false);
        setErrorBanner(err.error?.message || 'Failed to trigger rescan');
        return;
      }

      const data = await resp.json();
      setCurrentScanId(data.id);
    } catch (err: unknown) {
      setIsScanning(false);
      const message = err instanceof Error ? err.message : String(err);
      setErrorBanner(`Rescan failed: ${message}`);
    }
  };

  const handleSelectIssue = (issue: AccessibilityIssue) => {
    setSelectedIssue(issue);
    setRemediationSuggestion(null);
    setRemediationError(null);
  };

  const handleRequestRemediation = async (issueId: string) => {
    setIsLoadingRemediation(true);
    setRemediationError(null);

    try {
      const resp = await fetch(`/api/v1/issues/${issueId}/remediation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ detail_level: 'concise' })
      });

      if (!resp.ok) {
        const err = await resp.json();
        setRemediationError(err.error?.message || 'Failed to generate AI remediation');
        setIsLoadingRemediation(false);
        return;
      }

      const data: RemediationSuggestion = await resp.json();
      setRemediationSuggestion(data);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      setRemediationError(`AI request error: ${message}`);
    } finally {
      setIsLoadingRemediation(false);
    }
  };

  const handleExport = (format: 'json' | 'pdf') => {
    if (!currentScanId) return;
    const exportUrl = `/api/v1/scans/${currentScanId}/reports`;

    fetch(exportUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ format })
    })
      .then((res) => {
        if (!res.ok) throw new Error('Report export failed');
        return res.blob();
      })
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `accesslens_audit_${currentScanId}.${format}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      })
      .catch((err) => {
        setErrorBanner(`Failed to export ${format.toUpperCase()} report: ${err.message}`);
      });
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#202124] flex flex-col font-sans overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-1.5 focus:bg-[#FFFFFF] focus:text-[#1A73E8] focus:border focus:border-[#1A73E8] focus:rounded-[6px] focus:text-xs focus:font-medium"
      >
        Skip to main content
      </a>

      <Header
        onStartScan={handleStartScan}
        isScanning={isScanning}
        scanDetail={scanDetail}
        onRescan={handleRescan}
        onExport={handleExport}
        onToggleHistory={() => setIsHistoryOpen(true)}
        comparison={comparison}
        onShowComparison={() => setIsComparisonOpen(true)}
        onOpenChat={() => setIsChatOpen(true)}
        onOpenCodeLab={() => setIsCodeLabOpen(true)}
      />

      <main id="main-content" className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-5">
        {/* Error notification banner */}
        {errorBanner && (
          <div className="p-4 bg-[#FCE8E6] border border-[#FAD2CF] rounded-[8px] flex items-center justify-between gap-3 text-sm text-[#A50E0E]">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="text-xs font-medium bg-[#FFFFFF] hover:bg-[#F8F9FA] text-[#A50E0E] border border-[#FAD2CF] px-3 py-1 rounded-full cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Scan Status / Loading screen */}
        {isScanning && (
          <div className="bg-[#FFFFFF] border border-[#DADCE0] rounded-[8px] p-12 text-center">
            <Loader2 className="w-8 h-8 text-[#1A73E8] animate-spin mx-auto mb-3" />
            <h2 className="text-lg font-semibold text-[#202124]">
              Auditing Page Performance &amp; Accessibility
            </h2>
            <p className="text-sm text-[#5F6368] max-w-md mx-auto mt-1.5 leading-relaxed">
              AccessLens is rendering the DOM with Playwright and evaluating WCAG 2.1/2.2 AA rules, semantic checks, and Lighthouse telemetry.
            </p>
          </div>
        )}

        {/* Scan Details & Dashboard */}
        {!isScanning && scanDetail && (
          <div className="space-y-5">
            <MetricsOverview
              scan={scanDetail}
              onSelectCategory={(catKey) => {
                setFocusedLhCategory(catKey);
                setActiveView('lighthouse');
                setTimeout(() => {
                  const el = document.getElementById(`lh-section-${catKey}`);
                  el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 60);
              }}
            />

            {/* PageSpeed-Style Underline Tab Switcher: Findings & AI Remediation vs Lighthouse Report */}
            {scanDetail.lighthouse && (
              <div className="border-b border-[#DADCE0] bg-[#FFFFFF] rounded-t-[8px] px-4">
                <div
                  className="flex items-center justify-center gap-6"
                  role="tablist"
                  aria-label="Audit report view mode"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeView === 'findings'}
                    onClick={() => setActiveView('findings')}
                    className={`inline-flex items-center gap-2 py-3 text-xs border-b-2 transition-colors cursor-pointer ${
                      activeView === 'findings'
                        ? 'border-[#1A73E8] text-[#1A73E8] font-semibold'
                        : 'border-transparent text-[#5F6368] hover:text-[#202124] font-medium'
                    }`}
                  >
                    <ListChecks className="w-4 h-4" />
                    Findings &amp; AI Remediation
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeView === 'visual'}
                    onClick={() => setActiveView('visual')}
                    className={`inline-flex items-center gap-2 py-3 text-xs border-b-2 transition-colors cursor-pointer ${
                      activeView === 'visual'
                        ? 'border-[#1A73E8] text-[#1A73E8] font-semibold'
                        : 'border-transparent text-[#5F6368] hover:text-[#202124] font-medium'
                    }`}
                  >
                    <Eye className="w-4 h-4" />
                    Visual Lab &amp; Simulator
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeView === 'lighthouse'}
                    onClick={() => {
                      setFocusedLhCategory('all');
                      setActiveView('lighthouse');
                    }}
                    className={`inline-flex items-center gap-2 py-3 text-xs border-b-2 transition-colors cursor-pointer ${
                      activeView === 'lighthouse'
                        ? 'border-[#1A73E8] text-[#1A73E8] font-semibold'
                        : 'border-transparent text-[#5F6368] hover:text-[#202124] font-medium'
                    }`}
                  >
                    <Gauge className="w-4 h-4" />
                    Lighthouse Report
                    <span className="font-mono text-[11px] bg-[#E8F0FE] text-[#1967D2] border border-[#D2E3FC] px-1.5 py-0.2 rounded-full">
                      {scanDetail.lighthouse.weighted_accessibility_score}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {activeView === 'visual' && scanDetail.lighthouse ? (
              <VisualLabView
                screenshots={scanDetail.lighthouse.screenshots || []}
                visualInspection={scanDetail.lighthouse.visual_inspection}
                onInspectPin={(ruleId, selector) => {
                  const match = issues.find((i) => i.rule_id === ruleId && i.selector === selector) || issues.find((i) => i.rule_id === ruleId);
                  if (match) {
                    handleSelectIssue(match);
                  }
                  setActiveView('findings');
                }}
              />
            ) : activeView === 'lighthouse' && scanDetail.lighthouse ? (
              <LighthouseReportView
                key={focusedLhCategory || 'all'}
                report={scanDetail.lighthouse}
                focusedCategory={focusedLhCategory}
                onInspectRule={(ruleId) => {
                  const match = issues.find((i) => i.rule_id === ruleId);
                  if (match) {
                    handleSelectIssue(match);
                  }
                  setActiveView('findings');
                }}
              />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div className="lg:col-span-7 min-w-0">
                  <IssueList
                    issues={issues}
                    selectedIssueId={selectedIssue?.id || null}
                    onSelectIssue={handleSelectIssue}
                    activeFilter={activeFilter}
                    onFilterChange={setActiveFilter}
                    onRequestRemediation={handleRequestRemediation}
                    onJumpToRemediation={() =>
                      remediationRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                    }
                  />
                </div>

                <div ref={remediationRef} className="lg:col-span-5 lg:sticky lg:top-28 min-w-0">
                  <RemediationPanel
                    issue={selectedIssue}
                    suggestion={remediationSuggestion}
                    isLoading={isLoadingRemediation}
                    onRequestRemediation={handleRequestRemediation}
                    error={remediationError}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Empty State / Welcome Screen */}
        {!isScanning && !scanDetail && (
          <div className="bg-[#FFFFFF] border border-[#DADCE0] rounded-[8px] p-10 text-center max-w-2xl mx-auto my-8">
            <div className="w-12 h-12 rounded-full bg-[#E8F0FE] border border-[#D2E3FC] flex items-center justify-center mx-auto mb-4">
              <ShieldCheck className="w-6 h-6 text-[#1A73E8]" />
            </div>
            <h2 className="text-xl font-semibold text-[#202124]">
              Diagnose Web Accessibility &amp; Lighthouse Quality
            </h2>
            <p className="text-sm text-[#5F6368] mt-2 leading-relaxed">
              Enter any public HTTP or HTTPS web address above to run an automated accessibility and Lighthouse audit.
              AccessLens renders the DOM in an isolated browser, scores POUR conformance, and prepares advisory AI fixes.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2 text-xs font-medium text-[#3C4043]">
              <span className="bg-[#F1F3F4] px-3 py-1.5 rounded-full border border-[#DADCE0]">
                SSRF-Protected
              </span>
              <span className="bg-[#F1F3F4] px-3 py-1.5 rounded-full border border-[#DADCE0]">
                WCAG 2.1 / 2.2 AA
              </span>
              <span className="bg-[#F1F3F4] px-3 py-1.5 rounded-full border border-[#DADCE0]">
                Lighthouse Telemetry
              </span>
              <span className="bg-[#F1F3F4] px-3 py-1.5 rounded-full border border-[#DADCE0]">
                Advisory AI Fixes
              </span>
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-[#DADCE0] bg-[#FFFFFF] py-5 px-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#5F6368]">
          <span>
            AccessLens is an AI-assisted first-level accessibility auditor and does not replace manual assistive technology testing.
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-semibold text-[#3C4043]">More on PageSpeed Insights:</span>
            <a
              href="https://developer.chrome.com/docs/lighthouse"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#1A73E8] hover:underline"
            >
              Lighthouse Docs
            </a>
            <a
              href="https://developer.chrome.com/docs/lighthouse/accessibility/scoring"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#1A73E8] hover:underline"
            >
              Accessibility Scoring
            </a>
            <a
              href="https://www.w3.org/WAI/WCAG22/quickref/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#1A73E8] hover:underline"
            >
              WCAG 2.2 Quickref
            </a>
          </div>
        </div>
      </footer>

      {/* History Drawer */}
      <HistoryDrawer
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        items={historyItems}
        onSelectScan={(id) => setCurrentScanId(id)}
        currentScanId={currentScanId}
      />

      {/* Comparison Modal */}
      {isComparisonOpen && comparison && (
        <ComparisonModal
          comparison={comparison}
          onClose={() => setIsComparisonOpen(false)}
        />
      )}

      {/* Ask AccessLens RAG Modal */}
      <AskAccessLens
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
      />

      {/* Shift-Left Code & Prompt Accessibility Lab Modal */}
      <CodeAuditModal
        isOpen={isCodeLabOpen}
        onClose={() => setIsCodeLabOpen(false)}
      />
    </div>
  );
}

export default App;

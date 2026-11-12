import { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { MetricsOverview } from './components/MetricsOverview';
import { IssueList } from './components/IssueList';
import { RemediationPanel } from './components/RemediationPanel';
import { ComparisonModal } from './components/ComparisonModal';
import { HistoryDrawer } from './components/HistoryDrawer';
import type {
  ScanDetail,
  AccessibilityIssue,
  RemediationSuggestion,
  RescanComparison,
  ScanHistoryItem
} from './types';
import { Loader2, ShieldCheck, AlertCircle } from 'lucide-react';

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
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Load audit history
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
  }, []);

  // Poll scan status while running
  useEffect(() => {
    if (!currentScanId) return;

    let intervalId: any;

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
    } catch (err: any) {
      setIsScanning(false);
      setErrorBanner(`Network error: ${err.message}`);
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
    } catch (err: any) {
      setIsScanning(false);
      setErrorBanner(`Rescan failed: ${err.message}`);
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
    } catch (err: any) {
      setRemediationError(`AI request error: ${err.message}`);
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
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <Header
        onStartScan={handleStartScan}
        isScanning={isScanning}
        scanDetail={scanDetail}
        onRescan={handleRescan}
        onExport={handleExport}
        onToggleHistory={() => setIsHistoryOpen(true)}
        comparison={comparison}
        onShowComparison={() => setIsComparisonOpen(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Error notification banner */}
        {errorBanner && (
          <div className="p-4 bg-red-950/60 border border-red-800 rounded-xl flex items-center justify-between text-sm text-red-200">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
              <span>{errorBanner}</span>
            </div>
            <button
              onClick={() => setErrorBanner(null)}
              className="text-xs bg-red-900/60 hover:bg-red-800 px-2 py-1 rounded"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Scan Status / Loading screen */}
        {isScanning && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center shadow-xl">
            <Loader2 className="w-12 h-12 text-sky-400 animate-spin mx-auto mb-4" />
            <h2 className="text-xl font-bold text-white">Auditing Website in Isolated Browser</h2>
            <p className="text-sm text-slate-400 max-w-md mx-auto mt-2">
              AccessLens is launching Chromium with Playwright, rendering the full DOM, and executing axe-core rules across WCAG 2.1/2.2 AA standards...
            </p>
          </div>
        )}

        {/* Scan Details & Dashboard */}
        {!isScanning && scanDetail && (
          <div className="space-y-6">
            <MetricsOverview scan={scanDetail} />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7">
                <IssueList
                  issues={issues}
                  selectedIssueId={selectedIssue?.id || null}
                  onSelectIssue={handleSelectIssue}
                  activeFilter={activeFilter}
                  onFilterChange={setActiveFilter}
                />
              </div>

              <div className="lg:col-span-5 sticky top-24">
                <RemediationPanel
                  issue={selectedIssue}
                  suggestion={remediationSuggestion}
                  isLoading={isLoadingRemediation}
                  onRequestRemediation={handleRequestRemediation}
                  error={remediationError}
                />
              </div>
            </div>
          </div>
        )}

        {/* Empty State / Welcome Screen */}
        {!isScanning && !scanDetail && (
          <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-12 text-center max-w-2xl mx-auto my-8">
            <ShieldCheck className="w-16 h-16 text-sky-400 mx-auto mb-4 opacity-80" />
            <h2 className="text-2xl font-bold text-white">Welcome to AccessLens</h2>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              Enter any public HTTP or HTTPS web address above to initiate an automated accessibility audit. 
              AccessLens renders the DOM via an isolated browser, applies standard axe-core rules, categorizes 
              impact, links relevant WCAG criteria, and generates reviewable AI remediation suggestions.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3 text-xs text-slate-400">
              <span className="bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">✓ SSRF-Protected</span>
              <span className="bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">✓ WCAG 2.1 / 2.2 AA Rules</span>
              <span className="bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">✓ Advisory AI Explanations</span>
              <span className="bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">✓ Rescan Diff Analysis</span>
            </div>
          </div>
        )}
      </main>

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
    </div>
  );
}

export default App;

import { History, X, Clock, ChevronRight, CheckCircle2, AlertCircle } from 'lucide-react';
import type { ScanHistoryItem } from '../types';

interface HistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: ScanHistoryItem[];
  onSelectScan: (scanId: string) => void;
  currentScanId: string | null;
}

export const HistoryDrawer = ({
  isOpen,
  onClose,
  items,
  onSelectScan,
  currentScanId
}: HistoryDrawerProps) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="history-title">
      <div className="w-full max-w-md bg-slate-900 border-l border-slate-800 h-full flex flex-col shadow-2xl">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-sky-400" />
            <h2 id="history-title" className="text-base font-semibold text-white">Audit History</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close history drawer"
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto flex-1 divide-y divide-slate-800">
          {items.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>No prior audit scans found.</p>
            </div>
          ) : (
            items.map((item) => {
              const isSelected = item.id === currentScanId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectScan(item.id);
                    onClose();
                  }}
                  className={`w-full text-left p-3.5 transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                    isSelected ? 'bg-sky-950/40 border-l-2 border-sky-400' : 'hover:bg-slate-800/40'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      {item.status === 'completed' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
                      )}
                      <span className="text-xs font-semibold text-white truncate max-w-[220px]">
                        {item.submitted_url}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      {new Date(item.created_at).toLocaleString()}
                    </div>
                    {item.baseline_scan_id && (
                      <span className="text-[10px] text-indigo-400 font-medium mt-1 inline-block">
                        Rescan from prior audit
                      </span>
                    )}
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-500" />
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

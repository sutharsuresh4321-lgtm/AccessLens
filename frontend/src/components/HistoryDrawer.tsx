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
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#202124]/40"
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-title"
    >
      <div className="w-full max-w-md bg-[#FFFFFF] border-l border-[#DADCE0] h-full flex flex-col">
        <div className="p-4 border-b border-[#DADCE0] flex items-center justify-between bg-[#FFFFFF]">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#1A73E8]" />
            <h2 id="history-title" className="text-base font-semibold text-[#202124]">
              Audit History
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close history drawer"
            className="p-1.5 rounded-full bg-[#FFFFFF] border border-[#DADCE0] text-[#5F6368] hover:bg-[#F8F9FA] hover:text-[#202124] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 divide-y divide-[#E8EAED]">
          {items.length === 0 ? (
            <div className="p-8 text-center text-[#5F6368]">
              <Clock className="w-8 h-8 mx-auto mb-2 text-[#5F6368]" />
              <p className="text-sm font-medium text-[#202124]">No prior audit scans found.</p>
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
                  className={`w-full text-left p-4 transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                    isSelected
                      ? 'bg-[#E8F0FE]/50 border-l-[3px] border-l-[#1A73E8]'
                      : 'bg-[#FFFFFF] hover:bg-[#F8F9FA] border-l-[3px] border-l-transparent'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      {item.status === 'completed' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#018642] shrink-0" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5 text-[#C5221F] shrink-0" />
                      )}
                      <span className="text-xs font-mono font-medium text-[#202124] truncate max-w-[260px]">
                        {item.submitted_url}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#5F6368] font-mono">
                      {new Date(item.created_at).toLocaleString()}
                    </div>
                    {item.baseline_scan_id && (
                      <span className="text-[11px] text-[#1967D2] bg-[#E8F0FE] border border-[#D2E3FC] px-1.5 py-0.5 rounded-[4px] font-medium mt-1.5 inline-block">
                        Rescan from prior audit
                      </span>
                    )}
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#5F6368] shrink-0" />
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

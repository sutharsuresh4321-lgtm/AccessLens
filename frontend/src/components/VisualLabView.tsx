import { useState } from 'react';
import {
  Eye,
  MapPin,
  Keyboard,
  ListTree,
  AlertTriangle,
  CheckCircle2,
  ArrowRight
} from 'lucide-react';
import type {
  LighthouseScreenshot,
  VisualInspection,
  VisualIssueOverlay
} from '../types';

interface VisualLabViewProps {
  screenshots: LighthouseScreenshot[];
  visualInspection?: VisualInspection;
  onInspectPin?: (ruleId: string, selector: string) => void;
}

type VisionMode = 'normal' | 'protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia' | 'low-vision';

const VISION_MODES: Array<{ id: VisionMode; label: string; desc: string }> = [
  { id: 'normal', label: 'Normal Vision', desc: 'Original captured viewport rendering' },
  { id: 'protanopia', label: 'Protanopia', desc: 'Red-blind simulation (L-cone deficiency)' },
  { id: 'deuteranopia', label: 'Deuteranopia', desc: 'Green-blind simulation (M-cone deficiency)' },
  { id: 'tritanopia', label: 'Tritanopia', desc: 'Blue-yellow deficiency (S-cone)' },
  { id: 'achromatopsia', label: 'Grayscale', desc: 'Luminance-only contrast check' },
  { id: 'low-vision', label: 'Low Vision Blur', desc: 'Simulates 20/100 visual acuity blur' }
];

function getPinColors(impact: string) {
  switch (impact.toLowerCase()) {
    case 'critical':
      return 'bg-[#C5221F] border-[#FFFFFF] text-[#FFFFFF]';
    case 'serious':
      return 'bg-[#E37400] border-[#FFFFFF] text-[#FFFFFF]';
    case 'moderate':
      return 'bg-[#1A73E8] border-[#FFFFFF] text-[#FFFFFF]';
    default:
      return 'bg-[#5F6368] border-[#FFFFFF] text-[#FFFFFF]';
  }
}

export const VisualLabView = ({
  screenshots,
  visualInspection,
  onInspectPin
}: VisualLabViewProps) => {
  const [visionMode, setVisionMode] = useState<VisionMode>('normal');
  const [showPins, setShowPins] = useState(true);
  const [showTabOrder, setShowTabOrder] = useState(false);
  const [activePin, setActivePin] = useState<VisualIssueOverlay | null>(null);

  const previewShot = screenshots.length > 0 ? screenshots[screenshots.length - 1] : null;
  const pins = visualInspection?.issue_overlays || [];
  const tabStops = visualInspection?.tab_order || [];
  const srOutline = visualInspection?.sr_outline || { headings: [], landmarks: [] };

  const getCssFilter = (mode: VisionMode): string => {
    switch (mode) {
      case 'protanopia':
        return 'url(#accesslens-protanopia)';
      case 'deuteranopia':
        return 'url(#accesslens-deuteranopia)';
      case 'tritanopia':
        return 'url(#accesslens-tritanopia)';
      case 'achromatopsia':
        return 'grayscale(100%)';
      case 'low-vision':
        return 'blur(2.5px) contrast(0.9)';
      default:
        return 'none';
    }
  };

  // Detect skipped heading levels (e.g. H1 -> H3 without H2)
  const headingItems = srOutline.headings.map((h, idx) => {
    const prevLevel = idx > 0 ? srOutline.headings[idx - 1].level : 0;
    const isSkipped = prevLevel > 0 && h.level - prevLevel > 1;
    return { ...h, isSkipped };
  });

  const missingFocusCount = tabStops.filter((t) => !t.hasVisibleFocus).length;

  return (
    <div className="space-y-5">
      {/* Hidden SVG Color-Blindness Matrices */}
      <svg className="sr-only" aria-hidden="true">
        <defs>
          <filter id="accesslens-protanopia">
            <feColorMatrix
              type="matrix"
              values="0.567 0.433 0 0 0  0.558 0.442 0 0 0  0 0.242 0.758 0 0  0 0 0 1 0"
            />
          </filter>
          <filter id="accesslens-deuteranopia">
            <feColorMatrix
              type="matrix"
              values="0.625 0.375 0 0 0  0.7 0.3 0 0 0  0 0.3 0.7 0 0  0 0 0 1 0"
            />
          </filter>
          <filter id="accesslens-tritanopia">
            <feColorMatrix
              type="matrix"
              values="0.95 0.05 0 0 0  0 0.433 0.567 0 0  0 0.475 0.525 0 0  0 0 0 1 0"
            />
          </filter>
        </defs>
      </svg>

      {/* Controls Bar */}
      <section className="bg-[#FFFFFF] border border-[#DADCE0] rounded-[8px] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[6px] bg-[#E8F0FE] border border-[#D2E3FC] flex items-center justify-center">
              <Eye className="w-4 h-4 text-[#1A73E8]" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#202124]">
                Visual Accessibility Lab &amp; Simulators
              </h2>
              <p className="text-xs text-[#5F6368]">
                Inspect failing DOM pins, simulate color-blindness &amp; low vision, and trace keyboard Tab order.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPins(!showPins)}
              aria-pressed={showPins}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                showPins
                  ? 'bg-[#FCE8E6] border-[#FAD2CF] text-[#A50E0E]'
                  : 'bg-[#FFFFFF] border-[#DADCE0] text-[#5F6368] hover:bg-[#F8F9FA]'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              Issue Pins (<span className="font-mono">{pins.length}</span>)
            </button>

            <button
              type="button"
              onClick={() => setShowTabOrder(!showTabOrder)}
              aria-pressed={showTabOrder}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                showTabOrder
                  ? 'bg-[#E8F0FE] border-[#D2E3FC] text-[#1967D2]'
                  : 'bg-[#FFFFFF] border-[#DADCE0] text-[#5F6368] hover:bg-[#F8F9FA]'
              }`}
            >
              <Keyboard className="w-3.5 h-3.5" />
              Tab Order (<span className="font-mono">{tabStops.length}</span>)
            </button>
          </div>
        </div>

        {/* Vision Simulator Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#E8EAED]">
          <span className="text-xs text-[#5F6368] font-medium mr-1">Vision Filter:</span>
          {VISION_MODES.map((m) => {
            const active = visionMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setVisionMode(m.id)}
                title={m.desc}
                aria-pressed={active}
                className={`px-3 py-1 rounded-full text-xs border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1A73E8] border-[#1A73E8] text-[#FFFFFF] font-semibold'
                    : 'bg-[#FFFFFF] border-[#DADCE0] text-[#5F6368] hover:bg-[#F8F9FA] hover:text-[#202124]'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Annotated Screenshot Canvas */}
      <section className="bg-[#FFFFFF] border border-[#DADCE0] rounded-[8px] overflow-hidden">
        {!previewShot ? (
          <div className="p-10 text-center text-xs text-[#5F6368]">
            No viewport screenshot recorded for this scan (run a new scan to capture interactive visual overlays and Tab order).
          </div>
        ) : (
          <div className="p-4 bg-[#F8F9FA]">
            <div className="relative mx-auto max-w-4xl border border-[#DADCE0] rounded-[6px] overflow-hidden bg-[#FFFFFF]">
              <img
                src={previewShot.data_url}
                alt="Audited viewport with accessibility overlays"
                className="w-full h-auto block select-none transition-[filter] duration-200"
                style={{ filter: getCssFilter(visionMode) }}
              />

              {/* Tab Order SVG Path Lines */}
              {showTabOrder && tabStops.length > 1 && (
                <svg
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  {tabStops.map((stop, idx) => {
                    if (idx === 0) return null;
                    const prev = tabStops[idx - 1];
                    return (
                      <line
                        key={`line-${stop.step}`}
                        x1={prev.x_pct}
                        y1={prev.y_pct}
                        x2={stop.x_pct}
                        y2={stop.y_pct}
                        stroke="#1A73E8"
                        strokeWidth="0.35"
                        strokeDasharray="1 0.6"
                      />
                    );
                  })}
                </svg>
              )}

              {/* Tab Order Step Badges */}
              {showTabOrder &&
                tabStops.map((stop) => (
                  <div
                    key={`tab-${stop.step}`}
                    title={`Tab #${stop.step}: <${stop.tag}> "${stop.label}" (${stop.hasVisibleFocus ? 'Visible focus' : 'No visible focus ring'})`}
                    style={{ left: `${stop.x_pct}%`, top: `${stop.y_pct}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full border text-[10px] font-mono font-bold flex items-center justify-center pointer-events-none ${
                      stop.hasVisibleFocus
                        ? 'bg-[#1A73E8] border-[#FFFFFF] text-[#FFFFFF]'
                        : 'bg-[#FFA400] border-[#FFFFFF] text-[#FFFFFF]'
                    }`}
                  >
                    {stop.step}
                  </div>
                ))}

              {/* Annotated Issue Bounding Boxes & Numbered Pins */}
              {showPins &&
                pins.map((pin, idx) => (
                  <div key={`pin-${idx}`}>
                    <div
                      style={{
                        left: `${pin.x_pct}%`,
                        top: `${pin.y_pct}%`,
                        width: `${pin.w_pct}%`,
                        height: `${pin.h_pct}%`
                      }}
                      className="absolute border-2 border-[#FF4E42]/80 bg-[#FF4E42]/10 pointer-events-none rounded-[2px]"
                    />
                    <button
                      type="button"
                      onClick={() => setActivePin(pin)}
                      aria-label={`Issue pin ${idx + 1}: ${pin.rule_id}`}
                      style={{ left: `${pin.x_pct}%`, top: `${pin.y_pct}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full border-2 text-[10px] font-mono font-bold flex items-center justify-center cursor-pointer transition-transform hover:scale-110 ${getPinColors(
                        pin.impact
                      )}`}
                    >
                      {idx + 1}
                    </button>
                  </div>
                ))}
            </div>

            {/* Selected Pin Details Callout */}
            {activePin && (
              <div className="mt-3 max-w-4xl mx-auto p-3.5 bg-[#FFFFFF] border border-[#DADCE0] rounded-[6px] flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-[#A50E0E] bg-[#FCE8E6] px-2 py-0.5 rounded-[4px] border border-[#FAD2CF]">
                      {activePin.rule_id}
                    </span>
                    <span className="uppercase font-mono text-[11px] text-[#5F6368]">
                      {activePin.impact}
                    </span>
                  </div>
                  <div className="font-mono text-[#202124] mt-1 truncate max-w-xl">
                    {activePin.selector}
                  </div>
                </div>
                {onInspectPin && (
                  <button
                    type="button"
                    onClick={() => onInspectPin(activePin.rule_id, activePin.selector)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1A73E8] hover:bg-[#1557B0] text-[#FFFFFF] rounded-[6px] font-medium cursor-pointer"
                  >
                    Open AI Remediation <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Keyboard Tab-Order Audit + Screen-Reader Outline Tree */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Keyboard Tab Sequence Table */}
        <section className="bg-[#FFFFFF] border border-[#DADCE0] rounded-[8px] overflow-hidden">
          <div className="p-4 border-b border-[#DADCE0] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Keyboard className="w-4 h-4 text-[#1A73E8]" />
              <h3 className="text-sm font-semibold text-[#202124]">
                Keyboard Tab Sequence (<span className="font-mono">{tabStops.length}</span>)
              </h3>
            </div>
            {missingFocusCount > 0 ? (
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[#FEF7E0] text-[#B06000] border border-[#FEEFC3]">
                {missingFocusCount} missing focus ring
              </span>
            ) : (
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[#E6F4EA] text-[#0D652D] border border-[#CEEAD6]">
                Focus rings verified
              </span>
            )}
          </div>

          {tabStops.length === 0 ? (
            <div className="p-6 text-xs text-[#5F6368]">
              No keyboard Tab stops recorded for this scan.
            </div>
          ) : (
            <ul className="divide-y divide-[#E8EAED] max-h-[340px] overflow-y-auto">
              {tabStops.map((stop) => (
                <li key={stop.step} className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-5 h-5 rounded-full bg-[#E8F0FE] text-[#1967D2] font-mono font-semibold text-[11px] flex items-center justify-center shrink-0">
                      {stop.step}
                    </span>
                    <span className="font-mono text-[11px] bg-[#F1F3F4] px-1.5 py-0.5 rounded-[4px] border border-[#DADCE0] text-[#202124]">
                      &lt;{stop.tag}&gt;
                    </span>
                    <span className="text-[#202124] truncate">{stop.label}</span>
                  </div>
                  {stop.hasVisibleFocus ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#0D652D] shrink-0">
                      <CheckCircle2 className="w-3 h-3" /> Focus OK
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#B06000] shrink-0">
                      <AlertTriangle className="w-3 h-3" /> Weak/No ring
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Screen-Reader Landmark & Heading Outline */}
        <section className="bg-[#FFFFFF] border border-[#DADCE0] rounded-[8px] overflow-hidden">
          <div className="p-4 border-b border-[#DADCE0] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ListTree className="w-4 h-4 text-[#1A73E8]" />
              <h3 className="text-sm font-semibold text-[#202124]">
                Screen-Reader Landmarks &amp; Heading Tree
              </h3>
            </div>
            <span className="text-[11px] font-mono text-[#5F6368]">
              {srOutline.landmarks.length} landmarks &middot; {headingItems.length} headings
            </span>
          </div>

          <div className="p-4 space-y-4 max-h-[340px] overflow-y-auto">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#5F6368] mb-2">
                HTML5 Landmarks
              </div>
              {srOutline.landmarks.length === 0 ? (
                <p className="text-xs text-[#A50E0E]">No semantic landmarks detected.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {srOutline.landmarks.map((lm, i) => (
                    <span
                      key={i}
                      className="text-[11px] font-mono bg-[#E6F4EA] text-[#0D652D] border border-[#CEEAD6] px-2 py-0.5 rounded-[4px]"
                    >
                      {lm.role}
                      {lm.label ? ` ("${lm.label}")` : ''}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#5F6368] mb-2">
                Heading Hierarchy (H1–H6)
              </div>
              {headingItems.length === 0 ? (
                <p className="text-xs text-[#5F6368]">No headings found on page.</p>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {headingItems.map((h, i) => (
                    <li
                      key={i}
                      style={{ paddingLeft: `${(h.level - 1) * 14}px` }}
                      className="flex items-center gap-2"
                    >
                      <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-[4px] bg-[#F1F3F4] text-[#202124] border border-[#DADCE0] shrink-0">
                        H{h.level}
                      </span>
                      <span className="text-[#202124] truncate">{h.text}</span>
                      {h.isSkipped && (
                        <span className="text-[10px] font-mono text-[#B06000] bg-[#FEF7E0] border border-[#FEEFC3] px-1.5 py-0.5 rounded-[4px] shrink-0">
                          Skipped level
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

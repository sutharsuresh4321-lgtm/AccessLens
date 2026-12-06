import { useState } from 'react';
import { Code2, Sparkles, X, CheckCircle2, AlertCircle, Copy, Check } from 'lucide-react';
import type { SnippetAuditResult, PromptEnhanceResult } from '../types';

interface CodeAuditModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SAMPLE_SNIPPET = `<div class="card" onclick="openDetails()">
  <img src="/hero.jpg">
  <button><svg viewBox="0 0 24 24"></svg></button>
  <input type="email" placeholder="Email address">
  <a href="/docs">click here</a>
</div>`;

export const CodeAuditModal = ({ isOpen, onClose }: CodeAuditModalProps) => {
  const [tab, setTab] = useState<'snippet' | 'prompt'>('snippet');
  const [code, setCode] = useState(SAMPLE_SNIPPET);
  const [framework, setFramework] = useState('html');
  const [auditResult, setAuditResult] = useState<SnippetAuditResult | null>(null);
  const [isAuditing, setIsAuditing] = useState(false);

  const [rawPrompt, setRawPrompt] = useState('Build a responsive pricing comparison modal with toggle tabs');
  const [targetStack, setTargetStack] = useState('React + Tailwind');
  const [promptResult, setPromptResult] = useState<PromptEnhanceResult | null>(null);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  if (!isOpen) return null;

  const handleAuditSnippet = async () => {
    if (!code.trim()) return;
    setIsAuditing(true);
    try {
      const resp = await fetch('/api/v1/audit/snippet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, framework })
      });
      if (resp.ok) {
        setAuditResult(await resp.json());
      }
    } finally {
      setIsAuditing(false);
    }
  };

  const handleEnhancePrompt = async () => {
    if (!rawPrompt.trim()) return;
    setIsEnhancing(true);
    try {
      const resp = await fetch('/api/v1/prompt/enhance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: rawPrompt, target_stack: targetStack })
      });
      if (resp.ok) {
        setPromptResult(await resp.json());
      }
    } finally {
      setIsEnhancing(false);
    }
  };

  const handleCopyEnhanced = () => {
    if (!promptResult) return;
    navigator.clipboard.writeText(promptResult.enhanced_prompt);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#202124]/40"
      role="dialog"
      aria-modal="true"
      aria-labelledby="code-lab-title"
    >
      <div className="bg-[#FFFFFF] border border-[#DADCE0] rounded-[8px] w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-[#DADCE0] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[6px] bg-[#E8F0FE] border border-[#D2E3FC] flex items-center justify-center">
              <Code2 className="w-4 h-4 text-[#1A73E8]" />
            </div>
            <div>
              <h2 id="code-lab-title" className="text-base font-semibold text-[#202124]">
                Shift-Left Code &amp; Prompt Accessibility Lab
              </h2>
              <p className="text-xs text-[#5F6368]">
                Catch barriers in HTML/JSX before deployment or harden AI UI prompts with WCAG 2.2 AA rules.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close code audit lab"
            className="p-1.5 rounded-full bg-[#FFFFFF] border border-[#DADCE0] text-[#5F6368] hover:bg-[#F8F9FA] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-4 border-b border-[#DADCE0] flex gap-6 bg-[#F8F9FA]">
          <button
            type="button"
            onClick={() => setTab('snippet')}
            className={`py-2.5 text-xs border-b-2 cursor-pointer ${
              tab === 'snippet'
                ? 'border-[#1A73E8] text-[#1A73E8] font-semibold'
                : 'border-transparent text-[#5F6368] hover:text-[#202124]'
            }`}
          >
            Pre-Deploy Code Snippet Auditor
          </button>
          <button
            type="button"
            onClick={() => setTab('prompt')}
            className={`py-2.5 text-xs border-b-2 cursor-pointer ${
              tab === 'prompt'
                ? 'border-[#1A73E8] text-[#1A73E8] font-semibold'
                : 'border-transparent text-[#5F6368] hover:text-[#202124]'
            }`}
          >
            WCAG 2.2 Prompt Enhancer
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {tab === 'snippet' ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-medium text-[#5F6368]">Format:</span>
                  {['html', 'jsx', 'vue'].map((fw) => (
                    <button
                      key={fw}
                      type="button"
                      onClick={() => setFramework(fw)}
                      className={`px-2.5 py-1 rounded-full border font-mono uppercase text-[11px] cursor-pointer ${
                        framework === fw
                          ? 'bg-[#E8F0FE] border-[#D2E3FC] text-[#1967D2] font-semibold'
                          : 'bg-[#FFFFFF] border-[#DADCE0] text-[#5F6368]'
                      }`}
                    >
                      {fw}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleAuditSnippet}
                  disabled={isAuditing || !code.trim()}
                  className="px-4 py-1.5 bg-[#1A73E8] hover:bg-[#1557B0] text-[#FFFFFF] text-xs font-medium rounded-[6px] cursor-pointer"
                >
                  {isAuditing ? 'Auditing...' : 'Audit Code Snippet'}
                </button>
              </div>

              <textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                rows={7}
                aria-label="Paste HTML or JSX snippet to audit"
                className="w-full p-3 bg-[#F8F9FA] border border-[#DADCE0] rounded-[6px] font-mono text-xs text-[#202124] focus:outline-none focus:border-[#1A73E8]"
              />

              {auditResult && (
                <div className="space-y-3">
                  <div className="p-3 bg-[#F8F9FA] border border-[#DADCE0] rounded-[6px] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#202124]">{auditResult.summary}</span>
                    <span className="font-mono font-semibold px-2.5 py-0.5 rounded-full bg-[#E8F0FE] text-[#1967D2] border border-[#D2E3FC]">
                      Snippet Score: {auditResult.snippet_score}/100
                    </span>
                  </div>

                  {auditResult.findings.length === 0 ? (
                    <div className="p-4 bg-[#E6F4EA] border border-[#CEEAD6] rounded-[6px] text-xs text-[#0D652D] flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      No static anti-patterns detected.
                    </div>
                  ) : (
                    <ul className="space-y-2">
                      {auditResult.findings.map((f, idx) => (
                        <li key={idx} className="p-3 bg-[#FFFFFF] border border-[#DADCE0] rounded-[6px] text-xs space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <AlertCircle className="w-3.5 h-3.5 text-[#C5221F] shrink-0" />
                            <span className="font-mono font-semibold text-[#A50E0E] bg-[#FCE8E6] px-1.5 py-0.5 rounded-[4px] border border-[#FAD2CF]">
                              {f.rule_id}
                            </span>
                            <span className="font-mono text-[#5F6368]">WCAG {f.wcag_sc}</span>
                          </div>
                          <p className="font-medium text-[#202124]">{f.message}</p>
                          <p className="text-[#0D652D]">Fix: {f.fix_hint}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-medium text-[#5F6368]">Target Stack:</span>
                  {['React + Tailwind', 'HTML + CSS', 'Vue 3'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setTargetStack(st)}
                      className={`px-2.5 py-1 rounded-full border text-[11px] cursor-pointer ${
                        targetStack === st
                          ? 'bg-[#E8F0FE] border-[#D2E3FC] text-[#1967D2] font-semibold'
                          : 'bg-[#FFFFFF] border-[#DADCE0] text-[#5F6368]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleEnhancePrompt}
                  disabled={isEnhancing || !rawPrompt.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#1A73E8] hover:bg-[#1557B0] text-[#FFFFFF] text-xs font-medium rounded-[6px] cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {isEnhancing ? 'Enhancing...' : 'Generate WCAG 2.2 Prompt'}
                </button>
              </div>

              <textarea
                value={rawPrompt}
                onChange={(e) => setRawPrompt(e.target.value)}
                rows={3}
                aria-label="Enter your UI prompt"
                className="w-full p-3 bg-[#F8F9FA] border border-[#DADCE0] rounded-[6px] text-xs text-[#202124] focus:outline-none focus:border-[#1A73E8]"
              />

              {promptResult && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#202124]">
                      WCAG 2.2 Hardened Prompt
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyEnhanced}
                      className="inline-flex items-center gap-1 text-xs bg-[#FFFFFF] hover:bg-[#F8F9FA] border border-[#DADCE0] px-2.5 py-1 rounded-[4px] cursor-pointer"
                    >
                      {copiedPrompt ? <Check className="w-3.5 h-3.5 text-[#0D652D]" /> : <Copy className="w-3.5 h-3.5 text-[#5F6368]" />}
                      {copiedPrompt ? 'Copied' : 'Copy Prompt'}
                    </button>
                  </div>
                  <pre className="p-3.5 bg-[#F8F9FA] border border-[#DADCE0] rounded-[6px] text-xs font-mono text-[#202124] whitespace-pre-wrap">
                    {promptResult.enhanced_prompt}
                  </pre>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

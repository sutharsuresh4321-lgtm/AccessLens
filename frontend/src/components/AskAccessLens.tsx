import React, { useState } from 'react';
import { Send, Sparkles, X, BookOpen } from 'lucide-react';
import type { ChatMessage } from '../types';

interface AskAccessLensProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AskAccessLens = ({ isOpen, onClose }: AskAccessLensProps) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      sender: 'assistant',
      text: 'Hello! I am your WCAG 2.2 Accessibility Assistant. Ask me anything about success criteria, ARIA patterns, contrast requirements, or how to fix accessibility barriers.',
      timestamp: new Date().toLocaleTimeString()
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userText = input.trim();
    setInput('');
    const newMsg: ChatMessage = {
      sender: 'user',
      text: userText,
      timestamp: new Date().toLocaleTimeString()
    };
    setMessages((prev) => [...prev, newMsg]);
    setIsLoading(true);

    try {
      const resp = await fetch('/api/v1/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: userText })
      });

      if (resp.ok) {
        const data = await resp.json();
        setMessages((prev) => [
          ...prev,
          {
            sender: 'assistant',
            text: data.answer,
            citations: data.citations,
            timestamp: new Date().toLocaleTimeString()
          }
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            sender: 'assistant',
            text: 'Sorry, I could not query the knowledge base at this time.',
            timestamp: new Date().toLocaleTimeString()
          }
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'assistant',
          text: 'Network error communicating with AccessLens RAG service.',
          timestamp: new Date().toLocaleTimeString()
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#202124]/40"
      role="dialog"
      aria-modal="true"
      aria-labelledby="chat-title"
    >
      <div className="bg-[#FFFFFF] border border-[#DADCE0] rounded-[8px] w-full max-w-2xl h-[560px] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-[#DADCE0] flex items-center justify-between bg-[#FFFFFF]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[6px] bg-[#E8F0FE] text-[#1A73E8] flex items-center justify-center border border-[#D2E3FC]">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 id="chat-title" className="text-base font-semibold text-[#202124]">
                Ask AccessLens
              </h2>
              <p className="text-xs text-[#5F6368]">
                Grounded in WCAG 2.2 Guidelines, APG Patterns &amp; Techniques
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat modal"
            className="p-1.5 rounded-full bg-[#FFFFFF] border border-[#DADCE0] text-[#5F6368] hover:bg-[#F8F9FA] hover:text-[#202124] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Message Stream */}
        <div className="p-4 overflow-y-auto flex-1 space-y-3.5 bg-[#F8F9FA]">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] p-3.5 rounded-[8px] text-xs leading-relaxed ${
                  m.sender === 'user'
                    ? 'bg-[#1A73E8] text-[#FFFFFF]'
                    : 'bg-[#FFFFFF] border border-[#DADCE0] text-[#202124] whitespace-pre-wrap'
                }`}
              >
                {m.text}
                {m.citations && m.citations.length > 0 && (
                  <div className="mt-2.5 pt-2 border-t border-[#E8EAED] text-[11px] text-[#1967D2] space-y-1">
                    <span className="font-semibold block text-[#5F6368]">
                      Retrieved Citations:
                    </span>
                    {m.citations.map((c, i) => (
                      <div key={i} className="flex items-center gap-1.5 font-mono">
                        <BookOpen className="w-3 h-3 text-[#1A73E8] shrink-0" />
                        <span>{c}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <span className="text-[10px] font-mono text-[#5F6368] mt-1 px-1">
                {m.timestamp}
              </span>
            </div>
          ))}
          {isLoading && (
            <div className="flex items-center gap-2 text-xs text-[#5F6368] p-2">
              <Sparkles className="w-4 h-4 text-[#1A73E8] animate-spin" />
              <span>Retrieving guideline references...</span>
            </div>
          )}
        </div>

        {/* Input Footer */}
        <form onSubmit={handleSend} className="p-3 border-t border-[#DADCE0] bg-[#FFFFFF] flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask e.g. What is target size 2.5.8? or How to fix contrast ratio?"
            aria-label="Ask an accessibility question"
            className="flex-1 px-3 py-2 bg-[#F8F9FA] focus:bg-[#FFFFFF] border border-[#DADCE0] focus:border-[#1A73E8] rounded-[6px] text-xs text-[#202124] placeholder:text-[#5F6368] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="px-4 py-2 bg-[#1A73E8] hover:bg-[#1557B0] disabled:bg-[#DADCE0] disabled:text-[#5F6368] text-[#FFFFFF] font-medium text-xs rounded-[6px] flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Send className="w-3.5 h-3.5" /> Send
          </button>
        </form>
      </div>
    </div>
  );
};

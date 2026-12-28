import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Cpu,
  Send,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  AiProviderStatus,
  chatWithPrismSensei,
  fetchAiProviderStatus,
  PrismChatMessage,
} from '../lib/api';
import { neuralVoice } from '../lib/voicePlayer';
import { CareerModule } from '../types/studio';

interface PrismSenseiDrawerProps {
  open: boolean;
  onClose: () => void;
  activeModule: CareerModule;
  activeView: string;
  activeLessonTitle?: string;
  activeLessonSummary?: string;
  hasAfterEffects?: boolean;
  prefillPrompt?: string | null;
  onConsumePrefill?: () => void;
}

const PROVIDER_LABELS: Record<string, string> = {
  lmstudio: 'LM Studio',
  gemini: 'Gemini',
  groq: 'Groq',
  openrouter: 'OpenRouter',
  cloudflare: 'Cloudflare',
  cohere: 'Cohere',
  zai: 'Z.AI',
};

export const PrismSenseiDrawer: React.FC<PrismSenseiDrawerProps> = ({
  open,
  onClose,
  activeModule,
  activeView,
  activeLessonTitle,
  activeLessonSummary,
  hasAfterEffects = false,
  prefillPrompt,
  onConsumePrefill,
}) => {
  const handleClose = () => {
    const activeEl = neuralVoice.getState().activeElement;
    if (activeEl?.closest('[data-autoread-scope="sensei"]')) {
      neuralVoice.stop();
    }
    onClose();
  };
  const [providerStatus, setProviderStatus] = useState<AiProviderStatus | null>(null);
  const [messages, setMessages] = useState<PrismChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    void fetchAiProviderStatus().then((st) => {
      if (st) setProviderStatus(st);
    });
  }, [open]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, busy]);

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || busy) return;
    setInput('');
    const nextHistory = [...messages, { role: 'user' as const, content: text }];
    setMessages(nextHistory);
    setBusy(true);
    try {
      const res = await chatWithPrismSensei({
        module: activeModule,
        active_view: activeView,
        lesson_title: activeLessonTitle,
        has_after_effects: hasAfterEffects,
        message: text,
        history: nextHistory.slice(-8).map((m) => ({ role: m.role, content: m.content })),
        context_summary: activeLessonSummary || '',
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.answer,
          provider: res.provider_label || res.engine_mode,
          nextStep: res.actionable_next_step,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            'Could not reach the local Prism Sensei engine. Make sure GMNI PRSM is running normally, then try again.',
          provider: 'Local Fallback',
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (open && prefillPrompt) {
      const q = prefillPrompt;
      onConsumePrefill?.();
      void sendMessage(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, prefillPrompt]);

  if (!open) return null;

  const quickPrompts = activeLessonTitle
    ? [
        `Explain "${activeLessonTitle}" from zero like I am brand new`,
        `Walk me click-by-click through the hardest part of "${activeLessonTitle}"`,
        `Which exact app do I open for "${activeLessonTitle}" and what do I do first?`,
        `Quiz me like a hiring manager on "${activeLessonTitle}"`,
      ]
    : [
        'What should I work on right now to get hired fastest?',
        'Explain the difference between DaVinci Resolve, Cavalry, and Rive',
        'How do I hit 100/100 on my first portfolio deliverable?',
        'Break down easing curves and anticipation from scratch',
      ];

  const configuredList = providerStatus?.configured_providers ?? [];
  const providerOrder = (providerStatus?.provider_order ?? []).filter(
    (p) => p !== 'hard_fallback'
  );
  const configuredCount = configuredList.length;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#140B24]/70 backdrop-blur-sm">
      <div
        data-autoread-scope="sensei"
        className="w-full max-w-[490px] h-full bg-[#2E2247] border-l-[3px] border-[#E8C87E]/90 shadow-[-18px_0_36px_-12px_rgba(232,200,126,0.35)] shadow-float flex flex-col spring-enter"
        role="dialog"
        aria-label="Prism Sensei AI Assistant"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E8C87E]/46 flex items-center justify-between gap-3 bg-[#42315E]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#6D28D9] flex items-center justify-center shadow-champagne shrink-0">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-[0.96875rem] font-bold text-ink tracking-tight truncate">
                  Prism Sensei
                </h2>
                <span className="font-mono text-[0.625rem] uppercase tracking-wider px-2 py-0.5 rounded-full champagne-pill font-semibold">
                  AI Mentor
                </span>
              </div>
              <div className="text-[0.71875rem] text-ink-muted truncate">
                {activeLessonTitle
                  ? `Focused on: ${activeLessonTitle}`
                  : activeModule === 'motion'
                  ? 'Motion & Paid-Ad Track'
                  : 'Creative Developer Track'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => setMessages([])}
                title="Clear chat"
                className="p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-[#F0D49A]/[0.06] transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={handleClose}
              title="Close Prism Sensei"
              className="p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-[#F0D49A]/[0.06] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* LocalGuide Failover Chain Status Strip */}
        <div className="px-5 py-2.5 border-b border-[#E8C87E]/38 bg-[#42315E]/60 flex items-center justify-between gap-2 text-[0.6875rem]">
          <div className="flex items-center gap-1.5 text-ink-secondary min-w-0">
            <Cpu className="w-3.5 h-3.5 text-[#C4B5FD] shrink-0" />
            <span className="truncate">
              Auto-Failover Chain:{' '}
              <strong className="text-ink">
                {providerOrder.length > configuredCount
                  ? `${configuredCount} of ${providerOrder.length} AI engines`
                  : `${configuredCount} AI engines`}
              </strong>{' '}
              armed
            </span>
          </div>
          <span className="font-mono text-[0.625rem] text-emerald-300 shrink-0 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
            Ready
          </span>
        </div>

        {/* Messages Area */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.length === 0 ? (
            <div className="space-y-4">
              <div className="p-4 lux-card rounded-2xl bg-[#4A3866] border-2 border-[#E8C87E]/85 space-y-2">
                <div className="flex items-center gap-2 text-[0.75rem] font-mono uppercase tracking-wider text-[#C4B5FD] font-semibold">
                  <Bot className="w-4 h-4" />
                  <span>Always-On Ground-Up Coach</span>
                </div>
                <p className="text-[0.84375rem] text-ink-secondary leading-relaxed">
                  Stuck on a concept, button, error, or portfolio step? Ask anything in plain English.
                  Prism Sensei runs through your full multi-provider LLM chain automatically so you
                  never hit a dead end.
                </p>
              </div>

              <div className="space-y-2">
                <div className="text-[0.6875rem] font-mono uppercase tracking-wider text-ink-muted font-semibold px-1">
                  Quick Prompts
                </div>
                <div className="space-y-2">
                  {quickPrompts.map((q, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => void sendMessage(q)}
                      className="tactile-spring w-full text-left px-3.5 py-2.5 rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/85 hover:border-[#8B5CF6]/55 text-[0.8125rem] text-ink-secondary hover:text-ink transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              {providerOrder.length > 0 && (
                <div className="p-3.5 rounded-xl bg-[#42315E] border-2 border-[#E8C87E]/85 space-y-2">
                  <div className="text-[0.65625rem] font-mono uppercase tracking-wider text-ink-muted">
                    Failover Priority Order
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {providerOrder.map((id, idx) => {
                      const active = configuredList.includes(id);
                      return (
                        <span
                          key={id}
                          className={`font-mono text-[0.65625rem] px-2 py-0.5 rounded-md border-2 ${
                            active
                              ? 'bg-[#8B5CF6]/12 border-[#8B5CF6]/55 text-[#C4B5FD]'
                              : 'bg-[#F0D49A]/[0.03] border-[#E8C87E]/85 text-ink-muted'
                          }`}
                        >
                          {idx + 1}. {PROVIDER_LABELS[id] || id}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            messages.map((m, idx) => (
              <div
                key={idx}
                className={`space-y-2 ${m.role === 'user' ? 'pl-8' : 'pr-4'}`}
              >
                <div
                  className={`p-3.5 lux-card rounded-2xl text-[0.84375rem] leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-[#8B5CF6]/18 border-2 border-[#8B5CF6]/55 text-ink'
                      : 'bg-[#4A3866] border-2 border-[#E8C87E]/85 text-ink'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5 font-mono text-[0.625rem] uppercase tracking-wider text-ink-muted">
                    <span>{m.role === 'user' ? 'Alex' : 'Prism Sensei'}</span>
                    {m.provider && (
                      <span className="text-[#C4B5FD]">{m.provider}</span>
                    )}
                  </div>
                  <div>{m.content}</div>
                  {m.nextStep && (
                    <div className="mt-3 p-2.5 rounded-xl bg-[#2E2247] border-2 border-[#8B5CF6]/55 text-[0.78125rem] text-ink flex items-start gap-2">
                      <Zap className="w-3.5 h-3.5 text-[#C4B5FD] shrink-0 mt-0.5" />
                      <div>
                        <span className="font-mono text-[0.65625rem] uppercase tracking-wider text-[#C4B5FD] block mb-0.5">
                          Next 5-Minute Action
                        </span>
                        <span>{m.nextStep}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {busy && (
            <div className="ai-shimmer p-3.5 lux-card rounded-2xl border-2 border-[#E8C87E]/85 text-[0.8125rem] text-ink-secondary flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#C4B5FD] animate-pulse" />
              <span>Prism Sensei is thinking through your question...</span>
            </div>
          )}
        </div>

        {/* Input Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage();
          }}
          className="p-4 border-t border-[#E8C87E]/46 bg-[#42315E] flex items-center gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Sensei anything..."
            className="studio-well composer-pill flex-1 px-4 py-2.5 text-[0.84375rem] text-ink placeholder:text-ink-muted"
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="champagne-btn px-4 py-2.5 rounded-full text-[0.8125rem] font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
};

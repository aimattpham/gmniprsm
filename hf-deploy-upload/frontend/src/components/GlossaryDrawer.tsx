import React, { useEffect, useMemo, useState } from 'react';
import { BookOpenCheck, ExternalLink, Search, Wrench, X } from 'lucide-react';
import { GLOSSARY_ENTRIES, SOFTWARE_RESOURCES } from '../data/glossaryAndTools';
import { neuralVoice } from '../lib/voicePlayer';
import { CareerModule } from '../types/studio';

interface GlossaryDrawerProps {
  open: boolean;
  onClose: () => void;
  activeModule: CareerModule;
  initialTab?: 'glossary' | 'tools';
  initialQuery?: string;
}

export const GlossaryDrawer: React.FC<GlossaryDrawerProps> = ({
  open,
  onClose,
  activeModule,
  initialTab = 'glossary',
  initialQuery = '',
}) => {
  const [tab, setTab] = useState<'glossary' | 'tools'>(initialTab);
  const [query, setQuery] = useState(initialQuery);
  const [showAllTracks, setShowAllTracks] = useState(false);

  const handleClose = () => {
    const activeEl = neuralVoice.getState().activeElement;
    if (activeEl?.closest('[data-autoread-scope="glossary"]')) {
      neuralVoice.stop();
    }
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, onClose]);

  const filteredGlossary = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY_ENTRIES.filter((entry) => {
      if (!showAllTracks && entry.module !== 'both' && entry.module !== activeModule) {
        return false;
      }
      if (!q) return true;
      return `${entry.term} ${(entry.aliases || []).join(' ')} ${entry.plainEnglish} ${entry.exampleOrAnalogy}`
        .toLowerCase()
        .includes(q);
    });
  }, [query, showAllTracks, activeModule]);

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SOFTWARE_RESOURCES.filter((tool) => {
      if (!showAllTracks && tool.module !== 'both' && tool.module !== activeModule) {
        return false;
      }
      if (!q) return true;
      return `${tool.name} ${tool.category} ${tool.whatItDoes} ${tool.whereToGet} ${tool.beginnerTip}`
        .toLowerCase()
        .includes(q);
    });
  }, [query, showAllTracks, activeModule]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/25 backdrop-blur-sm flex justify-end"
      onClick={handleClose}
    >
      <div
        data-autoread-scope="glossary"
        className="spring-enter w-full max-w-[580px] h-full bg-[#4A3866] border-l-[3px] border-[#E8C87E]/90 shadow-[-18px_0_36px_-12px_rgba(232,200,126,0.35)] shadow-float flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-[#E8C87E]/46 space-y-3.5 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-champagne font-semibold">
                Zero-Jargon Companion
              </div>
              <h2 className="text-[1.25rem] font-bold text-ink mt-0.5">
                Plain-English Glossary &amp; Software Setup
              </h2>
              <p className="text-[0.78125rem] text-ink-secondary mt-0.5">
                Every industry word explained from scratch plus exactly where to get each app or site.
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-alabaster-well"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex p-1 rounded-xl bg-alabaster-well border-2 border-[#E8C87E]/85">
              <button
                type="button"
                onClick={() => setTab('glossary')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[0.78125rem] font-semibold transition-all ${
                  tab === 'glossary'
                    ? 'bg-[#4A3866] text-ink shadow-sm border-2 border-[#E8C87E]/90'
                    : 'text-ink-secondary hover:text-ink border-2 border-transparent'
                }`}
              >
                <BookOpenCheck className="w-3.5 h-3.5 text-champagne" />
                <span>Plain-English Glossary</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('tools')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[0.78125rem] font-semibold transition-all ${
                  tab === 'tools'
                    ? 'bg-[#4A3866] text-ink shadow-sm border-2 border-[#E8C87E]/90'
                    : 'text-ink-secondary hover:text-ink border-2 border-transparent'
                }`}
              >
                <Wrench className="w-3.5 h-3.5 text-champagne" />
                <span>Where to Get Software</span>
              </button>
            </div>

            <label className="inline-flex items-center gap-1.5 text-[0.75rem] text-ink-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={showAllTracks}
                onChange={(e) => setShowAllTracks(e.target.checked)}
                className="accent-[#8B5CF6]"
              />
              <span>Show both tracks</span>
            </label>
          </div>

          <div className="studio-well flex items-center gap-2 px-3 py-2 rounded-xl">
            <Search className="w-4 h-4 text-ink-muted shrink-0" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                tab === 'glossary'
                  ? 'Search any confusing word (e.g. Precomp, LUFS, GSAP, clamp, Rive)...'
                  : 'Search software or site (e.g. Figma, After Effects, VS Code, Vercel)...'
              }
              className="w-full bg-transparent text-[0.84375rem] text-ink placeholder:text-ink-muted focus:outline-none"
            />
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {tab === 'glossary' && (
            <>
              {filteredGlossary.map((item) => (
                <div
                  key={item.term}
                  className="p-4 lux-card rounded-2xl bg-alabaster-canvas border-2 border-[#E8C87E]/85 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[0.9375rem] font-bold text-ink">{item.term}</span>
                    <span className="font-mono text-[0.65625rem] uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#4A3866] border-2 border-[#E8C87E]/85 text-champagne font-semibold">
                      {item.module === 'both'
                        ? 'Both Tracks'
                        : item.module === 'motion'
                        ? 'Motion'
                        : 'Creative Dev'}
                    </span>
                  </div>
                  <p className="text-[0.84375rem] text-ink leading-relaxed">{item.plainEnglish}</p>
                  <p className="text-[0.78125rem] text-ink-secondary leading-relaxed pt-1 border-t border-[#E8C87E]/28">
                    <span className="font-semibold text-ink">In real life:</span>{' '}
                    {item.exampleOrAnalogy}
                  </p>
                  {item.whereToGet && (
                    <div className="text-[0.75rem] font-mono text-[#C4B5FD] pt-0.5">
                      Where to get it: {item.whereToGet}
                    </div>
                  )}
                </div>
              ))}
              {filteredGlossary.length === 0 && (
                <div className="py-12 text-center text-[0.84375rem] text-ink-muted">
                  No glossary terms matched your search.
                </div>
              )}
            </>
          )}

          {tab === 'tools' && (
            <>
              {filteredTools.map((tool) => (
                <div
                  key={tool.id}
                  className="p-4 lux-card rounded-2xl bg-alabaster-canvas border-2 border-[#E8C87E]/85 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[0.9375rem] font-bold text-ink">{tool.name}</div>
                      <div className="text-[0.75rem] text-ink-muted">{tool.category}</div>
                    </div>
                    <span
                      className={`font-mono text-[0.6875rem] font-semibold px-2.5 py-0.5 rounded-full shrink-0 ${
                        tool.pricing === 'Free' || tool.pricing === 'Freemium'
                          ? 'champagne-pill'
                          : 'bg-[#4A3866] border-2 border-[#E8C87E]/85 text-ink-secondary'
                      }`}
                    >
                      {tool.pricing}
                    </span>
                  </div>
                  <p className="text-[0.84375rem] text-ink leading-relaxed">{tool.whatItDoes}</p>
                  <p className="text-[0.78125rem] text-ink-secondary leading-relaxed">
                    <span className="font-semibold text-ink">Beginner tip:</span>{' '}
                    {tool.beginnerTip}
                  </p>
                  <div className="pt-1 flex items-center justify-between gap-2">
                    <span className="font-mono text-[0.71875rem] text-ink-muted truncate">
                      {tool.whereToGet}
                    </span>
                    <a
                      href={tool.url}
                      target="_blank"
                      rel="noreferrer"
                      className="tactile-spring inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#4A3866] border-2 border-[#E8C87E]/90 text-[0.75rem] font-semibold text-[#C4B5FD] hover:bg-champagne-soft shrink-0"
                    >
                      <span>Open Site</span>
                      <ExternalLink className="w-3.5 h-3.5 text-champagne" />
                    </a>
                  </div>
                </div>
              ))}
              {filteredTools.length === 0 && (
                <div className="py-12 text-center text-[0.84375rem] text-ink-muted">
                  No software tools matched your search.
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

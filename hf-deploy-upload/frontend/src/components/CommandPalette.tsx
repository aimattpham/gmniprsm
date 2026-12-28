import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  BookOpenCheck,
  Briefcase,
  FolderKanban,
  Lock,
  Search,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { GLOSSARY_ENTRIES } from '../data/glossaryAndTools';
import {
  CareerModule,
  CurriculumPhase,
  PortfolioDeliverableBrief,
  StudioView,
} from '../types/studio';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  activeModule: CareerModule;
  phases: CurriculumPhase[];
  deliverables: PortfolioDeliverableBrief[];
  strictProgression: boolean;
  lockedViews: StudioView[];
  unlockedLessonIds: string[];
  unlockedDeliverableIds: string[];
  onJumpToLesson: (lessonId: string) => void;
  onJumpToDeliverable: (deliverableId: string) => void;
  onNavigateView: (view: StudioView) => void;
  onSwitchModule: (mod: CareerModule) => void;
  onOpenGlossary: (tab?: 'glossary' | 'tools', query?: string) => void;
}

interface CommandItem {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  locked?: boolean;
  action: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  activeModule,
  phases,
  deliverables,
  strictProgression,
  lockedViews,
  unlockedLessonIds,
  unlockedDeliverableIds,
  onJumpToLesson,
  onJumpToDeliverable,
  onNavigateView,
  onSwitchModule,
  onOpenGlossary,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const items = useMemo<CommandItem[]>(() => {
    const graderLocked = lockedViews.includes('grader');
    const jobsLocked = lockedViews.includes('jobs');
    const portfolioLocked = lockedViews.includes('portfolio');

    const list: CommandItem[] = [
      {
        id: 'open-glossary',
        group: 'Beginner Help',
        title: 'Open Plain-English Glossary (Decode Any Term)',
        subtitle: 'Simple explanations of every industry word for complete beginners',
        icon: <BookOpenCheck className="w-4 h-4 text-champagne" />,
        action: () => {
          onOpenGlossary('glossary');
          onClose();
        },
      },
      {
        id: 'open-tools',
        group: 'Beginner Help',
        title: 'Where to Get Software & Sites (Free + Paid Guide)',
        subtitle: 'After Effects, Figma, Rive, VS Code, Node.js, GitHub, Vercel & more',
        icon: <Wrench className="w-4 h-4 text-champagne" />,
        action: () => {
          onOpenGlossary('tools');
          onClose();
        },
      },
      {
        id: 'nav-grader',
        group: 'Quick Actions',
        title: 'Open AI Portfolio Grader (0-100 Rubric)',
        subtitle: graderLocked
          ? 'Locked until all 6 curriculum phases are complete'
          : 'Submit video, live URL, or GitHub repo for 100/100 scoring',
        icon: graderLocked ? (
          <Lock className="w-4 h-4 text-ink-muted" />
        ) : (
          <Award className="w-4 h-4 text-champagne" />
        ),
        locked: graderLocked,
        action: () => {
          if (graderLocked) return;
          onNavigateView('grader');
          onClose();
        },
      },
      {
        id: 'nav-jobs',
        group: 'Quick Actions',
        title: 'Open Job & Outreach Command Center',
        subtitle: jobsLocked
          ? 'Locked until all portfolio deliverables hit 100/100'
          : 'Job-title matrix, 10-second demo clips, 48-hour hiring test',
        icon: jobsLocked ? (
          <Lock className="w-4 h-4 text-ink-muted" />
        ) : (
          <Briefcase className="w-4 h-4 text-champagne" />
        ),
        locked: jobsLocked,
        action: () => {
          if (jobsLocked) return;
          onNavigateView('jobs');
          onClose();
        },
      },
      {
        id: 'switch-module',
        group: 'Quick Actions',
        title:
          activeModule === 'motion'
            ? 'Switch to Module 2: Creative Developer Studio'
            : 'Switch to Module 1: Motion & Paid-Ad Studio',
        subtitle: 'Toggle active career preparation track',
        icon: <Sparkles className="w-4 h-4 text-champagne" />,
        action: () => {
          onSwitchModule(activeModule === 'motion' ? 'creative_dev' : 'motion');
          onClose();
        },
      },
    ];

    for (const brief of deliverables) {
      const locked =
        portfolioLocked || (strictProgression && !unlockedDeliverableIds.includes(brief.id));
      list.push({
        id: `brief-${brief.id}`,
        group: 'Portfolio Blueprints',
        title: `Deliverable ${brief.number}: ${brief.title}`,
        subtitle: locked ? 'Locked in Sequential Mode' : brief.archetype,
        icon: locked ? (
          <Lock className="w-4 h-4 text-ink-muted" />
        ) : (
          <FolderKanban className="w-4 h-4 text-ink-secondary" />
        ),
        locked,
        action: () => {
          if (locked) return;
          onJumpToDeliverable(brief.id);
          onClose();
        },
      });
    }

    for (const phase of phases) {
      for (const lesson of phase.lessons) {
        const locked = strictProgression && !unlockedLessonIds.includes(lesson.id);
        list.push({
          id: `lesson-${lesson.id}`,
          group: `Phase ${phase.number}: ${phase.title}`,
          title: lesson.title,
          subtitle: locked
            ? 'Complete previous sprint to unlock'
            : `${lesson.durationMinutes} min micro-sprint · ${lesson.microDrill.title}`,
          icon: locked ? (
            <Lock className="w-4 h-4 text-ink-muted" />
          ) : (
            <BookOpen className="w-4 h-4 text-ink-muted" />
          ),
          locked,
          action: () => {
            if (locked) return;
            onJumpToLesson(lesson.id);
            onClose();
          },
        });
      }
    }

    for (const entry of GLOSSARY_ENTRIES) {
      if (entry.module !== 'both' && entry.module !== activeModule) continue;
      list.push({
        id: `term-${entry.term}`,
        group: 'Plain-English Glossary',
        title: `What is: ${entry.term}?`,
        subtitle: entry.plainEnglish,
        icon: <BookOpenCheck className="w-4 h-4 text-champagne" />,
        action: () => {
          onOpenGlossary('glossary', entry.term);
          onClose();
        },
      });
    }

    return list;
  }, [
    activeModule,
    phases,
    deliverables,
    strictProgression,
    lockedViews,
    unlockedLessonIds,
    unlockedDeliverableIds,
    onJumpToLesson,
    onJumpToDeliverable,
    onNavigateView,
    onSwitchModule,
    onOpenGlossary,
    onClose,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 14);
    return items
      .filter((it) => `${it.title} ${it.subtitle} ${it.group}`.toLowerCase().includes(q))
      .slice(0, 18);
  }, [items, query]);

  // Raycast-standard keyboard flow: arrows cycle unlocked results,
  // Enter runs the highlighted result, Esc closes.
  useEffect(() => {
    if (!open) return;
    const firstUnlocked = filtered.findIndex((it) => !it.locked);
    if (firstUnlocked >= 0 && (activeIndex >= filtered.length || filtered[activeIndex]?.locked)) {
      setActiveIndex(firstUnlocked);
    }
  }, [open, filtered, activeIndex]);

  useEffect(() => {
    if (!open) return;
    document
      .getElementById(`palette-item-${activeIndex}`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex]);

  useEffect(() => {
    if (!open) return;
    const move = (dir: 1 | -1) => {
      if (filtered.length === 0) return;
      let next = activeIndex;
      for (let step = 0; step < filtered.length; step += 1) {
        next = (next + dir + filtered.length) % filtered.length;
        if (!filtered[next].locked) break;
      }
      setActiveIndex(next);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowDown') {
        e.preventDefault();
        move(1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        move(-1);
      } else if (e.key === 'Enter') {
        const item = filtered[activeIndex];
        if (item && !item.locked) {
          e.preventDefault();
          item.action();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, filtered, activeIndex]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#140B24]/70 backdrop-blur-sm flex items-start justify-center pt-[11vh] px-4"
      onClick={onClose}
    >
      <div
        className="spring-enter w-full max-w-[640px] lux-card rounded-island bg-[#42315E] border-2 border-[#E8C87E]/85 shadow-float overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#E8C87E]/46">
          <Search className="w-4 h-4 text-champagne shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search micro-sprints, confusing words, software, or briefs..."
            aria-label="Search lessons, terms, briefs, and actions"
            role="combobox"
            aria-expanded="true"
            aria-controls="command-palette-results"
            aria-activedescendant={filtered[activeIndex] ? `palette-item-${activeIndex}` : undefined}
            className="w-full bg-transparent text-[0.90625rem] text-ink placeholder:text-ink-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            title="Close (Esc)"
            aria-label="Close command palette"
            className="tactile-spring p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-alabaster-well"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div id="command-palette-results" role="listbox" aria-label="Command results" className="max-h-[420px] overflow-y-auto p-2 space-y-1">
          {filtered.map((item, idx) => (
            <React.Fragment key={item.id}>
              {(idx === 0 || filtered[idx - 1].group !== item.group) && (
                <div className="px-3 pt-3 pb-1 font-mono text-[0.625rem] uppercase tracking-[0.14em] text-[#F0D49A] font-semibold">
                  {item.group}
                </div>
              )}
            <button
              id={`palette-item-${idx}`}
              type="button"
              role="option"
              aria-selected={idx === activeIndex}
              disabled={item.locked}
              onClick={item.action}
              onMouseEnter={() => !item.locked && setActiveIndex(idx)}
              title={item.locked ? `${item.title} — ${item.subtitle}` : item.title}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-colors group ${
                item.locked
                  ? 'opacity-50 cursor-not-allowed'
                  : idx === activeIndex
                  ? 'bg-champagne-soft/80 shadow-[inset_0_0_0_2px_rgba(232,200,126,0.65),0_0_16px_rgba(232,200,126,0.22)]'
                  : 'hover:bg-champagne-soft/70'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-alabaster-canvas border-2 border-[#E8C87E]/85 flex items-center justify-center shrink-0">
                  {item.icon}
                </div>
                <div className="min-w-0">
                  <div className="text-[0.84375rem] font-semibold text-ink truncate">
                    {item.title}
                  </div>
                  <div className="text-[0.75rem] text-ink-muted truncate">{item.subtitle}</div>
                </div>
              </div>
              {item.locked && (
                <span className="font-mono text-[0.625rem] uppercase tracking-wider text-ink-muted shrink-0">
                  Locked
                </span>
              )}
            </button>
            </React.Fragment>
          ))}
          {filtered.length === 0 && (
            <div className="py-10 px-6 text-center space-y-3">
              <Search className="w-6 h-6 mx-auto text-[#F0D49A]" aria-hidden="true" />
              <p className="text-[0.84375rem] text-ink-secondary">
                No matching lessons, terms, briefs, or actions for &ldquo;{query}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="tactile-spring inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-alabaster-well border-2 border-[#E8C87E]/85 text-[0.8125rem] font-semibold text-ink hover:border-[#E8C87E]/95"
              >
                Clear search
              </button>
            </div>
          )}
        </div>
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-t border-[#E8C87E]/38 bg-[#2E2247] text-[0.6875rem] text-ink-muted">
          <span className="font-mono">{filtered.length} result{filtered.length === 1 ? '' : 's'}</span>
          <span className="inline-flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1"><kbd className="kbd px-1.5 py-0.5 text-[0.625rem]">↑↓</kbd> navigate</span>
            <span className="hidden sm:inline-flex items-center gap-1"><kbd className="kbd px-1.5 py-0.5 text-[0.625rem]">↵</kbd> open</span>
            <span className="inline-flex items-center gap-1"><kbd className="kbd px-1.5 py-0.5 text-[0.625rem]">Esc</kbd> close</span>
            <span className="hidden lg:inline">Locked items unlock in curriculum order</span>
          </span>
        </div>
      </div>
    </div>
  );
};

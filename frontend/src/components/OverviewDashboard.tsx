import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  FolderKanban,
  Lock,
  MessageCircle,
  Mic,
  Play,
  Sparkles,
  Target,
  Volume2,
} from 'lucide-react';
import {
  CareerModule,
  CurriculumPhase,
  GradeReport,
  PortfolioDeliverableBrief,
  StudioView,
} from '../types/studio';

interface OverviewDashboardProps {
  activeModule: CareerModule;
  phases: CurriculumPhase[];
  deliverables: PortfolioDeliverableBrief[];
  completedLessonIds: string[];
  moduleReports: GradeReport[];
  hireabilityScore: number;
  strictProgression: boolean;
  lockedViews: StudioView[];
  unlockedLessonIds: string[];
  onStartLesson: (lessonId: string) => void;
  onOpenView: (view: StudioView) => void;
}

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  activeModule,
  phases,
  deliverables,
  completedLessonIds,
  moduleReports,
  hireabilityScore,
  strictProgression,
  lockedViews,
  unlockedLessonIds,
  onStartLesson,
  onOpenView,
}) => {
  const allLessons = phases.flatMap((p) => p.lessons);
  const completedCount = allLessons.filter((l) => completedLessonIds.includes(l.id)).length;
  const nextLesson = allLessons.find((l) => !completedLessonIds.includes(l.id)) || allLessons[0];

  const certifiedDeliverables = deliverables.filter((d) =>
    moduleReports.some((r) => r.deliverable_id === d.id && r.total_score === 100)
  ).length;

  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - Math.min(100, hireabilityScore) / 100);

  const graderLocked = lockedViews.includes('grader');
  const portfolioLocked = lockedViews.includes('portfolio');
  const interviewLocked = lockedViews.includes('interview');
  const aiArsenalLocked = lockedViews.includes('ai_arsenal');

  const [onboardingCollapsed, setOnboardingCollapsed] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('gmni_prsm_onboarding_collapsed_v1');
      if (saved === 'true') return true;
      if (saved === 'false') return false;
    } catch {
      // ignore storage errors
    }
    return completedCount > 0;
  });

  const handleToggleOnboarding = () => {
    setOnboardingCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('gmni_prsm_onboarding_collapsed_v1', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  return (
    <div className="space-y-7">
      {/* HERO READINESS ISLAND */}
      <div className="hero-card ornate-frame lantern-glow lux-card p-7 sm:p-9 flex flex-col xl:flex-row items-start justify-between gap-6">
        <div className="space-y-2.5 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full champagne-pill text-[0.71875rem] font-mono font-semibold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {activeModule === 'motion'
                ? 'Module 1 · Motion & Paid-Ad Designer'
                : 'Module 2 · Creative Developer'}
            </span>
          </div>
          <h1 className="text-[2rem] sm:text-[2.5rem] font-extrabold tracking-tight text-ink leading-[1.05]">
            {activeModule === 'motion'
              ? '0 to 100 Motion/Paid-Ad Designer: Most Qualified & Desirable Hiring Candidate'
              : '0 to 100 Creative Developer: Most Qualified & Desirable Hiring Candidate'}
          </h1>
          <p className="text-[1rem] text-ink-secondary leading-[1.65] max-w-xl">
            {activeModule === 'motion'
              ? 'Master commercial graph-editor curves, 3-second paid-ad hooks, SaaS launch films, and interactive Rive/Lottie assets, then loop every deliverable until it hits 100/100.'
              : 'Master fluid CSS architecture, 60fps GSAP/spring motion, optimized React Three Fiber 3D, and production TypeScript apps, then loop every repo until it hits 100/100.'}
          </p>
          <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-xl [&>button]:justify-center">
            {nextLesson && (
              <button
                type="button"
                onClick={() => onStartLesson(nextLesson.id)}
                className="champagne-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[0.84375rem] font-semibold"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Start Next Quest ({nextLesson.durationMinutes}m)</span>
              </button>
            )}
            <button
              type="button"
              disabled={graderLocked}
              onClick={() => !graderLocked && onOpenView('grader')}
              title={graderLocked ? 'Complete all 6 curriculum phases to unlock the Grader' : undefined}
              className="tactile-spring inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-alabaster-well hover:bg-alabaster-subtle border-2 border-[#E8C87E]/85 text-[0.84375rem] font-semibold text-ink disabled:opacity-55 disabled:cursor-not-allowed"
            >
              {graderLocked ? (
                <Lock className="w-4 h-4 text-ink-muted" />
              ) : (
                <Award className="w-4 h-4 text-champagne" />
              )}
              <span>{graderLocked ? 'Grader Locked (Finish Phases)' : 'Grade a Submission'}</span>
            </button>
            <button
              type="button"
              disabled={interviewLocked}
              onClick={() => !interviewLocked && onOpenView('interview')}
              title={
                interviewLocked
                  ? 'Complete all 6 curriculum phases in order to unlock Live AI Voice Interview'
                  : undefined
              }
              className="tactile-spring inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#8B5CF6]/14 hover:bg-[#8B5CF6]/22 border-2 border-[#8B5CF6]/55 text-[0.84375rem] font-semibold text-[#C4B5FD] disabled:opacity-55 disabled:cursor-not-allowed"
            >
              {interviewLocked ? (
                <Lock className="w-4 h-4 text-ink-muted" />
              ) : (
                <Mic className="w-4 h-4 text-[#C4B5FD]" />
              )}
              <span>
                {interviewLocked ? 'Interview Locked (Finish Phases)' : 'Live AI Voice Interview'}
              </span>
            </button>
            <button
              type="button"
              disabled={aiArsenalLocked}
              onClick={() => !aiArsenalLocked && onOpenView('ai_arsenal')}
              title={
                aiArsenalLocked
                  ? 'Complete Phase 1 and Phase 2 lessons in order to unlock AI Copilots'
                  : undefined
              }
              className="tactile-spring inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#8B5CF6]/18 border-2 border-[#8B5CF6]/60 text-[0.8125rem] font-semibold text-[#C4B5FD] hover:bg-[#8B5CF6]/28 disabled:opacity-55 disabled:cursor-not-allowed"
            >
              {aiArsenalLocked ? (
                <Lock className="w-4 h-4 text-ink-muted" />
              ) : (
                <Sparkles className="w-4 h-4 text-[#C4B5FD]" />
              )}
              <span>
                {aiArsenalLocked ? 'AI Copilots Locked (Phases 1–2)' : 'AI Copilots (30 Pro Tools)'}
              </span>
            </button>
          </div>
        </div>

        {/* Animated Iridescent Prism Readiness Ring */}
        <div className="flex items-center gap-5 px-5 py-4 lux-card rounded-2xl bg-alabaster-canvas border-2 border-[#E8C87E]/85 shrink-0 self-stretch lg:self-auto justify-center shadow-[0_0_28px_-10px_rgba(192,132,252,0.35)]">
          <div className="relative w-28 h-28 flex items-center justify-center">
            <svg className="w-28 h-28 -rotate-90 drop-shadow-[0_0_10px_rgba(139,92,246,0.45)]" viewBox="0 0 112 112">
              <defs>
                <linearGradient id="prismRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#E8C87E" />
                  <stop offset="52%" stopColor="#A78BFA" />
                  <stop offset="100%" stopColor="#8B5CF6" />
                </linearGradient>
              </defs>
              <circle cx="56" cy="56" r="52" fill="none" stroke="rgba(232,200,126,0.5)" strokeWidth="2" strokeDasharray="2 5.45" />
              <circle
                cx="56"
                cy="56"
                r={ringRadius}
                fill="none"
                stroke="rgba(255,255,255,0.13)"
                strokeWidth="8"
              />
              <circle
                cx="56"
                cy="56"
                r={ringRadius}
                fill="none"
                stroke="url(#prismRingGrad)"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-[1.625rem] font-bold prism-text leading-none">
                {hireabilityScore}
              </span>
              <span className="font-mono text-[0.625rem] uppercase tracking-wider text-ink-muted mt-1">
                XP / 100
              </span>
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="text-[0.75rem] font-mono uppercase tracking-wider text-champagne font-semibold">
              Candidate Readiness
            </div>
            <div className="text-[0.8125rem] text-ink-secondary">
              <span className="font-semibold text-ink">
                {completedCount}/{allLessons.length}
              </span>{' '}
              micro-sprints done
            </div>
            <div className="text-[0.8125rem] text-ink-secondary">
              <span className="font-semibold text-ink">
                {certifiedDeliverables}/{deliverables.length}
              </span>{' '}
              deliverables at 100/100
            </div>
          </div>
        </div>
      </div>

      {/* DAY-1 BEGINNER ONBOARDING CARD */}
      <section
        data-autoread="true"
        className="lux-card rounded-2xl bg-alabaster-well border-2 border-[#E8C87E]/60 p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#8B5CF6]/18 border border-[#8B5CF6]/45 flex items-center justify-center shrink-0 mt-0.5">
              <Compass className="w-4.5 h-4.5 text-[#C4B5FD]" />
            </div>
            <div>
              <h2 className="text-[1.0625rem] sm:text-[1.125rem] font-bold text-ink tracking-tight">
                Start Here: Your 4-Step Path From Zero to Hired
              </h2>
              <p className="text-[0.84375rem] text-ink-secondary leading-relaxed">
                Brand new? Zero experience needed — just follow these 4 steps in order.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleToggleOnboarding}
            aria-expanded={!onboardingCollapsed}
            className="tactile-spring inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-alabaster-canvas hover:bg-alabaster-subtle border border-[#E8C87E]/50 text-[0.78125rem] font-semibold text-ink-secondary hover:text-ink self-start sm:self-center shrink-0"
          >
            {onboardingCollapsed ? (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Show Guide</span>
              </>
            ) : (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Hide Guide</span>
              </>
            )}
          </button>
        </div>

        {!onboardingCollapsed && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              {[
                {
                  step: 'Step 1',
                  title: 'Learn & Drill',
                  desc: 'Click "Start Next Quest" and finish short 15 to 25 min lessons in order.',
                },
                {
                  step: 'Step 2',
                  title: 'Build Original Portfolio Pieces',
                  desc: 'Turn what you learned into real work that makes hiring managers say yes.',
                },
                {
                  step: 'Step 3',
                  title: 'Loop AI Grader to 100/100',
                  desc: 'Fix every piece until the strict grader certifies it at 100/100.',
                },
                {
                  step: 'Step 4',
                  title: 'Apply & Ace Interviews',
                  desc: 'Use the Job Engine & Live AI Voice Interview to land remote/hybrid roles.',
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-xl bg-alabaster-canvas border border-[#E8C87E]/40 p-3.5 space-y-1.5"
                >
                  <div className="text-[0.6875rem] font-mono uppercase tracking-wider font-semibold text-champagne">
                    {item.step}
                  </div>
                  <div className="text-[0.90625rem] font-bold text-ink leading-snug">
                    {item.title}
                  </div>
                  <p className="text-[0.8125rem] text-ink-secondary leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-alabaster-canvas border border-[#8B5CF6]/35 px-4 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[0.78125rem] text-ink-secondary">
              <span className="font-mono uppercase tracking-wider text-[0.6875rem] font-semibold text-[#C4B5FD]">
                Your 3 Lifelines:
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-champagne shrink-0" />
                <span>
                  <strong className="text-ink">Voice Reader</strong> (hover any card to hear Leda read it aloud)
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BookOpenCheck className="w-3.5 h-3.5 text-champagne shrink-0" />
                <span>
                  <strong className="text-ink">Glossary & Tools</strong> (top right, explains every weird industry word in plain English)
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MessageCircle className="w-3.5 h-3.5 text-[#C4B5FD] shrink-0" />
                <span>
                  <strong className="text-ink">Prism Sensei</strong> (bottom right button, ask literally any dumb question anytime)
                </span>
              </span>
            </div>
          </>
        )}
      </section>

      {/* NEXT MICRO-SPRINT SPOTLIGHT + QUICK ACTION CARDS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {nextLesson && (
          <div className="lg:col-span-2 studio-deck lux-card rounded-deck p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-[0.71875rem] font-mono uppercase tracking-wider text-champagne font-semibold">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Active Quest · 15-25m Micro-Sprint</span>
                </div>
                <h2 className="mt-1.5 text-[1.375rem] font-bold text-ink leading-snug">{nextLesson.title}</h2>
                <p className="mt-1 text-[0.84375rem] text-ink-secondary leading-relaxed">
                  {nextLesson.summary}
                </p>
              </div>
              <span className="flex flex-col items-end gap-1.5 shrink-0">
                <span className="quest-chip">+XP Quest</span>
                <span className="font-mono text-[0.75rem] font-semibold px-2.5 py-1 rounded-lg bg-alabaster-well text-ink-secondary">
                  {nextLesson.durationMinutes} min
                </span>
              </span>
            </div>

            <div className="quest-scroll p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-[0.6875rem] font-mono uppercase tracking-wider text-ink-muted">
                  Hands-On Drill
                </div>
                <div className="text-[0.84375rem] font-semibold text-ink mt-0.5">
                  {nextLesson.microDrill.title}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onStartLesson(nextLesson.id)}
                className="tactile-spring inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#3A2B52] hover:bg-[#4A3866] border-2 border-[#6B5433]/70 text-[0.8125rem] font-bold text-[#F7F1E5] shrink-0 shadow-[0_10px_24px_-10px_rgba(43,31,66,0.8)]"
              >
                <span>Open Sprint</span>
                <ArrowRight className="w-3.5 h-3.5 text-champagne" />
              </button>
            </div>
          </div>
        )}

        <div className="studio-deck lux-card rounded-deck p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[0.71875rem] font-mono uppercase tracking-wider text-champagne font-semibold">
              <Target className="w-3.5 h-3.5" />
              <span>Portfolio Blueprint</span>
            </div>
            <h3 className="mt-1.5 text-[1.0625rem] font-bold text-ink">
              {deliverables.length} Original Archetypes
            </h3>
            <p className="mt-1 text-[0.8125rem] text-ink-secondary leading-relaxed">
              Pick any brand, product, or concept you genuinely care about. Zero cookie-cutter tutorial clones.
            </p>
          </div>
          <button
            type="button"
            disabled={portfolioLocked}
            onClick={() => !portfolioLocked && onOpenView('portfolio')}
            className="tactile-spring w-full py-2.5 px-3.5 rounded-xl bg-alabaster-well hover:bg-champagne-soft border-2 border-[#E8C87E]/85 hover:border-[#E8C87E]/95 text-[0.8125rem] font-semibold text-ink flex items-center justify-between disabled:opacity-55 disabled:cursor-not-allowed"
          >
            <span className="flex items-center gap-2">
              {portfolioLocked ? (
                <Lock className="w-4 h-4 text-ink-muted" />
              ) : (
                <FolderKanban className="w-4 h-4 text-champagne" />
              )}
              <span>{portfolioLocked ? 'Locked Until Phases Done' : 'Open Portfolio Builder'}</span>
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-ink-muted" />
          </button>
        </div>
      </div>

      {/* QUEST TRACKER OBJECTIVES */}
      <div className="tooltip-card lux-card rounded-deck px-5 py-4">
        <div className="flex items-center justify-between mb-3"><span className="eyebrow">Quest Tracker</span><span className="stamp-chip">Field Journal</span></div>
        <ul className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[0.84375rem]">
          <li className="flex items-center gap-2.5">
            <span className={`objective-diamond ${completedCount > 0 ? 'objective-done' : ''}`} aria-hidden="true" />
            <span className="text-ink-secondary">Clear micro-sprints <span className="font-mono font-bold text-ink">{completedCount}/{allLessons.length}</span></span>
          </li>
          <li className="flex items-center gap-2.5">
            <span className={`objective-diamond ${certifiedDeliverables > 0 ? 'objective-done' : ''}`} aria-hidden="true" />
            <span className="text-ink-secondary">Forge 100/100 deliverables <span className="font-mono font-bold text-ink">{certifiedDeliverables}/{deliverables.length}</span></span>
          </li>
          <li className="flex items-center gap-2.5">
            <span className={`objective-diamond ${hireabilityScore >= 40 ? 'objective-done' : ''}`} aria-hidden="true" />
            <span className="text-ink-secondary">Reach C-Rank <span className="font-mono font-bold text-ink">{hireabilityScore}/40 XP</span></span>
          </li>
        </ul>
      </div>

      {/* 6-PHASE CURRICULUM MAP */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="brush-underline inline-block text-[1.5rem] font-bold text-ink tracking-tight">6-Phase Mastery Roadmap</h2>
          <button
            type="button"
            onClick={() => onOpenView('curriculum')}
            className="text-[0.8125rem] font-semibold text-champagne hover:text-champagne-hover"
          >
            View all lessons -&gt;
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {phases.map((phase) => {
            const done = phase.lessons.filter((l) => completedLessonIds.includes(l.id)).length;
            const total = phase.lessons.length;
            const pct = total ? Math.round((done / total) * 100) : 0;
            const phaseLocked =
              strictProgression && !phase.lessons.some((l) => unlockedLessonIds.includes(l.id));
            return (
              <button
                key={phase.id}
                type="button"
                disabled={phaseLocked}
                onClick={() => !phaseLocked && onStartLesson(phase.lessons[0].id)}
                className={`studio-deck lux-card rounded-deck p-4 text-left flex flex-col justify-between gap-3 ${pct === 100 ? 'rarity-legendary' : done > 0 ? 'rarity-rare' : 'rarity-common'} ${
                  phaseLocked
                    ? 'opacity-55 cursor-not-allowed'
                    : 'glass-island-interactive'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[0.6875rem] font-semibold uppercase tracking-wider text-champagne inline-flex items-center gap-1">
                      {phaseLocked && <Lock className="w-3 h-3 text-ink-muted" />}
                      Phase 0{phase.number}
                    </span>
                    <span className="text-[0.6875rem] font-medium px-2 py-0.5 rounded-full bg-alabaster-well text-ink-secondary">
                      {phase.badge}
                    </span>
                  </div>
                  <div className="text-[0.9375rem] font-bold text-ink leading-snug">{phase.title}</div>
                  <p className="text-[0.78125rem] text-ink-secondary line-clamp-2">{phase.subtitle}</p>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[0.71875rem] font-mono text-ink-muted">
                    <span>
                      {done}/{total} sprints
                    </span>
                    <span className="flex items-center gap-1 text-ink-secondary font-semibold">
                      {pct === 100 && <CheckCircle2 className="w-3.5 h-3.5 text-champagne" />}
                      {pct}%
                    </span>
                  </div>
                  <div className="flex gap-1" aria-hidden="true">
                    {phase.lessons.map((l) => (
                      <span key={l.id} className={`xp-pip ${completedLessonIds.includes(l.id) ? 'xp-pip-on' : ''}`} />
                    ))}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

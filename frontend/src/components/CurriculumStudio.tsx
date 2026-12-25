import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  HelpCircle,
  Lock,
  MessageSquare,
  Monitor,
  Send,
  Wrench,
} from 'lucide-react';
import {
  detectLessonGlossaryTerms,
  getToolsForLesson,
  GlossaryEntry,
} from '../data/glossaryAndTools';
import { askStudioTutor } from '../lib/api';
import {
  CareerModule,
  CurriculumPhase,
  MicroSprintLesson,
  StudioView,
  TutorMessage,
} from '../types/studio';
import { GroundUpLessonPlayer } from './GroundUpLessonPlayer';
import { ProofCaptureGrader } from './ProofCaptureGrader';

interface CurriculumStudioProps {
  activeModule: CareerModule;
  phases: CurriculumPhase[];
  selectedLessonId: string;
  onSelectLesson: (id: string) => void;
  completedLessonIds: string[];
  unlockedLessonIds: string[];
  strictProgression: boolean;
  onToggleComplete: (id: string) => void;
  onOpenGlossary: (tab?: 'glossary' | 'tools') => void;
  hasAfterEffects: boolean;
  onToggleHasAfterEffects: (val: boolean) => void;
  onAskSensei?: (prompt: string) => void;
  onOpenView?: (view: StudioView) => void;
  onOpenAeVisualGuide?: () => void;
  portfolioLocked?: boolean;
}

export const CurriculumStudio: React.FC<CurriculumStudioProps> = ({
  activeModule,
  phases,
  selectedLessonId,
  onSelectLesson,
  completedLessonIds,
  unlockedLessonIds,
  strictProgression,
  onToggleComplete,
  onOpenGlossary,
  hasAfterEffects,
  onToggleHasAfterEffects,
  onAskSensei,
  onOpenView,
  onOpenAeVisualGuide,
  portfolioLocked = false,
}) => {
  const allLessons = phases.flatMap((p) => p.lessons);
  const activeLessonIdx = Math.max(
    0,
    allLessons.findIndex((l) => l.id === selectedLessonId)
  );
  const activeLesson: MicroSprintLesson = allLessons[activeLessonIdx] || allLessons[0];
  const nextLesson = allLessons[activeLessonIdx + 1] || null;
  const nextLessonLocked =
    Boolean(nextLesson) &&
    strictProgression &&
    !unlockedLessonIds.includes(nextLesson!.id);
  const activePhase = phases.find((p) => p.id === activeLesson.phaseId) || phases[0];

  const [sprintTab, setSprintTab] = useState<'learn' | 'drill' | 'pitfalls'>('learn');
  const [selectedGlossaryTerm, setSelectedGlossaryTerm] = useState<GlossaryEntry | null>(null);
  const [tutorOpen, setTutorOpen] = useState(false);
  const [tutorInput, setTutorInput] = useState('');
  const [tutorBusy, setTutorBusy] = useState(false);
  const [messages, setMessages] = useState<TutorMessage[]>([]);

  const lessonTextBlob = useMemo(
    () =>
      [
        activeLesson.title,
        activeLesson.summary,
        ...activeLesson.coreConcepts,
        ...activeLesson.specsOrPatterns.map((s) => `${s.label} ${s.value}`),
        activeLesson.microDrill.title,
        ...activeLesson.microDrill.steps,
      ].join(' '),
    [activeLesson]
  );

  const detectedTerms = useMemo(
    () => detectLessonGlossaryTerms(lessonTextBlob, activeModule),
    [lessonTextBlob, activeModule]
  );

  const lessonTools = useMemo(
    () => getToolsForLesson(lessonTextBlob, activeModule),
    [lessonTextBlob, activeModule]
  );

  useEffect(() => {
    setSprintTab('learn');
    setSelectedGlossaryTerm(null);
    setMessages([]);
    setTutorInput('');
    document.querySelector('main[data-autoread-scope="main"]')?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeLesson.id]);

  const goToExerciseTab = () => {
    setSprintTab('drill');
    document.querySelector('main[data-autoread-scope="main"]')?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isCompleted = completedLessonIds.includes(activeLesson.id);

  const handleAskTutor = async (questionText?: string) => {
    const q = (questionText ?? tutorInput).trim();
    if (!q || tutorBusy) return;
    setTutorOpen(true);
    setTutorInput('');
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setMessages((prev) => [...prev, { role: 'user', content: q, timestamp: now }]);
    setTutorBusy(true);
    try {
      const res = await askStudioTutor({
        module: activeModule,
        lesson_id: activeLesson.id,
        lesson_title: activeLesson.title,
        question: q,
        context_summary: activeLesson.summary,
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `${res.answer}\n\nNext 5-Minute Action: ${res.actionable_next_step}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            'Focus on completing the 15-minute micro-drill cleanly, checking your proof check item before moving to the next sprint.',
          timestamp: now,
        },
      ]);
    } finally {
      setTutorBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* LEFT: 6-PHASE SYLLABUS LIST */}
      <div className="lg:col-span-4 space-y-3 lg:sticky lg:top-0 self-start">
        <div className="flex items-center justify-between px-1">
          <div className="text-[0.75rem] font-mono uppercase tracking-wider text-ink-muted font-semibold">
            All 6 Phases · Micro-Sprints
          </div>
          {strictProgression && (
            <span className="font-mono text-[0.65625rem] text-ink-muted">Sequential Order</span>
          )}
        </div>
        <div className="space-y-3 max-h-[calc(100dvh-230px)] overflow-y-auto pr-1 relative before:absolute before:left-[1.35rem] before:top-3 before:bottom-3 before:w-px before:bg-gradient-to-b before:from-[#E8C87E]/50 before:via-[#8B5CF6]/40 before:to-transparent">
          {phases.map((phase) => (
            <div key={phase.id} className="studio-deck lux-card rounded-deck p-3 space-y-1.5">
              <div className="flex items-center justify-between px-1.5 pb-1 border-b border-[#E8C87E]/34">
                <span className="font-mono text-[0.6875rem] font-semibold uppercase tracking-wider text-champagne">
                  Phase 0{phase.number}
                </span>
                <span className="stamp-chip">{phase.badge}</span>
              </div>
              <div className="text-[0.84375rem] font-bold text-ink px-1.5 pt-0.5">{phase.title}</div>
              <div className="space-y-1 pt-1">
                {phase.lessons.map((lesson) => {
                  const selected = lesson.id === activeLesson.id;
                  const done = completedLessonIds.includes(lesson.id);
                  const locked = strictProgression && !unlockedLessonIds.includes(lesson.id);
                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      disabled={locked}
                      onClick={() => !locked && onSelectLesson(lesson.id)}
                      title={locked ? 'Complete the previous sprint to unlock' : lesson.title}
                      aria-current={selected ? 'true' : undefined}
                      className={`tactile-spring w-full flex items-start gap-2.5 p-2 rounded-xl text-left border-2 ${
                        locked
                          ? 'bg-white/[0.02] border-[#E8C87E]/25 text-ink-muted opacity-60 cursor-not-allowed'
                          : selected
                          ? 'bg-champagne-soft border-[#E8C87E]/90 text-ink rarity-rare'
                          : 'bg-white/[0.02] border-[#E8C87E]/40 hover:border-[#E8C87E]/85 hover:bg-alabaster-well hover:shadow-[0_0_14px_rgba(232,200,126,0.22)] text-ink-secondary'
                      }`}
                    >
                      {locked ? (
                        <Lock className="w-3.5 h-3.5 text-ink-muted shrink-0 mt-0.5" />
                      ) : done ? (
                        <span className="gem gem-emerald shrink-0 mt-1" aria-hidden="true" />
                      ) : (
                        <Circle className="w-4 h-4 text-ink-muted shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-[0.78125rem] font-semibold leading-snug text-ink">
                          {lesson.title}
                        </div>
                        <div className="font-mono text-[0.6875rem] text-ink-muted mt-0.5">
                          {locked
                            ? 'Locked until prior sprint done'
                            : `${lesson.durationMinutes} min sprint · +XP`}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* RIGHT: OPAQUE LESSON WORKSPACE DECK */}
      <div className="lg:col-span-8 space-y-4">
        <div className="studio-deck lux-card rounded-island p-6 space-y-5">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#E8C87E]/38">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-[0.71875rem] font-mono uppercase tracking-wider text-champagne font-semibold">
                <span>Phase 0{activePhase.number}</span>
                <span>·</span>
                <Clock className="w-3.5 h-3.5" />
                <span>{activeLesson.durationMinutes} min micro-sprint</span>
              </div>
              <h2 className="text-[1.75rem] font-extrabold text-ink tracking-tight leading-tight">
                {activeLesson.title}
              </h2>
              <p className="text-[0.875rem] text-ink-secondary leading-relaxed">
                {activeLesson.summary}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onToggleComplete(activeLesson.id)}
              className={`tactile-spring shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[0.8125rem] font-semibold border-2 ${
                isCompleted ? 'champagne-pill' : 'champagne-btn border-transparent'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isCompleted ? 'Sprint Completed' : 'Mark Proof Complete'}</span>
            </button>
          </div>

          {/* FREE STACK VS AFTER EFFECTS MODE BANNER (MOTION TRACK) */}
          {activeModule === 'motion' && (
            <div className="p-3.5 lux-card rounded-2xl bg-alabaster-canvas border-2 border-[#E8C87E]/85 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-[0.78125rem] font-bold text-ink">
                  {hasAfterEffects
                    ? 'After Effects Mode Active'
                    : 'Free Stack Mode (DaVinci Resolve Free + Cavalry Free + Rive)'}
                </div>
                <p className="text-[0.75rem] text-ink-secondary leading-snug">
                  {hasAfterEffects
                    ? 'Path A: Showing Adobe After Effects menu paths, shortcuts & panels first (with collapsible Free Stack equivalents). Saved automatically.'
                    : 'Path B: Building with 100% free tools while keeping EVERY After Effects panel, icon, shortcut & annotated UI diagram visible so you are Day-1 AE job ready. Saved automatically.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0 self-start">
                {onOpenAeVisualGuide && (
                  <button
                    type="button"
                    onClick={onOpenAeVisualGuide}
                    className="tactile-spring inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/85 text-[0.71875rem] font-semibold text-[#F0D49A] hover:border-[#E8C87E]"
                  >
                    <Monitor className="w-3.5 h-3.5" />
                    <span>AE Visual Guide (8)</span>
                  </button>
                )}
                <div className="inline-flex p-0.5 rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/85 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleHasAfterEffects(false)}
                  className={`px-2.5 py-1 rounded-lg text-[0.71875rem] font-semibold ${
                    !hasAfterEffects
                      ? 'bg-champagne-soft text-ink border-2 border-[#E8C87E]/90'
                      : 'text-ink-muted hover:text-ink border-2 border-transparent'
                  }`}
                >
                  Free Stack
                </button>
                <button
                  type="button"
                  onClick={() => onToggleHasAfterEffects(true)}
                  className={`px-2.5 py-1 rounded-lg text-[0.71875rem] font-semibold ${
                    hasAfterEffects
                      ? 'bg-champagne-soft text-ink border-2 border-[#E8C87E]/90'
                      : 'text-ink-muted hover:text-ink border-2 border-transparent'
                  }`}
                >
                  I Have AE
                </button>
              </div>
              </div>
            </div>
          )}

          {/* 3-Step ADHD-Friendly Micro-Sprint Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex p-1 rounded-xl bg-alabaster-well border-2 border-[#E8C87E]/85">
              {[
                { id: 'learn' as const, label: '1. Ground-Up Lesson' },
                { id: 'drill' as const, label: '2. Exercise & Proof Grader' },
                { id: 'pitfalls' as const, label: '3. Pitfalls & QA' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSprintTab(tab.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-[0.78125rem] font-semibold transition-all ${
                    sprintTab === tab.id
                      ? 'bg-[#4A3866] text-ink shadow-sm border-2 border-[#E8C87E]/86'
                      : 'text-ink-secondary hover:text-ink border-2 border-transparent'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setTutorOpen((o) => !o)}
              className="tactile-spring inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-champagne-soft border-2 border-[#E8C87E]/90 text-[0.78125rem] font-semibold text-[#C4B5FD]"
            >
              <MessageSquare className="w-3.5 h-3.5 text-champagne" />
              <span>{activeModule === 'motion' ? 'Quick Lesson Q&A' : 'Quick Code Reviewer'}</span>
            </button>
          </div>

          {/* TAB 1: Full 5-Part Ground-Up Masterclass + Glossary & Software Guide */}
          {sprintTab === 'learn' && (
            <div className="space-y-5 spring-enter">
              <GroundUpLessonPlayer
                activeModule={activeModule}
                lesson={activeLesson}
                hasAfterEffects={hasAfterEffects}
                onGoToExercise={goToExerciseTab}
                onAskSensei={onAskSensei}
                onOpenAeVisualGuide={onOpenAeVisualGuide}
              />

              {/* PLAIN-ENGLISH JARGON DECODER FOR BEGINNERS */}
              {detectedTerms.length > 0 && (
                <div className="p-4 lux-card rounded-2xl bg-champagne-soft/45 border-2 border-[#E8C87E]/86 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[0.75rem] font-mono uppercase tracking-wider text-[#C4B5FD] font-semibold">
                      <HelpCircle className="w-4 h-4 text-champagne" />
                      <span>New to these words? Click any term for plain English</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenGlossary('glossary')}
                      className="text-[0.75rem] font-semibold text-champagne hover:text-champagne-hover inline-flex items-center gap-1"
                    >
                      <BookOpenCheck className="w-3.5 h-3.5" />
                      <span>Full Glossary</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {detectedTerms.map((item) => {
                      const active = selectedGlossaryTerm?.term === item.term;
                      return (
                        <button
                          key={item.term}
                          type="button"
                          onClick={() =>
                            setSelectedGlossaryTerm(active ? null : item)
                          }
                          className={`tactile-spring px-3 py-1 rounded-full text-[0.75rem] font-semibold border-2 ${
                            active
                              ? 'bg-[#8B5CF6] text-white border-[#8B5CF6]'
                              : 'bg-[#4A3866] text-ink border-[#E8C87E]/90 hover:bg-champagne-soft'
                          }`}
                        >
                          {item.term}
                        </button>
                      );
                    })}
                  </div>

                  {selectedGlossaryTerm && (
                    <div className="p-3.5 rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/90 space-y-1.5 spring-enter">
                      <div className="text-[0.875rem] font-bold text-ink">
                        {selectedGlossaryTerm.term}
                      </div>
                      <p className="text-[0.8125rem] text-ink leading-relaxed">
                        {selectedGlossaryTerm.plainEnglish}
                      </p>
                      <p className="text-[0.78125rem] text-ink-secondary leading-relaxed">
                        <span className="font-semibold text-ink">Simple example:</span>{' '}
                        {selectedGlossaryTerm.exampleOrAnalogy}
                      </p>
                      {selectedGlossaryTerm.whereToGet && (
                        <div className="font-mono text-[0.71875rem] text-[#C4B5FD]">
                          Where to get it: {selectedGlossaryTerm.whereToGet}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* SOFTWARE & SITES NEEDED FOR THIS SPRINT */}
              {lessonTools.length > 0 && (
                <div className="p-4 lux-card rounded-2xl bg-alabaster-canvas border-2 border-[#E8C87E]/85 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[0.75rem] font-mono uppercase tracking-wider text-ink-muted font-semibold">
                      <Wrench className="w-3.5 h-3.5 text-champagne" />
                      <span>Software &amp; Sites Used Here (Where to Get Them)</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenGlossary('tools')}
                      className="text-[0.75rem] font-semibold text-champagne hover:text-champagne-hover"
                    >
                      All Software -&gt;
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {lessonTools.slice(0, 4).map((tool) => (
                      <div
                        key={tool.id}
                        className="p-3 rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/85 flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[0.8125rem] font-bold text-ink">{tool.name}</span>
                            <span className="font-mono text-[0.65625rem] px-2 py-0.5 rounded-full bg-champagne-soft text-[#C4B5FD] font-semibold">
                              {tool.pricing}
                            </span>
                          </div>
                          <p className="text-[0.75rem] text-ink-secondary mt-1 leading-snug">
                            {tool.whatItDoes}
                          </p>
                        </div>
                        <a
                          href={tool.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[0.71875rem] font-semibold text-champagne hover:text-champagne-hover"
                        >
                          <span>Get at {tool.whereToGet.split(' ')[0]}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: Hands-On Exercise + Live Snapshot/Recording Proof Grader */}
          {sprintTab === 'drill' && (
            <div className="space-y-4 spring-enter">
              <div className="p-4 lux-card rounded-2xl bg-champagne-soft/60 border-2 border-[#E8C87E]/86">
                <div className="text-[0.71875rem] font-mono uppercase tracking-wider text-[#C4B5FD] font-semibold">
                  Hands-On Exercise · Snapshot &amp; Screen Recording Grader
                </div>
                <h3 className="mt-1 text-[1.0625rem] font-bold text-ink">
                  {activeLesson.microDrill.title}
                </h3>
              </div>

              <ProofCaptureGrader
                module={activeModule}
                lessonId={activeLesson.id}
                lessonTitle={activeLesson.title}
                drillTitle={activeLesson.microDrill.title}
                drillSteps={activeLesson.microDrill.steps}
                proofCheck={activeLesson.microDrill.proofCheck}
                isCompleted={isCompleted}
                onPassComplete={() => {
                  if (!isCompleted) onToggleComplete(activeLesson.id);
                }}
              />
            </div>
          )}

          {/* TAB 3: Common Amateur Mistakes / Pitfalls */}
          {sprintTab === 'pitfalls' && (
            <div className="space-y-3 spring-enter">
              <div className="text-[0.75rem] font-mono uppercase tracking-wider text-ink-muted font-semibold">
                {activeModule === 'motion'
                  ? 'Common Amateur Mistakes Hiring Managers Spot Instantly'
                  : 'Performance & Accessibility Pitfalls'}
              </div>
              {activeLesson.pitfalls.map((pit, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-alabaster-canvas border-2 border-[#E8C87E]/85 flex items-start gap-3"
                >
                  <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                  <p className="text-[0.84375rem] text-ink leading-relaxed">{pit}</p>
                </div>
              ))}
            </div>
          )}

          {/* NEXT LESSON / PORTFOLIO FLOW FOOTER */}
          <div className="pt-4 border-t border-[#E8C87E]/38 flex flex-wrap items-center justify-between gap-3">
            <div className="text-[0.78125rem] text-ink-muted">
              Sprint {activeLessonIdx + 1} of {allLessons.length} ·{' '}
              {isCompleted ? 'Completed' : 'Finish exercise or mark complete to continue'}
            </div>
            {nextLesson ? (
              <button
                type="button"
                disabled={nextLessonLocked}
                onClick={() => !nextLessonLocked && onSelectLesson(nextLesson.id)}
                className="champagne-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[0.8125rem] font-semibold disabled:opacity-50"
              >
                <span>Next Lesson: {nextLesson.title}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              onOpenView && (
                <button
                  type="button"
                  disabled={portfolioLocked}
                  onClick={() => !portfolioLocked && onOpenView('portfolio')}
                  className="champagne-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[0.8125rem] font-semibold disabled:opacity-50"
                >
                  <span>Open Portfolio Blueprint</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )
            )}
          </div>
        </div>

        {/* AI TUTOR / SENIOR DEV REVIEWER DRAWER */}
        {tutorOpen && (
          <div className="studio-deck lux-card rounded-island p-5 space-y-3.5 spring-enter">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <div className="text-[0.875rem] font-bold text-ink">
                  {activeModule === 'motion'
                    ? 'Prism Sensei · Motion Tutor'
                    : 'Prism Sensei · Senior Dev Reviewer'}
                </div>
                <div className="text-[0.75rem] text-ink-muted">
                  Ask anything about {activeLesson.title} in plain English
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleAskTutor(activeLesson.tutorSeedPrompt)}
                className="text-[0.75rem] font-semibold px-3 py-1.5 rounded-lg champagne-pill hover:brightness-110"
              >
                Try: &ldquo;{activeLesson.tutorSeedPrompt.slice(0, 44)}...&rdquo;
              </button>
            </div>

            {messages.length > 0 && (
              <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
                {messages.map((m, i) => (
                  <div
                    key={i}
                    className={`p-3.5 rounded-xl text-[0.84375rem] leading-relaxed whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'bg-champagne-soft/80 border-2 border-[#E8C87E]/86 text-ink ml-8'
                        : 'bg-alabaster-canvas border-2 border-[#E8C87E]/85 text-ink mr-8'
                    }`}
                  >
                    <div className="font-mono text-[0.65625rem] uppercase tracking-wider text-ink-muted mb-1">
                      {m.role === 'user' ? 'Alex' : 'Prism Sensei'} · {m.timestamp}
                    </div>
                    {m.content}
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleAskTutor();
              }}
              className="flex items-center gap-2"
            >
              <input
                value={tutorInput}
                onChange={(e) => setTutorInput(e.target.value)}
                placeholder="Ask what a term means, which software to download, or how to fix your drill..."
                className="studio-well flex-1 px-3.5 py-2.5 rounded-xl text-[0.84375rem] text-ink placeholder:text-ink-muted"
              />
              <button
                type="submit"
                disabled={tutorBusy || !tutorInput.trim()}
                className="champagne-btn px-4 py-2.5 rounded-xl text-[0.8125rem] font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{tutorBusy ? 'Thinking...' : 'Ask'}</span>
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

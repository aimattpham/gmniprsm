import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Code2,
  Compass,
  HelpCircle,
  Keyboard,
  Layers,
  Lightbulb,
  MessageSquare,
  Monitor,
  Sparkles,
  Square,
  SquareTerminal,
  Volume2,
  Wrench,
  XCircle,
} from 'lucide-react';
import { LESSON_CAREER_WISDOM } from '../data/careerWisdom';
import { DEEP_LESSONS_CREATIVE_DEV } from '../data/deepLessonsCreativeDev';
import { DEEP_LESSONS_MOTION, DeepLessonTextbook } from '../data/deepLessonsMotion';
import { GROUND_UP_CREATIVE_DEV } from '../data/groundUpCreativeDev';
import { GROUND_UP_MOTION, GroundUpLessonContent } from '../data/groundUpMotion';
import { neuralVoice, VoicePlayerState } from '../lib/voicePlayer';
import { CareerModule, MicroSprintLesson } from '../types/studio';
import {
  AfterEffectsInlineDiagram,
  LESSON_TO_AE_PANEL,
} from './AfterEffectsVisualGuide';
import { LessonVideoShelf } from './LessonVideoShelf';

interface GroundUpLessonPlayerProps {
  activeModule: CareerModule;
  lesson: MicroSprintLesson;
  hasAfterEffects: boolean;
  onGoToExercise: () => void;
  onAskSensei?: (prompt: string) => void;
  onOpenAeVisualGuide?: () => void;
}

export const GroundUpLessonPlayer: React.FC<GroundUpLessonPlayerProps> = ({
  activeModule,
  lesson,
  hasAfterEffects,
  onGoToExercise,
  onOpenAeVisualGuide,
}) => {
  const guide: GroundUpLessonContent | undefined =
    activeModule === 'motion'
      ? GROUND_UP_MOTION[lesson.id]
      : GROUND_UP_CREATIVE_DEV[lesson.id];

  const deep: DeepLessonTextbook | undefined =
    activeModule === 'motion'
      ? DEEP_LESSONS_MOTION[lesson.id]
      : DEEP_LESSONS_CREATIVE_DEV[lesson.id];

  const wisdom = LESSON_CAREER_WISDOM[lesson.id];

  // 5-part exhaustive interactive masterclass:
  // 0 = From Zero & Deep Textbook
  // 1 = Specs, Click Map & Jargon
  // 2 = Checkable Walkthrough
  // 3 = Pitfalls & Interview QA
  // 4 = Mastery Check Quiz
  const [chapter, setChapter] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});

  // Unified Anime Neural Voice (controlled by the single top-bar Voice Reader button; zero robotic fallback)
  const [voiceState, setVoiceState] = useState<VoicePlayerState>(() => neuralVoice.getState());

  useEffect(() => neuralVoice.subscribe(setVoiceState), []);

  const stopNarration = useCallback(() => {
    neuralVoice.stop();
  }, []);

  const speakText = useCallback((rawText: string, force = false) => {
    void neuralVoice.speak(rawText, { voice: 'narrator_anime_girl', force, respectToggle: !force });
  }, []);

  useEffect(() => {
    setChapter(0);
    setAnswers({});
    setCheckedSteps({});
    stopNarration();
  }, [lesson.id, stopNarration]);

  useEffect(() => {
    return () => {
      stopNarration();
    };
  }, [stopNarration]);

  if (!guide) return null;

  const totalQuiz = guide.quiz.length;
  const correctQuizCount = guide.quiz.filter(
    (q, idx) => answers[idx] === q.correctIndex
  ).length;

  const totalSteps = guide.walkthrough.length;
  const completedStepsCount = Object.values(checkedSteps).filter(Boolean).length;

  const toggleStep = (idx: number) => {
    setCheckedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const chapterTabs = [
    { idx: 0, label: '1. Deep Textbook & Theory' },
    { idx: 1, label: '2. Specs, Clicks & Jargon' },
    { idx: 2, label: `3. Walkthrough (${completedStepsCount}/${totalSteps})` },
    { idx: 3, label: '4. Pitfalls & Interview' },
    { idx: 4, label: `5. Mastery Check (${correctQuizCount}/${totalQuiz})` },
  ];

  const whereToRunHint =
    activeModule === 'motion'
      ? hasAfterEffects
        ? 'Practice easing curves right inside GMNI PRSM (Tools & Motion Lab), then execute the full timeline in Adobe After Effects.'
        : 'Practice curves & timing inside GMNI PRSM (Tools & Motion Lab). For full video/vector assembly, open your installed free desktop app (Figma, DaVinci Resolve Free, Cavalry Free, or Rive).'
      : 'Prototype HTML/CSS/JS live inside GMNI PRSM (Tools & Motion Lab). For full multi-file React/TypeScript/Three.js builds, open Visual Studio Code.';

  return (
    <div className="lesson-prose lux-card rounded-[1.5rem] bg-[#42315E]/80 border-2 border-[#E8C87E]/85 p-6 sm:p-8 space-y-6 shadow-deck">
      {/* MASTERCLASS HEADER & 5-PART STEPPER */}
      <div className="space-y-3 pb-4 border-b border-[#E8C87E]/46">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
              <BookOpen className="w-3.5 h-3.5" />
              <span className="whitespace-nowrap">5-Part Masterclass · From Zero</span>
              {deep && (
                <span className="px-2 py-0.5 rounded-full bg-[#8B5CF6]/15 border-2 border-[#8B5CF6]/55 text-[0.625rem]">
                  {deep.estimatedReadMinutes} Min Deep Guide
                </span>
              )}
            </div>
            <div className="text-[1.375rem] font-epic font-bold text-ink mt-1 tracking-wide">
              Master Every Concept Before You Build
            </div>
          </div>

        </div>

        {(voiceState.isSpeaking || voiceState.needsUnlock) && (
          <div className="text-[0.71875rem] font-mono text-ink-muted flex items-center justify-between gap-2">
            <span>
              {voiceState.needsUnlock
                ? 'Click anywhere once to unlock the anime neural voice for hover-to-read.'
                : 'Speaking aloud (Anime Neural Voice)... hover another card to switch or click Stop Reader in the top bar.'}
            </span>
          </div>
        )}

        <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-[#2E2247] border-2 border-[#E8C87E]/85">
          {chapterTabs.map((t) => (
            <button
              key={t.idx}
              type="button"
              onClick={() => {
                stopNarration();
                setChapter(t.idx);
              }}
              aria-pressed={chapter === t.idx}
              className={`px-3 py-1.5 rounded-lg text-[0.75rem] font-semibold transition-all duration-150 ease-spring ${
                chapter === t.idx
                  ? 'bg-[#8B5CF6]/15 text-[#C4B5FD] border-2 border-[#8B5CF6]/55'
                  : 'text-ink-secondary hover:text-ink border-2 border-transparent'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div
          className="h-1 rounded-full bg-[#F0D49A]/[0.06] overflow-hidden"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={5}
          aria-valuenow={chapter + 1}
          aria-label={`Lesson part ${chapter + 1} of 5`}
        >
          <div
            className="h-full prism-bar rounded-full transition-[width] duration-300 ease-spring"
            style={{ width: `${((chapter + 1) / 5) * 100}%` }}
          />
        </div>
      </div>

      {/* PART 1: ZERO-KNOWLEDGE EXPLANATION + DEEP TEXTBOOK CHAPTERS + WORKED EXAMPLE */}
      {chapter === 0 && (
        <div className="space-y-4 spring-enter">
          {deep?.whyThisGetsYouHired && (
            <div
              data-autoread="true"
              data-autoread-text={`Why this gets you hired. ${deep.whyThisGetsYouHired}`}
              className="p-4 rounded-xl bg-[#8B5CF6]/12 border-2 border-[#8B5CF6]/55 flex items-start gap-3 cursor-pointer"
            >
              <Briefcase className="w-5 h-5 text-[#C4B5FD] shrink-0 mt-0.5" />
              <div>
                <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
                  Why This Exact Skill Gets You Hired
                </div>
                <p className="text-[0.875rem] text-ink mt-1 leading-relaxed">
                  {deep.whyThisGetsYouHired}
                </p>
              </div>
            </div>
          )}

          <div
            data-autoread="true"
            data-autoread-text={`Start from zero. ${guide.zeroKnowledgeIntro}`}
            className="p-4 rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/85 space-y-2 cursor-pointer"
          >
            <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
              Start From Zero (Plain English)
            </div>
            <p className="text-[0.875rem] text-ink leading-relaxed">{guide.zeroKnowledgeIntro}</p>
          </div>

          <div
            data-autoread="true"
            data-autoread-text={`Real-world mental model. ${guide.everydayAnalogy}`}
            className="p-4 rounded-xl bg-[#8B5CF6]/10 border-2 border-[#8B5CF6]/55 flex items-start gap-3 cursor-pointer"
          >
            <Lightbulb className="w-5 h-5 text-[#C4B5FD] shrink-0 mt-0.5" />
            <div>
              <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
                Real-World Mental Model
              </div>
              <p className="text-[0.84375rem] text-ink mt-1 leading-relaxed">
                {guide.everydayAnalogy}
              </p>
            </div>
          </div>

          {wisdom && (
            <div
              data-autoread="true"
              data-autoread-text={`Your animation degree superpower. ${wisdom.animationDegreeBridge}`}
              className="p-4 rounded-xl bg-[#1F4A3A] border-2 border-emerald-600/30 flex items-start gap-3 cursor-pointer"
            >
              <Compass className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
              <div>
                <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-emerald-300 font-semibold">
                  Your Animation-Degree Superpower
                </div>
                <p className="text-[0.84375rem] text-ink mt-1 leading-relaxed">
                  {wisdom.animationDegreeBridge}
                </p>
              </div>
            </div>
          )}

          {/* Deep Textbook Chapters */}
          {deep && deep.chapters.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Deep Textbook Chapters (Read &amp; Internalize Everything From Scratch)</span>
              </div>
              {deep.chapters.map((ch, idx) => (
                <div
                  key={idx}
                  data-autoread="true"
                  data-autoread-text={`${ch.heading}. ${ch.body} Key takeaway: ${ch.keyTakeaway}`}
                  className="p-4 sm:p-5 rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/85 space-y-2.5 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-[0.9375rem] font-display font-bold text-ink">
                      {ch.heading}
                    </h4>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        speakText(`${ch.heading}. ${ch.body} Key takeaway: ${ch.keyTakeaway}`, true);
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#8B5CF6]/12 border-2 border-[#8B5CF6]/55 text-[0.6875rem] font-semibold text-[#C4B5FD] shrink-0"
                    >
                      <Volume2 className="w-3 h-3" />
                      <span>Listen</span>
                    </button>
                  </div>
                  <p className="text-[0.875rem] text-ink leading-relaxed">{ch.body}</p>
                  <div className="p-3 rounded-lg bg-[#2E2247] border-2 border-[#8B5CF6]/55 text-[0.8125rem] text-ink">
                    <strong className="text-[#C4B5FD] mr-1.5">Key Takeaway:</strong>
                    {ch.keyTakeaway}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Deep Concept Pillars */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 font-mono text-[0.6875rem] uppercase tracking-wider text-ink-muted font-semibold">
              <Layers className="w-3.5 h-3.5 text-[#C4B5FD]" />
              <span>Core Principles You Must Internalize</span>
            </div>
            <div className="space-y-2">
              {lesson.coreConcepts.map((concept, idx) => (
                <div
                  key={idx}
                  data-autoread="true"
                  data-autoread-text={`Principle ${idx + 1}. ${concept}`}
                  className="flex items-start gap-3 p-3.5 rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/85 cursor-pointer"
                >
                  <span className="font-mono text-[0.6875rem] font-bold px-2 py-0.5 rounded-md bg-[#2E2247] border-2 border-[#8B5CF6]/55 text-[#C4B5FD] shrink-0">
                    0{idx + 1}
                  </span>
                  <p className="text-[0.84375rem] text-ink leading-relaxed">{concept}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Worked Real-World Example */}
          {deep?.workedExample && (
            <div
              data-autoread="true"
              data-autoread-text={`Worked example: ${deep.workedExample.title}. ${deep.workedExample.scenario}. ${deep.workedExample.stepByStepBreakdown.join('. ')}`}
              className="p-4 sm:p-5 rounded-xl bg-[#4A3866] border-2 border-[#8B5CF6]/55 space-y-3 cursor-pointer"
            >
              <div className="flex items-center gap-2 font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
                <SquareTerminal className="w-4 h-4" />
                <span>Real-World Worked Example</span>
              </div>
              <div>
                <div className="text-[0.9375rem] font-bold text-ink">{deep.workedExample.title}</div>
                <p className="text-[0.84375rem] text-ink-secondary mt-0.5 leading-relaxed">
                  {deep.workedExample.scenario}
                </p>
              </div>
              <ol className="space-y-2">
                {deep.workedExample.stepByStepBreakdown.map((step, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 text-[0.84375rem] text-ink leading-relaxed"
                  >
                    <span className="font-mono text-[0.6875rem] font-bold px-2 py-0.5 rounded bg-[#2E2247] border-2 border-[#E8C87E]/85 text-[#C4B5FD] shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div
              data-autoread="true"
              data-autoread-text={`What gets rejected. ${guide.amateurVsHired.amateur}`}
              className="p-4 rounded-xl bg-[#4D2A24] border-2 border-red-500/30 space-y-1.5 cursor-pointer"
            >
              <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-red-300 font-bold flex items-center gap-1.5">
                <XCircle className="w-3.5 h-3.5" />
                <span>What Gets Rejected (Amateur)</span>
              </div>
              <p className="text-[0.8125rem] text-ink leading-relaxed">{guide.amateurVsHired.amateur}</p>
            </div>
            <div
              data-autoread="true"
              data-autoread-text={`What gets hired. ${guide.amateurVsHired.hired}`}
              className="p-4 rounded-xl bg-[#1F4A3A] border-2 border-emerald-600/35 space-y-1.5 cursor-pointer"
            >
              <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-emerald-300 font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>What Gets Hired (S-Rank)</span>
              </div>
              <p className="text-[0.8125rem] text-ink leading-relaxed">{guide.amateurVsHired.hired}</p>
            </div>
          </div>

          <LessonVideoShelf lessonId={lesson.id} />
        </div>
      )}

      {/* PART 2: SPECS, CLICK MAP, JARGON DECODER & CODE ANATOMY */}
      {chapter === 1 && (
        <div className="space-y-4 spring-enter">
          <div
            data-autoread="true"
            data-autoread-text={`Where to do this work. ${whereToRunHint}`}
            className="p-4 rounded-xl bg-[#4A3866] border-2 border-[#8B5CF6]/55 flex items-start gap-3 cursor-pointer"
          >
            <Monitor className="w-5 h-5 text-[#C4B5FD] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
                Where To Do This Work (In-App vs. External App)
              </div>
              <p className="text-[0.84375rem] text-ink leading-relaxed">{whereToRunHint}</p>
            </div>
          </div>

          {/* Contextual Offline Annotated After Effects Visual UI Diagram */}
          {activeModule === 'motion' && LESSON_TO_AE_PANEL[lesson.id] && (
            <AfterEffectsInlineDiagram
              panelId={LESSON_TO_AE_PANEL[lesson.id]}
              hasAfterEffects={hasAfterEffects}
              onOpenFullGuide={onOpenAeVisualGuide}
            />
          )}

          {/* Exact Software Click & Shortcut Map */}
          {deep && deep.softwareClickMap.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
                <Keyboard className="w-3.5 h-3.5" />
                <span>Exact Software Click &amp; Shortcut Map (Zero Guessing)</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {deep.softwareClickMap.map((item, idx) => (
                  <div
                    key={idx}
                    data-autoread="true"
                    data-autoread-text={`${item.tool}. ${item.action}. Shortcut: ${item.shortcut}`}
                    className="p-3.5 rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/85 space-y-1.5 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[0.6875rem] font-bold uppercase tracking-wider text-[#C4B5FD]">
                        {item.tool}
                      </span>
                    </div>
                    <div className="text-[0.84375rem] font-semibold text-ink">{item.action}</div>
                    <div className="p-2 rounded-lg bg-[#2E2247] border-2 border-[#E8C87E]/85 font-mono text-[0.75rem] text-ink">
                      {item.shortcut}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Plain-English Jargon Decoder */}
          {deep && deep.jargonDecoder.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Plain-English Jargon Decoder (No Confusing Buzzwords)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {deep.jargonDecoder.map((j, idx) => (
                  <div
                    key={idx}
                    data-autoread="true"
                    data-autoread-text={`${j.term}. ${j.plainEnglish}`}
                    className="p-3.5 rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/85 space-y-1 cursor-pointer"
                  >
                    <div className="text-[0.84375rem] font-bold text-[#C4B5FD]">{j.term}</div>
                    <p className="text-[0.8125rem] text-ink leading-relaxed">{j.plainEnglish}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            <div className="flex items-center gap-2 font-mono text-[0.6875rem] uppercase tracking-wider text-ink-muted font-semibold">
              <Wrench className="w-3.5 h-3.5 text-[#C4B5FD]" />
              <span>
                {activeModule === 'motion'
                  ? 'Exact Production Specs, Timings & Ratios'
                  : 'Production Patterns, APIs & Performance Budgets'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {lesson.specsOrPatterns.map((sp, i) => (
                <div
                  key={i}
                  data-autoread="true"
                  data-autoread-text={`${sp.label}: ${sp.value}`}
                  className="p-3.5 rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/85 flex flex-col gap-1 cursor-pointer"
                >
                  <span className="text-[0.65625rem] font-mono uppercase tracking-wider text-ink-muted">
                    {sp.label}
                  </span>
                  <span className="font-mono text-[0.8125rem] font-semibold text-ink">
                    {sp.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {lesson.codeSnippet && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-mono text-[0.6875rem] uppercase tracking-wider text-ink-muted font-semibold">
                  <Code2 className="w-3.5 h-3.5 text-[#C4B5FD]" />
                  <span>Production Reference Code / Formula</span>
                </div>
              </div>
              <pre className="code-dark p-4 rounded-xl bg-[#2A1745] border-2 border-[#E8C87E]/85 font-mono text-[0.75rem] text-[#EDE9FE] overflow-x-auto leading-relaxed">
                <code>{lesson.codeSnippet}</code>
              </pre>
            </div>
          )}

          <div
            data-autoread="true"
            data-autoread-text={`What your finished proof must show. ${lesson.microDrill.proofCheck}`}
            className="p-4 rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/85 space-y-1.5 cursor-pointer"
          >
            <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-ink-muted font-semibold">
              What Your Finished Proof Must Show
            </div>
            <p className="text-[0.84375rem] text-ink leading-relaxed">{lesson.microDrill.proofCheck}</p>
          </div>
        </div>
      )}

      {/* PART 3: CHECKABLE STEP-BY-STEP WALKTHROUGH */}
      {chapter === 2 && (
        <div className="space-y-3.5 spring-enter">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-ink-muted font-semibold">
              Check Off Each Step As You Do It (
              {activeModule === 'motion'
                ? hasAfterEffects
                  ? 'After Effects Mode'
                  : 'Free Stack Mode'
                : 'Code Walkthrough'}
              )
            </div>
            <span className="font-mono text-[0.71875rem] font-semibold text-[#C4B5FD]">
              {completedStepsCount}/{totalSteps} completed
            </span>
          </div>

          <div className="h-1.5 rounded-full bg-[#2E2247] overflow-hidden border-2 border-[#E8C87E]/85">
            <div
              className="h-full rounded-full prism-bar transition-all duration-300"
              style={{
                width: `${totalSteps ? Math.round((completedStepsCount / totalSteps) * 100) : 0}%`,
              }}
            />
          </div>

          {guide.walkthrough.map((step, idx) => {
            const done = Boolean(checkedSteps[idx]);
            const aeText = step.exactActionAfterEffects;
            const freeText = step.exactActionFreeStack;
            const useAePrimary = activeModule === 'motion' && hasAfterEffects && Boolean(aeText);
            const actionText = useAePrimary ? aeText! : freeText;
            return (
              <div
                key={idx}
                data-autoread="true"
                data-autoread-text={`Step ${idx + 1}: ${step.stepTitle}. ${step.explanation}. Do this: ${actionText}${!hasAfterEffects && activeModule === 'motion' && aeText ? `. On the job in After Effects: ${aeText}` : ''}`}
                className={`p-4 rounded-xl border-2 transition-colors space-y-2.5 ${
                  done
                    ? 'bg-[#1F4A3A] border-emerald-600/35'
                    : 'bg-[#4A3866] border-[#E8C87E]/85'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => toggleStep(idx)}
                    className="flex items-center gap-2.5 text-left group"
                  >
                    {done ? (
                      <CheckSquare className="w-4 h-4 text-emerald-300 shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-ink-muted group-hover:text-[#C4B5FD] shrink-0" />
                    )}
                    <span className="font-mono text-[0.6875rem] font-bold px-2 py-0.5 rounded-md bg-[#2E2247] border-2 border-[#8B5CF6]/55 text-[#C4B5FD]">
                      0{idx + 1}
                    </span>
                    <h4 className="text-[0.90625rem] font-bold text-ink">{step.stepTitle}</h4>
                  </button>
                </div>

                <p className="text-[0.84375rem] text-ink-secondary leading-relaxed pl-7">
                  {step.explanation}
                </p>

                <div className="ml-7 p-3 rounded-lg bg-[#2E2247] border-2 border-[#8B5CF6]/55 text-[0.78125rem] font-mono text-ink leading-relaxed">
                  <span className="quest-chip mr-2">
                    {activeModule === 'motion'
                      ? useAePrimary
                        ? 'DO THIS (AFTER EFFECTS)'
                        : 'DO THIS (FREE STACK)'
                      : 'DO THIS'}
                  </span>
                  {actionText}
                </div>

                {activeModule === 'motion' && aeText && !hasAfterEffects && (
                  <div className="ml-7 p-3 rounded-lg bg-[#231B36] border-2 border-[#E8C87E]/65 text-[0.78125rem] text-ink leading-relaxed">
                    <span className="font-mono text-[0.65625rem] uppercase tracking-wider font-bold text-[#F0D49A] mr-2">
                      On the Job in After Effects (Same Concept):
                    </span>
                    <span className="font-mono text-[#EDE9FE]">{aeText}</span>
                  </div>
                )}

                {activeModule === 'motion' && useAePrimary && (
                  <details className="ml-7 rounded-lg bg-[#1F4A3A]/70 border border-emerald-500/40 px-3 py-2 text-[0.75rem] text-ink">
                    <summary className="cursor-pointer font-mono text-[0.6875rem] uppercase tracking-wider font-semibold text-emerald-300 select-none">
                      Free Stack Equivalent (DaVinci Resolve / Cavalry / Rive)
                    </summary>
                    <p className="mt-1.5 font-mono text-ink leading-relaxed">{freeText}</p>
                  </details>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* PART 4: PRO TROUBLESHOOTING & HIRING MANAGER INTERVIEW QA */}
      {chapter === 3 && (
        <div className="space-y-4 spring-enter">
          <div className="space-y-2.5">
            <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-ink-muted font-semibold">
              Mistakes Hiring Managers Catch In 3 Seconds
            </div>
            {lesson.pitfalls.map((pit, idx) => (
              <div
                key={idx}
                data-autoread="true"
                data-autoread-text={`Mistake to avoid. ${pit}`}
                className="p-4 rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/85 flex items-start gap-3 cursor-pointer"
              >
                <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <p className="text-[0.84375rem] text-ink leading-relaxed">{pit}</p>
              </div>
            ))}
          </div>

          {wisdom && (
            <div
              data-autoread="true"
              data-autoread-text={`Career insider wisdom. ${wisdom.remoteJobWisdom}`}
              className="p-4 rounded-xl bg-[#4A3866] border-2 border-[#8B5CF6]/55 flex items-start gap-3 cursor-pointer"
            >
              <Briefcase className="w-5 h-5 text-[#C4B5FD] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
                  Remote-First · Hybrid-Second · In-Person-Last Insider Wisdom
                </div>
                <p className="text-[0.84375rem] text-ink leading-relaxed">
                  {wisdom.remoteJobWisdom}
                </p>
              </div>
            </div>
          )}

          {wisdom && (
            <div
              data-autoread="true"
              data-autoread-text={`Interview question: ${wisdom.interviewQA.question}. Winning answer: ${wisdom.interviewQA.winningAnswer}`}
              className="p-4 rounded-xl bg-[#8B5CF6]/10 border-2 border-[#8B5CF6]/55 space-y-3 cursor-pointer"
            >
              <div className="flex items-center gap-2 font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
                <MessageSquare className="w-4 h-4 text-[#C4B5FD]" />
                <span>Real Junior Interview Question &amp; S-Rank Answer</span>
              </div>
              <div className="p-3 rounded-lg bg-[#2E2247] border-2 border-[#E8C87E]/85 text-[0.84375rem] font-semibold text-ink">
                &ldquo;{wisdom.interviewQA.question}&rdquo;
              </div>
              <p className="text-[0.84375rem] text-ink leading-relaxed">
                <strong className="text-[#C4B5FD] mr-1.5">Winning Answer:</strong>
                {wisdom.interviewQA.winningAnswer}
              </p>
            </div>
          )}

          {!wisdom && (
            <div className="p-4 rounded-xl bg-[#8B5CF6]/10 border-2 border-[#8B5CF6]/55 space-y-2.5">
              <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
                Interview &amp; Portfolio Defense Drill
              </div>
              <p className="text-[0.84375rem] text-ink leading-relaxed">
                In interviews, recruiters do not just look at the final video or link. They ask{' '}
                <em>why</em> you made those choices: &ldquo;{lesson.tutorSeedPrompt}&rdquo;
              </p>
            </div>
          )}
        </div>
      )}

      {/* PART 5: INTERACTIVE MASTERY CHECK QUIZ */}
      {chapter === 4 && (
        <div className="space-y-4 spring-enter">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 font-mono text-[0.71875rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
              <HelpCircle className="w-4 h-4" />
              <span>Mastery Check Before Your Graded Exercise</span>
            </div>
            <span className="font-mono text-[0.75rem] font-bold px-2.5 py-0.5 rounded-full champagne-pill">
              Score: {correctQuizCount}/{totalQuiz}
            </span>
          </div>

          {guide.quiz.map((item, qIdx) => {
            const picked = answers[qIdx];
            const answered = picked !== undefined;
            const isCorrect = picked === item.correctIndex;
            return (
              <div
                key={qIdx}
                data-autoread="true"
                data-autoread-text={`Question ${qIdx + 1}. ${item.question}`}
                className="p-4 rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/85 space-y-3"
              >
                <div className="text-[0.875rem] font-bold text-ink">
                  Q{qIdx + 1}. {item.question}
                </div>
                <div className="space-y-2">
                  {item.options.map((opt, oIdx) => {
                    const selected = picked === oIdx;
                    const rightOpt = oIdx === item.correctIndex;
                    let cls =
                      'bg-[#2E2247] border-[#E8C87E]/85 text-ink-secondary hover:border-[#8B5CF6]/55 hover:text-ink';
                    if (answered) {
                      if (rightOpt) {
                        cls = 'bg-[#1F4A3A] border-emerald-600/50 text-ink font-semibold';
                      } else if (selected && !rightOpt) {
                        cls = 'bg-[#4D2A24] border-red-600/50 text-ink';
                      }
                    }
                    return (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                        className={`tactile-spring w-full text-left px-3.5 py-2.5 rounded-xl border-2 text-[0.8125rem] ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {answered && (
                  <div
                    className={`p-3 rounded-lg text-[0.78125rem] leading-relaxed ${
                      isCorrect
                        ? 'bg-[#1F4A3A] border-2 border-emerald-600/35 text-ink celebrate'
                        : 'bg-[#4D3D17] border-2 border-amber-600/35 text-ink'
                    }`}
                  >
                    <strong className="mr-1.5">
                      {isCorrect ? 'Locked in:' : 'Good catch:'}
                    </strong>
                    {item.whyItMatters}
                  </div>
                )}
              </div>
            );
          })}

          <div className="p-4 rounded-xl bg-[#8B5CF6]/12 border-2 border-[#8B5CF6]/55 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[0.84375rem] font-semibold text-ink">
              <Sparkles className="w-4 h-4 text-[#C4B5FD] shrink-0" />
              <span>Ready to build and capture your graded proof?</span>
            </div>
            <button
              type="button"
              onClick={onGoToExercise}
              className="champagne-btn inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-[0.8125rem] font-semibold shrink-0"
            >
              <span>Start Exercise &amp; Proof Grader</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* CHAPTER PREV / NEXT FOOTER */}
      <div className="flex items-center justify-between pt-3 border-t border-[#E8C87E]/46">
        <button
          type="button"
          disabled={chapter === 0}
          onClick={() => {
            stopNarration();
            setChapter((c) => Math.max(0, c - 1));
          }}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#4A3866] border-2 border-[#E8C87E]/85 text-[0.78125rem] font-semibold text-ink-secondary hover:text-ink disabled:opacity-40"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Previous Part</span>
        </button>

        {chapter < 4 ? (
          <button
            type="button"
            onClick={() => {
              stopNarration();
              setChapter((c) => Math.min(4, c + 1));
            }}
            className="champagne-btn inline-flex items-center gap-1 px-4 py-1.5 rounded-lg text-[0.78125rem] font-semibold"
          >
            <span>Next: {chapterTabs[chapter + 1].label}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              stopNarration();
              onGoToExercise();
            }}
            className="champagne-btn inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-[0.78125rem] font-semibold"
          >
            <span>Go to Hands-On Exercise</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};

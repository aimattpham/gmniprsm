import React, { useEffect, useState } from 'react';
import {
  Award,
  Building2,
  CheckCircle2,
  Loader2,
  Target,
  Circle,
  Clock,
  Copy,
  Mail,
  Plus,
  Search,
  Sparkles,
  Timer,
  Video,
} from 'lucide-react';
import {
  HIRING_TEST_BRIEFS,
  JOB_TITLE_MATRIX,
  OUTREACH_TEMPLATES,
  PUBLIC_DEMO_PROMPTS,
} from '../data/careerEngines';
import { INDUSTRY_PLAYBOOKS } from '../data/industryPlaybooks';
import { MOTION_PHASES } from '../data/motionCurriculum';
import { CREATIVE_DEV_PHASES } from '../data/creativeDevCurriculum';
import { ArsenalToolResult, runArsenalTool } from '../lib/api';
import { CareerModule, JobApplicationItem } from '../types/studio';
import { JOB_PLAYBOOK_VIDEOS } from '../data/lessonVideos';
import { LessonVideoShelf } from './LessonVideoShelf';

const ALL_LESSON_ID_MAP = new Map<string, { title: string; module: CareerModule }>();
for (const phase of MOTION_PHASES) {
  for (const lesson of phase.lessons) {
    ALL_LESSON_ID_MAP.set(lesson.id.toLowerCase(), { title: lesson.title, module: 'motion' });
  }
}
for (const phase of CREATIVE_DEV_PHASES) {
  for (const lesson of phase.lessons) {
    ALL_LESSON_ID_MAP.set(lesson.id.toLowerCase(), { title: lesson.title, module: 'creative_dev' });
  }
}

interface JobCommandCenterProps {
  activeModule: CareerModule;
  completedDemoPrompts: string[];
  onToggleDemoPrompt: (id: string) => void;
  jobApplications: JobApplicationItem[];
  onAddApplication: (item: Omit<JobApplicationItem, 'id' | 'createdAt'>) => void;
  onUpdateApplicationStatus: (id: string, status: JobApplicationItem['status']) => void;
  onSubmitTestToGrader: () => void;
  onOpenLesson?: (lessonId: string) => void;
}

export const JobCommandCenter: React.FC<JobCommandCenterProps> = ({
  activeModule,
  completedDemoPrompts,
  onToggleDemoPrompt,
  jobApplications,
  onAddApplication,
  onUpdateApplicationStatus,
  onSubmitTestToGrader,
  onOpenLesson,
}) => {
  const [tab, setTab] = useState<'gap_fixer' | 'industries' | 'titles' | 'bio' | 'demos' | 'outreach' | 'test'>('gap_fixer');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Paste-Any-Job Gap Fixer state
  const [pastedJobDesc, setPastedJobDesc] = useState('');
  const [gapLoading, setGapLoading] = useState(false);
  const [gapError, setGapError] = useState('');
  const [gapResult, setGapResult] = useState<ArsenalToolResult | null>(null);
  const [selectedIndustryId, setSelectedIndustryId] = useState<string>('');

  const handleAnalyzeJobGaps = async () => {
    const clean = pastedJobDesc.trim();
    if (!clean) {
      setGapError('Paste a real job description first so I can map every hole in your lessons, exercises, and portfolio.');
      return;
    }
    setGapLoading(true);
    setGapError('');
    setGapResult(null);
    try {
      const res = await runArsenalTool({
        tool_id: 'job_gap_fixer',
        module: activeModule,
        user_input: clean,
        option_value: 'Full Gap Blueprint',
      });
      setGapResult(res);
    } catch (err) {
      setGapError(err instanceof Error ? err.message : 'Could not analyze job description.');
    } finally {
      setGapLoading(false);
    }
  };

  // Bio Optimizer state
  const [yourName, setYourName] = useState('Alex');
  const [specialty, setSpecialty] = useState(
    activeModule === 'motion'
      ? 'Performance Paid-Ad Motion, SaaS Launches & Rive'
      : 'React, TypeScript, GSAP ScrollTrigger & Three.js'
  );
  const [portfolioLink, setPortfolioLink] = useState('yourportfolio.com');

  // Keep specialty synced when switching between Motion and Creative Dev tracks
  useEffect(() => {
    setGapResult(null);
    setSelectedIndustryId('');
    setSpecialty(
      activeModule === 'motion'
        ? 'Performance Paid-Ad Motion, SaaS Launches & Rive'
        : 'React, TypeScript, GSAP ScrollTrigger & Three.js'
    );
  }, [activeModule]);

  // 48-Hour Hiring Test Timer state
  const [activeTestId, setActiveTestId] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(48 * 3600);

  // App tracker form
  const [newCompany, setNewCompany] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newWorkType, setNewWorkType] = useState<'Remote' | 'Hybrid' | 'In-Person'>('Remote');

  useEffect(() => {
    if (!activeTestId) return;
    const id = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeTestId]);

  const formatCountdown = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const copyText = (id: string, text: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const renderTextWithLessonLinks = (text: string) => {
    if (!onOpenLesson) return text;
    const regex = /\b((?:m|cd)-\d+-\d+)\b/gi;
    const parts = text.split(regex);
    if (parts.length === 1) return text;
    return parts.map((part, idx) => {
      const lower = part.toLowerCase();
      const meta = ALL_LESSON_ID_MAP.get(lower);
      if (!meta) return <React.Fragment key={idx}>{part}</React.Fragment>;
      return (
        <button
          key={idx}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenLesson(lower);
          }}
          title={`Open lesson: ${meta.title}`}
          className="inline-flex items-center gap-1 mx-1 px-2 py-0.5 rounded-md bg-[#8B5CF6]/25 hover:bg-[#8B5CF6]/45 border border-[#C4B5FD]/60 font-mono text-[0.75rem] font-bold text-[#EDE9FE] transition-colors align-baseline"
        >
          <span>Open {lower} →</span>
        </button>
      );
    });
  };

  const titles = JOB_TITLE_MATRIX[activeModule];
  const demos = PUBLIC_DEMO_PROMPTS[activeModule];
  const templates = OUTREACH_TEMPLATES[activeModule];
  const tests = HIRING_TEST_BRIEFS[activeModule];

  const generatedHeadline =
    activeModule === 'motion'
      ? `Motion & Paid-Ad Designer | ${specialty} | Helping DTC & SaaS brands turn scroll into conversion`
      : `Creative Developer & Design Engineer | ${specialty} | 60fps Interactive Web & Brand Experiences`;

  const generatedXBio =
    activeModule === 'motion'
      ? `Motion & Paid-Ad Designer crafting 3s thumb-stop hooks, SaaS launch films & interactive Rive UI. Open to remote W-2 roles · ${portfolioLink}`
      : `Creative Dev & Design Engineer building 60fps interactive sites (${specialty}). Shipping 10s build clips weekly · ${portfolioLink}`;

  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <div className="eyebrow">Quest Board</div>
        <h1 className="brush-underline inline-block text-[1.75rem] font-bold text-ink tracking-tight">Job &amp; Outreach Engine</h1>
        <p className="text-[0.90625rem] text-ink-secondary leading-relaxed max-w-2xl">Pinned postings, title matrix, and outreach drills. Pick a posting, clear the objective, collect the reply.</p>
      </div>
      {/* SUB-NAVIGATION TABS */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap p-1 lux-card rounded-2xl bg-alabaster-well border-2 border-[#E8C87E]/85 gap-1">
          {[
            { id: 'gap_fixer' as const, label: 'Paste Job -> Fix All Holes', icon: <Target className="w-3.5 h-3.5" /> },
            { id: 'industries' as const, label: 'All-Industries Playbook', icon: <Building2 className="w-3.5 h-3.5" /> },
            { id: 'titles' as const, label: 'Job-Title Matrix', icon: <Search className="w-3.5 h-3.5" /> },
            { id: 'bio' as const, label: 'ATS & Bio Optimizer', icon: <Sparkles className="w-3.5 h-3.5" /> },
            { id: 'demos' as const, label: '10s Public Demo Engine', icon: <Video className="w-3.5 h-3.5" /> },
            { id: 'outreach' as const, label: 'Cold Outreach', icon: <Mail className="w-3.5 h-3.5" /> },
            { id: 'test' as const, label: '48h Hiring Test Mode', icon: <Timer className="w-3.5 h-3.5" /> },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`tactile-spring inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[0.78125rem] font-semibold ${
                tab === t.id
                  ? 'bg-[#4A3866] text-ink shadow-sm border-2 border-[#E8C87E]/90'
                  : 'text-ink-secondary hover:text-ink border-2 border-transparent'
              }`}
            >
              <span className={tab === t.id ? 'text-champagne' : 'text-ink-muted'}>{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* TAB 0A: PASTE ANY JOB DESCRIPTION -> EXACT GAP FIXER */}
      {tab === 'gap_fixer' && (
        <div className="space-y-5 spring-enter">
          <div className="studio-deck lux-card rounded-island p-6 space-y-4">
            <div className="space-y-1.5">
              <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
                Job-Specific Study, Exercise &amp; Portfolio Fixer
              </div>
              <h2 className="text-[1.1875rem] font-bold text-ink">
                Paste Any Job Listing to Fix Every Hole Before You Apply
              </h2>
              <p className="text-[0.84375rem] text-ink-secondary leading-relaxed">
                Copy and paste any real job posting (title, company, industry, requirements, tools). GMNI PRSM decodes every buzzword in plain English and gives you the exact lessons to drill, custom exercises to build today, and exact portfolio edits needed for that specific job.
              </p>
            </div>

            <textarea
              rows={6}
              value={pastedJobDesc}
              onChange={(e) => setPastedJobDesc(e.target.value)}
              placeholder={
                activeModule === 'motion'
                  ? 'Paste the full Motion Designer or Paid Ad / Performance Creative job description here (e.g., Thrive Market, DTC agency, SaaS startup, gaming studio)...'
                  : 'Paste the full Creative Developer or Design Engineer job description here (e.g., Next.js, GSAP, Three.js, Storybook, SaaS or creative agency)...'
              }
              className="studio-well w-full p-4 rounded-xl text-[0.84375rem] text-ink leading-relaxed"
            />

            {gapError && (
              <div className="p-3 rounded-xl bg-[#4D2A24] border-2 border-red-500/40 text-[0.8125rem] text-red-200">
                {gapError}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={gapLoading}
                onClick={handleAnalyzeJobGaps}
                className="champagne-btn px-5 py-2.5 rounded-xl text-[0.84375rem] font-bold inline-flex items-center gap-2 disabled:opacity-55"
              >
                {gapLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Mapping Every Hole For This Job...</span>
                  </>
                ) : (
                  <>
                    <Target className="w-4 h-4" />
                    <span>Analyze Job &amp; Build My Fix Blueprint</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  setPastedJobDesc(
                    activeModule === 'motion'
                      ? 'Remote Junior Performance Motion & Paid Ad Designer (DTC & SaaS). Must build 9:16 TikTok/Reels and 4:5 Meta paid ads, optimize 3-second Hook Rate, Hold Rate, CTR, and ROAS, iterate 3-4 concepts/week, know Figma, After Effects/DaVinci Resolve, Rive/dotLottie, -14 LUFS sound design, and AI video hybrid workflows.'
                      : 'Remote Junior Creative Developer / Design Engineer. Build 60fps interactive product marketing and SaaS experiences in React, TypeScript, Next.js App Router, Tailwind CSS, GSAP (useGSAP/ScrollTrigger), Motion (motion/react), Three.js/WebGL (<100 draw calls), Storybook motion tokens, and WCAG keyboard/reduced-motion accessibility.'
                  )
                }
                className="px-3.5 py-2.5 rounded-xl bg-alabaster-well border-2 border-[#E8C87E]/85 text-[0.78125rem] font-semibold text-ink-secondary hover:text-ink"
              >
                Load Sample 2026 Remote Job Post
              </button>
            </div>
          </div>

          {gapResult && (
            <div className="studio-deck lux-card rounded-island p-6 space-y-5 border-[#8B5CF6]/60 spring-enter">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E8C87E]/38">
                <div className="space-y-1">
                  <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
                    Custom Blueprint · {gapResult.provider_used}
                  </div>
                  <h3 className="text-[1.1875rem] font-bold text-ink">{gapResult.headline}</h3>
                  <p className="text-[0.84375rem] text-ink-secondary leading-relaxed">{gapResult.summary}</p>
                </div>
                {typeof gapResult.score === 'number' && (
                  <div className="px-4 py-2.5 rounded-xl bg-[#8B5CF6]/18 border-2 border-[#8B5CF6]/55 text-center shrink-0">
                    <div className="font-mono text-[0.625rem] uppercase text-[#C4B5FD]">Match Score</div>
                    <div className="font-mono text-[1.5rem] font-extrabold text-ink">{Math.round(gapResult.score)}/100</div>
                  </div>
                )}
              </div>

              {gapResult.missing_keywords && gapResult.missing_keywords.length > 0 && (
                <div className="space-y-2">
                  <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-amber-200 font-semibold">
                    Key Skills, Tools &amp; Industry Terms Required By This Job
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {gapResult.missing_keywords.map((kw, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-lg bg-[#4D3D17] border-2 border-amber-600/40 font-mono text-[0.75rem] font-semibold text-ink"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-3.5">
                {gapResult.sections.map((sec, sIdx) => (
                  <div
                    key={sIdx}
                    className="p-4 rounded-xl bg-alabaster-canvas border-2 border-[#E8C87E]/85 space-y-2"
                  >
                    <div className="text-[0.9375rem] font-bold text-[#C4B5FD]">{sec.title}</div>
                    <ul className="space-y-2">
                      {sec.items.map((item, iIdx) => (
                        <li key={iIdx} className="flex items-start gap-2 text-[0.84375rem] text-ink leading-relaxed">
                          <CheckCircle2 className="w-4 h-4 text-[#C4B5FD] shrink-0 mt-0.5" />
                          <span>{renderTextWithLessonLinks(item)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              {gapResult.copy_blocks && gapResult.copy_blocks.length > 0 && (
                <div className="space-y-3">
                  {gapResult.copy_blocks.map((cb, idx) => (
                    <div key={idx} className="p-4 rounded-xl bg-[#4A3866] border-2 border-[#8B5CF6]/55 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
                          {cb.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText(`gap-cb-${idx}`, cb.text)}
                          className="inline-flex items-center gap-1 text-[0.75rem] font-semibold text-ink"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>{copiedId === `gap-cb-${idx}` ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                      <p className="text-[0.84375rem] text-ink whitespace-pre-wrap leading-relaxed">{cb.text}</p>
                    </div>
                  ))}
                </div>
              )}

              {gapResult.next_move && (
                <div className="p-4 rounded-xl bg-[#1F4A3A] border-2 border-emerald-600/40 text-[0.84375rem] text-ink">
                  <strong className="text-emerald-300 mr-1.5">Immediate First Move:</strong>
                  {renderTextWithLessonLinks(gapResult.next_move)}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 0B: ALL-INDUSTRIES PLAYBOOK (2026 JOB MARKET) */}
      {tab === 'industries' && (
        <div className="space-y-4 spring-enter">
          <div className="p-4 lux-card rounded-2xl bg-champagne-soft/60 border-2 border-[#E8C87E]/85 text-[0.84375rem] text-ink leading-relaxed">
            <strong className="text-[#C4B5FD]">All-Industries Readiness (2026 Job Market):</strong>{' '}
            Every major industry hiring{' '}
            {activeModule === 'motion' ? 'Motion & Paid-Ad Designers' : 'Creative Developers / Design Engineers'}{' '}
            today has its own visual rules, vocabulary, and hiring tests. Pick any industry below to get its exact jargon decoded in plain English, portfolio tweak, and Day-1 exercise.
          </div>

          {selectedIndustryId && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedIndustryId('')}
                className="px-3.5 py-1.5 rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/85 text-[0.75rem] font-semibold text-[#F0D49A] hover:border-[#E8C87E]"
              >
                ← Show All {INDUSTRY_PLAYBOOKS[activeModule].length} Industries
              </button>
            </div>
          )}

          <div className={`grid grid-cols-1 ${selectedIndustryId ? '' : 'lg:grid-cols-2'} gap-4`}>
            {INDUSTRY_PLAYBOOKS[activeModule]
              .filter((ind) => !selectedIndustryId || ind.id === selectedIndustryId)
              .map((ind) => {
              const isFocused = selectedIndustryId === ind.id;
              return (
                <div
                  key={ind.id}
                  className="studio-deck lux-card rounded-deck p-5 space-y-3.5 border-2 border-[#E8C87E]/85"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[0.65625rem] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#8B5CF6]/18 border-2 border-[#8B5CF6]/55 text-[#C4B5FD]">
                        {ind.hiringVolume} Hiring Demand
                      </span>
                      <h3 className="text-[1.0625rem] font-bold text-ink mt-1.5">{ind.industry}</h3>
                      <p className="text-[0.75rem] text-ink-muted">{ind.tagline}</p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedIndustryId(isFocused ? '' : ind.id);
                      }}
                      className="text-[0.71875rem] font-mono text-[#C4B5FD] hover:underline shrink-0"
                    >
                      {isFocused ? 'Show All' : 'Focus'}
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <div className="font-mono text-[0.65625rem] uppercase tracking-wider text-champagne font-semibold">
                      What Hiring Managers Obsess Over Today
                    </div>
                    <ul className="space-y-1.5 text-[0.8125rem] text-ink-secondary">
                      {ind.whatTheyObsessOver.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#C4B5FD] shrink-0 mt-1" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-[#E8C87E]/30">
                    <div className="font-mono text-[0.65625rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
                      Industry Jargon Decoded (Plain English)
                    </div>
                    <div className="space-y-1.5">
                      {ind.jargonDecoded.map((j, i) => (
                        <div key={i} className="p-2.5 rounded-lg bg-alabaster-canvas border-2 border-[#E8C87E]/65 text-[0.78125rem]">
                          <strong className="text-[#C4B5FD]">{j.term}:</strong>{' '}
                          <span className="text-ink-secondary">{j.plainEnglish}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-[#4A3866] border-2 border-[#8B5CF6]/55 text-[0.78125rem] text-ink space-y-1.5">
                    <div>
                      <strong className="text-[#C4B5FD]">Portfolio Fix:</strong> {ind.portfolioAdapter}
                    </div>
                    <div>
                      <strong className="text-emerald-300">Day-1 Exercise:</strong> {ind.dayOneExercise}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 1: JOB-TITLE MATRIX + APPLICATION TRACKER */}
      {tab === 'titles' && (
        <div className="space-y-5 spring-enter">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {titles.map((grp, grpIdx) => (
              <div key={grp.lane} className="studio-deck lux-card quest-board lantern-glow rounded-deck p-5 pt-6 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[0.65625rem] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#8B5CF6]/18 border-2 border-[#8B5CF6]/55 text-[#C4B5FD]">
                      {(() => {
                        const sameTier = titles.filter((g) => g.workPriority === grp.workPriority);
                        if (sameTier.length < 2) return grp.workPriority;
                        const within = titles
                          .slice(0, grpIdx)
                          .filter((g) => g.workPriority === grp.workPriority).length;
                        return grp.workPriority.replace(/^(\d+)\./, `$1${'ABC'[within] ?? ''}.`);
                      })()}
                    </span>
                    <span className="font-mono text-[0.6875rem] font-semibold uppercase tracking-wider text-champagne">
                      {grp.remoteDemand} Demand
                    </span>
                  </div>
                  <h3 className="text-[1rem] font-bold text-ink">{grp.lane}</h3>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {grp.titles.map((t) => (
                      <span
                        key={t}
                        className="px-2.5 py-1 rounded-lg bg-alabaster-canvas border-2 border-[#E8C87E]/85 text-[0.75rem] font-medium text-ink"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
                <p className="text-[0.75rem] text-ink-secondary pt-3 border-t border-[#E8C87E]/34">
                  <span className="font-semibold text-ink">Search Tip:</span> {grp.searchTip}
                </p>
              </div>
            ))}
          </div>

          {/* Pipeline Tracker */}
          <div className="studio-deck lux-card rounded-island p-5 space-y-4">
            <div className="text-[0.9375rem] font-bold text-ink">Remote &amp; Hybrid W-2 Pipeline Tracker</div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newCompany.trim() || !newRole.trim()) return;
                onAddApplication({
                  company: newCompany.trim(),
                  roleTitle: newRole.trim(),
                  workType: newWorkType,
                  status: 'Target',
                  notes: '',
                });
                setNewCompany('');
                setNewRole('');
              }}
              className="grid grid-cols-1 sm:grid-cols-4 gap-2.5"
            >
              <input
                value={newCompany}
                onChange={(e) => setNewCompany(e.target.value)}
                placeholder="Company or Agency"
                className="studio-well px-3 py-2 rounded-xl text-[0.8125rem] text-ink"
              />
              <input
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                placeholder="Exact Job Title"
                className="studio-well px-3 py-2 rounded-xl text-[0.8125rem] text-ink"
              />
              <select
                value={newWorkType}
                onChange={(e) => setNewWorkType(e.target.value as 'Remote' | 'Hybrid' | 'In-Person')}
                className="studio-well px-3 py-2 rounded-xl text-[0.8125rem] text-ink"
              >
                <option value="Remote">Remote W-2</option>
                <option value="Hybrid">Hybrid</option>
                <option value="In-Person">In-Person</option>
              </select>
              <button
                type="submit"
                className="champagne-btn px-4 py-2 rounded-xl text-[0.8125rem] font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Role</span>
              </button>
            </form>

            {jobApplications.length > 0 && (
              <div className="space-y-2">
                {jobApplications.map((app) => (
                  <div
                    key={app.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-alabaster-canvas border-2 border-[#E8C87E]/85"
                  >
                    <div>
                      <span className="font-semibold text-[0.84375rem] text-ink">{app.company}</span>
                      <span className="text-ink-muted mx-2">·</span>
                      <span className="text-[0.8125rem] text-ink-secondary">{app.roleTitle}</span>
                      <span className="ml-2 font-mono text-[0.6875rem] px-2 py-0.5 rounded-md bg-[#4A3866] border-2 border-[#E8C87E]/85 text-ink-muted">
                        {app.workType}
                      </span>
                    </div>
                    <select
                      value={app.status}
                      onChange={(e) =>
                        onUpdateApplicationStatus(app.id, e.target.value as JobApplicationItem['status'])
                      }
                      className="studio-well px-2.5 py-1 rounded-lg text-[0.75rem] font-semibold text-ink"
                    >
                      {(['Target', 'Outreach Sent', 'Interview', 'Test Project', 'Offer'] as const).map(
                        (st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: ATS + CREATIVE DIRECTOR BIO OPTIMIZER */}
      {tab === 'bio' && (
        <div className="studio-deck lux-card rounded-island p-6 space-y-5 spring-enter">
          <div className="space-y-2">
            <h2 className="text-[1.1875rem] font-bold text-ink">
              ATS + Creative-Director Resume, LinkedIn &amp; X Bio Optimizer
            </h2>
            <p className="text-[0.84375rem] text-ink-secondary">
              Zero fluff. Packs exact recruiter search keywords while sounding like a ready-to-ship craftsperson.
            </p>
            <div className="p-3.5 rounded-xl bg-[#8B5CF6]/10 border-2 border-[#8B5CF6]/55 text-[0.78125rem] text-ink leading-relaxed">
              <strong className="text-[#C4B5FD]">Zero-Experience + Older Animation Degree Rule:</strong>{' '}
              Put your clickable Portfolio &amp; Showreel at the top, list your flagship portfolio builds under &ldquo;Selected Projects&rdquo; with tools/formats, and place{' '}
              <span className="font-mono text-[#C4B5FD]">B.F.A. / B.A. in Animation</span> cleanly at the bottom with <strong>no graduation year</strong>.
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              value={yourName}
              onChange={(e) => setYourName(e.target.value)}
              placeholder="Your Name"
              className="studio-well px-3.5 py-2.5 rounded-xl text-[0.84375rem] text-ink"
            />
            <input
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              placeholder="Core Tools / Stack"
              className="studio-well px-3.5 py-2.5 rounded-xl text-[0.84375rem] text-ink"
            />
            <input
              value={portfolioLink}
              onChange={(e) => setPortfolioLink(e.target.value)}
              placeholder="Portfolio URL"
              className="studio-well px-3.5 py-2.5 rounded-xl text-[0.84375rem] text-ink"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-alabaster-canvas border-2 border-[#E8C87E]/85 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[0.6875rem] uppercase tracking-wider text-champagne font-semibold">
                  LinkedIn &amp; Resume Headline
                </span>
                <button
                  type="button"
                  onClick={() => copyText('headline', generatedHeadline)}
                  className="text-[0.75rem] font-semibold text-ink-secondary hover:text-ink inline-flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copiedId === 'headline' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="text-[0.84375rem] text-ink leading-relaxed">{generatedHeadline}</p>
            </div>

            <div className="p-4 rounded-xl bg-alabaster-canvas border-2 border-[#E8C87E]/85 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[0.6875rem] uppercase tracking-wider text-champagne font-semibold">
                  X (Twitter) &amp; Portfolio Hero Bio
                </span>
                <button
                  type="button"
                  onClick={() => copyText('xbio', generatedXBio)}
                  className="text-[0.75rem] font-semibold text-ink-secondary hover:text-ink inline-flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copiedId === 'xbio' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="text-[0.84375rem] text-ink leading-relaxed">{generatedXBio}</p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: 10-SECOND PUBLIC DEMO ENGINE */}
      {tab === 'demos' && (
        <div className="space-y-3.5 spring-enter">
          <div className="p-4 lux-card rounded-2xl bg-champagne-soft/70 border-2 border-[#E8C87E]/86 text-[0.84375rem] text-ink">
            <span className="font-bold">Why 10-Second Clips Win:</span> Posting one crisp 10-second muted autoplay clip per week on X and LinkedIn is the #1 way Motion Designers and Creative Devs bypass HR resume filters and get inbound founder/CD DMs.
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {demos.map((d) => {
              const done = completedDemoPrompts.includes(d.id);
              return (
                <div key={d.id} className="studio-deck lux-card quest-board lantern-glow rounded-deck p-5 pt-6 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[0.6875rem] uppercase tracking-wider text-champagne font-semibold">
                        Week 0{d.week} Public Clip
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleDemoPrompt(d.id)}
                        className="inline-flex items-center gap-1.5 text-[0.75rem] font-semibold text-ink"
                      >
                        {done ? (
                          <CheckCircle2 className="w-4 h-4 text-champagne" />
                        ) : (
                          <Circle className="w-4 h-4 text-ink-muted" />
                        )}
                        <span>{done ? 'Posted' : 'Mark Posted'}</span>
                      </button>
                    </div>
                    <h3 className="text-[1rem] font-bold text-ink">{d.title}</h3>
                    <p className="text-[0.78125rem] text-ink-secondary">{d.whatToRecord}</p>
                    <div className="p-3 rounded-xl bg-alabaster-canvas border-2 border-[#E8C87E]/85 text-[0.78125rem] text-ink">
                      <span className="font-mono text-[0.65625rem] uppercase text-ink-muted block mb-1">
                        Caption Starter
                      </span>
                      {d.platformCaptionStarter}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(d.id, d.platformCaptionStarter)}
                    className="tactile-spring w-full py-2 rounded-xl bg-alabaster-well hover:bg-champagne-soft text-[0.78125rem] font-semibold text-ink inline-flex items-center justify-center gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5 text-champagne" />
                    <span>{copiedId === d.id ? 'Caption Copied' : 'Copy Caption Starter'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: COLD OUTREACH GENERATOR */}
      {tab === 'outreach' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 spring-enter">
          {templates.map((tpl) => (
            <div key={tpl.id} className="studio-deck lux-card quest-board lantern-glow rounded-deck p-5 pt-6 flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-champagne font-semibold">
                    {tpl.targetType}
                  </div>
                  <span className="font-mono text-[0.65625rem] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#8B5CF6]/18 border-2 border-[#8B5CF6]/55 text-[#C4B5FD]">
                    {tpl.workPriority}
                  </span>
                </div>
                <div className="text-[0.875rem] font-bold text-ink">Subject: {tpl.subject}</div>
                <pre className="p-4 rounded-xl bg-alabaster-canvas border-2 border-[#E8C87E]/85 font-sans text-[0.8125rem] text-ink-secondary whitespace-pre-wrap leading-relaxed">
                  {tpl.body}
                </pre>
              </div>
              <button
                type="button"
                onClick={() => copyText(tpl.id, `Subject: ${tpl.subject}\n\n${tpl.body}`)}
                className="champagne-btn py-2.5 rounded-xl text-[0.8125rem] font-semibold inline-flex items-center justify-center gap-2"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedId === tpl.id ? 'Copied to Clipboard' : 'Copy Outreach Template'}</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* TAB 5: SIMULATED 48-HOUR HIRING TEST MODE */}
      {tab === 'test' && (
        <div className="space-y-4 spring-enter">
          {activeTestId && (
            <div className="studio-deck lux-card rounded-island p-5 border-[#E8C87E]/90 bg-champagne-soft/50 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Clock className="w-6 h-6 text-champagne" />
                <div>
                  <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
                    Simulated Agency Sprint Active
                  </div>
                  <div className="font-mono text-[1.625rem] font-bold text-ink leading-tight">
                    {formatCountdown(secondsLeft)}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onSubmitTestToGrader}
                  className="champagne-btn px-4 py-2.5 rounded-xl text-[0.8125rem] font-semibold inline-flex items-center gap-2"
                >
                  <Award className="w-4 h-4" />
                  <span>Submit to 0-100 Grader</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTestId(null)}
                  className="px-3.5 py-2.5 rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/85 text-[0.8125rem] font-semibold text-ink-secondary"
                >
                  Stop Timer
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {tests.map((brief) => (
              <div key={brief.id} className="studio-deck lux-card quest-board lantern-glow rounded-deck p-5 pt-6 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[0.6875rem] uppercase tracking-wider text-champagne font-semibold">
                      {brief.companyType}
                    </span>
                    <span className="font-mono text-[0.71875rem] font-semibold px-2 py-0.5 rounded-lg bg-alabaster-well text-ink">
                      {brief.durationHours}h Sprint
                    </span>
                  </div>
                  <h3 className="text-[1.0625rem] font-bold text-ink">{brief.title}</h3>
                  <p className="text-[0.84375rem] text-ink-secondary leading-relaxed">{brief.scenario}</p>
                  <ul className="space-y-1.5 pt-1 text-[0.8125rem] text-ink">
                    {brief.requirements.map((r, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-champagne font-bold">·</span>
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="p-3 rounded-xl bg-alabaster-canvas border-2 border-[#E8C87E]/85 text-[0.78125rem] text-ink-secondary">
                    <span className="font-semibold text-ink">Hiring Edge Bonus:</span>{' '}
                    {brief.bonusDifferentiator}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTestId(brief.id);
                    setSecondsLeft(brief.durationHours * 3600);
                  }}
                  className="champagne-btn py-2.5 rounded-xl text-[0.8125rem] font-semibold inline-flex items-center justify-center gap-2"
                >
                  <Timer className="w-4 h-4" />
                  <span>Start 48-Hour Countdown</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
      {/* CURATED CAREER, PORTFOLIO & OUTREACH MASTERCLASS VIDEOS */}
      <LessonVideoShelf
        videos={JOB_PLAYBOOK_VIDEOS[activeModule]}
        scope={`job-playbook:${activeModule}`}
        eyebrow="Curated Career & Marketing Masterclasses"
        heading={
          activeModule === 'motion'
            ? 'Motion Reel, Job Search & Client Marketing Playbook'
            : 'Creative Dev Portfolio, Job Search & Outreach Playbook'
        }
        subtitle="Zero-fluff videos selected for portfolio positioning, cold outreach, and landing remote roles faster."
      />
    </div>
  );
};

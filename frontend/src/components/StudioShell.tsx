import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  BookOpenCheck,
  Briefcase,
  ChevronRight,
  Code2,
  Cpu,
  Download,
  Film,
  Flame,
  FolderKanban,
  History,
  LayoutDashboard,
  Lock,
  LogOut,
  Mic,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ShieldCheck,
  Sparkles,
  Type,
  Loader2,
  Unlock,
  Upload,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { neuralVoice, VoicePlayerState } from '../lib/voicePlayer';
import { readFocusedOrActiveSection, useGlobalAutoRead } from '../lib/useAutoRead';
import { CareerModule, StudioView } from '../types/studio';

interface StudioShellProps {
  activeModule: CareerModule;
  onChangeModule: (mod: CareerModule) => void;
  activeView: StudioView;
  onChangeView: (view: StudioView) => void;
  railCollapsed: boolean;
  onToggleRail: () => void;
  hireabilityScore: number;
  streakDays: number;
  phaseProgressPct: number;
  activeBreadcrumb: string;
  onOpenCommandPalette: () => void;
  onOpenGlossary: (tab?: 'glossary' | 'tools') => void;
  onOpenSensei: () => void;
  savedReviewsCount: number;
  platformMode: 'macos' | 'windows';
  strictProgression: boolean;
  macSkipForward: boolean;
  onToggleMacSkipForward: () => void;
  safeMode: boolean;
  onToggleSafeMode: () => void;
  hostedWeb: boolean;
  onExportProgress: () => void;
  onImportProgressFile: (file: File) => void;
  passcodeRequired?: boolean;
  onLogout?: () => void;
  lockedViews: StudioView[];
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: StudioView;
  label: string;
  subtitle: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'overview',
    label: 'Overview Dashboard',
    subtitle: 'Readiness & next sprint',
    icon: <LayoutDashboard className="w-[18px] h-[18px]" />,
  },
  {
    id: 'curriculum',
    label: 'Curriculum',
    subtitle: '6 Phases · Ground-Up Lessons',
    icon: <BookOpen className="w-[18px] h-[18px]" />,
  },
  {
    id: 'tools',
    label: 'Tools & Live Apps',
    subtitle: 'Figma · Rive · Labs · Setup',
    icon: <Wrench className="w-[18px] h-[18px]" />,
  },
  {
    id: 'portfolio',
    label: 'Portfolio Blueprint',
    subtitle: 'Archetypes & Case Studies',
    icon: <FolderKanban className="w-[18px] h-[18px]" />,
  },
  {
    id: 'grader',
    label: 'AI Portfolio Grader',
    subtitle: 'Strict 100/100 Pass Bar',
    icon: <Award className="w-[18px] h-[18px]" />,
  },
  {
    id: 'interview',
    label: 'Live AI Interview',
    subtitle: 'Whisper Voice · 0-100 Grade',
    icon: <Mic className="w-[18px] h-[18px]" />,
  },
  {
    id: 'ai_arsenal',
    label: 'AI Copilots (30)',
    subtitle: '30 Cloud AI Pro Tools',
    icon: <Sparkles className="w-[18px] h-[18px]" />,
  },
  {
    id: 'jobs',
    label: 'Job & Outreach Engine',
    subtitle: 'Remote-First · Clips · Tests',
    icon: <Briefcase className="w-[18px] h-[18px]" />,
  },
  {
    id: 'reviews',
    label: 'Saved Reviews',
    subtitle: 'v1 -> v2 -> v3 History',
    icon: <History className="w-[18px] h-[18px]" />,
  },
];

export const StudioShell: React.FC<StudioShellProps> = ({
  activeModule,
  onChangeModule,
  activeView,
  onChangeView,
  railCollapsed,
  onToggleRail,
  hireabilityScore,
  streakDays,
  phaseProgressPct,
  activeBreadcrumb,
  onOpenCommandPalette,
  onOpenGlossary,
  onOpenSensei,
  savedReviewsCount,
  platformMode,
  macSkipForward,
  onToggleMacSkipForward,
  safeMode,
  onToggleSafeMode,
  hostedWeb,
  onExportProgress,
  onImportProgressFile,
  passcodeRequired = false,
  onLogout,
  lockedViews,
  children,
}) => {
  const isCertified = hireabilityScore === 100;
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const [voiceState, setVoiceState] = useState<VoicePlayerState>(() => neuralVoice.getState());
  useEffect(() => neuralVoice.subscribe(setVoiceState), []);

  const navListRef = useRef<HTMLDivElement | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  useGlobalAutoRead(mainRef);
  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
    neuralVoice.stop();
  }, [activeView, activeModule]);
  // Floating Sensei pill dims/shrinks while the main stage scrolls so it
  // never fights content mid-scroll; restores shortly after scrolling stops.
  const [pillDimmed, setPillDimmed] = useState(false);
  useEffect(() => {
    const el = mainRef.current;
    if (!el) return;
    let timer = 0;
    const onScroll = () => {
      setPillDimmed(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setPillDimmed(false), 800);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', onScroll);
      window.clearTimeout(timer);
    };
  }, []);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState<{ top: number; height: number; ready: boolean }>({
    top: 0,
    height: 44,
    ready: false,
  });

  // Text size controller: scales root font-size so every rem-based size in
  // the app grows/shrinks together; persisted across launches.
  const FONT_SCALES = [
    { id: 'S', label: 'Small', scale: 0.9375 },
    { id: 'M', label: 'Medium', scale: 1 },
    { id: 'L', label: 'Large', scale: 1.125 },
    { id: 'XL', label: 'Extra large', scale: 1.25 },
  ] as const;
  const [fontScale, setFontScale] = useState<number>(() => {
    try {
      const saved = parseFloat(localStorage.getItem('gmni_prism_font_scale') || '1');
      return [0.9375, 1, 1.125, 1.25].includes(saved) ? saved : 1;
    } catch {
      return 1;
    }
  });
  useEffect(() => {
    document.documentElement.style.fontSize = `${16 * fontScale}px`;
    document.documentElement.style.setProperty('--ui-font-scale', String(fontScale));
    try {
      localStorage.setItem('gmni_prism_font_scale', String(fontScale));
    } catch {
      /* storage unavailable; scale still applies for this session */
    }
  }, [fontScale]);

  // Goal-gradient: next rank + XP remaining, always visible in the rail.
  const RANK_LADDER = [
    { at: 40, name: 'C-RANK' },
    { at: 65, name: 'B-RANK' },
    { at: 85, name: 'A-RANK' },
    { at: 100, name: 'S-RANK' },
  ];
  const nextRank = RANK_LADDER.find((r) => hireabilityScore < r.at);

  useLayoutEffect(() => {
    const updatePill = () => {
      const listEl = navListRef.current;
      const activeBtn = btnRefs.current[activeView];
      if (!listEl || !activeBtn) return;
      const listRect = listEl.getBoundingClientRect();
      const btnRect = activeBtn.getBoundingClientRect();
      setIndicator({
        top: btnRect.top - listRect.top + listEl.scrollTop,
        height: btnRect.height,
        ready: true,
      });
    };
    updatePill();
    const ro = new ResizeObserver(updatePill);
    if (navListRef.current) ro.observe(navListRef.current);
    return () => ro.disconnect();
  }, [activeView, railCollapsed, lockedViews]);

  return (
    <div className="alabaster-stage relative h-[100dvh] w-screen overflow-hidden flex p-3.5 gap-3.5 select-none">
      {/* Full-width top drag strip: grab anywhere along the top edge to move the window */}
      <div aria-hidden="true" className="window-drag fixed top-0 left-0 right-0 h-3.5 z-50" />
      {/* DEEP-VIOLET LIQUID-GLASS LEFT RAIL (dark anchor) */}
      <aside
        className={`rail-main glass-rail lux-card rounded-island flex flex-col justify-between shrink-0 transition-[width] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          railCollapsed ? 'w-[74px]' : 'w-[248px]'
        }`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          {/* Brand Header */}
          <div className="window-drag pt-7 pb-3.5 px-3.5 flex items-center justify-between gap-2 border-b border-[#E8C87E]/25">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#C4B5FD] via-[#8B5CF6] to-[#6D28D9] p-[1px] shadow-[0_0_20px_-4px_rgba(139,92,246,0.7)] shrink-0">
                <div className="w-full h-full rounded-[11px] bg-[#1B112E] flex items-center justify-center font-mono text-[0.9375rem] font-bold text-[#DDD6FE]">
                  ♊
                </div>
              </div>
              {!railCollapsed && (
                <div className="min-w-0">
                  <div className="font-display font-bold text-[0.96875rem] tracking-tight text-ink truncate leading-tight">
                    GMNI PRSM
                  </div>
                  <div className="brand-sub font-mono text-[0.625rem] uppercase tracking-[0.06em] leading-[1.25] text-[#C4B5FD] font-semibold mt-0.5">
                    Design/Developer Mastery Accelerator
                  </div>
                </div>
              )}
            </div>
            {!railCollapsed && (
              <button
                type="button"
                onClick={onToggleRail}
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
                className="app-no-drag p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-white/[0.06] transition-colors"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Nav Links with Shared-Element Spring-Gliding Active Pill */}
          <nav ref={navListRef} className="relative flex-1 overflow-y-auto p-2.5 space-y-1">
            {indicator.ready && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-2.5 right-2.5 rounded-xl bg-[#8B5CF6]/[0.13] border-2 border-[#E8C87E]/[0.45] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_10px_24px_-14px_rgba(139,92,246,0.65)] transition-[transform,height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  transform: `translate3d(0, ${indicator.top - 10}px, 0)`,
                  height: `${indicator.height}px`,
                }}
              >
                <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-full bg-[#8B5CF6] shadow-[0_0_14px_#8B5CF6]" />
              </div>
            )}

            {NAV_ITEMS.map((item) => {
              const active = activeView === item.id;
              const locked = lockedViews.includes(item.id);
              const lockHint =
                item.id === 'ai_arsenal'
                  ? 'Complete Phase 1 and Phase 2 lessons in order to unlock AI Copilots'
                  : item.id === 'interview'
                  ? 'Complete all 6 curriculum phases in order to unlock Live AI Voice Interview'
                  : item.id === 'portfolio'
                  ? 'Complete all 6 curriculum phases in order to unlock Portfolio Blueprint'
                  : item.id === 'grader'
                  ? 'Complete all 6 curriculum phases in order to unlock the AI Portfolio Grader'
                  : item.id === 'jobs'
                  ? 'Hit 100/100 on all portfolio deliverables to unlock the Job & Outreach Engine'
                  : 'Complete all 6 curriculum phases in order to unlock';
              return (
                <button
                  key={item.id}
                  ref={(el) => {
                    btnRefs.current[item.id] = el;
                  }}
                  type="button"
                  disabled={locked}
                  aria-current={active ? 'page' : undefined}
                  aria-label={locked ? `${item.label} (locked: ${lockHint})` : item.label}
                  onClick={() => !locked && onChangeView(item.id)}
                  title={locked ? lockHint : railCollapsed ? item.label : `${item.label} — ${item.subtitle}`}
                  className={`relative z-10 tactile-spring w-full flex items-center ${
                    railCollapsed ? 'justify-center px-0 py-2.5' : 'justify-between px-3 py-2.5'
                  } rounded-xl border-2 border-transparent text-left ${
                    locked
                      ? 'text-[#C4B5FD]/75 opacity-55 cursor-not-allowed'
                      : active
                      ? 'text-ink'
                      : 'text-ink-secondary hover:bg-white/[0.045] hover:text-ink'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className={active ? 'text-[#C4B5FD]' : 'text-ink-muted'}>
                      {locked ? <Lock className="w-[17px] h-[17px]" /> : item.icon}
                    </span>
                    {!railCollapsed && (
                      <span className="min-w-0">
                        <span className="block text-[0.84375rem] font-semibold leading-snug break-words">
                          {item.label}
                        </span>
                        <span className="nav-subtitle block text-[0.6875rem] leading-snug text-ink-muted break-words mt-0.5">
                          {locked ? 'Locked (Complete prior step)' : item.subtitle}
                        </span>
                      </span>
                    )}
                  </span>
                  {!railCollapsed && !locked && item.id === 'reviews' && savedReviewsCount > 0 && (
                    <span className="font-mono text-[0.6875rem] font-semibold px-1.5 py-0.5 rounded-md bg-white/[0.08] border-2 border-[#E8C87E]/85 text-ink-secondary">
                      {savedReviewsCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Rail Footer: Player Rank XP Bar */}
        <div className="p-2.5 border-t border-[#E8C87E]/20 space-y-2">
          {railCollapsed ? (
            <button
              type="button"
              onClick={onToggleRail}
              title="Expand sidebar"
              aria-label="Expand sidebar"
              className="w-full py-2 flex items-center justify-center rounded-xl text-ink-muted hover:text-ink hover:bg-white/[0.06] transition-colors"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          ) : (
            <div className={`lux-card rounded-xl bg-white/[0.07] border-2 border-[#E8C87E]/85 p-3.5 shadow-inner ${isCertified ? 'celebrate' : ''}`}>
              <div className="flex items-center justify-between text-[0.6875rem] font-mono uppercase tracking-wider">
                <span className="text-ink-muted inline-flex items-center gap-2"><span className="rank-letter-big" aria-hidden="true">{hireabilityScore === 100 ? 'S' : hireabilityScore >= 85 ? 'A' : hireabilityScore >= 65 ? 'B' : hireabilityScore >= 40 ? 'C' : 'R'}</span><span>Player<br/>Rank</span></span>
                <span className="rank-gem font-bold px-2 py-0.5 rounded-md text-[0.625rem] tracking-wider">
                  {hireabilityScore === 100
                    ? 'S-RANK · MAX'
                    : hireabilityScore >= 85
                    ? 'A-RANK'
                    : hireabilityScore >= 65
                    ? 'B-RANK'
                    : hireabilityScore >= 40
                    ? 'C-RANK'
                    : 'ROOKIE'}
                </span>
              </div>
              <div className="mt-2 h-2.5 rounded-full bg-[#5A4780]/40 overflow-hidden border-2 border-[#E8C87E]/85" role="progressbar" aria-label="Player Rank XP" aria-valuemin={0} aria-valuemax={100} aria-valuenow={hireabilityScore}>
                <div
                  className="h-full rounded-full prism-bar transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(5, hireabilityScore))}%` }}
                />
              </div>
              <div className="mt-2 flex gap-1" aria-hidden="true">
                {Array.from({ length: 10 }).map((_, i) => (
                  <span key={i} className={`xp-pip ${hireabilityScore >= (i + 1) * 10 ? 'xp-pip-on' : ''}`} />
                ))}
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[0.6875rem] font-mono text-ink-secondary">
                <span>XP {hireabilityScore}/100</span>
                <span className="text-[#E8C87E]">
                  {isCertified
                    ? 'HIRE-READY ★'
                    : nextRank
                    ? `${nextRank.at - hireabilityScore} XP to ${nextRank.name}`
                    : ''}
                </span>
              </div>
              <div className="mt-2.5 pt-2 border-t border-[#E8C87E]/25 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onExportProgress}
                  title="Download a JSON backup of your progress"
                  className="flex-1 min-h-[1.9rem] py-1 px-2 rounded-lg bg-[#2E2247] hover:bg-[#3A2B52] border border-[#E8C87E]/65 text-[0.6875rem] font-mono font-semibold text-[#F0D49A] inline-flex items-center justify-center gap-1"
                >
                  <Download className="w-3 h-3" />
                  <span>Backup</span>
                </button>
                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  title="Restore progress from a saved JSON backup"
                  className="flex-1 min-h-[1.9rem] py-1 px-2 rounded-lg bg-[#2E2247] hover:bg-[#3A2B52] border border-[#E8C87E]/65 text-[0.6875rem] font-mono font-semibold text-ink-secondary hover:text-ink inline-flex items-center justify-center gap-1"
                >
                  <Upload className="w-3 h-3" />
                  <span>Restore</span>
                </button>
                <input
                  ref={importInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onImportProgressFile(file);
                    e.currentTarget.value = '';
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* RIGHT MAIN COLUMN: 2-TIER IVORY-GLASS TOP BAR (window drag region) + FLOATING STAGE */}
      <div className="flex-1 min-w-0 flex flex-col gap-3 overflow-hidden">
        <header className="window-drag glass-island lux-card rounded-island px-4 py-2.5 flex flex-col gap-2.5 shrink-0">
          {/* TIER 1: Module Switcher + Platform Toggle + Candidate Score + Streak */}
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="app-no-drag inline-flex items-center p-1 lux-card rounded-2xl bg-[#2E2247] border-2 border-[#E8C87E]/85">
              <button
                type="button"
                onClick={() => onChangeModule('motion')}
                aria-pressed={activeModule === 'motion'}
                title="Motion and Paid-Ad Designer track"
                className={`tactile-spring flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-[0.8125rem] font-semibold ${
                  activeModule === 'motion'
                    ? 'bg-[#4A3866] text-ink shadow-sm border-2 border-[#8B5CF6]/60'
                    : 'text-ink-secondary hover:text-ink border-2 border-transparent'
                }`}
              >
                <Film
                  className={`w-3.5 h-3.5 ${
                    activeModule === 'motion' ? 'text-[#C4B5FD]' : 'text-ink-muted'
                  }`}
                />
                <span>Motion &amp; Paid-Ad Designer</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeModule('creative_dev')}
                aria-pressed={activeModule === 'creative_dev'}
                title="Creative Developer track"
                className={`tactile-spring flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-[0.8125rem] font-semibold ${
                  activeModule === 'creative_dev'
                    ? 'bg-[#4A3866] text-ink shadow-sm border-2 border-[#8B5CF6]/60'
                    : 'text-ink-secondary hover:text-ink border-2 border-transparent'
                }`}
              >
                <Code2
                  className={`w-3.5 h-3.5 ${
                    activeModule === 'creative_dev' ? 'text-[#C4B5FD]' : 'text-ink-muted'
                  }`}
                />
                <span>Creative Developer</span>
              </button>
            </div>

            <div className="app-no-drag flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={onToggleSafeMode}
                aria-pressed={safeMode}
                title="2015 / Low-Power PC Safe Mode: disables heavy CSS blur, continuous GPU animations, and eager video preloading."
                className={`tactile-spring inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 text-[0.71875rem] font-mono font-semibold whitespace-nowrap ${
                  safeMode
                    ? 'bg-[#1F4A3A] border-emerald-400/80 text-emerald-200'
                    : 'bg-[#4A3866] border-[#E8C87E]/85 text-ink-secondary hover:border-[#E8C87E]/95'
                }`}
              >
                {safeMode ? (
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                ) : (
                  <Cpu className="w-3.5 h-3.5 text-[#C4B5FD]" />
                )}
                <span>{safeMode ? 'Safe Mode: ON' : 'Safe Mode: OFF'}</span>
              </button>

              {hostedWeb && (
                <div className="hidden 2xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border-2 bg-[#1F4A3A] border-emerald-400/70 text-emerald-200 text-[0.6875rem] font-mono font-semibold">
                  <span>Web · Zero Install</span>
                </div>
              )}

              {passcodeRequired && onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  title="Lock / Sign Out"
                  aria-label="Lock session"
                  className="tactile-spring inline-flex items-center justify-center px-2.5 py-1.5 rounded-full border-2 bg-[#4A3866] border-[#E8C87E]/85 text-ink-secondary hover:text-ink"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              )}

              {platformMode === 'macos' ? (
                <button
                  type="button"
                  onClick={onToggleMacSkipForward}
                  aria-pressed={macSkipForward}
                  title="macOS option: toggle Skip Forward ON to jump anywhere freely, or OFF to follow strict sequential lock"
                  className={`tactile-spring inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 text-[0.71875rem] font-mono font-semibold whitespace-nowrap ${
                    macSkipForward
                      ? 'champagne-pill shadow-sm'
                      : 'bg-[#4A3866] border-[#E8C87E]/85 text-ink-secondary hover:border-[#E8C87E]/95'
                  }`}
                >
                  {macSkipForward ? (
                    <Unlock className="w-3 h-3 text-[#C4B5FD]" />
                  ) : (
                    <Lock className="w-3 h-3 text-ink-muted" />
                  )}
                  <span>{macSkipForward ? 'Skip Forward: ON' : 'Sequential Mode'}</span>
                </button>
              ) : (
                <div className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border-2 bg-[#4A3866] border-[#E8C87E]/85 text-ink-secondary text-[0.71875rem] font-mono font-semibold">
                  <Lock className="w-3 h-3 text-ink-muted" />
                  <span>Windows · Sequential Lock</span>
                </div>
              )}

              <button
                type="button"
                disabled={lockedViews.includes('grader')}
                title={
                  lockedViews.includes('grader')
                    ? 'Locked: complete all 6 curriculum phases in order to unlock the grader'
                    : 'Open the AI Portfolio Grader'
                }
                onClick={() => !lockedViews.includes('grader') && onChangeView('grader')}
                className={`tactile-spring flex items-center gap-2 px-3 py-1.5 rounded-full border-2 text-[0.78125rem] font-semibold whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed ${
                  isCertified
                    ? 'champagne-pill shadow-sm celebrate'
                    : 'bg-[#4A3866] border-[#E8C87E]/85 text-ink hover:border-[#E8C87E]/95'
                }`}
              >
                <Award className="w-3.5 h-3.5 text-[#C4B5FD]" />
                <span>Candidate Score:</span>
                <span className="font-mono font-bold text-ink">{hireabilityScore}/100</span>
              </button>

              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#4A3866] border-2 border-[#E8C87E]/85 text-[0.78125rem] font-semibold text-ink-secondary" title={`${streakDays}-day learning streak`}>
                <Flame className="w-3.5 h-3.5 text-[#DC2626] drop-shadow-[0_0_6px_rgba(220,38,38,0.8)]" />
                <span className="font-mono">{streakDays}d</span>
                <span className="hidden sm:inline text-ink-muted font-normal">streak</span>
              </div>

              {/* Text size: S / M / L / XL, live preview, persisted */}
              <div
                className="inline-flex items-center gap-0.5 p-1 rounded-full bg-[#2E2247] border-2 border-[#E8C87E]/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]"
                role="group"
                aria-label="Text size"
              >
                <Type className="w-3.5 h-3.5 text-[#F0D49A] ml-1.5 mr-0.5" aria-hidden="true" />
                {FONT_SCALES.map((opt) => {
                  const selected = fontScale === opt.scale;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFontScale(opt.scale)}
                      aria-pressed={selected}
                      title={`Text size: ${opt.label}`}
                      aria-label={`Text size ${opt.label}`}
                      className={`tactile-spring min-w-[2rem] px-1.5 py-1 rounded-full font-mono font-bold leading-none ${
                        opt.id === 'S'
                          ? 'text-[0.625rem]'
                          : opt.id === 'M'
                          ? 'text-[0.6875rem]'
                          : opt.id === 'L'
                          ? 'text-[0.75rem]'
                          : 'text-[0.8125rem]'
                      } ${
                        selected
                          ? 'bg-[#8B5CF6] text-white border-2 border-[#E8C87E]/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_0_14px_-4px_rgba(234,179,8,0.55)]'
                          : 'text-ink-muted border-2 border-transparent hover:text-ink hover:bg-[#F0D49A]/[0.05]'
                      }`}
                    >
                      {opt.id}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* TIER 2: Breadcrumb + Phase Progress + Prism Sensei + Glossary & Tools + Cmd+K */}
          <div className="flex items-center justify-between flex-wrap gap-2.5 pt-2 border-t border-[#E8C87E]/38">
            <div className="flex items-center gap-2 text-[0.78125rem] min-w-0">
              <span className="font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
                {activeModule === 'motion' ? 'Track 01' : 'Track 02'}
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-ink-muted shrink-0" />
              <span className="font-semibold text-ink truncate">{activeBreadcrumb}</span>
              <div className="hidden md:flex items-center gap-2 ml-3 pl-3 border-l border-[#E8C87E]/85">
                <span className="text-[0.6875rem] font-mono text-ink-muted">Curriculum</span>
                <div className="w-24 h-2 rounded-full bg-alabaster-canvas overflow-hidden border-2 border-[#E8C87E]/85" role="progressbar" aria-label="Curriculum progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={phaseProgressPct}>
                  <div
                    className="h-full rounded-full prism-bar transition-all duration-300"
                    style={{ width: `${phaseProgressPct}%` }}
                  />
                </div>
                <span className="text-[0.6875rem] font-mono font-semibold text-ink-secondary">
                  {phaseProgressPct}%
                </span>
              </div>
            </div>

            <div className="flex flex-1 flex-wrap items-center justify-end gap-2 min-w-0">
              <button
                type="button"
                onClick={() => {
                  const nowEnabled = neuralVoice.toggleEnabled();
                  if (nowEnabled) {
                    readFocusedOrActiveSection(mainRef.current);
                  }
                }}
                aria-pressed={voiceState.enabled}
                title={
                  voiceState.isSpeaking
                    ? 'Click to stop anime voice reader and mute Auto Reader'
                    : voiceState.enabled
                    ? 'Anime Auto Reader is ON (hover any lesson card to listen). Click to turn OFF.'
                    : 'Anime Auto Reader is OFF. Click to turn ON.'
                }
                className={`tactile-spring inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border-2 text-[0.75rem] font-semibold transition-colors ${
                  voiceState.isSpeaking || voiceState.isLoading
                    ? 'bg-[#8B5CF6]/30 border-[#E8C87E] text-[#F0D49A]'
                    : voiceState.enabled
                    ? 'bg-[#8B5CF6]/20 border-[#E8C87E]/85 text-[#F0D49A]'
                    : 'bg-[#4D2A24] border-red-500/45 text-red-200'
                }`}
              >
                {voiceState.isLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C4B5FD]" />
                ) : voiceState.isSpeaking ? (
                  <VolumeX className="w-3.5 h-3.5 text-red-300" />
                ) : voiceState.enabled ? (
                  <Volume2 className="w-3.5 h-3.5 text-[#C4B5FD]" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-red-300" />
                )}
                <span>
                  {voiceState.needsUnlock
                    ? 'Click to Unlock Voice'
                    : voiceState.isLoading
                    ? 'Loading Voice...'
                    : voiceState.isSpeaking
                    ? 'Stop Reader'
                    : voiceState.enabled
                    ? 'Voice Reader: ON'
                    : 'Voice Reader: OFF'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onOpenGlossary('glossary')}
                title="Plain-English glossary and software directory"
                className="tactile-spring inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-champagne-soft/80 border-2 border-[#E8C87E]/90 text-[0.75rem] font-semibold text-[#C4B5FD] hover:brightness-110"
              >
                <BookOpenCheck className="w-3.5 h-3.5 text-champagne" />
                <span>Glossary &amp; Tools</span>
              </button>

              <button
                type="button"
                onClick={onOpenCommandPalette}
                title={`Jump to any lesson, term, or action (${platformMode === 'windows' ? 'Ctrl+K' : 'Cmd+K'})`}
                aria-label="Open command palette"
                className="tactile-spring studio-well flex flex-1 items-center justify-between gap-4 px-3.5 py-1.5 rounded-xl text-[0.78125rem] text-ink-muted hover:text-ink hover:border-[#E8C87E]/95 min-w-[190px] max-w-[380px]"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Search className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                  <span className="truncate">Jump to lesson, term...</span>
                </span>
                <kbd className="kbd px-1.5 py-0.5 text-[0.6875rem] font-semibold">
                  {platformMode === 'windows' ? 'Ctrl+K' : '⌘K'}
                </kbd>
              </button>
            </div>
          </div>
        </header>

        {/* FLOATING MAIN CONTENT ISLAND WITH MVTTGPT 1.5PX VIOLET RIM GLOW */}
        <main ref={mainRef} data-autoread-scope="main" className="relative glass-island lux-card rounded-island flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-6 sm:p-8 select-text">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-6 right-6 h-[1.5px] rounded-full"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(232, 200, 126, 0.55) 32%, rgba(167, 139, 250, 0.65) 50%, rgba(232, 200, 126, 0.55) 68%, transparent 100%)',
            }}
          />
          <div key={activeView} className="spring-enter stagger max-w-[1440px] mx-auto min-w-0 pb-16">{children}</div>
        </main>
      </div>

      {/* FLOATING ALWAYS-ACCESSIBLE PRISM SENSEI AI LAUNCHER */}
      <button
        type="button"
        onClick={onOpenSensei}
        title="Ask Prism Sensei AI Mentor (Cmd+J / Ctrl+J)"
        className={`champagne-btn gemini-pill fixed bottom-5 right-5 z-40 h-11 inline-flex items-center gap-2 px-4 rounded-full text-[0.8125rem] font-semibold shadow-float transition-all duration-300 hover:opacity-100 hover:scale-100 focus-visible:opacity-100 focus-visible:scale-100 ${
          pillDimmed ? 'opacity-55 scale-[0.94] translate-y-0.5' : 'opacity-100 scale-100'
        }`}
      >
        <Sparkles className="w-4 h-4" />
        <span>Prism Sensei</span>
      </button>
    </div>
  );
};

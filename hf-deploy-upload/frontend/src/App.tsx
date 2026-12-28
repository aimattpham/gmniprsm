import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { OverviewDashboard } from './components/OverviewDashboard';
import { PasscodeGate } from './components/PasscodeGate';
import { StudioErrorBoundary } from './components/StudioErrorBoundary';
import { StudioShell } from './components/StudioShell';

const CommandPalette = lazy(() =>
  import('./components/CommandPalette').then((m) => ({ default: m.CommandPalette }))
);
const CurriculumStudio = lazy(() =>
  import('./components/CurriculumStudio').then((m) => ({ default: m.CurriculumStudio }))
);
const GlossaryDrawer = lazy(() =>
  import('./components/GlossaryDrawer').then((m) => ({ default: m.GlossaryDrawer }))
);
const JobCommandCenter = lazy(() =>
  import('./components/JobCommandCenter').then((m) => ({ default: m.JobCommandCenter }))
);
const LiveInterviewStudio = lazy(() =>
  import('./components/LiveInterviewStudio').then((m) => ({ default: m.LiveInterviewStudio }))
);
const AIArsenalStudio = lazy(() =>
  import('./components/AIArsenalStudio').then((m) => ({ default: m.AIArsenalStudio }))
);
const PortfolioBlueprint = lazy(() =>
  import('./components/PortfolioBlueprint').then((m) => ({ default: m.PortfolioBlueprint }))
);
const PortfolioGrader = lazy(() =>
  import('./components/PortfolioGrader').then((m) => ({ default: m.PortfolioGrader }))
);
const PrismSenseiDrawer = lazy(() =>
  import('./components/PrismSenseiDrawer').then((m) => ({ default: m.PrismSenseiDrawer }))
);
const SavedReviewsView = lazy(() =>
  import('./components/SavedReviewsView').then((m) => ({ default: m.SavedReviewsView }))
);
const StudioToolsLab = lazy(() =>
  import('./components/StudioToolsLab').then((m) => ({ default: m.StudioToolsLab }))
);
import {
  CREATIVE_DEV_DELIVERABLES,
  CREATIVE_DEV_PHASES,
} from './data/creativeDevCurriculum';
import {
  MOTION_DELIVERABLES,
  MOTION_PHASES,
} from './data/motionCurriculum';
import {
  exportProgressBackup,
  fetchAuthStatus,
  fetchBackendProgress,
  fetchRuntimePlatform,
  importProgressBackup,
  loadLocalProgress,
  logoutPasscode,
  syncProgressToBackend,
} from './lib/api';
import {
  applySafeModeToDom,
  loadSafeMode,
  saveSafeMode,
} from './lib/lowPowerMode';
import {
  CareerModule,
  GradeReport,
  JobApplicationItem,
  PortfolioProjectDraft,
  StudioProgressState,
  StudioView,
} from './types/studio';

export default function App() {
  const [activeModule, setActiveModule] = useState<CareerModule>('motion');
  const [activeView, setActiveView] = useState<StudioView>('overview');
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [glossaryTab, setGlossaryTab] = useState<'glossary' | 'tools'>('glossary');
  const [glossaryQuery, setGlossaryQuery] = useState('');
  const [senseiOpen, setSenseiOpen] = useState(false);
  const [senseiPrefill, setSenseiPrefill] = useState<string | null>(null);
  const [progress, setProgress] = useState<StudioProgressState>(() => loadLocalProgress());
  const [platformMode, setPlatformMode] = useState<'macos' | 'windows'>('macos');
  const [hostedWeb, setHostedWeb] = useState<boolean>(false);
  const [safeMode, setSafeMode] = useState<boolean>(() => loadSafeMode());
  const [authChecked, setAuthChecked] = useState<boolean>(false);
  const [passcodeRequired, setPasscodeRequired] = useState<boolean>(false);
  const [authenticated, setAuthenticated] = useState<boolean>(true);
  const [macSkipForward, setMacSkipForward] = useState<boolean>(true);
  const [hasAfterEffects, setHasAfterEffects] = useState<boolean>(() => {
    try {
      return localStorage.getItem('gmni_has_after_effects_v1') === '1';
    } catch {
      return false;
    }
  });
  const [labModeTrigger, setLabModeTrigger] = useState<{
    mode: 'embedded' | 'motion' | 'code' | 'ae_guide';
    nonce: number;
  }>({ mode: 'embedded', nonce: 0 });

  useEffect(() => {
    try {
      localStorage.setItem('gmni_has_after_effects_v1', hasAfterEffects ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [hasAfterEffects]);

  const openAeVisualGuide = () => {
    setLabModeTrigger((prev) => ({ mode: 'ae_guide', nonce: prev.nonce + 1 }));
    setActiveView('tools');
  };

  const strictProgression = platformMode === 'windows' ? true : !macSkipForward;

  const phases = activeModule === 'motion' ? MOTION_PHASES : CREATIVE_DEV_PHASES;
  const deliverables =
    activeModule === 'motion' ? MOTION_DELIVERABLES : CREATIVE_DEV_DELIVERABLES;

  const [selectedLessonId, setSelectedLessonId] = useState<string>(MOTION_PHASES[0].lessons[0].id);
  const [selectedDeliverableId, setSelectedDeliverableId] = useState<string>(
    MOTION_DELIVERABLES[0].id
  );

  useEffect(() => {
    applySafeModeToDom(safeMode);
    saveSafeMode(safeMode);
  }, [safeMode]);

  useEffect(() => {
    const onAuthReq = () => {
      setPasscodeRequired(true);
      setAuthenticated(false);
    };
    window.addEventListener('gmni-auth-required', onAuthReq);
    return () => window.removeEventListener('gmni-auth-required', onAuthReq);
  }, []);

  useEffect(() => {
    let active = true;
    const initAuthAndPlatform = async () => {
      const info = await fetchRuntimePlatform();
      if (!active) return;
      setPlatformMode(info.platform);
      setHostedWeb(info.hostedWeb);
      setPasscodeRequired(info.passcodeRequired);

      const auth = await fetchAuthStatus();
      if (!active) return;
      if (auth) {
        setPasscodeRequired(auth.required);
        setAuthenticated(!auth.required || auth.authenticated);
      } else {
        setAuthenticated(true);
      }
      setAuthChecked(true);
    };
    void initAuthAndPlatform();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!authChecked || (passcodeRequired && !authenticated)) return;
    void fetchBackendProgress().then((res) => {
      if (!res) return;
      setProgress((prev) => {
        const remote = res.state || {};
        const remoteReports = res.grade_reports || [];
        const mergedReportsMap = new Map<string, GradeReport>();
        for (const r of [...remoteReports, ...prev.gradeReports]) {
          mergedReportsMap.set(r.id, r);
        }
        const mergedReports = Array.from(mergedReportsMap.values()).sort((a, b) =>
          (b.created_at || '').localeCompare(a.created_at || '')
        );

        const localTs = prev.updatedAt ? Date.parse(prev.updatedAt) : 0;
        const remoteTs = remote.updatedAt ? Date.parse(remote.updatedAt) : 0;
        const remoteIsNewer = remoteTs > localTs;

        const completedLessonIds = remoteIsNewer
          ? Array.from(new Set([...(remote.completedLessonIds || []), ...prev.completedLessonIds]))
          : Array.from(new Set([...prev.completedLessonIds, ...(remote.completedLessonIds || [])]));
        const completedDemoPrompts = remoteIsNewer
          ? Array.from(new Set([...(remote.completedDemoPrompts || []), ...prev.completedDemoPrompts]))
          : Array.from(new Set([...prev.completedDemoPrompts, ...(remote.completedDemoPrompts || [])]));

        const merged: StudioProgressState = {
          ...prev,
          ...(remoteIsNewer ? remote : {}),
          completedLessonIds,
          completedDemoPrompts,
          portfolioDrafts: remoteIsNewer
            ? { ...prev.portfolioDrafts, ...(remote.portfolioDrafts || {}) }
            : { ...(remote.portfolioDrafts || {}), ...prev.portfolioDrafts },
          jobApplications: remoteIsNewer
            ? remote.jobApplications || prev.jobApplications
            : prev.jobApplications.length > 0
            ? prev.jobApplications
            : remote.jobApplications || [],
          streakDays: Math.max(prev.streakDays || 1, Number(remote.streakDays || 1)),
          gradeReports: mergedReports,
          updatedAt:
            remoteTs > localTs ? remote.updatedAt : prev.updatedAt || remote.updatedAt,
        };

        if (localTs > remoteTs) {
          void syncProgressToBackend(merged);
        }
        return merged;
      });
    });
  }, [authChecked, passcodeRequired, authenticated]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setSenseiOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // MvttGPT-style live cursor-tracking specular glass sheen (--mx / --my)
  useEffect(() => {
    if (safeMode) return;
    let rafId = 0;
    let lastTarget: HTMLElement | null = null;
    let lastX = 0;
    let lastY = 0;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const onPointerMove = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.(
        '.lux-card, .studio-deck, .prism-card'
      ) as HTMLElement | null;
      if (!el) return;
      lastTarget = el;
      lastX = e.clientX;
      lastY = e.clientY;
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        if (!lastTarget) return;
        const rect = lastTarget.getBoundingClientRect();
        lastTarget.style.setProperty('--mx', `${Math.round(lastX - rect.left)}px`);
        lastTarget.style.setProperty('--my', `${Math.round(lastY - rect.top)}px`);
      });
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [safeMode]);

  const openGlossary = (tab: 'glossary' | 'tools' = 'glossary', initialQuery = '') => {
    setGlossaryTab(tab);
    setGlossaryQuery(initialQuery);
    setGlossaryOpen(true);
  };

  const openSensei = (prompt?: string) => {
    if (prompt) setSenseiPrefill(prompt);
    setSenseiOpen(true);
  };

  const updateProgress = (updater: (prev: StudioProgressState) => StudioProgressState) => {
    setProgress((prev) => {
      const next: StudioProgressState = {
        ...updater(prev),
        updatedAt: new Date().toISOString(),
      };
      void syncProgressToBackend(next);
      return next;
    });
  };

  const handleJumpToAnyLesson = (lessonId: string) => {
    const cleanId = lessonId.trim().toLowerCase();
    const targetMod: CareerModule = cleanId.startsWith('cd-') ? 'creative_dev' : 'motion';
    const targetPhases = targetMod === 'motion' ? MOTION_PHASES : CREATIVE_DEV_PHASES;
    const targetLessons = targetPhases.flatMap((p) => p.lessons);
    let resolvedId = targetLessons.some((l) => l.id === cleanId)
      ? cleanId
      : targetLessons[0].id;
    if (strictProgression) {
      let targetUnlocked: string[] = [];
      for (const l of targetLessons) {
        targetUnlocked.push(l.id);
        if (!progress.completedLessonIds.includes(l.id)) break;
      }
      if (!targetUnlocked.includes(resolvedId)) {
        resolvedId = targetUnlocked[targetUnlocked.length - 1] || targetLessons[0].id;
      }
    }
    if (targetMod !== activeModule) {
      setActiveModule(targetMod);
      const nextDelivs =
        targetMod === 'motion' ? MOTION_DELIVERABLES : CREATIVE_DEV_DELIVERABLES;
      setSelectedDeliverableId(nextDelivs[0].id);
    }
    setSelectedLessonId(resolvedId);
    setActiveView('curriculum');
  };

  const handleChangeModule = (mod: CareerModule) => {
    setActiveModule(mod);
    const nextPhases = mod === 'motion' ? MOTION_PHASES : CREATIVE_DEV_PHASES;
    const nextDelivs = mod === 'motion' ? MOTION_DELIVERABLES : CREATIVE_DEV_DELIVERABLES;
    setSelectedLessonId(nextPhases[0].lessons[0].id);
    setSelectedDeliverableId(nextDelivs[0].id);
  };

  const moduleReports = useMemo(
    () => progress.gradeReports.filter((r) => r.module === activeModule),
    [progress.gradeReports, activeModule]
  );

  const allModuleLessons = useMemo(() => phases.flatMap((p) => p.lessons), [phases]);
  const completedLessonsInModule = allModuleLessons.filter((l) =>
    progress.completedLessonIds.includes(l.id)
  ).length;
  const phaseProgressPct = allModuleLessons.length
    ? Math.round((completedLessonsInModule / allModuleLessons.length) * 100)
    : 0;

  const allLessonsDone =
    allModuleLessons.length > 0 && completedLessonsInModule === allModuleLessons.length;

  const unlockedLessonIds = useMemo(() => {
    if (!strictProgression) return allModuleLessons.map((l) => l.id);
    const unlocked: string[] = [];
    for (const lesson of allModuleLessons) {
      unlocked.push(lesson.id);
      if (!progress.completedLessonIds.includes(lesson.id)) {
        break;
      }
    }
    return unlocked;
  }, [strictProgression, allModuleLessons, progress.completedLessonIds]);

  const bestScoreByDeliverable = useMemo(() => {
    const map: Record<string, number> = {};
    for (const d of deliverables) {
      const matching = moduleReports.filter((r) => r.deliverable_id === d.id);
      map[d.id] = matching.length ? Math.max(...matching.map((r) => r.total_score)) : 0;
    }
    return map;
  }, [deliverables, moduleReports]);

  const unlockedDeliverableIds = useMemo(() => {
    if (!strictProgression) return deliverables.map((d) => d.id);
    if (!allLessonsDone) return [];
    const unlocked: string[] = [];
    for (const d of deliverables) {
      unlocked.push(d.id);
      if ((bestScoreByDeliverable[d.id] || 0) < 100) {
        break;
      }
    }
    return unlocked;
  }, [strictProgression, allLessonsDone, deliverables, bestScoreByDeliverable]);

  const allDeliverablesPerfect = useMemo(
    () =>
      deliverables.length > 0 &&
      deliverables.every((d) => (bestScoreByDeliverable[d.id] || 0) === 100),
    [deliverables, bestScoreByDeliverable]
  );

  const phases1And2Lessons = useMemo(
    () => phases.filter((p) => p.number <= 2).flatMap((p) => p.lessons),
    [phases]
  );
  const phases1And2Done = useMemo(
    () =>
      phases1And2Lessons.length > 0 &&
      phases1And2Lessons.every((l) => progress.completedLessonIds.includes(l.id)),
    [phases1And2Lessons, progress.completedLessonIds]
  );

  const lockedViews = useMemo<StudioView[]>(() => {
    if (!strictProgression) return [];
    const locked: StudioView[] = [];
    if (!phases1And2Done) {
      locked.push('ai_arsenal');
    }
    if (!allLessonsDone) {
      locked.push('portfolio', 'grader', 'interview', 'jobs');
    } else if (!allDeliverablesPerfect) {
      locked.push('jobs');
    }
    return locked;
  }, [strictProgression, phases1And2Done, allLessonsDone, allDeliverablesPerfect]);

  useEffect(() => {
    if (lockedViews.includes(activeView)) {
      setActiveView('overview');
    }
  }, [lockedViews, activeView]);

  const handleChangeView = (view: StudioView) => {
    if (lockedViews.includes(view)) return;
    if (view === 'tools') {
      setLabModeTrigger((prev) => ({ mode: 'embedded', nonce: prev.nonce + 1 }));
    }
    setActiveView(view);
  };

  const hireabilityScore = useMemo(() => {
    const curriculumPart = (phaseProgressPct / 100) * 35;
    const deliverableBestScores = deliverables.map((d) => bestScoreByDeliverable[d.id] || 0);
    const avgDeliverable =
      deliverableBestScores.reduce((acc, v) => acc + v, 0) / Math.max(1, deliverables.length);
    const portfolioPart = (avgDeliverable / 100) * 65;
    return Math.round(curriculumPart + portfolioPart);
  }, [phaseProgressPct, deliverables, bestScoreByDeliverable]);

  const breadcrumbLabel: Record<StudioView, string> = {
    overview: 'Overview Dashboard',
    curriculum: 'Curriculum & Ground-Up Lessons',
    tools: 'Tools, Live Web Apps & Labs',
    portfolio: 'Portfolio Blueprint & Case Studies',
    grader: 'AI Portfolio Grader (0-100)',
    interview: 'Live AI Voice Interview & Grader',
      ai_arsenal: 'AI Copilots · 30 Pro Tools',
    jobs: 'Job & Outreach Command Center',
    reviews: 'Saved Grading Reviews',
  };

  const handleToggleLesson = (lessonId: string) => {
    if (strictProgression && !unlockedLessonIds.includes(lessonId)) return;
    updateProgress((prev) => {
      const exists = prev.completedLessonIds.includes(lessonId);
      return {
        ...prev,
        completedLessonIds: exists
          ? prev.completedLessonIds.filter((id) => id !== lessonId)
          : [...prev.completedLessonIds, lessonId],
      };
    });
  };

  const handleUpdateDraft = (deliverableId: string, patch: Partial<PortfolioProjectDraft>) => {
    updateProgress((prev) => {
      const cur = prev.portfolioDrafts[deliverableId] || {
        deliverableId,
        customBrandOrConcept: '',
        liveOrVideoUrl: '',
        githubUrl: '',
        completedReqs: [],
      };
      return {
        ...prev,
        portfolioDrafts: {
          ...prev.portfolioDrafts,
          [deliverableId]: { ...cur, ...patch },
        },
      };
    });
  };

  const handleReportCreated = (report: GradeReport) => {
    updateProgress((prev) => ({
      ...prev,
      gradeReports: [report, ...prev.gradeReports.filter((r) => r.id !== report.id)],
    }));
  };

  const handleToggleDemoPrompt = (id: string) => {
    updateProgress((prev) => {
      const exists = prev.completedDemoPrompts.includes(id);
      return {
        ...prev,
        completedDemoPrompts: exists
          ? prev.completedDemoPrompts.filter((x) => x !== id)
          : [...prev.completedDemoPrompts, id],
      };
    });
  };

  const handleAddApplication = (item: Omit<JobApplicationItem, 'id' | 'createdAt'>) => {
    updateProgress((prev) => ({
      ...prev,
      jobApplications: [
        {
          ...item,
          id: `job-${Date.now()}`,
          createdAt: new Date().toISOString(),
        },
        ...prev.jobApplications,
      ],
    }));
  };

  const handleUpdateAppStatus = (id: string, status: JobApplicationItem['status']) => {
    updateProgress((prev) => ({
      ...prev,
      jobApplications: prev.jobApplications.map((a) => (a.id === id ? { ...a, status } : a)),
    }));
  };

  const handleExportProgress = async () => {
    let bundle: Record<string, unknown> = {
      schema_version: 1,
      exported_at: new Date().toISOString(),
      state: progress,
      grade_reports: progress.gradeReports,
    };
    try {
      const remote = await exportProgressBackup();
      bundle = remote;
    } catch {
      // fall back to local progress snapshot
    }
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gmni-prsm-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleImportProgressFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const rawState = parsed && typeof parsed.state === 'object' ? parsed.state : parsed;
      const rawReports: GradeReport[] = Array.isArray(parsed?.grade_reports)
        ? parsed.grade_reports
        : Array.isArray(rawState?.gradeReports)
        ? rawState.gradeReports
        : [];
      setProgress((prev) => {
        const repMap = new Map<string, GradeReport>();
        for (const r of [...prev.gradeReports, ...rawReports]) {
          if (r && r.id) repMap.set(r.id, r);
        }
        const merged: StudioProgressState = {
          ...prev,
          ...(rawState && typeof rawState === 'object' ? rawState : {}),
          completedLessonIds: Array.from(
            new Set([...prev.completedLessonIds, ...(rawState?.completedLessonIds || [])])
          ),
          completedDemoPrompts: Array.from(
            new Set([...prev.completedDemoPrompts, ...(rawState?.completedDemoPrompts || [])])
          ),
          gradeReports: Array.from(repMap.values()),
          updatedAt: new Date().toISOString(),
        };
        void syncProgressToBackend(merged);
        return merged;
      });
      await importProgressBackup(parsed).catch(() => {});
    } catch {
      // ignore invalid JSON file silently
    }
  };

  const handleLogout = async () => {
    await logoutPasscode();
    setAuthenticated(false);
  };

  const currentLesson = allModuleLessons.find((l) => l.id === selectedLessonId);

  if (authChecked && passcodeRequired && !authenticated) {
    return <PasscodeGate onUnlocked={() => setAuthenticated(true)} />;
  }

  return (
    <>
      <StudioShell
        activeModule={activeModule}
        onChangeModule={handleChangeModule}
        activeView={activeView}
        onChangeView={handleChangeView}
        railCollapsed={railCollapsed}
        onToggleRail={() => setRailCollapsed((c) => !c)}
        hireabilityScore={hireabilityScore}
        streakDays={progress.streakDays}
        phaseProgressPct={phaseProgressPct}
        activeBreadcrumb={breadcrumbLabel[activeView]}
        onOpenCommandPalette={() => setPaletteOpen(true)}
        onOpenGlossary={openGlossary}
        onOpenSensei={() => openSensei()}
        savedReviewsCount={progress.gradeReports.length}
        platformMode={platformMode}
        strictProgression={strictProgression}
        macSkipForward={macSkipForward}
        onToggleMacSkipForward={() => setMacSkipForward((v) => !v)}
        safeMode={safeMode}
        onToggleSafeMode={() => setSafeMode((v) => !v)}
        hostedWeb={hostedWeb}
        onExportProgress={() => void handleExportProgress()}
        onImportProgressFile={(f) => void handleImportProgressFile(f)}
        passcodeRequired={passcodeRequired}
        onLogout={() => void handleLogout()}
        lockedViews={lockedViews}
      >
        {activeView === 'overview' && (
          <OverviewDashboard
            activeModule={activeModule}
            phases={phases}
            deliverables={deliverables}
            completedLessonIds={progress.completedLessonIds}
            moduleReports={moduleReports}
            hireabilityScore={hireabilityScore}
            strictProgression={strictProgression}
            lockedViews={lockedViews}
            unlockedLessonIds={unlockedLessonIds}
            onStartLesson={(id) => {
              if (strictProgression && !unlockedLessonIds.includes(id)) return;
              setSelectedLessonId(id);
              setActiveView('curriculum');
            }}
            onOpenView={handleChangeView}
          />
        )}

        <StudioErrorBoundary resetKey={`${activeModule}:${activeView}`}>
        <Suspense
          fallback={
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-ink-secondary">
              <Loader2 className="w-6 h-6 animate-spin text-[#C4B5FD]" />
              <span className="font-mono text-[0.75rem]">Loading studio module...</span>
            </div>
          }
        >
        {activeView === 'curriculum' && (
          <CurriculumStudio
            activeModule={activeModule}
            phases={phases}
            selectedLessonId={selectedLessonId}
            onSelectLesson={(id) => {
              if (strictProgression && !unlockedLessonIds.includes(id)) return;
              setSelectedLessonId(id);
            }}
            completedLessonIds={progress.completedLessonIds}
            unlockedLessonIds={unlockedLessonIds}
            strictProgression={strictProgression}
            onToggleComplete={handleToggleLesson}
            onOpenGlossary={openGlossary}
            hasAfterEffects={hasAfterEffects}
            onToggleHasAfterEffects={setHasAfterEffects}
            onAskSensei={(prompt) => openSensei(prompt)}
            onOpenView={handleChangeView}
            onOpenAeVisualGuide={openAeVisualGuide}
            portfolioLocked={lockedViews.includes('portfolio')}
          />
        )}

        {activeView === 'tools' && (
          <StudioToolsLab
            activeModule={activeModule}
            platformMode={platformMode}
            hostedWeb={hostedWeb}
            hasAfterEffects={hasAfterEffects}
            onToggleHasAfterEffects={setHasAfterEffects}
            labModeTrigger={labModeTrigger}
            suspended={paletteOpen || glossaryOpen || senseiOpen}
          />
        )}

        {activeView === 'portfolio' && (
          <PortfolioBlueprint
            activeModule={activeModule}
            deliverables={deliverables}
            selectedDeliverableId={selectedDeliverableId}
            onSelectDeliverable={(id) => {
              if (strictProgression && !unlockedDeliverableIds.includes(id)) return;
              setSelectedDeliverableId(id);
            }}
            drafts={progress.portfolioDrafts}
            onUpdateDraft={handleUpdateDraft}
            moduleReports={moduleReports}
            unlockedDeliverableIds={unlockedDeliverableIds}
            strictProgression={strictProgression}
            onSendToGrader={(delivId) => {
              if (strictProgression && !unlockedDeliverableIds.includes(delivId)) return;
              setSelectedDeliverableId(delivId);
              setActiveView('grader');
            }}
          />
        )}

        {activeView === 'grader' && (
          <PortfolioGrader
            key={`${activeModule}-${selectedDeliverableId}`}
            activeModule={activeModule}
            deliverables={deliverables}
            initialDeliverableId={selectedDeliverableId}
            drafts={progress.portfolioDrafts}
            moduleReports={moduleReports}
            unlockedDeliverableIds={unlockedDeliverableIds}
            strictProgression={strictProgression}
            onReportCreated={handleReportCreated}
          />
        )}

        {activeView === 'interview' && (
          <LiveInterviewStudio
            activeModule={activeModule}
            onAskSensei={(prompt) => openSensei(prompt)}
          />
        )}

        {activeView === 'ai_arsenal' && (
          <AIArsenalStudio
            activeModule={activeModule}
            progress={progress}
            candidateScore={hireabilityScore}
            onStartLiveInterview={() => handleChangeView('interview')}
          />
        )}

        {activeView === 'jobs' && (
          <JobCommandCenter
            activeModule={activeModule}
            completedDemoPrompts={progress.completedDemoPrompts}
            onToggleDemoPrompt={handleToggleDemoPrompt}
            jobApplications={progress.jobApplications}
            onAddApplication={handleAddApplication}
            onUpdateApplicationStatus={handleUpdateAppStatus}
            onSubmitTestToGrader={() => handleChangeView('grader')}
            onOpenLesson={handleJumpToAnyLesson}
          />
        )}

        {activeView === 'reviews' && (
          <SavedReviewsView
            reports={progress.gradeReports}
            onOpenInGrader={(delivId) => {
              if (lockedViews.includes('grader')) return;
              const target = progress.gradeReports.find((r) => r.deliverable_id === delivId);
              if (target && target.module !== activeModule) {
                setActiveModule(target.module);
              }
              setSelectedDeliverableId(delivId);
              setActiveView('grader');
            }}
          />
        )}
        </Suspense>
        </StudioErrorBoundary>
      </StudioShell>

      <Suspense fallback={null}>
        {paletteOpen && (
          <CommandPalette
            open={paletteOpen}
            onClose={() => setPaletteOpen(false)}
            activeModule={activeModule}
            phases={phases}
            deliverables={deliverables}
            strictProgression={strictProgression}
            lockedViews={lockedViews}
            unlockedLessonIds={unlockedLessonIds}
            unlockedDeliverableIds={unlockedDeliverableIds}
            onJumpToLesson={(id) => {
              if (strictProgression && !unlockedLessonIds.includes(id)) return;
              setSelectedLessonId(id);
              setActiveView('curriculum');
            }}
            onJumpToDeliverable={(id) => {
              if (lockedViews.includes('portfolio')) return;
              if (strictProgression && !unlockedDeliverableIds.includes(id)) return;
              setSelectedDeliverableId(id);
              setActiveView('portfolio');
            }}
            onNavigateView={handleChangeView}
            onSwitchModule={handleChangeModule}
            onOpenGlossary={openGlossary}
          />
        )}

        {glossaryOpen && (
          <GlossaryDrawer
            key={`${glossaryTab}:${glossaryQuery}`}
            open={glossaryOpen}
            onClose={() => setGlossaryOpen(false)}
            activeModule={activeModule}
            initialTab={glossaryTab}
            initialQuery={glossaryQuery}
          />
        )}

        {senseiOpen && (
          <PrismSenseiDrawer
            open={senseiOpen}
            onClose={() => setSenseiOpen(false)}
            activeModule={activeModule}
            activeView={activeView}
            activeLessonTitle={currentLesson?.title}
            activeLessonSummary={currentLesson?.summary}
            hasAfterEffects={hasAfterEffects}
            prefillPrompt={senseiPrefill}
            onConsumePrefill={() => setSenseiPrefill(null)}
          />
        )}
      </Suspense>

      {/* Full-window golden glowing edge frame; pointer-events none in CSS */}
      <div className="window-edge-frame" aria-hidden="true" />
    </>
  );
}

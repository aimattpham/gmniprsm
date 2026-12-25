import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Code2,
  Download,
  ExternalLink,
  Film,
  Globe,
  Layers,
  Monitor,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { SOFTWARE_RESOURCES } from '../data/glossaryAndTools';
import { fetchToolsStatus, installFreeTools } from '../lib/api';
import { CareerModule } from '../types/studio';
import { AfterEffectsVisualGuide } from './AfterEffectsVisualGuide';
import { EmbeddedAppWorkspace } from './EmbeddedAppWorkspace';

interface StudioToolsLabProps {
  activeModule: CareerModule;
  platformMode: 'macos' | 'windows';
  hostedWeb?: boolean;
  hasAfterEffects: boolean;
  onToggleHasAfterEffects: (val: boolean) => void;
  initialLabMode?: 'embedded' | 'motion' | 'code' | 'ae_guide';
  labModeTrigger?: { mode: 'embedded' | 'motion' | 'code' | 'ae_guide'; nonce: number };
  suspended?: boolean;
}

type AspectPreset = '9:16' | '4:5' | '16:9';
type CurvePreset = 'linear' | 'f9' | 'agency_snap' | 'overshoot';

const CURVE_PRESETS: Record<
  CurvePreset,
  { label: string; desc: string; p1x: number; p1y: number; p2x: number; p2y: number }
> = {
  linear: {
    label: 'Linear (Amateur)',
    desc: 'Robotic constant speed from start to stop.',
    p1x: 0.0,
    p1y: 0.0,
    p2x: 1.0,
    p2y: 1.0,
  },
  f9: {
    label: 'Default F9 (Easy Ease)',
    desc: 'After Effects default F9. Still slightly floaty.',
    p1x: 0.33,
    p1y: 0.0,
    p2x: 0.67,
    p2y: 1.0,
  },
  agency_snap: {
    label: 'Agency Snap-In (85% In)',
    desc: 'Commercial golden curve: fast snap, silky settle.',
    p1x: 0.22,
    p1y: 1.0,
    p2x: 0.36,
    p2y: 1.0,
  },
  overshoot: {
    label: 'Spring Overshoot',
    desc: 'Tactile 4% pop past target before locking in.',
    p1x: 0.18,
    p1y: 1.18,
    p2x: 0.32,
    p2y: 1.0,
  },
};

const CODE_STARTERS: Record<string, { label: string; code: string }> = {
  hero: {
    label: 'Fluid clamp() Hero',
    code: `<style>
  body { margin: 0; font-family: system-ui, sans-serif; background: #2B1F42; color: #F7F1E5; display: grid; place-items: center; min-height: 100vh; padding: 24px; }
  .card { background: #4A3866; border: 2px solid rgba(232, 200, 126, 0.9); box-shadow: 0 0 18px rgba(232,200,126,0.35), 0 18px 40px rgba(10,5,20,0.45); border-radius: 22px; padding: 32px; max-width: 520px; }
  h1 { margin: 0 0 10px; font-size: clamp(1.8rem, 5vw, 3rem); letter-spacing: -0.03em; line-height: 1.05; }
  .btn { margin-top: 16px; padding: 12px 20px; border-radius: 12px; border: 0; background: #8B5CF6; color: #fff; font-weight: 700; cursor: pointer; transition: transform 220ms cubic-bezier(0.22,1,0.36,1); }
  .btn:hover { transform: translate3d(0, -3px, 0) scale(1.02); }
</style>
<div class="card">
  <h1>Fluid Editorial Hero.</h1>
  <p>Resize this stage or edit the CSS live to practice clamp() typography and GPU transform hover lift.</p>
  <button class="btn" onclick="this.textContent='60fps GPU Lift Verified!'">Hover &amp; Click Me</button>
</div>`,
  },
  gpu: {
    label: '60fps GPU Spring Card',
    code: `<style>
  body { margin: 0; font-family: system-ui, sans-serif; background: #2E2247; color: #fff; display: grid; place-items: center; min-height: 100vh; }
  .pill { padding: 16px 28px; border-radius: 999px; background: linear-gradient(135deg, #A78BFA, #8B5CF6); color: #2E2247; font-weight: 800; cursor: pointer; transition: transform 340ms cubic-bezier(0.22,1,0.36,1), opacity 200ms; }
  .pill:hover { transform: translate3d(0, -6px, 0) scale(1.05); }
  .pill:active { transform: translate3d(0, 0, 0) scale(0.96); }
</style>
<button class="pill" onclick="this.style.opacity = this.style.opacity === '0.7' ? '1' : '0.7'">
  GPU Transform + Opacity Only
</button>`,
  },
};

const EXTERNAL_DIRECTIONS: Record<string, string[]> = {
  'tool-davinci': [
    'Click "Open DaVinci Resolve" below and press the big "Free Download Now" button.',
    'Choose Windows (or macOS), fill in the quick free form, and run the installer.',
    'Open DaVinci Resolve from your Start Menu / Applications -> switch to the Fusion tab for motion graphics.',
  ],
  'tool-cavalry': [
    'Click "Open Cavalry" below and select the Free Starter plan.',
    'Create a free account, download the Windows/Mac installer, and run it.',
    'Open Cavalry from your Start Menu / Applications for 2D vector & kinetic typography.',
  ],
  'tool-ae': [
    'Optional paid upgrade: only needed if you already have Adobe Creative Cloud or want native .aep files.',
    'Install Creative Cloud Desktop and click Install next to After Effects.',
    'Toggle "I Have After Effects" above once installed.',
  ],
  'tool-figma': [
    'Runs live right inside the "Live Web Apps" tab above (zero download needed), or auto-installed on Windows.',
    'Sign in with a free Google account and create a Free Starter Design file.',
  ],
  'tool-rive': [
    'Runs live right inside the "Live Web Apps" tab above with zero download needed.',
    'Sign in free and create a new State Machine file.',
  ],
  'tool-vscode': [
    'Auto-installed in 1 click by the Free Software Installer above (skipped if already installed).',
    'Open Visual Studio Code from your Start Menu / Applications -> File -> Open Folder to start coding.',
  ],
  'tool-node': [
    'Auto-installed in 1 click by the Free Software Installer above (skipped if already installed).',
    'Restart VS Code once installed so "npm" and "node" work inside VS Code Terminal.',
  ],
  'tool-github': [
    'Runs live inside "Live Web Apps" above, and Git + GitHub Desktop are auto-installed via the 1-Click Installer.',
    'Sign in to push portfolio repos and deploy live to Vercel in 2 clicks.',
  ],
  'tool-r3f': [
    'Blender is auto-installed by the 1-Click Installer above for 3D .glb models.',
    'Open Blender from Start Menu / Applications, or download free .glb models from Poly Pizza.',
  ],
};

function cubicBezierY(t: number, p1y: number, p2y: number): number {
  const u = 1 - t;
  return 3 * u * u * t * p1y + 3 * u * t * t * p2y + t * t * t;
}

export const StudioToolsLab: React.FC<StudioToolsLabProps> = ({
  activeModule,
  platformMode,
  hostedWeb = false,
  hasAfterEffects,
  onToggleHasAfterEffects,
  initialLabMode = 'embedded',
  labModeTrigger,
  suspended = false,
}) => {
  const [labMode, setLabMode] = useState<'embedded' | 'motion' | 'code' | 'ae_guide'>(
    labModeTrigger?.mode || initialLabMode
  );

  useEffect(() => {
    if (labModeTrigger) {
      setLabMode(labModeTrigger.mode);
    }
  }, [labModeTrigger]);
  const [aspect, setAspect] = useState<AspectPreset>('9:16');
  const [showSafeZones, setShowSafeZones] = useState(true);
  const [curvePreset, setCurvePreset] = useState<CurvePreset>('agency_snap');
  const [durationMs, setDurationMs] = useState(550);
  const [headline, setHeadline] = useState('STOP THE SCROLL.');
  const [subcopy, setSubcopy] = useState('3-Second Commercial Hook');
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [sandboxCode, setSandboxCode] = useState<string>(CODE_STARTERS.hero.code);
  const [installMsg, setInstallMsg] = useState<string | null>(null);
  const [installing, setInstalling] = useState(false);
  const [installedMap, setInstalledMap] = useState<Record<string, boolean>>({});
  const [checkingTools, setCheckingTools] = useState(false);

  const rafRef = useRef<number>(0);
  const startRef = useRef<number>(0);

  const curve = CURVE_PRESETS[curvePreset];

  const refreshToolsStatus = async () => {
    if (hostedWeb) return;
    setCheckingTools(true);
    try {
      const tools = await fetchToolsStatus();
      if (tools) setInstalledMap(tools);
    } finally {
      setCheckingTools(false);
    }
  };

  useEffect(() => {
    if (!hostedWeb) {
      void refreshToolsStatus();
    }
  }, [hostedWeb]);

  useEffect(() => {
    setLabMode((prev) =>
      prev === 'embedded' || prev === 'ae_guide'
        ? prev
        : activeModule === 'creative_dev'
        ? 'code'
        : 'motion'
    );
  }, [activeModule]);

  useEffect(() => {
    if (!playing || labMode !== 'motion') return;
    startRef.current = performance.now();
    const cycleMs = durationMs + 950;
    const tick = (now: number) => {
      const elapsed = (now - startRef.current) % cycleMs;
      const t = Math.min(1, elapsed / Math.max(120, durationMs));
      setProgress(t);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [playing, durationMs, curvePreset, labMode]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'F9') {
        e.preventDefault();
        setCurvePreset('f9');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const eased = cubicBezierY(progress, curve.p1y, curve.p2y);
  const translateY = (1 - eased) * 58;
  const opacity = Math.min(1, progress * 2.4);

  const handleRunFreeInstaller = async () => {
    setInstalling(true);
    setInstallMsg(null);
    try {
      const data = await installFreeTools();
      setInstallMsg(data.message || 'Automatic installer launched.');
    } catch {
      setInstallMsg(
        platformMode === 'windows'
          ? 'Run desktop/install-free-tools-windows.ps1 in the app folder to automatically download missing free apps.'
          : 'Run bash desktop/install-free-tools-mac.sh in Terminal to automatically download missing free apps.'
      );
    } finally {
      setInstalling(false);
    }
  };

  const trackTools = SOFTWARE_RESOURCES.filter(
    (t) => t.module === 'both' || t.module === activeModule
  );

  return (
    <div className="space-y-6">
      {/* SOFTWARE MODE SWITCHER + 1-CLICK AUTOMATIC INSTALLER */}
      <div className="studio-deck lux-card rounded-island p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#E8C87E]/38">
          <div className="space-y-1">
            <div className="font-mono text-[0.71875rem] uppercase tracking-wider text-champagne font-semibold">
              Live Embedded Web Apps · Built-In Sandboxes · Auto-Skip Installer
            </div>
            <h1 className="text-[1.375rem] font-bold text-ink tracking-tight">
              Tools, Live Web Apps &amp; In-App Practice Labs
            </h1>
            <p className="text-[0.84375rem] text-ink-secondary max-w-2xl leading-relaxed">
              Use Figma Web, Rive, Lottie Creator, Meta Ad Library, Vercel, and GitHub live right inside GMNI PRSM, practice curves &amp; code in the built-in labs, and auto-download only missing free desktop apps.
            </p>
          </div>

          <div className="inline-flex p-1 lux-card rounded-2xl bg-alabaster-well border-2 border-[#E8C87E]/85 shrink-0 self-start">
            <button
              type="button"
              onClick={() => onToggleHasAfterEffects(false)}
              className={`tactile-spring px-3.5 py-2 rounded-xl text-[0.78125rem] font-semibold ${
                !hasAfterEffects
                  ? 'bg-[#4A3866] text-ink shadow-sm border-2 border-[#8B5CF6]/60'
                  : 'text-ink-secondary hover:text-ink border-2 border-transparent'
              }`}
            >
              Free Stack (Resolve + Cavalry + Rive)
            </button>
            <button
              type="button"
              onClick={() => onToggleHasAfterEffects(true)}
              className={`tactile-spring px-3.5 py-2 rounded-xl text-[0.78125rem] font-semibold ${
                hasAfterEffects
                  ? 'bg-[#4A3866] text-ink shadow-sm border-2 border-[#8B5CF6]/60'
                  : 'text-ink-secondary hover:text-ink border-2 border-transparent'
              }`}
            >
              I Have After Effects
            </button>
          </div>
        </div>

        {/* Choose Your Software Path Dual-Path Visual Guide Card */}
        <div className="space-y-2.5">
          <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
            Choose Your Software Path (Saved Automatically Across Restarts)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <button
              type="button"
              onClick={() => onToggleHasAfterEffects(true)}
              aria-pressed={hasAfterEffects}
              data-autoread="true"
              data-autoread-text="Path A: I have Adobe After Effects. Workflow: Figma to After Effects to Media Encoder and Rive. GMNI PRSM's built-in Motion Lab, AI Copilots, and 8-panel AE Visual Guide pair right alongside After Effects."
              className={`tactile-spring text-left p-4 rounded-2xl border-2 space-y-2 ${
                hasAfterEffects
                  ? 'bg-[#8B5CF6]/18 border-[#E8C87E] shadow-sm'
                  : 'bg-alabaster-canvas border-[#E8C87E]/55 hover:border-[#E8C87E]/90'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[0.6875rem] font-bold uppercase tracking-wider text-[#F0D49A]">
                  Path A · Adobe After Effects
                </span>
                {hasAfterEffects && (
                  <span className="px-2 py-0.5 rounded-full bg-[#8B5CF6] text-white font-mono text-[0.625rem] font-bold">
                    ACTIVE
                  </span>
                )}
              </div>
              <div className="text-[0.9375rem] font-bold text-ink">
                Figma → After Effects → Media Encoder + Rive
              </div>
              <p className="text-[0.78125rem] text-ink-secondary leading-relaxed">
                Shows native AE menu paths, shortcuts, and Graph Editor steps first in every Motion lesson (with a collapsible Free Stack equivalent), paired with GMNI PRSM&apos;s Motion Lab and 8-panel AE Visual Guide.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onToggleHasAfterEffects(false)}
              aria-pressed={!hasAfterEffects}
              data-autoread="true"
              data-autoread-text="Path B: No After Effects, 100 percent free stack. Workflow: Figma Free to DaVinci Resolve Free and Cavalry Free to Rive Free. Every lesson still visually teaches After Effects panels, icons, shortcuts, and workflows so you can pass AE interviews and step into an AE job on Day 1 without paying for Adobe yet."
              className={`tactile-spring text-left p-4 rounded-2xl border-2 space-y-2 ${
                !hasAfterEffects
                  ? 'bg-[#1F4A3A] border-emerald-400/80 shadow-sm'
                  : 'bg-alabaster-canvas border-[#E8C87E]/55 hover:border-[#E8C87E]/90'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[0.6875rem] font-bold uppercase tracking-wider text-emerald-300">
                  Path B · 100% Free Stack (No AE Needed)
                </span>
                {!hasAfterEffects && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-[#140B24] font-mono text-[0.625rem] font-bold">
                    ACTIVE
                  </span>
                )}
              </div>
              <div className="text-[0.9375rem] font-bold text-ink">
                Figma Free → Resolve Free + Cavalry Free → Rive
              </div>
              <p className="text-[0.78125rem] text-ink-secondary leading-relaxed">
                Shows 100% free steps first AND keeps every After Effects menu path, icon, shortcut, and annotated UI panel visible underneath so you can pass AE interviews and step into an AE job on Day 1 without paying for Adobe yet.
              </p>
            </button>
          </div>
        </div>

        {/* 1-Click Automatic Installer Card (or Hosted Web Zero-Install Notice) */}
        {hostedWeb ? (
          <div className="p-4 lux-card rounded-2xl bg-[#1F4A3A] border-2 border-emerald-400/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[0.84375rem] font-bold text-emerald-200">
                <ShieldCheck className="w-4 h-4 text-emerald-300" />
                <span>Hosted Web Mode · Zero Installs on Your PC</span>
              </div>
              <p className="text-[0.78125rem] text-ink leading-relaxed">
                This site runs 100% in your browser. Nothing is installed, and when you close the browser tab, zero background processes or files remain on your PC. Open any free app below in the web whenever you want to practice.
              </p>
            </div>
          </div>
        ) : (
        <div className="p-4 lux-card rounded-2xl bg-champagne-soft/55 border-2 border-[#E8C87E]/90 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[0.84375rem] font-bold text-ink">
              <Download className="w-4 h-4 text-champagne" />
              <span>
                {platformMode === 'windows'
                  ? 'Windows Automatic Free Software Installer (winget)'
                  : 'Mac Automatic Free Software Installer (Homebrew / Direct)'}
              </span>
            </div>
            <p className="text-[0.78125rem] text-ink-secondary leading-relaxed">
              Automatically checks what is already installed and skips it, downloading only missing free apps (<strong>VS Code, Node.js LTS, Git, GitHub Desktop, Blender, Figma Desktop</strong>) and opening official free download pages for <strong>DaVinci Resolve Free</strong> and <strong>Cavalry Free</strong>.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={checkingTools}
              onClick={refreshToolsStatus}
              className="px-3 py-2.5 rounded-xl bg-alabaster-well border-2 border-[#E8C87E]/85 text-[0.78125rem] font-semibold text-ink-secondary hover:text-ink inline-flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingTools ? 'animate-spin' : ''}`} />
              <span>Refresh Status</span>
            </button>
            <button
              type="button"
              disabled={installing}
              onClick={handleRunFreeInstaller}
              className="champagne-btn inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-[0.8125rem] font-semibold disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              <span>{installing ? 'Launching...' : 'Auto-Download Missing Apps'}</span>
            </button>
          </div>
        </div>
        )}

        {installMsg && (
          <div className="p-3.5 rounded-xl bg-alabaster-canvas border-2 border-[#E8C87E]/90 text-[0.78125rem] font-mono text-ink whitespace-pre-wrap">
            {installMsg}
          </div>
        )}
      </div>

      {/* BUILT-IN IN-APP WORKSPACES (LIVE WEB APPS + MOTION LAB + LIVE CODE SANDBOX) */}
      <div className="studio-deck lux-card rounded-island p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E8C87E]/38">
          <div>
            <div className="flex items-center gap-2 font-mono text-[0.6875rem] uppercase tracking-wider text-champagne font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Runs 100% Inside GMNI PRSM (Zero Browser Tab Switching)</span>
            </div>
            <h2 className="text-[1.125rem] font-bold text-ink mt-0.5">
              {labMode === 'embedded'
                ? 'Live Embedded Web Apps (Figma · Rive · Lottie · Meta Ads · Vercel · GitHub)'
                : labMode === 'motion'
                ? 'Built-In Motion Speed Graph & Safe-Zones Lab'
                : labMode === 'ae_guide'
                ? 'After Effects Visual Essentials (8 Annotated Offline Panels)'
                : 'Built-In Creative Dev Live Code Sandbox'}
            </h2>
          </div>

          <div className="inline-flex flex-wrap p-1 rounded-xl bg-alabaster-well border-2 border-[#E8C87E]/85">
            <button
              type="button"
              onClick={() => setLabMode('embedded')}
              className={`px-3 py-1.5 rounded-lg text-[0.75rem] font-semibold inline-flex items-center gap-1.5 ${
                labMode === 'embedded'
                  ? 'bg-[#4A3866] text-ink shadow-sm border-2 border-[#8B5CF6]/60'
                  : 'text-ink-secondary border-2 border-transparent'
              }`}
            >
              <Globe className="w-3.5 h-3.5 text-[#C4B5FD]" />
              <span>Live Web Apps</span>
            </button>
            <button
              type="button"
              onClick={() => setLabMode('motion')}
              className={`px-3 py-1.5 rounded-lg text-[0.75rem] font-semibold inline-flex items-center gap-1.5 ${
                labMode === 'motion'
                  ? 'bg-[#4A3866] text-ink shadow-sm border-2 border-[#8B5CF6]/60'
                  : 'text-ink-secondary border-2 border-transparent'
              }`}
            >
              <Film className="w-3.5 h-3.5 text-[#C4B5FD]" />
              <span>Motion Lab</span>
            </button>
            <button
              type="button"
              onClick={() => setLabMode('code')}
              className={`px-3 py-1.5 rounded-lg text-[0.75rem] font-semibold inline-flex items-center gap-1.5 ${
                labMode === 'code'
                  ? 'bg-[#4A3866] text-ink shadow-sm border-2 border-[#8B5CF6]/60'
                  : 'text-ink-secondary border-2 border-transparent'
              }`}
            >
              <Code2 className="w-3.5 h-3.5 text-[#C4B5FD]" />
              <span>Live Code Sandbox</span>
            </button>
            <button
              type="button"
              onClick={() => setLabMode('ae_guide')}
              className={`px-3 py-1.5 rounded-lg text-[0.75rem] font-semibold inline-flex items-center gap-1.5 ${
                labMode === 'ae_guide'
                  ? 'bg-[#4A3866] text-ink shadow-sm border-2 border-[#E8C87E]/90'
                  : 'text-ink-secondary border-2 border-transparent'
              }`}
            >
              <Monitor className="w-3.5 h-3.5 text-[#E8C87E]" />
              <span>AE Visual Guide</span>
            </button>
          </div>
        </div>

        {labMode === 'embedded' ? (
          <EmbeddedAppWorkspace
            active={labMode === 'embedded'}
            suspended={suspended}
            initialAppKey={activeModule === 'creative_dev' ? 'vercel' : 'figma'}
          />
        ) : labMode === 'ae_guide' ? (
          <AfterEffectsVisualGuide hasAfterEffects={hasAfterEffects} />
        ) : labMode === 'motion' ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2 justify-end">
              {(['9:16', '4:5', '16:9'] as AspectPreset[]).map((ar) => (
                <button
                  key={ar}
                  type="button"
                  onClick={() => setAspect(ar)}
                  className={`px-2.5 py-1 rounded-lg font-mono text-[0.71875rem] font-semibold border-2 ${
                    aspect === ar
                      ? 'champagne-pill'
                      : 'bg-alabaster-well border-[#E8C87E]/85 text-ink-secondary'
                  }`}
                >
                  {ar}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowSafeZones((s) => !s)}
                className={`px-3 py-1 rounded-lg text-[0.71875rem] font-semibold border inline-flex items-center gap-1 ${
                  showSafeZones
                    ? 'champagne-pill'
                    : 'bg-alabaster-well border-[#E8C87E]/85 text-ink-secondary'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Safe Zones</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-5 flex flex-col items-center justify-center p-5 lux-card rounded-2xl bg-alabaster-canvas border-2 border-[#E8C87E]/85">
                <div
                  className="relative overflow-hidden lux-card rounded-2xl bg-[#2A1745] text-white shadow-float flex flex-col items-center justify-center px-5 text-center transition-all duration-300"
                  style={{
                    width: aspect === '16:9' ? '100%' : aspect === '4:5' ? '260px' : '215px',
                    height: aspect === '16:9' ? '210px' : aspect === '4:5' ? '325px' : '382px',
                  }}
                >
                  {showSafeZones && aspect === '9:16' && (
                    <>
                      <div className="absolute top-0 inset-x-0 h-[44px] bg-red-500/20 border-b border-red-600/50 flex items-center justify-center font-mono text-[0.5625rem] text-red-100 pointer-events-none">
                        TOP UI SAFE MARGIN
                      </div>
                      <div className="absolute bottom-0 inset-x-0 h-[86px] bg-red-500/20 border-t border-red-600/50 flex items-center justify-center font-mono text-[0.5625rem] text-red-100 pointer-events-none">
                        CAPTION &amp; CTA DANGER ZONE
                      </div>
                      <div className="absolute right-0 top-[44px] bottom-[86px] w-[32px] bg-red-500/20 border-l border-red-600/50 pointer-events-none" />
                    </>
                  )}

                  <div className="overflow-hidden py-1">
                    <div
                      style={{
                        transform: `translate3d(0, ${translateY}px, 0)`,
                        opacity,
                      }}
                      className="font-bold text-[1.25rem] tracking-tight leading-tight text-white"
                    >
                      {headline}
                    </div>
                  </div>
                  <div className="overflow-hidden mt-2">
                    <div
                      style={{
                        transform: `translate3d(0, ${translateY * 1.25}px, 0)`,
                        opacity: Math.max(0, opacity - 0.15),
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#8B5CF6] text-white font-mono text-[0.65625rem] font-bold"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>{subcopy}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-3.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPlaying((p) => !p)}
                    className="champagne-btn px-3.5 py-1.5 rounded-xl text-[0.78125rem] font-semibold inline-flex items-center gap-1.5"
                  >
                    {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{playing ? 'Pause' : 'Play Loop'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      startRef.current = performance.now();
                      setProgress(0);
                      setPlaying(true);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-alabaster-well border-2 border-[#E8C87E]/85 text-[0.78125rem] font-semibold text-ink-secondary inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Replay</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(Object.keys(CURVE_PRESETS) as CurvePreset[]).map((key) => {
                    const item = CURVE_PRESETS[key];
                    const active = curvePreset === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          setCurvePreset(key);
                          startRef.current = performance.now();
                          setPlaying(true);
                        }}
                        className={`tactile-spring p-3.5 rounded-xl border-2 text-left ${
                          active
                            ? 'bg-champagne-soft border-[#E8C87E]/90 text-ink'
                            : 'bg-alabaster-canvas border-[#E8C87E]/85 text-ink-secondary hover:border-[#E8C87E]/95'
                        }`}
                      >
                        <div className="text-[0.8125rem] font-bold text-ink">{item.label}</div>
                        <div className="text-[0.71875rem] text-ink-muted mt-0.5">{item.desc}</div>
                      </button>
                    );
                  })}
                </div>

                <div className="p-4 rounded-xl bg-alabaster-canvas border-2 border-[#E8C87E]/85 space-y-3">
                  <div className="flex items-center justify-between text-[0.75rem] font-mono text-ink-secondary">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                      <Layers className="w-3.5 h-3.5 text-champagne" />
                      Transition Speed (Commercial Sweet Spot: 350ms - 550ms)
                    </span>
                    <span className="font-bold text-champagne">{durationMs}ms</span>
                  </div>
                  <input
                    type="range"
                    min={200}
                    max={1200}
                    step={25}
                    value={durationMs}
                    onChange={(e) => setDurationMs(Number(e.target.value))}
                    className="w-full accent-[#8B5CF6]"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <input
                      value={headline}
                      onChange={(e) => setHeadline(e.target.value)}
                      placeholder="Headline text"
                      className="studio-well px-3 py-2 rounded-xl text-[0.8125rem] text-ink"
                    />
                    <input
                      value={subcopy}
                      onChange={(e) => setSubcopy(e.target.value)}
                      placeholder="Badge / CTA text"
                      className="studio-well px-3 py-2 rounded-xl text-[0.8125rem] text-ink"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {Object.entries(CODE_STARTERS).map(([key, item]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSandboxCode(item.code)}
                  className="px-3 py-1.5 rounded-lg bg-alabaster-well border-2 border-[#E8C87E]/85 text-[0.75rem] font-semibold text-ink hover:border-[#E8C87E]/95"
                >
                  Load: {item.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <textarea
                value={sandboxCode}
                onChange={(e) => setSandboxCode(e.target.value)}
                spellCheck={false}
                rows={13}
                className="studio-well p-3.5 rounded-xl font-mono text-[0.75rem] text-ink leading-relaxed"
              />
              <iframe
                title="Live Creative Dev Preview"
                sandbox="allow-scripts"
                srcDoc={sandboxCode}
                className="w-full h-[310px] rounded-xl border-2 border-[#E8C87E]/85 bg-[#4A3866]"
              />
            </div>
          </div>
        )}
      </div>

      {/* INSTALLED STATUS + CLEAR DIRECTIONS FOR ALL EXTERNAL APPS */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-[0.75rem] font-mono uppercase tracking-wider text-ink-muted font-semibold px-1">
          <Wrench className="w-3.5 h-3.5 text-champagne" />
          <span>Installed Status &amp; Step-by-Step Directions for External Apps</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {trackTools.map((tool) => {
            const isInstalled = installedMap[tool.id];
            const dirs = EXTERNAL_DIRECTIONS[tool.id];
            return (
              <div
                key={tool.id}
                className="studio-deck lux-card rounded-deck p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[0.90625rem] font-bold text-ink">{tool.name}</span>
                    <div className="flex items-center gap-1.5">
                      {isInstalled !== undefined && (
                        <span
                          className={`font-mono text-[0.65625rem] font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                            isInstalled
                              ? 'bg-emerald-500/15 text-emerald-300 border-2 border-emerald-600/35'
                              : 'bg-alabaster-well text-ink-muted'
                          }`}
                        >
                          {isInstalled ? (
                            <>
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Installed</span>
                            </>
                          ) : (
                            <span>Not Installed Yet</span>
                          )}
                        </span>
                      )}
                      <span
                        className={`font-mono text-[0.6875rem] font-semibold px-2.5 py-0.5 rounded-full ${
                          tool.pricing === 'Free' || tool.pricing === 'Freemium'
                            ? 'champagne-pill'
                            : 'bg-alabaster-well text-ink-secondary'
                        }`}
                      >
                        {tool.pricing}
                      </span>
                    </div>
                  </div>
                  <p className="text-[0.8125rem] text-ink-secondary leading-relaxed">{tool.whatItDoes}</p>
                  {dirs ? (
                    <div className="p-2.5 rounded-xl bg-alabaster-canvas border-2 border-[#E8C87E]/85 space-y-1">
                      <div className="font-mono text-[0.65625rem] uppercase tracking-wider text-champagne font-semibold">
                        Directions to Open &amp; Use
                      </div>
                      {dirs.map((step, idx) => (
                        <div key={idx} className="text-[0.75rem] text-ink-secondary leading-snug">
                          {idx + 1}. {step}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[0.75rem] text-ink-muted">{tool.beginnerTip}</p>
                  )}
                </div>
                <a
                  href={tool.url}
                  target="_blank"
                  rel="noreferrer"
                  className="tactile-spring inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-alabaster-well hover:bg-champagne-soft border-2 border-[#E8C87E]/85 text-[0.78125rem] font-semibold text-ink"
                >
                  <span>Open {tool.name}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-champagne" />
                </a>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

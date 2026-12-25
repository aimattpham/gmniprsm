import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Globe,
  LogOut,
  RefreshCw,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

export type EmbeddedAppKey = 'figma' | 'rive' | 'lottie' | 'meta_ads' | 'vercel' | 'github';

export interface EmbeddedViewState {
  appKey: EmbeddedAppKey;
  mounted: boolean;
  url: string;
  title: string;
  canGoBack: boolean;
  canGoForward: boolean;
  loading: boolean;
  zoomFactor: number;
  error: string;
}

declare global {
  interface Window {
    gmniEmbeddedApps?: {
      isDesktop: boolean;
      show: (appKey: EmbeddedAppKey, bounds: { x: number; y: number; width: number; height: number }) => Promise<{ ok: boolean; state?: EmbeddedViewState }>;
      hide: () => Promise<{ ok: boolean }>;
      setBounds: (appKey: EmbeddedAppKey, bounds: { x: number; y: number; width: number; height: number }) => Promise<{ ok: boolean }>;
      navigate: (appKey: EmbeddedAppKey, action: 'back' | 'forward' | 'reload' | 'home') => Promise<{ ok: boolean; state?: EmbeddedViewState }>;
      zoom: (appKey: EmbeddedAppKey, mode: 'in' | 'out' | 'reset') => Promise<{ ok: boolean; zoomFactor?: number }>;
      openExternal: (appKey: EmbeddedAppKey, url?: string) => Promise<{ ok: boolean; url?: string }>;
      clearSession: () => Promise<{ ok: boolean }>;
      getState: (appKey: EmbeddedAppKey) => Promise<{ ok: boolean; state?: EmbeddedViewState }>;
      onStateChange: (cb: (st: EmbeddedViewState) => void) => () => void;
    };
  }
}

const HTTPS_PREFIX = 'https:' + '//';

const APP_CATALOG: Array<{ key: EmbeddedAppKey; label: string; badge: string; url: string }> = [
  { key: 'figma', label: 'Figma Web', badge: 'UI & Ad Design', url: `${HTTPS_PREFIX}www.figma.com` },
  { key: 'rive', label: 'Rive', badge: 'State Machines', url: `${HTTPS_PREFIX}rive.app` },
  { key: 'lottie', label: 'Lottie Creator', badge: 'Vector JSON', url: `${HTTPS_PREFIX}creator.lottiefiles.com` },
  { key: 'meta_ads', label: 'Meta Ad Library', badge: 'Spec Ad Research', url: `${HTTPS_PREFIX}www.facebook.com/ads/library` },
  { key: 'vercel', label: 'Vercel', badge: 'Live Hosting', url: `${HTTPS_PREFIX}vercel.com` },
  { key: 'github', label: 'GitHub', badge: 'Code Repos', url: `${HTTPS_PREFIX}github.com` },
];

interface EmbeddedAppWorkspaceProps {
  initialAppKey?: EmbeddedAppKey;
  active: boolean;
  suspended: boolean;
}

export const EmbeddedAppWorkspace: React.FC<EmbeddedAppWorkspaceProps> = ({
  initialAppKey = 'figma',
  active,
  suspended,
}) => {
  const [appKey, setAppKey] = useState<EmbeddedAppKey>(initialAppKey);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const mountedKeyRef = useRef<EmbeddedAppKey | null>(null);

  useEffect(() => {
    setAppKey(initialAppKey);
  }, [initialAppKey]);
  const bridge = typeof window !== 'undefined' ? window.gmniEmbeddedApps : undefined;
  const isDesktop = Boolean(bridge?.isDesktop);

  const meta = APP_CATALOG.find((a) => a.key === appKey) || APP_CATALOG[0];

  const [viewState, setViewState] = useState<EmbeddedViewState>({
    appKey,
    mounted: false,
    url: meta.url,
    title: meta.label,
    canGoBack: false,
    canGoForward: false,
    loading: false,
    zoomFactor: 1,
    error: '',
  });

  useEffect(() => {
    mountedKeyRef.current = null;
    const nextMeta = APP_CATALOG.find((a) => a.key === appKey) || APP_CATALOG[0];
    setViewState({
      appKey,
      mounted: false,
      url: nextMeta.url,
      title: nextMeta.label,
      canGoBack: false,
      canGoForward: false,
      loading: false,
      zoomFactor: 1,
      error: '',
    });
    if (!bridge) return;
    bridge
      .getState(appKey)
      .then((res) => {
        if (res?.state && res.state.appKey === appKey) {
          setViewState(res.state);
        }
      })
      .catch(() => {});
  }, [bridge, appKey]);

  const measureBounds = useCallback(() => {
    const el = hostRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width < 60 || rect.height < 60) return null;
    return {
      x: Math.round(rect.left),
      y: Math.round(rect.top),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
    };
  }, []);

  useEffect(() => {
    if (!bridge) return;
    return bridge.onStateChange((st) => {
      if (st.appKey === appKey) setViewState(st);
    });
  }, [bridge, appKey]);

  useEffect(() => {
    if (!bridge) return;
    if (!active || suspended || Boolean(viewState.error)) {
      mountedKeyRef.current = null;
      bridge.hide().catch(() => {});
      return;
    }

    mountedKeyRef.current = null;
    let cancelled = false;

    const syncView = (forceShow = false) => {
      if (cancelled) return;
      const bounds = measureBounds();
      if (!bounds) return;
      if (forceShow || mountedKeyRef.current !== appKey) {
        bridge
          .show(appKey, bounds)
          .then((res) => {
            if (cancelled) return;
            if (res?.ok) mountedKeyRef.current = appKey;
            if (res?.state) setViewState(res.state);
          })
          .catch(() => {});
      } else {
        bridge.setBounds(appKey, bounds).catch(() => {});
      }
    };

    const raf = requestAnimationFrame(() => syncView(true));
    const t1 = window.setTimeout(() => syncView(false), 140);
    const el = hostRef.current;
    let ro: ResizeObserver | null = null;
    if (el && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => syncView(false));
      ro.observe(el);
    }
    const onScrollOrResize = () => syncView(false);
    window.addEventListener('resize', onScrollOrResize);
    window.addEventListener('scroll', onScrollOrResize, true);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(t1);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', onScrollOrResize);
      window.removeEventListener('scroll', onScrollOrResize, true);
    };
  }, [bridge, appKey, active, suspended, measureBounds, viewState.error]);

  useEffect(() => {
    return () => {
      if (bridge) bridge.hide().catch(() => {});
    };
  }, [bridge]);

  return (
    <div className="lux-card rounded-2xl border-2 border-[#E8C87E]/85 bg-[#2E2247] overflow-hidden flex flex-col">
      {/* Toolbar */}
      <div className="px-3 py-2 bg-[#42315E] border-b border-[#E8C87E]/51 flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center flex-wrap gap-1.5">
          {APP_CATALOG.map((item) => {
            const selected = item.key === appKey;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setAppKey(item.key)}
                className={`tactile-spring px-2.5 py-1 rounded-lg text-[0.75rem] font-semibold border-2 transition-colors ${
                  selected
                    ? 'bg-[#8B5CF6]/20 border-[#8B5CF6]/55 text-[#C4B5FD]'
                    : 'bg-[#4A3866] border-[#E8C87E]/85 text-ink-secondary hover:text-ink hover:border-[#E8C87E]/95'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={!isDesktop || !viewState.canGoBack}
            onClick={() => bridge?.navigate(appKey, 'back')}
            className="p-1.5 rounded-lg text-ink-secondary hover:text-ink hover:bg-[#F0D49A]/[0.06] disabled:opacity-30"
            title="Back"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!isDesktop || !viewState.canGoForward}
            onClick={() => bridge?.navigate(appKey, 'forward')}
            className="p-1.5 rounded-lg text-ink-secondary hover:text-ink hover:bg-[#F0D49A]/[0.06] disabled:opacity-30"
            title="Forward"
          >
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!isDesktop}
            onClick={() => bridge?.navigate(appKey, 'reload')}
            className="p-1.5 rounded-lg text-ink-secondary hover:text-ink hover:bg-[#F0D49A]/[0.06] disabled:opacity-30"
            title="Reload"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${viewState.loading ? 'animate-spin text-[#C4B5FD]' : ''}`} />
          </button>
          <button
            type="button"
            disabled={!isDesktop}
            onClick={() => bridge?.zoom(appKey, 'out')}
            className="p-1.5 rounded-lg text-ink-secondary hover:text-ink hover:bg-[#F0D49A]/[0.06] disabled:opacity-30"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!isDesktop}
            onClick={() => bridge?.zoom(appKey, 'reset')}
            className="px-1.5 text-[0.6875rem] font-mono text-ink-secondary hover:text-ink disabled:opacity-30"
            title="Reset Zoom"
          >
            {Math.round((viewState.zoomFactor || 1) * 100)}%
          </button>
          <button
            type="button"
            disabled={!isDesktop}
            onClick={() => bridge?.zoom(appKey, 'in')}
            className="p-1.5 rounded-lg text-ink-secondary hover:text-ink hover:bg-[#F0D49A]/[0.06] disabled:opacity-30"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (bridge) void bridge.openExternal(appKey);
              else window.open(meta.url, '_blank', 'noopener,noreferrer');
            }}
            className="ml-1 px-2.5 py-1 rounded-lg bg-[#4A3866] hover:bg-[#624D82] border-2 border-[#E8C87E]/85 text-[0.71875rem] font-semibold text-ink inline-flex items-center gap-1"
            title="Open in default browser"
          >
            <ExternalLink className="w-3 h-3 text-[#C4B5FD]" />
            <span>Browser</span>
          </button>
          {isDesktop && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Sign out and clear persistent logins for embedded web apps?')) {
                  void bridge?.clearSession();
                }
              }}
              className="p-1.5 rounded-lg bg-amber-500/[0.14] hover:bg-amber-500/20 border-2 border-red-600/25 text-red-300"
              title="Clear embedded app cookies"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Native Electron WebContentsView Host */}
      <div ref={hostRef} className="relative w-full h-[640px] bg-[#2E2247]">
        {isDesktop ? (
          suspended ? (
            <div className="absolute inset-0 flex items-center justify-center text-center p-6">
              <div className="max-w-sm space-y-2">
                <Sparkles className="w-6 h-6 mx-auto text-[#C4B5FD]" />
                <div className="text-[0.9375rem] font-semibold text-ink">
                  {meta.label} paused while drawer or palette is open
                </div>
                <p className="text-[0.8125rem] text-ink-muted">
                  Your login session stays alive in the background. Close the overlay to resume.
                </p>
              </div>
            </div>
          ) : viewState.error ? (
            <div className="absolute inset-0 flex items-center justify-center p-6">
              <div className="max-w-md lux-card rounded-2xl bg-[#4A3866] border-2 border-red-600/30 p-5 text-center space-y-3">
                <div className="text-[0.9375rem] font-bold text-ink">Could not load {meta.label}</div>
                <p className="text-[0.78125rem] font-mono text-ink-secondary">{viewState.error}</p>
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => bridge?.navigate(appKey, 'reload')}
                    className="champagne-btn px-3.5 py-1.5 rounded-xl text-[0.78125rem] font-semibold"
                  >
                    Reload {meta.label}
                  </button>
                  <button
                    type="button"
                    onClick={() => bridge?.openExternal(appKey)}
                    className="px-3.5 py-1.5 rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/85 text-[0.78125rem] font-semibold text-ink"
                  >
                    Open in Browser
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none p-8" aria-live="polite">
              <div className="w-full max-w-md space-y-3">
                <div className="status-pill px-3 py-1.5 text-[0.75rem] font-mono text-ink-secondary">
                  Connecting {meta.label} workspace
                </div>
                <div className="skeleton h-10 w-full" aria-hidden="true" />
                <div className="skeleton h-28 w-full" aria-hidden="true" />
                <div className="skeleton h-10 w-2/3" aria-hidden="true" />
              </div>
            </div>
          )
        ) : (
          <div className="absolute inset-0 flex items-center justify-center p-6">
            <div className="max-w-md lux-card rounded-2xl bg-[#4A3866] border-2 border-[#E8C87E]/85 p-6 text-center space-y-3">
              <Globe className="w-7 h-7 mx-auto text-[#C4B5FD]" />
              <h3 className="text-[1.0625rem] font-bold text-ink">Run {meta.label} Inside GMNI PRSM Desktop</h3>
              <p className="text-[0.8125rem] text-ink-secondary leading-relaxed">
                Open the native GMNI PRSM desktop app to run Figma Web, Rive, Lottie Creator, Meta Ad Library, Vercel, and GitHub directly inside this window with persistent login.
              </p>
              <a
                href={meta.url}
                target="_blank"
                rel="noreferrer"
                className="champagne-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[0.8125rem] font-semibold"
              >
                <span>Open {meta.label} in Browser Tab</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

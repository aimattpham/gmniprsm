import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  Maximize2,
  Minimize2,
  Play,
  PlayCircle,
  Sparkles,
  X,
  Youtube,
  Zap,
} from 'lucide-react';
import { CuratedVideo, LESSON_VIDEOS } from '../data/lessonVideos';
import { neuralVoice } from '../lib/voicePlayer';

const WATCHED_STORAGE_KEY = 'gmni_prsm_watched_videos_v1';

function loadWatchedIds(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(WATCHED_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveWatchedIds(map: Record<string, boolean>) {
  try {
    window.localStorage.setItem(WATCHED_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors in restricted environments.
  }
}

interface LessonVideoShelfProps {
  /** Pass lessonId to auto-load the exact curated videos for that lesson. */
  lessonId?: string;
  /** Or pass an explicit array of curated videos (e.g., for JobCommandCenter). */
  videos?: CuratedVideo[];
  eyebrow?: string;
  heading?: string;
  subtitle?: string;
  compact?: boolean;
}

export const LessonVideoShelf: React.FC<LessonVideoShelfProps> = ({
  lessonId,
  videos,
  eyebrow = 'Elite Video Briefings · Zero Fluff',
  heading = 'Watch the Exact Industry Breakdown, Then Build',
  subtitle = 'Click-to-load embeds keep CPU & RAM near zero on older PCs. Watch with intent, then execute the action box right away.',
  compact = false,
}) => {
  const list = videos ?? (lessonId ? LESSON_VIDEOS[lessonId] ?? [] : []);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [fullscreenVideo, setFullscreenVideo] = useState<CuratedVideo | null>(null);
  const [watched, setWatched] = useState<Record<string, boolean>>(() => loadWatchedIds());
  const [safeMode, setSafeMode] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.dataset.safeMode === 'true'
  );

  useEffect(() => {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
    const sync = () => setSafeMode(document.documentElement.dataset.safeMode === 'true');
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-safe-mode'] });
    return () => obs.disconnect();
  }, []);

  // Close any active iframe when switching lessons or video sets so zero iframes linger in RAM.
  useEffect(() => {
    setPlayingId(null);
    setFullscreenVideo(null);
  }, [lessonId, videos]);

  // Allow ESC key to exit full-screen theater mode cleanly.
  useEffect(() => {
    if (!fullscreenVideo) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreenVideo(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullscreenVideo]);

  if (list.length === 0) return null;

  const watchedCount = list.filter((v) => watched[v.videoId]).length;

  const toggleWatched = (videoId: string) => {
    setWatched((prev) => {
      const next = { ...prev, [videoId]: !prev[videoId] };
      saveWatchedIds(next);
      return next;
    });
  };

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-[#34264D] border-2 border-[#E8C87E]/85 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-mono text-[0.6875rem] uppercase tracking-wider text-[#F0D49A] font-semibold">
            <Youtube className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{eyebrow}</span>
          </div>
          <h3 className="text-[1.0625rem] font-display font-bold text-ink">{heading}</h3>
          {!compact && (
            <p className="text-[0.8125rem] text-ink-secondary leading-relaxed max-w-2xl">
              {subtitle}
            </p>
          )}
        </div>
        <span className="font-mono text-[0.71875rem] font-bold px-2.5 py-1 rounded-full bg-[#2E2247] border-2 border-[#E8C87E]/75 text-[#F0D49A] shrink-0">
          Watched {watchedCount}/{list.length}
        </span>
      </div>

      <div className={`grid grid-cols-1 ${list.length > 1 ? 'xl:grid-cols-2' : ''} gap-4`}>
        {list.map((video) => {
          const isPlaying = playingId === video.videoId;
          const isWatched = Boolean(watched[video.videoId]);
          const watchUrl = `https://www.youtube.com/watch?v=${video.videoId}`;
          const embedUrl = `https://www.youtube-nocookie.com/embed/${video.videoId}?autoplay=1&rel=0&modestbranding=1&fs=1`;
          const thumbUrl = `https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`;

          return (
            <div
              key={video.videoId}
              className={`rounded-xl border-2 overflow-hidden flex flex-col justify-between transition-colors ${
                isWatched
                  ? 'bg-[#1F4A3A]/75 border-emerald-500/50'
                  : 'bg-[#4A3866] border-[#E8C87E]/80'
              }`}
            >
              <div>
                {/* Lightweight Click-to-Load Player / Thumbnail */}
                <div
                  data-no-autoread
                  className="relative aspect-video bg-[#1E1530] overflow-hidden border-b-2 border-[#E8C87E]/50"
                >
                  {isPlaying ? (
                    <>
                      <iframe
                        src={embedUrl}
                        title={video.title}
                        className="w-full h-full border-0"
                        loading="lazy"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                        allowFullScreen
                      />
                      <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setPlayingId(null);
                            setFullscreenVideo(video);
                          }}
                          title="Watch in full-screen app mode"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1E1530]/92 hover:bg-[#8B5CF6] border border-[#E8C87E]/80 text-[0.71875rem] font-mono font-semibold text-[#F0D49A] hover:text-white transition-colors"
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                          <span>Full Screen</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPlayingId(null)}
                          title="Close video player to save RAM"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1E1530]/92 hover:bg-[#1E1530] border border-[#E8C87E]/80 text-[0.71875rem] font-mono font-semibold text-[#F0D49A]"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Close</span>
                        </button>
                      </div>
                    </>
                  ) : safeMode ? (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-4 text-center bg-[#231639]">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-[#1E1530] border border-[#8B5CF6]/70 font-mono text-[0.65625rem] font-bold uppercase tracking-wider text-[#C4B5FD]">
                          {video.focusTag}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#1E1530] border border-[#E8C87E]/70 font-mono text-[0.6875rem] font-bold text-[#F0D49A]">
                          <Clock className="w-3 h-3" />
                          <span>{video.duration}</span>
                        </span>
                      </div>
                      <p className="text-[0.75rem] text-ink-secondary max-w-xs">
                        Safe Mode ON — thumbnail &amp; player preloading disabled to protect older GPUs.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <a
                          href={watchUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#8B5CF6] hover:bg-[#7C3AED] border border-[#E8C87E]/85 text-white text-[0.78125rem] font-semibold"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Open on YouTube (Zero GPU)</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            neuralVoice.stop();
                            setPlayingId(video.videoId);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#2E2247] hover:bg-[#3A2B52] border border-[#E8C87E]/70 text-[#F0D49A] text-[0.75rem] font-semibold"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>Load Inline Player</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        neuralVoice.stop();
                        setPlayingId(video.videoId);
                      }}
                      className="group relative w-full h-full block text-left focus:outline-none"
                      aria-label={`Play ${video.title} inline`}
                    >
                      <img
                        src={thumbUrl}
                        alt={video.title}
                        loading="lazy"
                        className="w-full h-full object-cover opacity-90 group-hover:opacity-100 group-hover:scale-[1.02] transition-all duration-200"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#1E1530]/90 via-[#1E1530]/25 to-transparent" />
                      <div className="absolute top-2.5 left-2.5 flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-[#1E1530]/90 border border-[#8B5CF6]/70 font-mono text-[0.65625rem] font-bold uppercase tracking-wider text-[#C4B5FD]">
                          {video.focusTag}
                        </span>
                      </div>
                      <div className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#1E1530]/92 border border-[#E8C87E]/70 font-mono text-[0.6875rem] font-bold text-[#F0D49A]">
                        <Clock className="w-3 h-3" />
                        <span>{video.duration}</span>
                      </div>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#8B5CF6] group-hover:bg-[#7C3AED] text-white font-semibold text-[0.8125rem] shadow-lg border-2 border-[#E8C87E]/90 transition-transform group-hover:scale-105">
                          <Play className="w-4 h-4 fill-current" />
                          <span>Play Inline</span>
                        </span>
                      </div>
                    </button>
                  )}
                </div>

                {/* Metadata & Zero-Fluff Context */}
                <div className="p-4 space-y-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[0.71875rem] font-mono text-[#C4B5FD]">
                      <span className="font-semibold truncate">{video.channel}</span>
                      <span className="text-ink-muted shrink-0">{video.duration}</span>
                    </div>
                    <h4 className="text-[0.9375rem] font-bold text-ink leading-snug">
                      {video.title}
                    </h4>
                  </div>

                  <div className="p-3 rounded-lg bg-[#2E2247] border border-[#8B5CF6]/55 text-[0.8125rem] text-ink leading-relaxed">
                    <div className="flex items-center gap-1.5 font-mono text-[0.65625rem] uppercase tracking-wider text-[#C4B5FD] font-bold mb-1">
                      <Sparkles className="w-3 h-3" />
                      <span>Why Watch (Zero Fluff)</span>
                    </div>
                    <p>{video.whyWatch}</p>
                  </div>

                  <div className="p-3 rounded-lg bg-[#231B36] border border-[#E8C87E]/70 text-[0.8125rem] text-ink leading-relaxed">
                    <div className="flex items-center gap-1.5 font-mono text-[0.65625rem] uppercase tracking-wider text-[#F0D49A] font-bold mb-1">
                      <Zap className="w-3 h-3" />
                      <span>Apply Right Now</span>
                    </div>
                    <p>{video.applyNow}</p>
                  </div>
                </div>
              </div>

              {/* Action Footer */}
              <div className="px-4 py-3 bg-[#2E2247]/80 border-t border-[#E8C87E]/40 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => toggleWatched(video.videoId)}
                  className={`inline-flex items-center gap-1.5 text-[0.75rem] font-semibold transition-colors ${
                    isWatched ? 'text-emerald-300' : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  {isWatched ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                  ) : (
                    <Circle className="w-4 h-4 text-ink-muted" />
                  )}
                  <span>{isWatched ? 'Watched & Applied' : 'Mark Watched'}</span>
                </button>

                <div className="flex items-center gap-2">
                  {!isPlaying && (
                    <button
                      type="button"
                      onClick={() => {
                        neuralVoice.stop();
                        setPlayingId(video.videoId);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#8B5CF6]/20 hover:bg-[#8B5CF6]/35 border border-[#8B5CF6]/65 text-[0.75rem] font-semibold text-[#EDE9FE]"
                    >
                      <PlayCircle className="w-3.5 h-3.5" />
                      <span>Watch Here</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      neuralVoice.stop();
                      setPlayingId(null);
                      setFullscreenVideo(video);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#8B5CF6]/25 hover:bg-[#8B5CF6]/45 border border-[#E8C87E]/75 text-[0.75rem] font-semibold text-[#F0D49A]"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Full Screen</span>
                  </button>
                  <a
                    href={watchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#4A3866] hover:bg-[#5B457D] border border-[#E8C87E]/75 text-[0.75rem] font-semibold text-[#F0D49A]"
                  >
                    <span>YouTube</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Full-Screen In-App Video Theater Modal */}
      {fullscreenVideo && (
        <div
          data-no-autoread
          className="fixed inset-0 z-[100] bg-[#0B0814]/95 backdrop-blur-md flex flex-col p-3 sm:p-5"
          onClick={() => setFullscreenVideo(null)}
        >
          <div
            className="flex items-center justify-between gap-3 pb-3 max-w-[1600px] w-full mx-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0">
              <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD] truncate">
                {fullscreenVideo.channel} · {fullscreenVideo.duration}
              </div>
              <h3 className="text-[1rem] sm:text-[1.125rem] font-display font-bold text-ink truncate">
                {fullscreenVideo.title}
              </h3>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => toggleWatched(fullscreenVideo.videoId)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2E2247] hover:bg-[#3F2E61] border border-[#E8C87E]/75 text-[0.75rem] font-semibold text-[#F0D49A]"
              >
                {watched[fullscreenVideo.videoId] ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                ) : (
                  <Circle className="w-4 h-4 text-ink-muted" />
                )}
                <span>{watched[fullscreenVideo.videoId] ? 'Watched' : 'Mark Watched'}</span>
              </button>
              <button
                type="button"
                onClick={() => setFullscreenVideo(null)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/60 text-[0.75rem] font-semibold text-rose-100"
              >
                <Minimize2 className="w-4 h-4" />
                <span>Exit Full Screen (ESC)</span>
              </button>
            </div>
          </div>
          <div
            className="flex-1 min-h-0 max-w-[1600px] w-full mx-auto rounded-2xl overflow-hidden border-2 border-[#E8C87E]/85 bg-black shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${fullscreenVideo.videoId}?autoplay=1&rel=0&modestbranding=1&fs=1`}
              title={fullscreenVideo.title}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
            />
          </div>
        </div>
      )}
    </div>
  );
};

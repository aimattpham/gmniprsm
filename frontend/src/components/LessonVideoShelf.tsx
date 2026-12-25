import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, ExternalLink, Maximize2, Play, X, Youtube } from 'lucide-react';
import { LESSON_VIDEOS } from '../data/lessonVideos';
import type { CuratedVideo } from '../data/lessonVideos';
import { neuralVoice } from '../lib/voicePlayer';
import { formatVideoTime, videoEmbedUrl, videoSegmentKey, videoWatchUrl } from '../lib/lessonVideoLinks';

const WATCHED_STORAGE_KEY = 'gmni_prsm_watched_segments_v2';

function loadWatched(): Record<string, boolean> {
  try {
    const value = JSON.parse(window.localStorage.getItem(WATCHED_STORAGE_KEY) ?? '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

interface LessonVideoShelfProps {
  lessonId?: string;
  videos?: CuratedVideo[];
  scope?: string;
  eyebrow?: string;
  heading?: string;
  subtitle?: string;
  compact?: boolean;
}

export const LessonVideoShelf: React.FC<LessonVideoShelfProps> = ({
  lessonId,
  videos,
  scope,
  eyebrow = 'Guided video practice',
  heading = 'Watch, predict and build',
  subtitle = 'Watch the selected segment, answer the prediction, then complete and check the exercise.',
  compact = false,
}) => {
  const list = videos ?? (lessonId ? LESSON_VIDEOS[lessonId] ?? [] : []);
  const currentScope = scope ?? lessonId ?? heading;
  const [playing, setPlaying] = useState<string | null>(null);
  const [theater, setTheater] = useState<string | null>(null);
  const [watched, setWatched] = useState<Record<string, boolean>>(loadWatched);
  const [safeMode, setSafeMode] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.dataset.safeMode === 'true'
  );

  useEffect(() => {
    const sync = () => setSafeMode(document.documentElement.dataset.safeMode === 'true');
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-safe-mode'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setPlaying(null);
    setTheater(null);
  }, [currentScope, videos]);

  useEffect(() => {
    if (!theater) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setTheater(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [theater]);

  const toggleWatched = (key: string) => {
    setWatched(previous => {
      const next = { ...previous, [key]: !previous[key] };
      try {
        window.localStorage.setItem(WATCHED_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // The current session still works when storage is unavailable.
      }
      return next;
    });
  };
  const theaterVideo = list.find(video => videoSegmentKey(currentScope, video) === theater);
  if (!list.length) return null;

  return (
    <section className="p-4 sm:p-5 rounded-2xl bg-[#34264D] border-2 border-[#E8C87E]/85 space-y-4">
      <div className="flex flex-wrap justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-mono text-xs uppercase text-[#F0D49A]">
            <Youtube className="w-4 h-4" /> {eyebrow}
          </div>
          <h3 className="text-lg font-bold text-ink">{heading}</h3>
          {!compact && <p className="text-sm text-ink-secondary">{subtitle}</p>}
        </div>
        <span className="text-xs font-mono text-[#F0D49A]">
          Watched {list.filter(v => watched[videoSegmentKey(currentScope, v)]).length}/{list.length}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-4">
        {list.map(video => {
          const key = videoSegmentKey(currentScope, video);
          const isWatched = Boolean(watched[key]);
          return (
            <article key={key} className="rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/75 overflow-hidden">
              <div data-no-autoread className="aspect-video max-h-[460px] bg-[#1E1530] flex items-center justify-center">
                {playing === key ? (
                  <iframe src={videoEmbedUrl(video)} title={video.title} className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen />
                ) : (
                  <button type="button" className="champagne-btn inline-flex items-center gap-2 px-4 py-2 rounded-xl"
                    onClick={() => { neuralVoice.stop(); setPlaying(key); }}>
                    <Play className="w-4 h-4" /> Play selected segment
                  </button>
                )}
              </div>
              <div className="p-4 space-y-3">
                <div className="space-y-1">
                  <div className="text-xs font-mono text-[#C4B5FD]">{video.channel} · {video.focusTag}</div>
                  <h4 className="font-bold text-ink">{video.title}</h4>
                  <div className="flex items-center gap-1.5 text-xs text-[#F0D49A] font-mono">
                    <Clock className="w-3.5 h-3.5" /> {formatVideoTime(video.startSeconds)}–{formatVideoTime(video.endSeconds)}
                  </div>
                </div>
                <p className="text-sm text-ink-secondary">{video.whyWatch}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {[
                    ['Predict before building', video.predict],
                    ['Practice', video.applyNow],
                    ['Debug', video.debug],
                    ['Capture proof', video.proof],
                  ].map(([label, text]) => (
                    <div key={label} className="p-3 rounded-lg bg-[#2E2247] border border-[#E8C87E]/55 space-y-1">
                      <h5 className="text-xs font-mono font-bold uppercase text-[#F0D49A]">{label}</h5>
                      <p className="text-sm text-ink leading-relaxed">{text}</p>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#F0D49A]">
                  <button type="button" onClick={() => toggleWatched(key)} aria-pressed={isWatched}
                    className="inline-flex items-center gap-1.5">
                    {isWatched && <CheckCircle2 className="w-4 h-4" />}
                    {isWatched ? 'Watched' : 'Mark watched'}
                  </button>
                  {playing === key && <button type="button" onClick={() => setPlaying(null)}>Close player</button>}
                  <button type="button" onClick={() => { neuralVoice.stop(); setPlaying(null); setTheater(key); }}
                    className="inline-flex items-center gap-1.5"><Maximize2 className="w-3.5 h-3.5" /> Theater</button>
                  <a href={videoWatchUrl(video)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5">
                    Open on YouTube <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  {safeMode && <span>Safe Mode · click to load video</span>}
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {theaterVideo && (
        <div role="dialog" aria-modal="true" aria-label={theaterVideo.title}
          className="fixed inset-0 z-[100] bg-[#0B0814]/95 flex flex-col p-4" data-no-autoread>
          <div className="flex items-center justify-between gap-3 pb-3 text-ink">
            <span>{theaterVideo.title}</span>
            <button type="button" onClick={() => setTheater(null)} className="inline-flex items-center gap-1"><X className="w-4 h-4" /> Close</button>
          </div>
          <iframe src={videoEmbedUrl(theaterVideo)} title={theaterVideo.title} className="flex-1 min-h-0 w-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen />
        </div>
      )}
    </section>
  );
};

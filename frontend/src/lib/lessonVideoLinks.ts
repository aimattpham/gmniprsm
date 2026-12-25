import type { CuratedVideo } from '../data/lessonVideos';

export function videoSegmentKey(scope: string, video: CuratedVideo): string {
  return JSON.stringify([scope, video.videoId, video.startSeconds, video.endSeconds]);
}

export function formatVideoTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
}

export function videoWatchUrl(video: CuratedVideo): string {
  return `https://www.youtube.com/watch?v=${video.videoId}&t=${video.startSeconds}s`;
}

export function videoEmbedUrl(video: CuratedVideo): string {
  const params = new URLSearchParams({
    autoplay: '1',
    rel: '0',
    fs: '1',
    start: String(video.startSeconds),
    end: String(video.endSeconds),
  });
  return `https://www.youtube-nocookie.com/embed/${video.videoId}?${params}`;
}

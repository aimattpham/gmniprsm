import type { CareerModule } from '../types/studio';
import { LESSON_BRIEFINGS } from './lessonBriefings';

export interface CuratedVideo {
  videoId: string;
  title: string;
  channel: string;
  duration: string;
  focusTag: string;
  whyWatch: string;
  applyNow: string;
  startSeconds: number;
  endSeconds: number;
  videoLengthSeconds: number;
  predict: string;
  debug: string;
  proof: string;
}

export const LESSON_VIDEOS: Record<string, CuratedVideo[]> = Object.fromEntries(
  Object.entries(LESSON_BRIEFINGS).map(([id, video]) => [id, [video]])
);

// Reuse the relevant study segments in the job preparation workspace.
export const JOB_PLAYBOOK_VIDEOS: Record<CareerModule, CuratedVideo[]> = {
  motion: ['m-6-1', 'm-6-2', 'm-6-3', 'm-6-4'].map(id => LESSON_BRIEFINGS[id]),
  creative_dev: ['cd-6-1', 'cd-6-2', 'cd-6-3'].map(id => LESSON_BRIEFINGS[id]),
};

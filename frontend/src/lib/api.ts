import {
  CareerModule,
  CaseStudyResponse,
  GradeReport,
  InterviewGradeReport,
  InterviewMode,
  StudioProgressState,
} from '../types/studio';

const LOCAL_API_ORIGIN = ['http:', '//', '127.0.0.1', ':8430'].join('');

function getApiBase(): string {
  if (typeof window !== 'undefined' && window.location.protocol === 'file:') {
    return LOCAL_API_ORIGIN;
  }
  return '';
}

const STORAGE_KEY = 'alx_career_studio_state_v1';

export const DEFAULT_PROGRESS: StudioProgressState = {
  completedLessonIds: [],
  streakDays: 1,
  portfolioDrafts: {},
  gradeReports: [],
  completedDemoPrompts: [],
  jobApplications: [],
};

export interface AiProviderStatus {
  ok?: boolean;
  has_live_llm?: boolean;
  provider_order: string[];
  configured_providers: string[];
  primary_cloud_provider?: string | null;
  cloud_whisper_ready?: boolean;
  audio_providers?: string[];
  primary_audio_provider?: string;
}

export interface PrismChatMessage {
  role: 'user' | 'assistant';
  content: string;
  provider?: string;
  nextStep?: string;
}

export interface PrismChatResponse {
  answer: string;
  actionable_next_step: string;
  engine_mode: string;
  provider_label?: string;
  configured_providers?: number;
}

export function loadLocalProgress(): StudioProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    return { ...DEFAULT_PROGRESS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveLocalProgress(state: StudioProgressState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export async function syncProgressToBackend(state: StudioProgressState): Promise<void> {
  saveLocalProgress(state);
  try {
    await fetch(`${getApiBase()}/api/progress`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state),
    });
  } catch {
    // offline-safe fallback
  }
}

async function fetchWithStartupRetry(
  url: string,
  init?: RequestInit,
  retries = 3
): Promise<Response> {
  let lastErr: unknown;
  for (let i = 0; i <= retries; i += 1) {
    try {
      return await fetch(url, init);
    } catch (err) {
      lastErr = err;
      if (i < retries && err instanceof TypeError) {
        await new Promise((r) => setTimeout(r, 250 * (i + 1)));
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

export async function fetchRuntimePlatform(): Promise<{
  platform: 'macos' | 'windows';
  strictProgression: boolean;
}> {
  try {
    const res = await fetchWithStartupRetry(`${getApiBase()}/api/health`);
    if (res.ok) {
      const data = await res.json();
      if (data.platform === 'windows' || data.platform === 'macos') {
        return {
          platform: data.platform,
          strictProgression: Boolean(data.strict_progression),
        };
      }
    }
  } catch {
    // fallback to browser userAgent detection
  }
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent.toLowerCase() : '';
  const isWin = ua.includes('windows') || ua.includes('win32') || ua.includes('win64');
  return {
    platform: isWin ? 'windows' : 'macos',
    strictProgression: isWin,
  };
}

export async function fetchAiProviderStatus(): Promise<AiProviderStatus | null> {
  try {
    const res = await fetch(`${getApiBase()}/api/ai/status`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function chatWithPrismSensei(payload: {
  module: CareerModule;
  active_view: string;
  lesson_title?: string;
  has_after_effects?: boolean;
  message: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  context_summary?: string;
}): Promise<PrismChatResponse> {
  const res = await fetch(`${getApiBase()}/api/assistant/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Prism Sensei returned HTTP ${res.status}`);
  }
  return await res.json();
}

export async function triggerWindowsAutoInstall(): Promise<{ ok: boolean; message: string }> {
  try {
    const res = await fetch(`${getApiBase()}/api/install-free-tools`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ auto: true }),
    });
    if (!res.ok) {
      return {
        ok: false,
        message: 'Automatic installer could not start. Open Tools & Sandbox to retry.',
      };
    }
    return await res.json();
  } catch {
    return {
      ok: false,
      message: 'Could not connect to the local installer endpoint. Open Tools & Sandbox to retry.',
    };
  }
}

export async function fetchBackendProgress(): Promise<{
  state?: Partial<StudioProgressState>;
  grade_reports?: GradeReport[];
} | null> {
  try {
    const res = await fetchWithStartupRetry(`${getApiBase()}/api/progress`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchToolsStatus(): Promise<Record<string, boolean> | null> {
  try {
    const res = await fetch(`${getApiBase()}/api/tools-status`);
    if (!res.ok) return null;
    const data = await res.json();
    return data && data.tools ? data.tools : null;
  } catch {
    return null;
  }
}

export async function installFreeTools(): Promise<{ ok: boolean; message: string }> {
  const res = await fetch(`${getApiBase()}/api/install-free-tools`, { method: 'POST' });
  if (!res.ok) {
    throw new Error(`Installer returned HTTP ${res.status}`);
  }
  return await res.json();
}

export async function gradeExerciseProof(payload: {
  module: CareerModule;
  lesson_id: string;
  lesson_title: string;
  drill_title: string;
  drill_steps: string[];
  completed_steps: string[];
  proof_check: string;
  capture_type: 'none' | 'snapshot' | 'recording' | 'upload';
  capture_filename: string;
  capture_width: number;
  capture_height: number;
  recording_seconds: number;
  learner_notes: string;
  image_base64: string | null;
}): Promise<{
  score: number;
  passed: boolean;
  verdict: string;
  summary: string;
  what_looks_good: string[];
  fixes_to_100: string[];
  engine_mode: string;
}> {
  const res = await fetch(`${getApiBase()}/api/grade/exercise`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Exercise grader returned HTTP ${res.status}`);
  }
  return await res.json();
}

export async function submitForGrading(
  module: CareerModule,
  payload: {
    deliverable_id: string;
    deliverable_title: string;
    project_name: string;
    live_url?: string;
    github_url?: string;
    media_filename?: string;
    code_snippet?: string;
    notes?: string;
    previous_version: number;
    completed_checklist_count: number;
    total_checklist_count: number;
  }
): Promise<GradeReport> {
  const endpoint = module === 'motion' ? '/api/grade/motion' : '/api/grade/creative-dev';
  const res = await fetch(`${getApiBase()}${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Grader returned HTTP ${res.status}`);
  }
  return await res.json();
}

export async function requestCaseStudyInterview(payload: {
  module: CareerModule;
  project_title: string;
  raw_ramble: string;
}): Promise<CaseStudyResponse> {
  const res = await fetch(`${getApiBase()}/api/case-study-interview`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Case study engine returned HTTP ${res.status}`);
  }
  return await res.json();
}

export async function askStudioTutor(payload: {
  module: CareerModule;
  lesson_id: string;
  lesson_title: string;
  question: string;
  context_summary?: string;
}): Promise<{ answer: string; actionable_next_step: string; engine_mode: string }> {
  const res = await fetch(`${getApiBase()}/api/tutor`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Tutor returned HTTP ${res.status}`);
  }
  return await res.json();
}

export async function transcribeInterviewAudio(payload: {
  audio_base64: string;
  mime_type: string;
}): Promise<{
  ok: boolean;
  transcript: string;
  provider: string;
  ms?: number;
  error?: string;
}> {
  const res = await fetch(`${getApiBase()}/api/interview/transcribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Whisper transcription returned HTTP ${res.status}`);
  }
  return await res.json();
}

export async function sendInterviewTurn(payload: {
  module: CareerModule;
  mode: InterviewMode;
  work_priority: string;
  company_vibe: string;
  transcript: Array<{ role: 'interviewer' | 'candidate'; text: string }>;
}): Promise<{
  interviewer_reply: string;
  stage_index: number;
  stage_label: string;
  total_stages: number;
  live_micro_signal: string;
  is_complete: boolean;
  provider_used: string;
}> {
  const res = await fetch(`${getApiBase()}/api/interview/turn`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Interview turn returned HTTP ${res.status}`);
  }
  return await res.json();
}

export async function gradeFullInterview(payload: {
  module: CareerModule;
  mode: InterviewMode;
  work_priority: string;
  transcript: Array<{ role: 'interviewer' | 'candidate'; text: string }>;
}): Promise<InterviewGradeReport> {
  const res = await fetch(`${getApiBase()}/api/interview/grade`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Interview grader returned HTTP ${res.status}`);
  }
  return await res.json();
}


export interface EasingSpecResult {
  name: string;
  cubic_bezier: string;
  duration_ms: number;
  resolve_ae_influence: string;
  gsap_ease: string;
  spring_stiffness: number;
  spring_damping: number;
  feel_note: string;
}

export interface HeatmapPinResult {
  x_pct: number;
  y_pct: number;
  order: number;
  label: string;
  note: string;
}

export interface EyeTrainerQuestion {
  scenario: string;
  option_a: string;
  option_b: string;
  pro_choice: 'A' | 'B';
  explanation: string;
}

export interface ArsenalToolResult {
  ok: boolean;
  tool_id: string;
  provider_used: string;
  headline: string;
  score: number | null;
  summary: string;
  sections: Array<{ title: string; items: string[] }>;
  code_block: string | null;
  copy_blocks: Array<{ label: string; text: string }>;
  swatches: Array<{ name: string; hex: string; usage: string }>;
  storyboard_prompts: Array<{ frame_label: string; prompt: string }>;
  voiceover_script: string | null;
  sfx_cues: Array<{ time: string; sound: string; purpose: string }>;
  easing_spec?: EasingSpecResult | null;
  heatmap_pins?: HeatmapPinResult[];
  missing_keywords?: string[];
  case_study_html?: string | null;
  eye_trainer_questions?: EyeTrainerQuestion[];
  next_move: string;
}

export async function runArsenalTool(payload: {
  tool_id: string;
  module: CareerModule;
  user_input: string;
  secondary_input?: string;
  option_value?: string;
  images_base64?: string[];
}): Promise<ArsenalToolResult> {
  const res = await fetch(`${getApiBase()}/api/arsenal/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`AI Arsenal returned HTTP ${res.status}`);
  }
  return await res.json();
}

export async function generateStoryboardImage(payload: {
  prompt: string;
  frame_label: string;
}): Promise<{ ok: boolean; provider_used: string; image_data_url: string }> {
  const res = await fetch(`${getApiBase()}/api/arsenal/storyboard-image`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Storyboard generator returned HTTP ${res.status}`);
  }
  return await res.json();
}

export type VoiceStyleParam =
  | 'narrator_anime_girl'
  | 'narrator_deep_male'
  | 'narrator_warm'
  | 'commercial_warm'
  | 'hiring_manager'
  | 'energetic_ad'
  | 'calm_mentor';

export async function synthesizeCloudVoice(
  payload: {
    text: string;
    voice?: VoiceStyleParam;
  },
  signal?: AbortSignal
): Promise<{
  ok: boolean;
  provider_used: string;
  mime_type: string;
  audio_base64: string;
  cached?: boolean;
  ms?: number;
  note?: string;
}> {
  const res = await fetch(`${getApiBase()}/api/ai/tts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });
  if (!res.ok) {
    throw new Error(`Cloud TTS returned HTTP ${res.status}`);
  }
  return await res.json();
}

export async function synthesizeCloudVoiceStream(
  payload: {
    text: string;
    voice?: VoiceStyleParam;
  },
  signal?: AbortSignal
): Promise<{ blob: Blob; provider: string; cached: boolean }> {
  const res = await fetch(`${getApiBase()}/api/ai/tts/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });
  if (!res.ok) {
    throw new Error(`TTS stream returned HTTP ${res.status}`);
  }
  const blob = await res.blob();
  return {
    blob,
    provider: res.headers.get('X-TTS-Provider') || 'pocket_tts_leda_local',
    cached: res.headers.get('X-TTS-Cache') === 'HIT',
  };
}

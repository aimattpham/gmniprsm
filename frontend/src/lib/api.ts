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
const AUTH_TOKEN_KEY = 'gmni_access_token_v1';

export function getAuthToken(): string {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY) || sessionStorage.getItem(AUTH_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token: string): void {
  try {
    if (token) {
      localStorage.setItem(AUTH_TOKEN_KEY, token);
      sessionStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      sessionStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {
    // ignore storage quota errors
  }
}

async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  const token = getAuthToken();
  const headers = new Headers(init?.headers || {});
  if (token && !headers.has('X-GMNI-Token')) {
    headers.set('X-GMNI-Token', token);
  }
  const res = await fetch(`${getApiBase()}${path}`, {
    ...init,
    headers,
    credentials: 'same-origin',
  });
  if (res.status === 401 && path !== '/api/auth/login' && path !== '/api/auth/status') {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('gmni-auth-required'));
    }
  }
  return res;
}

export interface AuthStatusResponse {
  ok: boolean;
  required: boolean;
  authenticated: boolean;
  hosted_web: boolean;
}

export async function fetchAuthStatus(): Promise<AuthStatusResponse | null> {
  try {
    const res = await apiFetch('/api/auth/status');
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function loginWithPasscode(
  passcode: string
): Promise<{ ok: boolean; token?: string; error?: string }> {
  const res = await apiFetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  const data = await res.json().catch(() => ({ ok: false, error: 'Login failed' }));
  if (res.ok && data.ok) {
    if (data.token) setAuthToken(String(data.token));
    return { ok: true, token: data.token };
  }
  return { ok: false, error: data.error || 'Incorrect passcode.' };
}

export async function logoutPasscode(): Promise<void> {
  setAuthToken('');
  try {
    await apiFetch('/api/auth/logout', { method: 'POST' });
  } catch {
    // ignore
  }
}

export async function exportProgressBackup(): Promise<{
  schema_version: number;
  exported_at: string;
  state: Partial<StudioProgressState>;
  grade_reports: GradeReport[];
}> {
  const res = await apiFetch('/api/progress/export');
  if (!res.ok) throw new Error(`Export returned HTTP ${res.status}`);
  return await res.json();
}

export async function importProgressBackup(
  bundle: unknown
): Promise<{ ok: boolean; imported_reports: number; updated_at: string }> {
  const res = await apiFetch('/api/progress/import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(bundle),
  });
  if (!res.ok) throw new Error(`Import returned HTTP ${res.status}`);
  return await res.json();
}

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
    await apiFetch('/api/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state),
    });
  } catch {
    // offline-safe fallback
  }
}

async function fetchWithStartupRetry(
  path: string,
  init?: RequestInit,
  retries = 3
): Promise<Response> {
  let lastErr: unknown;
  for (let i = 0; i <= retries; i += 1) {
    try {
      return await apiFetch(path, init);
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
  hostedWeb: boolean;
  passcodeRequired: boolean;
}> {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent.toLowerCase() : '';
  const uaIsWin = ua.includes('windows') || ua.includes('win32') || ua.includes('win64');
  try {
    const res = await fetchWithStartupRetry('/api/health');
    if (res.ok) {
      const data = await res.json();
      const hostedWeb = Boolean(data.hosted_web);
      const passcodeRequired = Boolean(data.passcode_required);
      if (hostedWeb || data.platform === 'web') {
        return {
          platform: uaIsWin ? 'windows' : 'macos',
          strictProgression: uaIsWin,
          hostedWeb: true,
          passcodeRequired,
        };
      }
      if (data.platform === 'windows' || data.platform === 'macos') {
        return {
          platform: data.platform,
          strictProgression: Boolean(data.strict_progression),
          hostedWeb: false,
          passcodeRequired,
        };
      }
    }
  } catch {
    // fallback to browser userAgent detection
  }
  return {
    platform: uaIsWin ? 'windows' : 'macos',
    strictProgression: uaIsWin,
    hostedWeb: false,
    passcodeRequired: false,
  };
}

export async function fetchAiProviderStatus(): Promise<AiProviderStatus | null> {
  try {
    const res = await apiFetch('/api/ai/status');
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
  const res = await apiFetch('/api/assistant/chat', {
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
    const res = await apiFetch('/api/install-free-tools', {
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
    const res = await fetchWithStartupRetry('/api/progress');
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchToolsStatus(): Promise<Record<string, boolean> | null> {
  try {
    const res = await apiFetch('/api/tools-status');
    if (!res.ok) return null;
    const data = await res.json();
    return data && data.tools ? data.tools : null;
  } catch {
    return null;
  }
}

export async function installFreeTools(): Promise<{ ok: boolean; message: string }> {
  const res = await apiFetch('/api/install-free-tools', { method: 'POST' });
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
  const res = await apiFetch('/api/grade/exercise', {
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
  const res = await apiFetch(endpoint, {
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
  const res = await apiFetch('/api/case-study-interview', {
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
  const res = await apiFetch('/api/tutor', {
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
  const res = await apiFetch('/api/interview/transcribe', {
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
  const res = await apiFetch('/api/interview/turn', {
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
  const res = await apiFetch('/api/interview/grade', {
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
  const res = await apiFetch('/api/arsenal/run', {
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
  const res = await apiFetch('/api/arsenal/storyboard-image', {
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
  const res = await apiFetch('/api/ai/tts', {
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
  const res = await apiFetch('/api/ai/tts/stream', {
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

export async function apiFetchLocalVoice(text: string, signal: AbortSignal): Promise<Blob | null> {
  if (typeof navigator === 'undefined' || !/Windows/i.test(navigator.userAgent)) return null;
  const res = await apiFetch('/api/ai/tts/local', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
    signal,
  });
  return res.ok && res.headers.get('Content-Type')?.includes('audio/wav') ? await res.blob() : null;
}

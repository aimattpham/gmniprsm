import {
  apiFetchLocalVoice,
  synthesizeCloudVoice,
  synthesizeCloudVoiceStream,
  VoiceStyleParam,
} from './api';

export type NeuralVoiceStyle = VoiceStyleParam;

export interface VoicePlayerState {
  enabled: boolean;
  isSpeaking: boolean;
  isLoading: boolean;
  needsUnlock: boolean;
  providerLabel: string;
  activeElement: HTMLElement | null;
}

const STORAGE_KEY = 'gmni_hover_read_enabled_v1';
const MAX_CACHE_ENTRIES = 160;
const FIRST_CHUNK_MAX = 130;
const NEXT_CHUNK_MAX = 200;

function splitSingleLongSentence(sentence: string, maxChars: number): string[] {
  const parts: string[] = [];
  let rest = sentence.trim();
  while (rest.length > maxChars) {
    let cut = rest.lastIndexOf(', ', maxChars);
    if (cut < Math.floor(maxChars * 0.45)) {
      cut = rest.lastIndexOf(' ', maxChars);
    }
    if (cut < 1) cut = maxChars;
    parts.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).replace(/^,\s*/, '').trim();
  }
  if (rest) parts.push(rest);
  return parts;
}

function splitIntoChunks(text: string): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const rawSentences = cleaned.split(/(?<=[.!?])\s+/).filter(Boolean);
  const units: string[] = [];
  for (const s of rawSentences) {
    const cap = units.length === 0 ? FIRST_CHUNK_MAX : NEXT_CHUNK_MAX;
    if (s.length > cap) {
      units.push(...splitSingleLongSentence(s, cap));
    } else {
      units.push(s);
    }
  }

  const chunks: string[] = [];
  let current = '';
  for (const u of units) {
    const limit = chunks.length === 0 ? FIRST_CHUNK_MAX : NEXT_CHUNK_MAX;
    if (!current) {
      current = u;
    } else if (current.length + 1 + u.length <= limit) {
      current = `${current} ${u}`;
    } else {
      chunks.push(current);
      current = u;
    }
  }
  if (current) {
    chunks.push(current);
  }
  return chunks;
}

async function isValidAudioBlob(blob: Blob): Promise<boolean> {
  if (!blob || blob.size < 44) return false;
  try {
    const head = new Uint8Array(await blob.slice(0, 4).arrayBuffer());
    if (head.length < 4) return false;
    // WAV: "RIFF"
    if (head[0] === 0x52 && head[1] === 0x49 && head[2] === 0x46 && head[3] === 0x46) return true;
    // MP3: "ID3" or frame sync 0xFF 0xE0 mask
    if (head[0] === 0x49 && head[1] === 0x44 && head[2] === 0x33) return true;
    if (head[0] === 0xff && (head[1] & 0xe0) === 0xe0) return true;
    // OGG: "OggS"
    if (head[0] === 0x4f && head[1] === 0x67 && head[2] === 0x67 && head[3] === 0x53) return true;
    return false;
  } catch {
    return false;
  }
}

function base64ToBlobUrl(b64: string, mimeType: string): string {
  const bin = atob(b64);
  const len = bin.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = bin.charCodeAt(i);
  }
  return URL.createObjectURL(new Blob([bytes], { type: mimeType }));
}

function providerFriendlyLabel(provider: string): string {
  if (provider.includes('gemini_leda_bundled')) return 'Gemini Leda (Bundled 0ms)';
  if (provider.includes('pocket_tts')) return 'Gemini Leda (Local CPU)';
  if (provider.includes('gemini')) return 'Gemini Leda Neural';
  return 'Anime Neural Voice';
}

class NeuralVoiceController {
  private enabled: boolean;
  private isSpeaking = false;
  private isLoading = false;
  private needsUnlock = false;
  private providerLabel = 'Anime Neural Voice';
  private activeElement: HTMLElement | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private abortCtrl: AbortController | null = null;
  private cache = new Map<string, string>();
  private lastKey = '';
  private seq = 0;
  private pendingUrl: string | null = null;
  private cancelPlayback: (() => void) | null = null;
  private listeners = new Set<(state: VoicePlayerState) => void>();

  constructor() {
    this.enabled = true;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved !== null) this.enabled = saved === '1';
    } catch {
      // ignore
    }

    if (typeof window !== 'undefined') {
      const unlock = () => {
        if (this.needsUnlock) {
          this.needsUnlock = false;
          if (this.pendingUrl && this.enabled) {
            const url = this.pendingUrl;
            this.pendingUrl = null;
            void this.playSingleChunk(url, this.seq);
          } else {
            this.emit();
          }
        }
      };
      window.addEventListener('pointerdown', unlock, { passive: true });
      window.addEventListener('keydown', unlock, { passive: true });
    }
  }

  getState(): VoicePlayerState {
    return {
      enabled: this.enabled,
      isSpeaking: this.isSpeaking,
      isLoading: this.isLoading,
      needsUnlock: this.needsUnlock,
      providerLabel: this.providerLabel,
      activeElement: this.activeElement,
    };
  }

  subscribe(fn: (state: VoicePlayerState) => void): () => void {
    this.listeners.add(fn);
    fn(this.getState());
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit() {
    const snap = this.getState();
    this.listeners.forEach((fn) => fn(snap));
  }

  private setCache(key: string, blobUrl: string) {
    if (this.cache.has(key)) {
      const old = this.cache.get(key);
      if (old && old !== blobUrl && old.startsWith('blob:')) {
        URL.revokeObjectURL(old);
      }
      this.cache.delete(key);
    }
    this.cache.set(key, blobUrl);
    while (this.cache.size > MAX_CACHE_ENTRIES) {
      const oldestKey = this.cache.keys().next().value;
      if (!oldestKey) break;
      const oldestUrl = this.cache.get(oldestKey);
      this.cache.delete(oldestKey);
      if (oldestUrl && oldestUrl.startsWith('blob:')) {
        URL.revokeObjectURL(oldestUrl);
      }
    }
  }

  setEnabled(next: boolean) {
    this.enabled = next;
    try {
      localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
    } catch {
      // ignore
    }
    if (!next) {
      this.stop();
    } else {
      this.emit();
    }
  }

  toggleEnabled(): boolean {
    if (this.isSpeaking || this.isLoading) {
      this.stop();
      this.setEnabled(false);
      return false;
    }
    const next = !this.enabled;
    this.setEnabled(next);
    return next;
  }

  stop() {
    this.seq += 1;
    this.pendingUrl = null;
    this.needsUnlock = false;
    if (this.cancelPlayback) {
      const cancel = this.cancelPlayback;
      this.cancelPlayback = null;
      cancel();
    }
    if (this.abortCtrl) {
      try {
        this.abortCtrl.abort();
      } catch {
        // ignore
      }
      this.abortCtrl = null;
    }
    if (this.audioEl) {
      try {
        this.audioEl.onended = null;
        this.audioEl.onerror = null;
        this.audioEl.pause();
        this.audioEl.currentTime = 0;
      } catch {
        // ignore
      }
      this.audioEl = null;
    }
    this.lastKey = '';
    this.isSpeaking = false;
    this.isLoading = false;
    this.activeElement = null;
    this.emit();
  }

  private async speakLocal(chunk: string, mySeq: number): Promise<boolean> {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
    const synth = window.speechSynthesis;
    const voices = synth.getVoices().filter((v) => v.localService);
    const voice = voices.find((v) => /^en[-_]/i.test(v.lang)) || voices[0];
    if (!voice || this.seq !== mySeq) return false;
    return new Promise((resolve) => {
      const utterance = new SpeechSynthesisUtterance(chunk);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      let done = false;
      const finish = (ok: boolean) => {
        if (done) return;
        done = true;
        clearTimeout(startTimer);
        clearTimeout(endTimer);
        this.cancelPlayback = null;
        resolve(ok);
      };
      const startTimer = window.setTimeout(() => {
        synth.cancel();
        finish(false);
      }, 2500);
      const endTimer = window.setTimeout(() => {
        synth.cancel();
        finish(false);
      }, Math.max(15000, chunk.length * 250));
      this.cancelPlayback = () => {
        synth.cancel();
        finish(false);
      };
      utterance.onstart = () => {
        clearTimeout(startTimer);
        if (this.seq !== mySeq) return;
        this.providerLabel = 'Local system voice';
        this.isLoading = false;
        this.isSpeaking = true;
        this.emit();
      };
      utterance.onend = () => finish(this.seq === mySeq);
      utterance.onerror = () => finish(false);
      try { synth.speak(utterance); } catch { finish(false); }
    });
  }

  private async fetchChunk(
    chunk: string,
    voice: NeuralVoiceStyle,
    signal: AbortSignal
  ): Promise<string | null> {
    const key = `${voice}:${chunk}`;
    const hit = this.cache.get(key);
    if (hit) {
      this.cache.delete(key);
      this.cache.set(key, hit);
      return hit;
    }

    // Only try Windows local WAV endpoint when running on localhost.
    const isLocalHost = typeof window !== 'undefined' && ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
    if (isLocalHost) {
      try {
        const local = await apiFetchLocalVoice(chunk, signal);
        if (local && await isValidAudioBlob(local)) {
          const url = URL.createObjectURL(local);
          this.setCache(key, url);
          this.providerLabel = 'Windows system voice';
          return url;
        }
      } catch {
        if (signal.aborted) return null;
      }
    }

    // Primary: raw audio endpoint with header validation (fallback to JSON + 2 retries for cold 2015 CPU warmup)
    for (let attempt = 0; attempt < 3; attempt += 1) {
      if (signal.aborted) return null;
      try {
        const res = await synthesizeCloudVoiceStream({ text: chunk, voice }, signal);
        if (signal.aborted) return null;
        if (res.blob && (await isValidAudioBlob(res.blob))) {
          const blobUrl = URL.createObjectURL(res.blob);
          this.setCache(key, blobUrl);
          this.providerLabel = providerFriendlyLabel(res.provider);
          return blobUrl;
        }
        throw new Error('Invalid audio stream header');
      } catch {
        if (signal.aborted) return null;
        // Fallback to JSON endpoint before retrying
        try {
          const jsonRes = await synthesizeCloudVoice({ text: chunk, voice }, signal);
          if (signal.aborted) return null;
          if (jsonRes.ok && jsonRes.audio_base64 && jsonRes.mime_type) {
            const blobUrl = base64ToBlobUrl(jsonRes.audio_base64, jsonRes.mime_type);
            this.setCache(key, blobUrl);
            this.providerLabel = providerFriendlyLabel(jsonRes.provider_used);
            return blobUrl;
          }
        } catch {
          if (signal.aborted) return null;
        }
        if (attempt < 2) {
          await new Promise((r) => setTimeout(r, 350));
        }
      }
    }
    return null;
  }

  private evictUrlFromCache(blobUrl: string) {
    for (const [k, v] of this.cache.entries()) {
      if (v === blobUrl) {
        this.cache.delete(k);
        if (v.startsWith('blob:')) {
          URL.revokeObjectURL(v);
        }
        break;
      }
    }
  }

  private playSingleChunk(blobUrl: string, mySeq: number): Promise<boolean> {
    return new Promise((resolve) => {
      if (this.seq !== mySeq) {
        resolve(false);
        return;
      }
      if (this.audioEl) {
        try {
          this.audioEl.onended = null;
          this.audioEl.onerror = null;
          this.audioEl.pause();
        } catch {
          // ignore
        }
      }
      const audio = new Audio(blobUrl);
      this.audioEl = audio;
      this.isLoading = false;
      this.isSpeaking = true;
      this.emit();

      this.cancelPlayback = () => {
        audio.onended = null;
        audio.onerror = null;
        audio.pause();
        resolve(false);
      };
      audio.onended = () => {
        this.cancelPlayback = null;
        resolve(this.seq === mySeq);
      };
      audio.onerror = () => {
        this.cancelPlayback = null;
        this.evictUrlFromCache(blobUrl);
        resolve(false);
      };
      audio.play().catch((err) => {
        if (this.seq !== mySeq) {
          resolve(false);
          return;
        }
        this.cancelPlayback = null;
        this.isSpeaking = false;
        if (err && err.name === 'NotAllowedError') {
          this.needsUnlock = true;
          this.pendingUrl = blobUrl;
        }
        this.emit();
        resolve(false);
      });
    });
  }

  async speak(
    rawText: string,
    opts?: {
      voice?: NeuralVoiceStyle;
      force?: boolean;
      respectToggle?: boolean;
      sourceEl?: HTMLElement | null;
    }
  ): Promise<string | null> {
    const respectToggle = opts?.respectToggle ?? true;
    if (respectToggle && !this.enabled && !opts?.force) return null;

    const cleaned = rawText.replace(/\s+/g, ' ').trim();
    if (!cleaned) return null;

    const voice: NeuralVoiceStyle = opts?.voice || 'narrator_anime_girl';
    const chunks = splitIntoChunks(cleaned);
    if (!chunks.length) return null;

    const fullKey = `${voice}:${chunks[0]}:${cleaned.length}`;
    if (
      !opts?.force &&
      this.lastKey === fullKey &&
      (this.isSpeaking || this.isLoading)
    ) {
      return this.cache.get(`${voice}:${chunks[0]}`) || null;
    }

    this.stop();
    this.lastKey = fullKey;
    const mySeq = this.seq;
    const ctrl = new AbortController();
    this.abortCtrl = ctrl;

    this.activeElement = opts?.sourceEl ?? null;
    this.isLoading = true;
    this.emit();

    // Prioritize backend neural voice (Gemini Leda / Pocket TTS) so every computer hears the same voice.
    let firstUrl: string | null = null;
    let nextPromise: Promise<string | null> | null = this.fetchChunk(
      chunks[0],
      voice,
      ctrl.signal
    );

    for (let i = 0; i < chunks.length; i += 1) {
      if (this.seq !== mySeq || ctrl.signal.aborted) return firstUrl;
      const url = nextPromise ? await nextPromise : null;
      if (this.seq !== mySeq || ctrl.signal.aborted) return firstUrl;

      if (!url) {
        const localOk = await this.speakLocal(chunks[i], mySeq);
        if (!localOk) break;
        nextPromise = i + 1 < chunks.length ? this.fetchChunk(chunks[i + 1], voice, ctrl.signal) : null;
        continue;
      }

      if (i === 0) firstUrl = url;

      // Prefetch next chunk immediately while current chunk plays
      if (i + 1 < chunks.length) {
        nextPromise = this.fetchChunk(chunks[i + 1], voice, ctrl.signal);
      } else {
        nextPromise = null;
      }

      const ok = await this.playSingleChunk(url, mySeq);
      if (!ok) {
        if (this.needsUnlock || this.seq !== mySeq || ctrl.signal.aborted) break;
        const localOk = await this.speakLocal(chunks[i], mySeq);
        if (!localOk) break;
      }
    }

    if (this.seq === mySeq) {
      this.isLoading = false;
      this.isSpeaking = false;
      this.activeElement = null;
      this.lastKey = '';
      this.emit();
    }
    return firstUrl;
  }
}

export const neuralVoice = new NeuralVoiceController();

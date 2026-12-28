import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Cloud,
  Headphones,
  Loader2,
  Mic,
  Play,
  RotateCcw,
  Send,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AiProviderStatus,
  fetchAiProviderStatus,
  gradeFullInterview,
  sendInterviewTurn,
  transcribeInterviewAudio,
} from '../lib/api';
import { neuralVoice, NeuralVoiceStyle, VoicePlayerState } from '../lib/voicePlayer';
import {
  CareerModule,
  InterviewGradeReport,
  InterviewMode,
  InterviewTurn,
} from '../types/studio';

interface LiveInterviewStudioProps {
  activeModule: CareerModule;
  onAskSensei: (prompt: string) => void;
}

const MODE_OPTIONS: Array<{
  id: InterviewMode;
  title: string;
  stages: number;
  duration: string;
  desc: string;
}> = [
  {
    id: 'full_loop',
    title: 'Full Hiring Loop (Start to End)',
    stages: 6,
    duration: '10-15 min',
    desc: 'Warmup & story, portfolio walkthrough, live craft grill, critique turnaround, remote-first workflow, and closing questions.',
  },
  {
    id: 'recruiter_screen',
    title: 'Recruiter Screen',
    stages: 4,
    duration: '5-8 min',
    desc: 'Fast-paced 60-second pitch, top project summary, remote/hybrid W-2 fit, and sharp recruiter questions.',
  },
  {
    id: 'portfolio_deep_dive',
    title: 'Hiring Manager Portfolio Grill',
    stages: 5,
    duration: '8-12 min',
    desc: 'Deep technical & craft follow-ups on easing curves, hooks, 60fps GPU motion, v1-to-v2 fixes, and live pivots.',
  },
];

const WORK_PRIORITIES = [
  '1. Remote-First W-2',
  '2. Hybrid-Second W-2',
  '3. In-Person-Last W-2',
];

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to encode audio recording'));
    reader.readAsDataURL(blob);
  });
}

export const LiveInterviewStudio: React.FC<LiveInterviewStudioProps> = ({
  activeModule,
}) => {
  const [phase, setPhase] = useState<'setup' | 'live' | 'grading' | 'report'>('setup');
  const [mode, setMode] = useState<InterviewMode>('full_loop');
  const [workPriority, setWorkPriority] = useState<string>(WORK_PRIORITIES[0]);
  const [companyVibe, setCompanyVibe] = useState<string>(
    activeModule === 'motion'
      ? 'High-Growth Performance Creative & SaaS Brand Team'
      : 'Design-Forward Product & Creative Engineering Studio'
  );
  const [autoSpeak, setAutoSpeak] = useState<boolean>(true);
  const voiceStyle: NeuralVoiceStyle = 'narrator_anime_girl';
  const [voiceState, setVoiceState] = useState<VoicePlayerState>(() => neuralVoice.getState());
  const [aiStatus, setAiStatus] = useState<AiProviderStatus | null>(null);

  const [transcript, setTranscript] = useState<InterviewTurn[]>([]);
  const [stageIndex, setStageIndex] = useState<number>(0);
  const [totalStages, setTotalStages] = useState<number>(6);
  const [stageLabel, setStageLabel] = useState<string>('1. Warmup & Story');
  const [microSignal, setMicroSignal] = useState<string>('');
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [isTranscribing, setIsTranscribing] = useState<boolean>(false);
  const [isThinking, setIsThinking] = useState<boolean>(false);
  const [micLevel, setMicLevel] = useState<number>(0);
  const [liveCaption, setLiveCaption] = useState<string>('');
  const [typedDraft, setTypedDraft] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [report, setReport] = useState<InterviewGradeReport | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const levelRafRef = useRef<number>(0);
  const speechRecRef = useRef<any>(null);
  const liveCaptionRef = useRef<string>('');
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const autoGradeTimerRef = useRef<number | null>(null);

  const clearAutoGradeTimer = () => {
    if (autoGradeTimerRef.current !== null) {
      window.clearTimeout(autoGradeTimerRef.current);
      autoGradeTimerRef.current = null;
    }
  };

  useEffect(() => {
    setCompanyVibe(
      activeModule === 'motion'
        ? 'High-Growth Performance Creative & SaaS Brand Team'
        : 'Design-Forward Product & Creative Engineering Studio'
    );
  }, [activeModule]);

  useEffect(() => {
    void fetchAiProviderStatus().then((st) => {
      if (st) setAiStatus(st);
    });
  }, []);

  useEffect(() => neuralVoice.subscribe(setVoiceState), []);
  const isSpeaking = voiceState.isSpeaking;

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript, isThinking, isTranscribing]);

  const stopSpeaking = () => {
    neuralVoice.stop();
  };

  const speakText = (text: string, forceOverride = false) => {
    if (!autoSpeak && !forceOverride) return;
    void neuralVoice.speak(text, { voice: voiceStyle, force: true, respectToggle: false });
  };

  const cleanupAudioMeter = () => {
    if (levelRafRef.current) cancelAnimationFrame(levelRafRef.current);
    levelRafRef.current = 0;
    setMicLevel(0);
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (speechRecRef.current) {
      try {
        speechRecRef.current.stop();
      } catch {
        // ignore
      }
      speechRecRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearAutoGradeTimer();
      stopSpeaking();
      cleanupAudioMeter();
    };
  }, []);

  const handleStartInterview = async () => {
    stopSpeaking();
    setErrorMsg(null);
    setReport(null);
    setTranscript([]);
    setPhase('live');
    setIsThinking(true);
    try {
      const res = await sendInterviewTurn({
        module: activeModule,
        mode,
        work_priority: workPriority,
        company_vibe: companyVibe,
        transcript: [],
      });
      setStageIndex(res.stage_index);
      setTotalStages(res.total_stages);
      setStageLabel(res.stage_label);
      setMicroSignal(res.live_micro_signal);
      const opening: InterviewTurn = {
        id: `t-${Date.now()}`,
        role: 'interviewer',
        text: res.interviewer_reply,
        stageLabel: res.stage_label,
        microSignal: res.live_micro_signal,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setTranscript([opening]);
      speakText(res.interviewer_reply);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not start interview.');
      setPhase('setup');
    } finally {
      setIsThinking(false);
    }
  };

  const triggerFinalGrading = async (fullTranscript: InterviewTurn[]) => {
    clearAutoGradeTimer();
    stopSpeaking();
    cleanupAudioMeter();
    setPhase('grading');
    setErrorMsg(null);
    try {
      const graded = await gradeFullInterview({
        module: activeModule,
        mode,
        work_priority: workPriority,
        transcript: fullTranscript.map((t) => ({ role: t.role, text: t.text })),
      });
      setReport(graded);
      setPhase('report');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to grade interview.');
      setPhase('live');
    }
  };

  const submitCandidateAnswer = async (
    text: string,
    whisperMeta?: { provider?: string; ms?: number }
  ) => {
    const clean = text.trim();
    if (!clean || isThinking) return;
    setErrorMsg(null);
    const candidateTurn: InterviewTurn = {
      id: `c-${Date.now()}`,
      role: 'candidate',
      text: clean,
      stageLabel,
      whisperProvider: whisperMeta?.provider,
      whisperMs: whisperMeta?.ms,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    const nextTranscript = [...transcript, candidateTurn];
    setTranscript(nextTranscript);
    setTypedDraft('');
    setLiveCaption('');
    liveCaptionRef.current = '';
    setIsThinking(true);

    try {
      const res = await sendInterviewTurn({
        module: activeModule,
        mode,
        work_priority: workPriority,
        company_vibe: companyVibe,
        transcript: nextTranscript.map((t) => ({ role: t.role, text: t.text })),
      });
      setStageIndex(res.stage_index);
      setTotalStages(res.total_stages);
      setStageLabel(res.stage_label);
      setMicroSignal(res.live_micro_signal);
      const replyTurn: InterviewTurn = {
        id: `i-${Date.now()}`,
        role: 'interviewer',
        text: res.interviewer_reply,
        stageLabel: res.stage_label,
        microSignal: res.live_micro_signal,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      const updated = [...nextTranscript, replyTurn];
      setTranscript(updated);
      speakText(res.interviewer_reply);

      if (res.is_complete) {
        clearAutoGradeTimer();
        autoGradeTimerRef.current = window.setTimeout(() => {
          autoGradeTimerRef.current = null;
          void triggerFinalGrading(updated);
        }, 2800);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to get interviewer response.');
    } finally {
      setIsThinking(false);
    }
  };

  const startRecording = async () => {
    if (isRecording || isTranscribing || isThinking) return;
    stopSpeaking();
    setErrorMsg(null);
    setLiveCaption('');
    liveCaptionRef.current = '';

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErrorMsg('Microphone recording is not available on this device/browser. You can type your answer below instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      mediaStreamRef.current = stream;

      // Live audio level meter for the Electric Violet orb
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          analyser.getByteFrequencyData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i += 1) sum += data[i];
          const avg = sum / data.length / 255;
          setMicLevel(Math.min(1, avg * 2.4));
          levelRafRef.current = requestAnimationFrame(tick);
        };
        levelRafRef.current = requestAnimationFrame(tick);
      }

      // Live interim captions via Web Speech API (bonus preview + offline backup)
      const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRec) {
        try {
          const rec = new SpeechRec();
          rec.continuous = true;
          rec.interimResults = true;
          rec.lang = 'en-US';
          rec.onresult = (ev: any) => {
            let full = '';
            for (let i = 0; i < ev.results.length; i += 1) {
              full += ev.results[i][0].transcript;
            }
            liveCaptionRef.current = full.trim();
            setLiveCaption(full.trim());
          };
          rec.onerror = () => {};
          rec.start();
          speechRecRef.current = rec;
        } catch {
          // optional preview only
        }
      }

      const preferredMimes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ];
      const chosenMime = preferredMimes.find((m) => MediaRecorder.isTypeSupported(m)) || '';
      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        const fallbackCaption = liveCaptionRef.current;
        const blobType = recorder.mimeType || chosenMime || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: blobType });
        cleanupAudioMeter();
        setIsRecording(false);
        setIsTranscribing(true);

        try {
          const b64 = await blobToBase64(blob);
          const whisperRes = await transcribeInterviewAudio({
            audio_base64: b64,
            mime_type: blobType,
          });
          if (whisperRes.ok && whisperRes.transcript.trim()) {
            setIsTranscribing(false);
            await submitCandidateAnswer(whisperRes.transcript, {
              provider: whisperRes.provider,
              ms: whisperRes.ms,
            });
            return;
          }
          if (fallbackCaption) {
            setIsTranscribing(false);
            await submitCandidateAnswer(fallbackCaption, { provider: 'browser_speech' });
            return;
          }
          setErrorMsg(whisperRes.error || 'Could not catch speech. Try speaking closer to the mic or type below.');
        } catch (err) {
          if (fallbackCaption) {
            setIsTranscribing(false);
            await submitCandidateAnswer(fallbackCaption, { provider: 'browser_speech' });
            return;
          }
          setErrorMsg(err instanceof Error ? err.message : 'Whisper transcription failed.');
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setIsRecording(true);
    } catch {
      cleanupAudioMeter();
      setIsRecording(false);
      setErrorMsg('Microphone permission was blocked. Allow microphone access in your OS/browser settings, or type your answer below.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const candidateTurnCount = transcript.filter((t) => t.role === 'candidate').length;
  const whisperLabel =
    aiStatus?.primary_audio_provider === 'groq_whisper_v3_turbo'
      ? 'Groq Cloud Whisper v3 Turbo'
      : aiStatus?.primary_audio_provider === 'openai_whisper_1'
      ? 'OpenAI Cloud Whisper'
      : aiStatus?.primary_audio_provider === 'gemini_cloud_audio'
      ? 'Gemini Cloud Native Audio'
      : aiStatus?.primary_audio_provider === 'cloudflare_whisper'
      ? 'Cloudflare Cloud Whisper'
      : 'Browser Speech + Cloud Ready';

  return (
    <div className="space-y-6">
      {/* HEADER BANNER */}
      <div className="studio-deck lux-card rounded-island p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full champagne-pill text-[0.6875rem] font-mono font-semibold uppercase tracking-wider">
            <Cloud className="w-3.5 h-3.5" />
            <span>Live Voice Interview · Real-Time Transcription &amp; Scoring</span>
          </div>
          <h1 className="text-[1.4375rem] font-bold text-ink tracking-tight">
            Live AI Voice Interview Simulator &amp; Start-to-End Grader
          </h1>
          <p className="text-[0.84375rem] text-ink-secondary leading-relaxed">
            Talk out loud in a realistic, back-and-forth hiring interview for{' '}
            <strong className="text-ink">
              {activeModule === 'motion' ? 'Motion & Paid-Ad Designer' : 'Creative Developer'}
            </strong>
            . Cloud Whisper catches every word accurately on any Windows or Mac computer, and the Hiring Committee grades your entire interview 0 to 100 at the end.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="px-3 py-1.5 rounded-xl bg-alabaster-well border-2 border-[#E8C87E]/85 font-mono text-[0.71875rem] text-[#C4B5FD] inline-flex items-center gap-1.5">
            <Mic className="w-3.5 h-3.5 text-[#C4B5FD]" />
            <span>{whisperLabel}</span>
          </span>
          {phase !== 'setup' && (
            <button
              type="button"
              onClick={() => {
                clearAutoGradeTimer();
                stopSpeaking();
                cleanupAudioMeter();
                setPhase('setup');
              }}
              className="tactile-spring px-3 py-1.5 rounded-xl bg-alabaster-well hover:bg-champagne-soft border-2 border-[#E8C87E]/85 text-[0.75rem] font-semibold text-ink inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5 text-champagne" />
              <span>New Setup</span>
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-amber-500/12 border-2 border-amber-600/35 text-[0.8125rem] text-amber-200 flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-300" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* PHASE 1: SETUP */}
      {phase === 'setup' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 studio-deck lux-card rounded-island p-6 space-y-5">
            <div>
              <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-champagne font-semibold">
                Step 1 · Choose Interview Format
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
                {MODE_OPTIONS.map((opt) => {
                  const active = mode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setMode(opt.id)}
                      className={`tactile-spring p-4 lux-card rounded-2xl border-2 text-left flex flex-col justify-between gap-2.5 ${
                        active
                          ? 'bg-champagne-soft border-[#E8C87E]/90 shadow-[0_0_24px_-12px_rgba(139,92,246,0.6)]'
                          : 'bg-alabaster-canvas border-[#E8C87E]/85 hover:border-[#E8C87E]'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[0.65625rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
                            {opt.stages} Stages
                          </span>
                          <span className="font-mono text-[0.65625rem] text-ink-muted">{opt.duration}</span>
                        </div>
                        <div className="text-[0.90625rem] font-bold text-ink">{opt.title}</div>
                        <p className="text-[0.75rem] text-ink-secondary leading-relaxed">{opt.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="block font-mono text-[0.6875rem] uppercase tracking-wider text-ink-muted font-semibold">
                  Target Work Arrangement
                </label>
                <div className="flex flex-wrap gap-2">
                  {WORK_PRIORITIES.map((wp) => (
                    <button
                      key={wp}
                      type="button"
                      onClick={() => setWorkPriority(wp)}
                      className={`px-3 py-1.5 rounded-xl text-[0.75rem] font-semibold border-2 ${
                        workPriority === wp
                          ? 'champagne-pill'
                          : 'bg-alabaster-well border-[#E8C87E]/85 text-ink-secondary hover:text-ink'
                      }`}
                    >
                      {wp}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block font-mono text-[0.6875rem] uppercase tracking-wider text-ink-muted font-semibold">
                  Company / Team Style
                </label>
                <input
                  value={companyVibe}
                  onChange={(e) => setCompanyVibe(e.target.value)}
                  className="studio-well w-full px-3.5 py-2 rounded-xl text-[0.8125rem] text-ink"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E8C87E]/38">
              <div className="space-y-1.5">
                <label className="block font-mono text-[0.6875rem] uppercase tracking-wider text-ink-muted font-semibold">
                  Interviewer Voice
                </label>
                <div className="studio-well w-full px-3 py-2 rounded-xl text-[0.78125rem] text-ink font-semibold">
                  Anime Girl Neural Voice (Active Everywhere)
                </div>
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => setAutoSpeak((s) => !s)}
                  className={`tactile-spring w-full py-2 px-3.5 rounded-xl border-2 text-[0.78125rem] font-semibold inline-flex items-center justify-center gap-2 ${
                    autoSpeak
                      ? 'bg-champagne-soft border-[#E8C87E]/90 text-ink'
                      : 'bg-alabaster-well border-[#E8C87E]/85 text-ink-secondary'
                  }`}
                >
                  {autoSpeak ? (
                    <Volume2 className="w-4 h-4 text-champagne" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-ink-muted" />
                  )}
                  <span>{autoSpeak ? 'Neural Voice: ON' : 'Neural Voice: MUTED'}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 studio-deck lux-card rounded-island p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center gap-2 font-mono text-[0.6875rem] uppercase tracking-wider text-champagne font-semibold">
                <Headphones className="w-4 h-4" />
                <span>How It Works</span>
              </div>
              <ul className="space-y-2.5 text-[0.8125rem] text-ink-secondary leading-relaxed">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#C4B5FD] shrink-0 mt-0.5" />
                  <span>Jordan greets you out loud in natural neural audio and reacts to what you actually say with real follow-up questions.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#C4B5FD] shrink-0 mt-0.5" />
                  <span>Tap the mic to speak, tap again to send. Cloud Whisper transcribes design &amp; code terms cleanly.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#C4B5FD] shrink-0 mt-0.5" />
                  <span>Real-time voice transcription and end-to-end hiring committee grading.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#C4B5FD] shrink-0 mt-0.5" />
                  <span>At the end, you get a full 0 to 100 Hiring Committee scorecard with S-Rank spoken rewrites.</span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={handleStartInterview}
              className="champagne-btn w-full py-3.5 px-5 lux-card rounded-2xl text-[0.90625rem] font-bold inline-flex items-center justify-center gap-2.5"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start Live Voice Interview</span>
            </button>
          </div>
        </div>
      )}

      {/* PHASE 2: LIVE SPOKEN INTERVIEW */}
      {phase === 'live' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT: VOICE ORB & MIC CONTROLS */}
          <div className="lg:col-span-5 studio-deck lux-card rounded-island p-6 flex flex-col items-center text-center gap-5">
            <div className="w-full flex items-center justify-between text-[0.71875rem] font-mono">
              <span className="text-[#C4B5FD] font-semibold">{stageLabel}</span>
              <span className="text-ink-muted">
                Stage {Math.min(stageIndex + 1, totalStages)} / {totalStages}
              </span>
            </div>

            <div className="w-full h-1.5 rounded-full bg-alabaster-well overflow-hidden border-2 border-[#E8C87E]/40">
              <div
                className="h-full rounded-full prism-bar transition-all duration-500"
                style={{ width: `${Math.round(((stageIndex + 1) / Math.max(1, totalStages)) * 100)}%` }}
              />
            </div>

            {/* Interactive Electric Violet Voice Orb */}
            <div className="relative py-5 flex items-center justify-center">
              <div
                className="w-36 h-36 rounded-full flex items-center justify-center transition-transform duration-100"
                style={{
                  transform: `scale(${
                    isRecording
                      ? 1 + micLevel * 0.24
                      : isSpeaking
                      ? 1.08
                      : 1
                  })`,
                  background: isRecording
                    ? 'radial-gradient(circle, rgba(167,139,250,0.42) 0%, rgba(139,92,246,0.16) 55%, transparent 72%)'
                    : isSpeaking
                    ? 'radial-gradient(circle, rgba(196,181,253,0.34) 0%, rgba(109,40,217,0.16) 55%, transparent 72%)'
                    : 'radial-gradient(circle, rgba(139,92,246,0.22) 0%, rgba(139,92,246,0.06) 55%, transparent 72%)',
                }}
              >
                <button
                  type="button"
                  disabled={isTranscribing || isThinking}
                  onClick={isRecording ? stopRecording : startRecording}
                  className={`w-24 h-24 rounded-full flex flex-col items-center justify-center gap-1 border-2 transition-all duration-200 disabled:opacity-55 ${
                    isRecording
                      ? 'bg-[#8B5CF6] border-[#A78BFA] text-white shadow-[0_0_40px_rgba(139,92,246,0.85)]'
                      : 'bg-[#4A3866] border-[#8B5CF6]/55 text-[#C4B5FD] hover:border-[#A78BFA] hover:bg-[#574178] shadow-[0_0_28px_-6px_rgba(139,92,246,0.55)]'
                  }`}
                >
                  {isTranscribing || isThinking ? (
                    <Loader2 className="w-8 h-8 animate-spin text-[#C4B5FD]" />
                  ) : isRecording ? (
                    <Square className="w-7 h-7 fill-current" />
                  ) : (
                    <Mic className="w-8 h-8 text-[#C4B5FD]" />
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-[0.90625rem] font-bold text-ink">
                {isRecording
                  ? 'Listening... Tap square to send your answer'
                  : isTranscribing
                  ? 'Cloud Whisper transcribing your voice...'
                  : isThinking
                  ? 'Jordan is thinking...'
                  : isSpeaking
                  ? 'Jordan is speaking (tap mic anytime to answer)'
                  : 'Tap the mic and answer out loud'}
              </div>
              {liveCaption && isRecording && (
                <p className="text-[0.78125rem] text-[#C4B5FD] italic max-w-sm">
                  &ldquo;{liveCaption}&rdquo;
                </p>
              )}
            </div>

            {microSignal && (
              <div className="w-full p-3 rounded-xl bg-[#8B5CF6]/10 border-2 border-[#8B5CF6]/35 text-left">
                <div className="font-mono text-[0.625rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
                  Silent Coach Signal
                </div>
                <div className="text-[0.78125rem] text-ink mt-0.5">{microSignal}</div>
              </div>
            )}

            <div className="w-full flex items-center justify-between gap-2 pt-2 border-t border-[#E8C87E]/38">
              <button
                type="button"
                onClick={() => {
                  if (isSpeaking) stopSpeaking();
                  else setAutoSpeak((s) => !s);
                }}
                className="px-3 py-2 rounded-xl bg-alabaster-well border-2 border-[#E8C87E]/85 text-[0.75rem] font-semibold text-ink-secondary hover:text-ink inline-flex items-center gap-1.5"
              >
                {autoSpeak ? <Volume2 className="w-3.5 h-3.5 text-champagne" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>{isSpeaking ? 'Stop Voice' : autoSpeak ? 'Voice On' : 'Muted'}</span>
              </button>

              <button
                type="button"
                disabled={candidateTurnCount === 0 || isThinking || isTranscribing}
                onClick={() => triggerFinalGrading(transcript)}
                className="champagne-btn px-3.5 py-2 rounded-xl text-[0.78125rem] font-semibold inline-flex items-center gap-1.5 disabled:opacity-45"
              >
                <Award className="w-3.5 h-3.5" />
                <span>End &amp; Grade Full Interview</span>
              </button>
            </div>
          </div>

          {/* RIGHT: LIVE TRANSCRIPT + OPTIONAL TYPE FALLBACK */}
          <div className="lg:col-span-7 studio-deck lux-card rounded-island p-5 flex flex-col h-[560px]">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8C87E]/38 shrink-0">
              <div className="text-[0.84375rem] font-bold text-ink">
                Live Conversation Transcript
              </div>
              <span className="font-mono text-[0.6875rem] text-ink-muted">
                {candidateTurnCount} answer{candidateTurnCount === 1 ? '' : 's'} recorded
              </span>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-3 pr-1">
              {transcript.map((turn) => {
                const isInterviewer = turn.role === 'interviewer';
                return (
                  <div
                    key={turn.id}
                    className={`flex flex-col ${isInterviewer ? 'items-start' : 'items-end'}`}
                  >
                    <div
                      className={`max-w-[88%] lux-card rounded-2xl px-4 py-3 text-[0.84375rem] leading-relaxed ${
                        isInterviewer
                          ? 'bg-alabaster-canvas border-2 border-[#E8C87E]/85 text-ink'
                          : 'bg-[#8B5CF6]/18 border-2 border-[#8B5CF6]/50 text-ink'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 mb-1 font-mono text-[0.65625rem]">
                        <span className="text-[#C4B5FD] font-semibold">
                          {isInterviewer ? 'Jordan (Hiring Manager)' : 'Alex (You)'}
                        </span>
                        <span className="text-ink-muted">
                          {turn.whisperProvider
                            ? `${turn.whisperProvider.replace(/_/g, ' ')}${turn.whisperMs ? ` · ${turn.whisperMs}ms` : ''}`
                            : turn.timestamp}
                        </span>
                      </div>
                      <p>{turn.text}</p>
                    </div>
                  </div>
                );
              })}

              {(isTranscribing || isThinking) && (
                <div className="flex items-center gap-2 text-[0.78125rem] font-mono text-[#C4B5FD] px-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>
                    {isTranscribing
                      ? 'Whisper is catching your exact words...'
                      : 'Jordan is formulating the next follow-up...'}
                  </span>
                </div>
              )}
              <div ref={transcriptEndRef} />
            </div>

            {/* Quiet-room optional text fallback */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submitCandidateAnswer(typedDraft, { provider: 'typed' });
              }}
              className="pt-3 border-t border-[#E8C87E]/38 flex items-center gap-2 shrink-0"
            >
              <input
                value={typedDraft}
                onChange={(e) => setTypedDraft(e.target.value)}
                disabled={isThinking || isTranscribing || isRecording}
                placeholder="Or type your spoken answer here if your mic is muted..."
                className="studio-well flex-1 px-3.5 py-2.5 rounded-xl text-[0.8125rem] text-ink"
              />
              <button
                type="submit"
                disabled={!typedDraft.trim() || isThinking || isTranscribing || isRecording}
                className="champagne-btn px-3.5 py-2.5 rounded-xl text-[0.8125rem] font-semibold inline-flex items-center gap-1.5 disabled:opacity-45"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* PHASE 3: GRADING LOADER */}
      {phase === 'grading' && (
        <div className="studio-deck lux-card rounded-island p-12 flex flex-col items-center justify-center text-center gap-4">
          <div className="w-16 h-16 lux-card rounded-2xl bg-[#8B5CF6]/18 border-2 border-[#8B5CF6]/55 flex items-center justify-center">
            <Loader2 className="w-8 h-8 text-[#C4B5FD] animate-spin" />
          </div>
          <h2 className="text-[1.25rem] font-bold text-ink">
            Hiring Committee Grading Your Full Interview...
          </h2>
          <p className="text-[0.84375rem] text-ink-secondary max-w-md">
            Scoring every answer from start to end on story framing, craft depth, clarity, remote-first readiness, and building your S-Rank spoken rewrites.
          </p>
        </div>
      )}

      {/* PHASE 4: START-TO-END GRADING SCORECARD */}
      {phase === 'report' && report && (
        <div className="space-y-5">
          <div className="studio-deck lux-card rounded-island p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full champagne-pill font-mono text-[0.71875rem] font-bold uppercase tracking-wider">
                  {report.hiring_verdict}
                </span>
                <span className="font-mono text-[0.6875rem] text-ink-muted">
                  {report.work_priority} · Graded via {report.engine_mode}
                </span>
              </div>
              <h2 className="text-[1.375rem] font-bold text-ink">
                Full Start-to-End Interview Scorecard
              </h2>
              <p className="text-[0.875rem] text-ink-secondary leading-relaxed">
                {report.executive_summary}
              </p>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleStartInterview}
                  className="champagne-btn px-4 py-2 rounded-xl text-[0.8125rem] font-semibold inline-flex items-center gap-2"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Run Another Full Interview</span>
                </button>
              </div>
            </div>

            <div className="px-6 py-4 lux-card rounded-2xl bg-alabaster-canvas border-2 border-[#E8C87E]/90 flex flex-col items-center justify-center shrink-0 min-w-[160px]">
              <div className="font-mono text-[2.375rem] font-extrabold prism-text leading-none">
                {report.overall_score}
              </div>
              <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-ink-muted mt-1.5">
                Interview Score / 100
              </div>
            </div>
          </div>

          {/* 5-CATEGORY RUBRIC */}
          <div className="studio-deck lux-card rounded-island p-6 space-y-4">
            <div className="font-mono text-[0.71875rem] uppercase tracking-wider text-champagne font-semibold">
              5-Pillar Hiring Committee Breakdown
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {report.rubric_breakdown.map((item) => {
                const pct = Math.round((item.score / Math.max(1, item.max_score)) * 100);
                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl bg-alabaster-canvas border-2 border-[#E8C87E]/85 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[0.84375rem] font-bold text-ink">{item.label}</span>
                      <span className="font-mono text-[0.78125rem] font-bold text-[#C4B5FD]">
                        {item.score}/{item.max_score}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-alabaster-well overflow-hidden">
                      <div className="h-full rounded-full prism-bar" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="text-[0.78125rem] text-ink-secondary leading-relaxed">{item.feedback}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* STANDOUTS VS GAPS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="studio-deck lux-card rounded-deck p-5 space-y-2.5">
              <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-emerald-300 font-semibold">
                What Made You Stand Out
              </div>
              <ul className="space-y-2 text-[0.8125rem] text-ink-secondary">
                {report.standout_moments.map((m, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                    <span>{m}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="studio-deck lux-card rounded-deck p-5 space-y-2.5">
              <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-amber-300 font-semibold">
                Fix Before Your Real Interview
              </div>
              <ul className="space-y-2 text-[0.8125rem] text-ink-secondary">
                {report.red_flags_or_gaps.map((g, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                    <span>{g}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* QUESTION-BY-QUESTION S-RANK SPOKEN REWRITES */}
          {report.question_by_question_coaching.length > 0 && (
            <div className="studio-deck lux-card rounded-island p-6 space-y-4">
              <div className="font-mono text-[0.71875rem] uppercase tracking-wider text-champagne font-semibold">
                Question-by-Question Coaching &amp; S-Rank Spoken Rewrites
              </div>
              <div className="space-y-3.5">
                {report.question_by_question_coaching.map((q, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl bg-alabaster-canvas border-2 border-[#E8C87E]/85 space-y-2.5"
                  >
                    <div className="text-[0.84375rem] font-bold text-ink">
                      Q{idx + 1}: {q.question}
                    </div>
                    <div className="text-[0.78125rem] text-ink-muted">
                      Your answer: {q.alex_answer_summary}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-[0.78125rem]">
                      <div className="p-2.5 rounded-lg bg-emerald-500/10 border-2 border-emerald-600/20 text-ink-secondary">
                        <strong className="text-emerald-300">What worked:</strong> {q.what_worked}
                      </div>
                      <div className="p-2.5 rounded-lg bg-amber-500/10 border-2 border-amber-600/20 text-ink-secondary">
                        <strong className="text-amber-300">Upgrade:</strong> {q.upgrade_tip}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#8B5CF6]/12 border-2 border-[#8B5CF6]/55 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[0.65625rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
                          S-Rank Spoken Version (Practice Saying This Out Loud)
                        </span>
                        <button
                          type="button"
                          onClick={() => speakText(q.s_rank_spoken_answer, true)}
                          className="px-2.5 py-1 rounded-lg bg-[#F0D49A]/[0.08] hover:bg-[#F0D49A]/[0.14] text-[0.6875rem] font-semibold text-[#C4B5FD] inline-flex items-center gap-1"
                        >
                          <Volume2 className="w-3 h-3" />
                          <span>Hear Cadence</span>
                        </button>
                      </div>
                      <p className="text-[0.8125rem] text-ink leading-relaxed">
                        &ldquo;{q.s_rank_spoken_answer}&rdquo;
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {report.next_drill && (
            <div className="p-4 lux-card rounded-2xl bg-champagne-soft/60 border-2 border-[#E8C87E]/90 text-[0.84375rem] text-ink">
              <strong className="text-[#C4B5FD] font-mono text-[0.71875rem] uppercase tracking-wider mr-2">
                Next 5-Min Drill:
              </strong>
              {report.next_drill}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

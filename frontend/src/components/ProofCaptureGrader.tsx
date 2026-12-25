import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  Camera,
  CheckCircle2,
  Circle,
  Loader2,
  Square,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import { gradeExerciseProof } from '../lib/api';
import { CareerModule } from '../types/studio';

interface ExerciseGradeResult {
  score: number;
  passed: boolean;
  verdict: string;
  summary: string;
  what_looks_good: string[];
  fixes_to_100: string[];
  engine_mode: string;
}

interface ProofCaptureGraderProps {
  module: CareerModule;
  lessonId: string;
  lessonTitle: string;
  drillTitle: string;
  drillSteps: string[];
  proofCheck: string;
  isCompleted: boolean;
  onPassComplete: () => void;
}

export const ProofCaptureGrader: React.FC<ProofCaptureGraderProps> = ({
  module,
  lessonId,
  lessonTitle,
  drillTitle,
  drillSteps,
  proofCheck,
  isCompleted,
  onPassComplete,
}) => {
  const [checkedSteps, setCheckedSteps] = useState<number[]>([]);
  const [captureType, setCaptureType] = useState<'none' | 'snapshot' | 'recording' | 'upload'>('none');
  const [snapshotUrl, setSnapshotUrl] = useState<string | null>(null);
  const [recordingUrl, setRecordingUrl] = useState<string | null>(null);
  const [captureFilename, setCaptureFilename] = useState<string>('');
  const [captureDims, setCaptureDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [learnerNotes, setLearnerNotes] = useState<string>('');
  const [grading, setGrading] = useState<boolean>(false);
  const [gradeResult, setGradeResult] = useState<ExerciseGradeResult | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  const recordingUrlRef = useRef<string | null>(null);

  const revokeRecordingUrl = () => {
    if (recordingUrlRef.current && recordingUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(recordingUrlRef.current);
      recordingUrlRef.current = null;
    }
  };

  // Reset state cleanly when switching lessons
  useEffect(() => {
    revokeRecordingUrl();
    setCheckedSteps([]);
    setCaptureType('none');
    setSnapshotUrl(null);
    setRecordingUrl(null);
    setCaptureFilename('');
    setCaptureDims({ w: 0, h: 0 });
    setRecordingSeconds(0);
    setCaptureError(null);
    setLearnerNotes('');
    setGradeResult(null);
  }, [lessonId]);

  const stopTracks = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopTracks();
      revokeRecordingUrl();
    };
  }, []);

  const toggleStep = (idx: number) => {
    setCheckedSteps((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  const handleTakeSnapshot = async () => {
    setCaptureError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      setCaptureError(
        'Screen capture is not available in this browser window. Use the Upload button to submit a screenshot or recording instead.'
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 30 },
        audio: false,
      });
      const video = document.createElement('video');
      video.srcObject = stream;
      video.muted = true;
      await video.play();

      // Wait one paint frame so dimensions are ready
      await new Promise((r) => setTimeout(r, 180));
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 1280;
      canvas.height = video.videoHeight || 720;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      }
      const dataUrl = canvas.toDataURL('image/png');
      stream.getTracks().forEach((t) => t.stop());

      setRecordingUrl(null);
      setSnapshotUrl(dataUrl);
      setCaptureType('snapshot');
      setCaptureFilename(`${lessonId}-snapshot.png`);
      setCaptureDims({ w: canvas.width, h: canvas.height });
      setRecordingSeconds(0);
    } catch {
      setCaptureError(
        'Screen capture was cancelled or blocked by OS permissions. You can also upload a screenshot or video file using the Upload button.'
      );
    }
  };

  const handleStartRecording = async () => {
    setCaptureError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      setCaptureError(
        'Screen recording is not available in this browser window. Use the Upload button to submit a saved recording or screenshot instead.'
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 30 },
        audio: false,
      });
      streamRef.current = stream;
      chunksRef.current = [];
      const chosenMime =
        typeof MediaRecorder.isTypeSupported === 'function'
          ? ['video/webm;codecs=vp8', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m)) || ''
          : '';
      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime })
        : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        revokeRecordingUrl();
        const url = URL.createObjectURL(blob);
        recordingUrlRef.current = url;
        const elapsed = Math.max(0.5, (Date.now() - startTimeRef.current) / 1000);
        setSnapshotUrl(null);
        setRecordingUrl(url);
        setCaptureType('recording');
        setCaptureFilename(`${lessonId}-recording.webm`);
        setRecordingSeconds(elapsed);
        setIsRecording(false);
        stopTracks();
      };

      stream.getVideoTracks()[0].onended = () => {
        if (recorder.state !== 'inactive') recorder.stop();
      };

      startTimeRef.current = Date.now();
      setRecordingSeconds(0);
      setIsRecording(true);
      recorder.start();

      timerRef.current = window.setInterval(() => {
        const sec = (Date.now() - startTimeRef.current) / 1000;
        setRecordingSeconds(sec);
        if (sec >= 30 && recorder.state !== 'inactive') {
          recorder.stop();
        }
      }, 200);
    } catch {
      setCaptureError(
        'Screen recording was cancelled or blocked by OS permissions. You can also upload a saved recording or screenshot below.'
      );
      stopTracks();
      setIsRecording(false);
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCaptureError(null);
    setCaptureFilename(file.name);
    setCaptureType('upload');

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : null;
        setSnapshotUrl(result);
        setRecordingUrl(null);
        if (result) {
          const img = new Image();
          img.onload = () => setCaptureDims({ w: img.width, h: img.height });
          img.src = result;
        }
      };
      reader.readAsDataURL(file);
    } else if (file.type.startsWith('video/')) {
      revokeRecordingUrl();
      const url = URL.createObjectURL(file);
      recordingUrlRef.current = url;
      setSnapshotUrl(null);
      setRecordingUrl(url);
      setCaptureDims({ w: 1280, h: 720 });
    }
  };

  const clearCapture = () => {
    revokeRecordingUrl();
    setCaptureType('none');
    setSnapshotUrl(null);
    setRecordingUrl(null);
    setCaptureFilename('');
    setCaptureDims({ w: 0, h: 0 });
    setRecordingSeconds(0);
  };

  const handleGradeProof = async () => {
    setGrading(true);
    try {
      const data: ExerciseGradeResult = await gradeExerciseProof({
        module,
        lesson_id: lessonId,
        lesson_title: lessonTitle,
        drill_title: drillTitle,
        drill_steps: drillSteps,
        completed_steps: checkedSteps.map((i) => drillSteps[i]),
        proof_check: proofCheck,
        capture_type: captureType,
        capture_filename: captureFilename,
        capture_width: captureDims.w,
        capture_height: captureDims.h,
        recording_seconds: recordingSeconds,
        learner_notes: learnerNotes,
        image_base64: snapshotUrl,
      });
      setGradeResult(data);
      if (data.passed && !isCompleted) {
        onPassComplete();
      }
    } catch {
      setCaptureError('Could not reach the local grader server. Make sure GMNI PRSM is running.');
    } finally {
      setGrading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* INTERACTIVE CHECKABLE DRILL STEPS */}
      <div className="space-y-2">
        <div className="text-[0.71875rem] font-mono uppercase tracking-wider text-ink-muted font-semibold">
          Check off each step as you build it ({checkedSteps.length}/{drillSteps.length})
        </div>
        {drillSteps.map((st, idx) => {
          const checked = checkedSteps.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => toggleStep(idx)}
              className={`tactile-spring w-full flex items-start gap-3 p-3.5 rounded-xl border-2 text-left ${
                checked
                  ? 'bg-champagne-soft/65 border-[#E8C87E]/90 text-ink'
                  : 'bg-alabaster-canvas border-[#E8C87E]/85 text-ink hover:border-[#E8C87E]/95'
              }`}
            >
              {checked ? (
                <CheckCircle2 className="w-5 h-5 text-champagne shrink-0 mt-0.5" />
              ) : (
                <Circle className="w-5 h-5 text-ink-muted shrink-0 mt-0.5" />
              )}
              <span className="text-[0.84375rem] leading-relaxed">
                <strong className="font-mono text-[0.75rem] text-champagne mr-1.5">
                  0{idx + 1}.
                </strong>
                {st}
              </span>
            </button>
          );
        })}
      </div>

      {/* LIVE SNAPSHOT & SCREEN RECORDING CAPTURE BOX */}
      <div className="p-4 lux-card rounded-2xl bg-[#4A3866] border-2 border-[#E8C87E]/90 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-champagne font-semibold">
              Live Exercise Proof Capture &amp; Grader
            </div>
            <div className="text-[0.875rem] font-bold text-ink">
              Take a Snapshot or Screen Recording to Grade Your Work
            </div>
          </div>
          {captureType !== 'none' && (
            <button
              type="button"
              onClick={clearCapture}
              className="inline-flex items-center gap-1 text-[0.75rem] font-semibold text-ink-muted hover:text-red-300 self-start"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isRecording}
            onClick={handleTakeSnapshot}
            className="tactile-spring inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-champagne-soft border-2 border-[#E8C87E]/90 text-[0.78125rem] font-semibold text-ink hover:brightness-95 disabled:opacity-50"
          >
            <Camera className="w-4 h-4 text-champagne" />
            <span>Take Screen Snapshot</span>
          </button>

          {!isRecording ? (
            <button
              type="button"
              onClick={handleStartRecording}
              className="tactile-spring inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-alabaster-well border-2 border-[#E8C87E]/85 text-[0.78125rem] font-semibold text-ink hover:border-[#E8C87E]/95"
            >
              <Video className="w-4 h-4 text-champagne" />
              <span>Record Screen (up to 30s)</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStopRecording}
              className="tactile-spring inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600 text-white text-[0.78125rem] font-semibold"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>Stop Recording ({recordingSeconds.toFixed(1)}s)</span>
            </button>
          )}

          <label className="tactile-spring cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/85 text-[0.78125rem] font-semibold text-ink-secondary hover:text-ink">
            <Upload className="w-4 h-4 text-ink-muted" />
            <span>Upload Screenshot / Clip</span>
            <input
              type="file"
              accept="image/*,video/*"
              onChange={handleUploadFile}
              className="hidden"
            />
          </label>
        </div>

        {captureError && (
          <div className="p-3 rounded-xl bg-[#4D3D17] border-2 border-amber-700/35 text-[0.78125rem] text-amber-200">
            {captureError}
          </div>
        )}

        {/* PREVIEW OF CAPTURED SNAPSHOT OR SCREEN RECORDING */}
        {snapshotUrl && (
          <div className="rounded-xl overflow-hidden border-2 border-[#E8C87E]/85 bg-alabaster-canvas p-2 space-y-1.5">
            <img
              src={snapshotUrl}
              alt="Captured exercise snapshot"
              className="w-full max-h-[260px] object-contain rounded-lg bg-[#2E2247]"
            />
            <div className="font-mono text-[0.6875rem] text-ink-muted px-1">
              Snapshot ready: {captureFilename} ({captureDims.w}x{captureDims.h})
            </div>
          </div>
        )}

        {recordingUrl && (
          <div className="rounded-xl overflow-hidden border-2 border-[#E8C87E]/85 bg-alabaster-canvas p-2 space-y-1.5">
            <video
              src={recordingUrl}
              controls
              className="w-full max-h-[260px] rounded-lg bg-[#2E2247]"
            />
            <div className="font-mono text-[0.6875rem] text-ink-muted px-1">
              Screen recording ready: {captureFilename} ({recordingSeconds.toFixed(1)}s)
            </div>
          </div>
        )}

        {/* QUICK SELF-CHECK NOTE + GRADE BUTTON */}
        <div className="space-y-2.5">
          <textarea
            rows={2}
            value={learnerNotes}
            onChange={(e) => setLearnerNotes(e.target.value)}
            placeholder={`Quick note on your proof check: "${proofCheck}"`}
            className="studio-well w-full px-3.5 py-2.5 rounded-xl text-[0.8125rem] text-ink placeholder:text-ink-muted"
          />
          <button
            type="button"
            disabled={grading || isRecording}
            onClick={handleGradeProof}
            className="champagne-btn w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-[0.8125rem] font-semibold disabled:opacity-60"
          >
            {grading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Award className="w-4 h-4" />
            )}
            <span>{grading ? 'Grading Your Exercise...' : 'Grade My Exercise Proof (0-100)'}</span>
          </button>
        </div>

        {/* GRADE RESULT CARD */}
        {gradeResult && (
          <div
            className={`p-4 rounded-xl border space-y-2.5 spring-enter ${
              gradeResult.passed
                ? 'bg-champagne-soft/65 border-[#E8C87E]/90'
                : 'bg-alabaster-canvas border-[#E8C87E]/85'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="text-[0.90625rem] font-bold text-ink">{gradeResult.verdict}</div>
              <span className="font-mono text-[0.9375rem] font-bold px-3 py-1 rounded-full bg-[#4A3866] border-2 border-[#E8C87E]/90 text-ink">
                {gradeResult.score}/100
              </span>
            </div>
            <p className="text-[0.8125rem] text-ink-secondary leading-relaxed">{gradeResult.summary}</p>

            {gradeResult.what_looks_good.length > 0 && (
              <div className="space-y-1 pt-1">
                <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-champagne font-semibold">
                  Verified Strengths
                </div>
                {gradeResult.what_looks_good.map((g, i) => (
                  <div key={i} className="text-[0.78125rem] text-ink flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-champagne shrink-0 mt-0.5" />
                    <span>{g}</span>
                  </div>
                ))}
              </div>
            )}

            {gradeResult.fixes_to_100.length > 0 && (
              <div className="space-y-1 pt-1">
                <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-amber-300 font-semibold">
                  How to Hit 100/100
                </div>
                {gradeResult.fixes_to_100.map((f, i) => (
                  <div key={i} className="text-[0.78125rem] text-ink leading-snug">
                    - {f}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

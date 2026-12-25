import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Camera,
  CheckCircle2,
  Code2,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Square,
  Upload,
  Video,
} from 'lucide-react';
import { submitForGrading } from '../lib/api';
import {
  CareerModule,
  GradeReport,
  PortfolioDeliverableBrief,
  PortfolioProjectDraft,
} from '../types/studio';

interface PortfolioGraderProps {
  activeModule: CareerModule;
  deliverables: PortfolioDeliverableBrief[];
  initialDeliverableId: string;
  drafts: Record<string, PortfolioProjectDraft>;
  moduleReports: GradeReport[];
  unlockedDeliverableIds: string[];
  strictProgression: boolean;
  onReportCreated: (report: GradeReport) => void;
}

export const PortfolioGrader: React.FC<PortfolioGraderProps> = ({
  activeModule,
  deliverables,
  initialDeliverableId,
  drafts,
  moduleReports,
  unlockedDeliverableIds,
  strictProgression,
  onReportCreated,
}) => {
  const firstAvailableId = strictProgression
    ? unlockedDeliverableIds[0] || deliverables[0].id
    : deliverables[0].id;

  const resolvedInitialId =
    deliverables.some((d) => d.id === initialDeliverableId) &&
    (!strictProgression || unlockedDeliverableIds.includes(initialDeliverableId))
      ? initialDeliverableId
      : firstAvailableId;

  const [deliverableId, setDeliverableId] = useState(resolvedInitialId);
  const selectedBrief =
    deliverables.find((d) => d.id === deliverableId) || deliverables[0];
  const linkedDraft = drafts[deliverableId];

  const [projectName, setProjectName] = useState(
    linkedDraft?.customBrandOrConcept || selectedBrief.title
  );
  const [liveUrl, setLiveUrl] = useState(linkedDraft?.liveOrVideoUrl || '');
  const [githubUrl, setGithubUrl] = useState(linkedDraft?.githubUrl || '');
  const [mediaFilename, setMediaFilename] = useState('');
  const [capturedPreviewUrl, setCapturedPreviewUrl] = useState<string | null>(null);
  const [capturedIsVideo, setCapturedIsVideo] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const previewBlobUrlRef = useRef<string | null>(null);

  const revokePreviewBlobUrl = () => {
    if (previewBlobUrlRef.current && previewBlobUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(previewBlobUrlRef.current);
      previewBlobUrlRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      revokePreviewBlobUrl();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, []);
  const [codeSnippet, setCodeSnippet] = useState('');
  const [notes, setNotes] = useState('');
  const [grading, setGrading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeReport, setActiveReport] = useState<GradeReport | null>(
    moduleReports.find((r) => r.deliverable_id === resolvedInitialId) || null
  );

  const versionHistory = useMemo(
    () =>
      moduleReports
        .filter((r) => r.deliverable_id === deliverableId)
        .sort((a, b) => a.version - b.version),
    [moduleReports, deliverableId]
  );

  const handleSelectDeliverable = (nextId: string) => {
    if (strictProgression && !unlockedDeliverableIds.includes(nextId)) return;
    setDeliverableId(nextId);
    const brief = deliverables.find((d) => d.id === nextId) || deliverables[0];
    const d = drafts[nextId];
    setProjectName(d?.customBrandOrConcept || brief.title);
    setLiveUrl(d?.liveOrVideoUrl || '');
    setGithubUrl(d?.githubUrl || '');
    const latest = moduleReports.find((r) => r.deliverable_id === nextId) || null;
    setActiveReport(latest);
  };

  const handleDropFile = (file?: File | null) => {
    if (!file) return;
    setMediaFilename(`${file.name} (${(file.size / (1024 * 1024)).toFixed(2)} MB)`);
    if (file.type.startsWith('image/')) {
      revokePreviewBlobUrl();
      const url = URL.createObjectURL(file);
      previewBlobUrlRef.current = url;
      setCapturedIsVideo(false);
      setCapturedPreviewUrl(url);
    } else if (file.type.startsWith('video/')) {
      revokePreviewBlobUrl();
      const url = URL.createObjectURL(file);
      previewBlobUrlRef.current = url;
      setCapturedIsVideo(true);
      setCapturedPreviewUrl(url);
    }
  };

  const handlePortfolioSnapshot = async () => {
    setErrorMsg(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      setErrorMsg('Screen snapshot is not available in this browser window. Drag or upload a file instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: false });
      const video = document.createElement('video');
      video.srcObject = stream;
      video.muted = true;
      await video.play();
      await new Promise((r) => setTimeout(r, 180));
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 1280;
      canvas.height = video.videoHeight || 720;
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/png');
      stream.getTracks().forEach((t) => t.stop());
      revokePreviewBlobUrl();
      setCapturedIsVideo(false);
      setCapturedPreviewUrl(dataUrl);
      setMediaFilename(`${deliverableId}-live-snapshot.png (${canvas.width}x${canvas.height})`);
    } catch {
      setErrorMsg('Screen snapshot cancelled or blocked by OS permissions. You can drag or upload a file instead.');
    }
  };

  const handlePortfolioRecord = async () => {
    setErrorMsg(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      setErrorMsg('Screen recording is not available in this browser window. Upload a clip instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: false });
      streamRef.current = stream;
      chunksRef.current = [];
      const chosenMime =
        typeof MediaRecorder.isTypeSupported === 'function'
          ? ['video/webm;codecs=vp8', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m)) || ''
          : '';
      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime })
        : new MediaRecorder(stream);
      recorderRef.current = recorder;
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        revokePreviewBlobUrl();
        const url = URL.createObjectURL(blob);
        previewBlobUrlRef.current = url;
        setCapturedIsVideo(true);
        setCapturedPreviewUrl(url);
        setMediaFilename(`${deliverableId}-screen-recording.webm (${(blob.size / (1024 * 1024)).toFixed(2)} MB)`);
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        setIsRecording(false);
      };
      stream.getVideoTracks()[0].onended = () => {
        if (recorder.state !== 'inactive') recorder.stop();
      };
      setIsRecording(true);
      recorder.start();
    } catch {
      setErrorMsg('Screen recording cancelled or blocked by OS permissions. You can upload a clip instead.');
      setIsRecording(false);
    }
  };

  const handleStopPortfolioRecord = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setGrading(true);
    try {
      const prevVersion = versionHistory.length
        ? Math.max(...versionHistory.map((r) => r.version))
        : 0;
      const report = await submitForGrading(activeModule, {
        deliverable_id: selectedBrief.id,
        deliverable_title: selectedBrief.title,
        project_name: projectName.trim() || selectedBrief.title,
        live_url: liveUrl.trim() || undefined,
        github_url: githubUrl.trim() || undefined,
        media_filename: mediaFilename || undefined,
        code_snippet: codeSnippet.trim() || undefined,
        notes: notes.trim() || undefined,
        previous_version: prevVersion,
        completed_checklist_count: linkedDraft?.completedReqs?.length || 0,
        total_checklist_count: selectedBrief.technicalRequirements.length,
      });
      onReportCreated(report);
      setActiveReport(report);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach grading engine.');
    } finally {
      setGrading(false);
    }
  };

  const ringRadius = 54;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = activeReport
    ? ringCirc * (1 - activeReport.total_score / 100)
    : ringCirc;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* LEFT: SUBMISSION DECK */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 studio-deck lux-card rounded-island p-5 space-y-4 self-start"
      >
        <div className="space-y-1 pb-3 border-b border-[#E8C87E]/38">
          <div className="flex items-center gap-2 text-[0.71875rem] font-mono uppercase tracking-wider text-champagne font-semibold">
            <Award className="w-3.5 h-3.5" />
            <span>Realistic 100/100 Pass Bar</span>
          </div>
          <h2 className="text-[1.1875rem] font-bold text-ink">
            {activeModule === 'motion'
              ? 'Motion & Paid-Ad Submission Deck'
              : 'Creative Dev & Code Submission Deck'}
          </h2>
          <p className="text-[0.78125rem] text-ink-secondary">
            Full creative freedom on brand, niche, and style. Judged fairly on real hiring-manager standards with exact point-by-point steps to hit 100/100.
          </p>
        </div>

        <div className="space-y-1">
          <label className="text-[0.6875rem] font-mono uppercase tracking-wider text-ink-muted font-semibold">
            Target Portfolio Deliverable
          </label>
          <select
            value={deliverableId}
            onChange={(e) => handleSelectDeliverable(e.target.value)}
            className="studio-well w-full px-3 py-2.5 rounded-xl text-[0.84375rem] text-ink font-medium"
          >
            {deliverables.map((d) => {
              const locked = strictProgression && !unlockedDeliverableIds.includes(d.id);
              return (
                <option key={d.id} value={d.id} disabled={locked}>
                  0{d.number}. {d.title} {locked ? '(Locked)' : ''}
                </option>
              );
            })}
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-[0.6875rem] font-mono uppercase tracking-wider text-ink-muted font-semibold">
            Project Name
          </label>
          <input
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            placeholder="e.g. Solis 9:16 Paid-Ad Campaign"
            className="studio-well w-full px-3 py-2.5 rounded-xl text-[0.84375rem] text-ink"
          />
        </div>

        {/* Drag & Drop Media Zone */}
        <label
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleDropFile(e.dataTransfer.files?.[0]);
          }}
          className="block p-4 rounded-xl border-2 border-dashed border-[#E8C87E]/90 bg-champagne-soft/45 hover:bg-champagne-soft/80 cursor-pointer transition-colors text-center"
        >
          <input
            type="file"
            accept="video/*,image/*,.riv,.json"
            className="hidden"
            onChange={(e) => handleDropFile(e.target.files?.[0])}
          />
          <Upload className="w-5 h-5 text-champagne mx-auto mb-1.5" />
          <div className="text-[0.8125rem] font-semibold text-ink">
            {mediaFilename || 'Drop MP4 / MOV / PNG / JPG / GIF / Rive'}
          </div>
          <div className="text-[0.71875rem] text-ink-muted mt-0.5">
            {mediaFilename
              ? 'Attached for frame & pacing inspection'
              : 'Click or drag your export or interaction recording here'}
          </div>
        </label>

        {/* Live Snapshot / Screen Recording Buttons for Portfolio Proof */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isRecording}
            onClick={handlePortfolioSnapshot}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/85 text-[0.75rem] font-semibold text-ink hover:border-[#E8C87E]/95 disabled:opacity-50"
          >
            <Camera className="w-3.5 h-3.5 text-champagne" />
            <span>Take Snapshot</span>
          </button>
          {!isRecording ? (
            <button
              type="button"
              onClick={handlePortfolioRecord}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/85 text-[0.75rem] font-semibold text-ink hover:border-[#E8C87E]/95"
            >
              <Video className="w-3.5 h-3.5 text-champagne" />
              <span>Record Screen</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStopPortfolioRecord}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-red-600 text-white text-[0.75rem] font-semibold"
            >
              <Square className="w-3 h-3 fill-current" />
              <span>Stop Recording</span>
            </button>
          )}
        </div>

        {capturedPreviewUrl && (
          <div className="rounded-xl overflow-hidden border-2 border-[#E8C87E]/85 bg-alabaster-canvas p-1.5">
            {capturedIsVideo ? (
              <video src={capturedPreviewUrl} controls className="w-full max-h-[160px] rounded-lg bg-[#2E2247]" />
            ) : (
              <img src={capturedPreviewUrl} alt="Captured portfolio proof" className="w-full max-h-[160px] object-contain rounded-lg bg-[#2E2247]" />
            )}
          </div>
        )}

        <div className="space-y-2.5">
          <input
            value={liveUrl}
            onChange={(e) => setLiveUrl(e.target.value)}
            placeholder={
              activeModule === 'motion'
                ? 'Vimeo / Loom / Portfolio / Rive Embed URL'
                : 'Live Deployed URL (Vercel / Netlify)'
            }
            className="studio-well w-full px-3 py-2.5 rounded-xl text-[0.8125rem] text-ink placeholder:text-ink-muted"
          />
          {activeModule === 'creative_dev' && (
            <input
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="GitHub Repository URL"
              className="studio-well w-full px-3 py-2.5 rounded-xl text-[0.8125rem] text-ink placeholder:text-ink-muted"
            />
          )}
        </div>

        {activeModule === 'creative_dev' && (
          <div className="space-y-1">
            <label className="text-[0.6875rem] font-mono uppercase tracking-wider text-ink-muted font-semibold">
              Optional Code Snippet (GSAP / React / CSS / Shader)
            </label>
            <textarea
              rows={3}
              value={codeSnippet}
              onChange={(e) => setCodeSnippet(e.target.value)}
              placeholder="Paste key animation, ScrollTrigger, or CSS code for code-hygiene review..."
              className="studio-well w-full p-3 rounded-xl font-mono text-[0.75rem] text-ink placeholder:text-ink-muted"
            />
          </div>
        )}

        <div className="space-y-1">
          <label className="text-[0.6875rem] font-mono uppercase tracking-wider text-ink-muted font-semibold">
            Production Notes &amp; What You Built / Improved
          </label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={
              activeModule === 'motion'
                ? 'Tell the grader what you made in plain English: your hook, pacing, easing curves, safe zones, audio/SFX, and what you improved...'
                : 'Tell the grader what you built in plain English: your layout, smooth motion, mobile check, cleanup, keyboard/reduced-motion, and speed...'
            }
            className="studio-well w-full p-3 rounded-xl text-[0.8125rem] text-ink placeholder:text-ink-muted"
          />
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-[#4D2A24] border-2 border-red-700/35 text-[0.78125rem] text-red-300">
            {errorMsg}
          </div>
        )}

        <button
          type="submit"
          disabled={grading}
          className="champagne-btn w-full py-3 rounded-xl text-[0.875rem] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${grading ? 'animate-spin' : ''}`} />
          <span>
            {grading
              ? 'Inspecting Against 100/100 Bar...'
              : versionHistory.length > 0
              ? `Grade Revision v${versionHistory.length + 1} (Target: 100/100)`
              : 'Run Portfolio Grade (0-100)'}
          </span>
        </button>
      </form>

      {/* RIGHT: LIVE 0-100 SCORE RING, RUBRIC BREAKDOWN & FIX-TO-100 CHECKLIST */}
      <div className="lg:col-span-7 space-y-4">
        {!activeReport ? (
          <div className="studio-deck lux-card rounded-island p-10 text-center space-y-3">
            <div className="w-12 h-12 lux-card rounded-2xl champagne-pill mx-auto flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-champagne" />
            </div>
            <h3 className="text-[1.125rem] font-bold text-ink">
              Ready to Grade: {selectedBrief.title}
            </h3>
            <p className="text-[0.84375rem] text-ink-secondary max-w-md mx-auto leading-relaxed">
              Submit your video clip, live URL, or notes on the left. You will get an exact 8-category breakdown and plain-English steps showing how many points each upgrade adds toward 100/100.
            </p>
          </div>
        ) : (
          <div className="space-y-4 spring-enter">
            {/* Score Hero Card */}
            <div className="studio-deck lux-card rounded-island p-6 flex flex-col sm:flex-row items-center gap-6">
              <div className="relative w-32 h-32 flex items-center justify-center shrink-0">
                <svg className="w-32 h-32 -rotate-90 drop-shadow-[0_0_12px_rgba(139,92,246,0.45)]" viewBox="0 0 128 128">
                  <defs>
                    <linearGradient id="graderPrismGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#6D28D9" />
                      <stop offset="50%" stopColor="#8B5CF6" />
                      <stop offset="100%" stopColor="#C4B5FD" />
                    </linearGradient>
                  </defs>
                  <circle cx="64" cy="64" r={ringRadius} fill="none" stroke="rgba(232, 200, 126,0.18)" strokeWidth="9" />
                  <circle
                    cx="64"
                    cy="64"
                    r={ringRadius}
                    fill="none"
                    stroke="url(#graderPrismGrad)"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={ringOffset}
                    className="transition-all duration-700 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono text-[1.875rem] font-bold prism-text leading-none">
                    {activeReport.total_score}
                  </span>
                  <span className="font-mono text-[0.65625rem] uppercase tracking-wider text-ink-muted mt-1">
                    v{activeReport.version} · /100
                  </span>
                </div>
              </div>

              <div className="space-y-2 flex-1 text-center sm:text-left">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-mono text-[0.6875rem] font-semibold uppercase tracking-wider ${
                      activeReport.hire_ready
                        ? 'champagne-pill celebrate'
                        : 'bg-alabaster-well text-ink-secondary'
                    }`}
                  >
                    {activeReport.hire_ready
                      ? '★ Hire-Ready Certified (100/100)'
                      : `Revision Loop · +${100 - activeReport.total_score} pts to 100`}
                  </span>
                  {activeReport.anti_template_flag && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#4D3D17] border-2 border-amber-700/35 text-amber-300 font-mono text-[0.6875rem] font-semibold inline-flex items-center gap-1">
                      <ShieldAlert className="w-3 h-3" />
                      Template Flag
                    </span>
                  )}
                </div>
                <h3 className="text-[1.125rem] font-bold text-ink leading-snug">
                  {activeReport.verdict_headline}
                </h3>
                <p className="text-[0.84375rem] text-ink-secondary leading-relaxed">
                  {activeReport.executive_summary}
                </p>

                {/* v1 -> v2 -> v3 Score Progression Pills */}
                {versionHistory.length > 1 && (
                  <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                    <span className="font-mono text-[0.6875rem] text-ink-muted mr-1">Climb:</span>
                    {versionHistory.map((vh) => (
                      <button
                        key={vh.id}
                        type="button"
                        onClick={() => setActiveReport(vh)}
                        className={`font-mono text-[0.71875rem] font-semibold px-2 py-0.5 rounded-lg border-2 ${
                          vh.id === activeReport.id
                            ? 'champagne-pill'
                            : 'bg-alabaster-canvas border-[#E8C87E]/85 text-ink-secondary'
                        }`}
                      >
                        v{vh.version}: {vh.total_score}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* 8-Category Rubric Breakdown Bars */}
            <div className="studio-deck lux-card rounded-island p-5 space-y-3.5">
              <div className="text-[0.75rem] font-mono uppercase tracking-wider text-ink-muted font-semibold">
                8-Category Hiring-Manager Rubric
              </div>
              <div className="space-y-3">
                {activeReport.rubric_breakdown.map((crit) => {
                  const pct = Math.round((crit.score / crit.max_score) * 100);
                  return (
                    <div key={crit.id} className="space-y-1">
                      <div className="flex items-center justify-between text-[0.8125rem]">
                        <span className="font-semibold text-ink">{crit.label}</span>
                        <span className="font-mono font-bold text-ink">
                          {crit.score}
                          <span className="text-ink-muted font-normal">/{crit.max_score}</span>
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-alabaster-well overflow-hidden border-2 border-[#E8C87E]/85">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            pct === 100 ? 'prism-bar' : 'bg-champagne'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="text-[0.75rem] text-ink-secondary">{crit.feedback}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Prioritized Fix-to-100 Checklist */}
            <div className="studio-deck lux-card rounded-island p-5 space-y-3.5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="text-[0.75rem] font-mono uppercase tracking-wider text-champagne font-semibold">
                  Exact Roadmap to Hit 100/100
                </div>
                {activeReport.hire_ready ? (
                  <span className="inline-flex items-center gap-1 text-[0.75rem] font-semibold text-[#C4B5FD]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-champagne" />
                    100/100 Target Cleared
                  </span>
                ) : (
                  <span className="font-mono text-[0.71875rem] font-semibold px-2.5 py-0.5 rounded-full bg-champagne-soft text-[#C4B5FD]">
                    +{100 - activeReport.total_score} pts available below
                  </span>
                )}
              </div>

              {activeReport.fix_to_100.length === 0 ? (
                <div className="p-4 rounded-xl bg-champagne-soft/70 border-2 border-[#E8C87E]/86 text-[0.84375rem] text-ink">
                  Zero blockers remaining. Publish this deliverable live and ship a 10-second public demo clip.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {activeReport.fix_to_100.map((fix, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl bg-alabaster-canvas border-2 border-[#E8C87E]/85 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono text-[0.6875rem] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#4A3866] border-2 border-[#E8C87E]/85 text-ink">
                          <AlertTriangle className="w-3 h-3 text-champagne" />
                          {fix.priority}
                        </span>
                        <span className="font-mono text-[0.71875rem] font-semibold text-[#C4B5FD]">
                          {fix.timestamp_or_file}
                        </span>
                      </div>
                      <div className="text-[0.84375rem] font-semibold text-ink">{fix.issue}</div>
                      <div className="text-[0.8125rem] text-ink-secondary leading-relaxed">
                        <span className="font-semibold text-ink">How to make it a 100:</span>{' '}
                        {fix.exact_fix}
                      </div>
                      {fix.code_diff && (
                        <pre className="p-3 rounded-lg bg-[#4A3866] border-2 border-[#E8C87E]/85 font-mono text-[0.71875rem] text-ink overflow-x-auto flex items-start gap-2">
                          <Code2 className="w-3.5 h-3.5 text-champagne shrink-0 mt-0.5" />
                          <code>{fix.code_diff}</code>
                        </pre>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

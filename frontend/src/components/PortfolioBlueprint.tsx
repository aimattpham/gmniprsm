import React, { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Circle,
  Copy,
  FileText,
  Lock,
  Mic,
  Sparkles,
} from 'lucide-react';
import { requestCaseStudyInterview } from '../lib/api';
import {
  CareerModule,
  CaseStudyResponse,
  GradeReport,
  PortfolioDeliverableBrief,
  PortfolioProjectDraft,
} from '../types/studio';

interface PortfolioBlueprintProps {
  activeModule: CareerModule;
  deliverables: PortfolioDeliverableBrief[];
  selectedDeliverableId: string;
  onSelectDeliverable: (id: string) => void;
  drafts: Record<string, PortfolioProjectDraft>;
  onUpdateDraft: (deliverableId: string, patch: Partial<PortfolioProjectDraft>) => void;
  moduleReports: GradeReport[];
  unlockedDeliverableIds: string[];
  strictProgression: boolean;
  onSendToGrader: (deliverableId: string) => void;
}

export const PortfolioBlueprint: React.FC<PortfolioBlueprintProps> = ({
  activeModule,
  deliverables,
  selectedDeliverableId,
  onSelectDeliverable,
  drafts,
  onUpdateDraft,
  moduleReports,
  unlockedDeliverableIds,
  strictProgression,
  onSendToGrader,
}) => {
  const activeBrief =
    deliverables.find((d) => d.id === selectedDeliverableId) || deliverables[0];
  const draft: PortfolioProjectDraft = drafts[activeBrief.id] || {
    deliverableId: activeBrief.id,
    customBrandOrConcept: '',
    liveOrVideoUrl: '',
    githubUrl: '',
    completedReqs: [],
  };

  const [ramble, setRamble] = useState('');
  const [csBusy, setCsBusy] = useState(false);
  const [csError, setCsError] = useState<string | null>(null);
  const [caseStudy, setCaseStudy] = useState<CaseStudyResponse | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setRamble('');
    setCaseStudy(null);
    setCsError(null);
  }, [activeModule, activeBrief.id]);

  const toggleReq = (reqText: string) => {
    const exists = draft.completedReqs.includes(reqText);
    const next = exists
      ? draft.completedReqs.filter((r) => r !== reqText)
      : [...draft.completedReqs, reqText];
    onUpdateDraft(activeBrief.id, { completedReqs: next });
  };

  const handleGenerateCaseStudy = async () => {
    setCsBusy(true);
    setCsError(null);
    try {
      const res = await requestCaseStudyInterview({
        module: activeModule,
        project_title: draft.customBrandOrConcept.trim() || activeBrief.title,
        raw_ramble: ramble,
      });
      setCaseStudy(res);
    } catch (err) {
      setCsError(
        err instanceof Error ? err.message : 'Could not reach the case-study engine. Try again.'
      );
    } finally {
      setCsBusy(false);
    }
  };

  const copyCaseStudy = () => {
    if (!caseStudy) return;
    const cs = caseStudy.formatted_case_study;
    const md = `# ${cs.headline}\n\n**3-Line Summary:** ${cs.recruiter_3_line_summary}\n\n## Problem\n${cs.problem}\n\n## Creative & Motion Decisions\n${cs.creative_and_motion_decisions}\n\n## Technical Execution\n${cs.technical_execution}\n\n## Result & Impact\n${cs.result_and_impact}`;
    void navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const getBestScore = (id: string) => {
    const matching = moduleReports.filter((r) => r.deliverable_id === id);
    if (!matching.length) return null;
    return Math.max(...matching.map((r) => r.total_score));
  };

  const certifiedCount = deliverables.filter((d) => getBestScore(d.id) === 100).length;

  return (
    <div className="space-y-4">
      {/* PROGRAM GRADUATION REQUIREMENT BANNER */}
      <div className="studio-deck lux-card rounded-deck px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 border-[#E8C87E]/86 bg-champagne-soft/45">
        <div className="space-y-0.5">
          <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
            Program Graduation Requirement · High-End Portfolio Bar
          </div>
          <div className="text-[0.84375rem] text-ink font-semibold">
            {activeModule === 'motion'
              ? 'Complete all 6 flagship Motion & Paid-Ad deliverables at 100/100 (Showreel + 5 high-end case studies).'
              : 'Complete all 5 flagship Creative Developer deliverables at 100/100 (Portfolio Site #0 + 4 live deployed apps).'}
          </div>
        </div>
        <span className="font-mono text-[0.75rem] font-bold px-3 py-1 rounded-full bg-[#4A3866] border-2 border-[#E8C87E]/90 text-ink shrink-0">
          {certifiedCount}/{deliverables.length} at 100/100
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* LEFT: ARCHETYPE DELIVERABLES LIST */}
      <div className="lg:col-span-4 space-y-2.5">
        <div className="text-[0.75rem] font-mono uppercase tracking-wider text-ink-muted font-semibold px-1">
          {deliverables.length} Required High-End Portfolio Deliverables
        </div>
        {deliverables.map((d) => {
          const selected = d.id === activeBrief.id;
          const best = getBestScore(d.id);
          const dDraft = drafts[d.id];
          const doneReqs = dDraft?.completedReqs?.length || 0;
          const locked = strictProgression && !unlockedDeliverableIds.includes(d.id);
          return (
            <button
              key={d.id}
              type="button"
              disabled={locked}
              onClick={() => {
                if (locked) return;
                onSelectDeliverable(d.id);
                setCaseStudy(null);
              }}
              title={locked ? 'Score 100/100 on the previous deliverable to unlock' : undefined}
              className={`tactile-spring w-full p-4 lux-card rounded-deck border-2 text-left space-y-2 ${
                locked
                  ? 'bg-[#4A3866]/50 border-[#E8C87E]/85 opacity-55 cursor-not-allowed'
                  : selected
                  ? 'bg-[#4A3866] border-[#E8C87E]/90 shadow-deck'
                  : 'bg-[#4A3866]/75 border-[#E8C87E]/85 hover:border-[#E8C87E]/95'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[0.6875rem] font-semibold uppercase tracking-wider text-champagne inline-flex items-center gap-1.5">
                  {locked && <Lock className="w-3 h-3 text-ink-muted" />}
                  Deliverable 0{d.number}
                </span>
                {locked ? (
                  <span className="font-mono text-[0.65625rem] text-ink-muted">100/100 prior req</span>
                ) : best !== null ? (
                  <span
                    className={`font-mono text-[0.71875rem] font-bold px-2 py-0.5 rounded-full ${
                      best === 100
                        ? 'champagne-pill'
                        : 'bg-alabaster-well text-ink-secondary'
                    }`}
                  >
                    {best}/100 {best === 100 ? '★' : ''}
                  </span>
                ) : (
                  <span className="font-mono text-[0.6875rem] text-ink-muted">
                    {doneReqs}/{d.technicalRequirements.length} checks
                  </span>
                )}
              </div>
              <div className="text-[0.875rem] font-bold text-ink leading-snug">{d.title}</div>
              <div className="text-[0.75rem] text-ink-muted">{d.archetype}</div>
            </button>
          );
        })}
      </div>

      {/* RIGHT: BRIEF WORKSPACE + CASE-STUDY INTERVIEWER */}
      <div className="lg:col-span-8 space-y-5">
        <div className="studio-deck lux-card rounded-island p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#E8C87E]/38">
            <div className="space-y-1.5">
              <div className="font-mono text-[0.71875rem] uppercase tracking-wider text-champagne font-semibold">
                Deliverable 0{activeBrief.number} · {activeBrief.archetype}
              </div>
              <h2 className="text-[1.375rem] font-bold text-ink tracking-tight">
                {activeBrief.title}
              </h2>
              <p className="text-[0.875rem] text-ink-secondary leading-relaxed">
                {activeBrief.summary}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSendToGrader(activeBrief.id)}
              className="champagne-btn shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[0.8125rem] font-semibold"
            >
              <Award className="w-4 h-4" />
              <span>Grade This Project</span>
            </button>
          </div>

          <div className="p-3.5 rounded-xl bg-champagne-soft/70 border-2 border-[#E8C87E]/86 flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-champagne shrink-0 mt-0.5" />
            <div className="text-[0.8125rem] text-ink leading-relaxed">
              <span className="font-semibold">Creative Freedom Rule:</span>{' '}
              {activeBrief.creativeFreedomHint}
            </div>
          </div>

          {/* Custom Concept Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[0.71875rem] font-mono uppercase tracking-wider text-ink-muted font-semibold">
                Your Custom Brand / Concept Name
              </label>
              <input
                value={draft.customBrandOrConcept}
                onChange={(e) =>
                  onUpdateDraft(activeBrief.id, { customBrandOrConcept: e.target.value })
                }
                placeholder="e.g. Solis Sparkling Drink or Kino Audio App"
                className="studio-well w-full px-3.5 py-2.5 rounded-xl text-[0.84375rem] text-ink placeholder:text-ink-muted"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[0.71875rem] font-mono uppercase tracking-wider text-ink-muted font-semibold">
                {activeModule === 'motion'
                  ? 'Video / Portfolio / Rive Embed URL'
                  : 'Live Deployed URL (Vercel / Netlify)'}
              </label>
              <input
                value={draft.liveOrVideoUrl}
                onChange={(e) =>
                  onUpdateDraft(activeBrief.id, { liveOrVideoUrl: e.target.value })
                }
                placeholder="https://..."
                className="studio-well w-full px-3.5 py-2.5 rounded-xl text-[0.84375rem] text-ink placeholder:text-ink-muted"
              />
            </div>
            {activeModule === 'creative_dev' && (
              <div className="space-y-1 sm:col-span-2">
                <label className="text-[0.71875rem] font-mono uppercase tracking-wider text-ink-muted font-semibold">
                  GitHub Repository URL
                </label>
                <input
                  value={draft.githubUrl}
                  onChange={(e) =>
                    onUpdateDraft(activeBrief.id, { githubUrl: e.target.value })
                  }
                  placeholder="https://github.com/..."
                  className="studio-well w-full px-3.5 py-2.5 rounded-xl text-[0.84375rem] text-ink placeholder:text-ink-muted"
                />
              </div>
            )}
          </div>

          {/* Technical Requirements Checklist */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[0.75rem] font-mono uppercase tracking-wider text-ink-muted font-semibold">
                Hiring-Manager Technical Checklist
              </span>
              <span className="font-mono text-[0.75rem] font-semibold text-champagne">
                {draft.completedReqs.length}/{activeBrief.technicalRequirements.length} verified
              </span>
            </div>
            <div className="space-y-1.5">
              {activeBrief.technicalRequirements.map((req) => {
                const checked = draft.completedReqs.includes(req);
                return (
                  <button
                    key={req}
                    type="button"
                    onClick={() => toggleReq(req)}
                    className={`w-full flex items-start gap-2.5 p-3 rounded-xl border-2 text-left transition-colors ${
                      checked
                        ? 'bg-champagne-soft/60 border-[#E8C87E]/90 text-ink'
                        : 'bg-alabaster-canvas border-[#E8C87E]/85 text-ink-secondary hover:border-[#E8C87E]/95'
                    }`}
                  >
                    {checked ? (
                      <CheckCircle2 className="w-4 h-4 text-champagne shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-4 h-4 text-ink-muted shrink-0 mt-0.5" />
                    )}
                    <span className="text-[0.84375rem] leading-snug">{req}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Expected Formats */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[0.71875rem] font-mono uppercase tracking-wider text-ink-muted">
              Formats:
            </span>
            {activeBrief.deliverableFormats.map((fmt) => (
              <span
                key={fmt}
                className="font-mono text-[0.71875rem] px-2.5 py-1 rounded-lg bg-alabaster-well text-ink-secondary"
              >
                {fmt}
              </span>
            ))}
          </div>
        </div>

        {/* AI CASE-STUDY INTERVIEWER */}
        <div className="studio-deck lux-card rounded-island p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-[0.71875rem] font-mono uppercase tracking-wider text-champagne font-semibold">
                <Mic className="w-3.5 h-3.5" />
                <span>AI Case-Study Interviewer</span>
              </div>
              <h3 className="text-[1.0625rem] font-bold text-ink mt-0.5">
                Ramble for 2 minutes -&gt; Get a Recruiter-Ready Case Study
              </h3>
            </div>
            {caseStudy && (
              <button
                type="button"
                onClick={copyCaseStudy}
                className="tactile-spring inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-alabaster-well hover:bg-champagne-soft border-2 border-[#E8C87E]/85 text-[0.78125rem] font-semibold text-ink"
              >
                <Copy className="w-3.5 h-3.5 text-champagne" />
                <span>{copied ? 'Copied Markdown' : 'Copy Case Study'}</span>
              </button>
            )}
          </div>

          <textarea
            rows={3}
            value={ramble}
            onChange={(e) => setRamble(e.target.value)}
            placeholder="Dump your messy thoughts here: what you built, what problem you solved, the easing curves or GSAP/3D tricks you used, and what was hardest..."
            className="studio-well w-full p-3.5 rounded-xl text-[0.84375rem] text-ink placeholder:text-ink-muted leading-relaxed"
          />

          {csError && (
            <div className="p-3 rounded-xl bg-[#4D2A24] border-2 border-red-500/40 text-[0.8125rem] text-red-200">
              {csError}
            </div>
          )}

          <button
            type="button"
            disabled={csBusy}
            onClick={handleGenerateCaseStudy}
            className="champagne-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[0.8125rem] font-semibold disabled:opacity-60"
          >
            <FileText className="w-4 h-4" />
            <span>
              {csBusy ? 'Formatting Case Study...' : 'Generate Case Study + 4 Sharp Follow-Ups'}
            </span>
          </button>

          {caseStudy && (
            <div className="space-y-4 pt-3 border-t border-[#E8C87E]/38 spring-enter">
              <div className="p-4 rounded-xl bg-champagne-soft/60 border-2 border-[#E8C87E]/86 space-y-2">
                <div className="text-[0.71875rem] font-mono uppercase tracking-wider text-[#C4B5FD] font-semibold">
                  4 Follow-Up Questions to Sharpen Your Story
                </div>
                <ul className="space-y-1.5 text-[0.8125rem] text-ink">
                  {caseStudy.follow_up_questions.map((q, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="font-mono text-champagne font-bold">{idx + 1}.</span>
                      <span>{q}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-4 rounded-xl bg-alabaster-canvas border-2 border-[#E8C87E]/85 space-y-3">
                <div className="text-[1rem] font-bold text-ink">
                  {caseStudy.formatted_case_study.headline}
                </div>
                <div className="p-3 rounded-lg bg-[#4A3866] border-2 border-[#E8C87E]/85 text-[0.78125rem] font-mono text-ink-secondary">
                  {caseStudy.formatted_case_study.recruiter_3_line_summary}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[0.8125rem] text-ink-secondary">
                  <div>
                    <div className="font-semibold text-ink mb-0.5">Problem</div>
                    <p>{caseStudy.formatted_case_study.problem}</p>
                  </div>
                  <div>
                    <div className="font-semibold text-ink mb-0.5">Creative &amp; Motion Decisions</div>
                    <p>{caseStudy.formatted_case_study.creative_and_motion_decisions}</p>
                  </div>
                  <div>
                    <div className="font-semibold text-ink mb-0.5">Technical Execution</div>
                    <p>{caseStudy.formatted_case_study.technical_execution}</p>
                  </div>
                  <div>
                    <div className="font-semibold text-ink mb-0.5">Result &amp; Impact</div>
                    <p>{caseStudy.formatted_case_study.result_and_impact}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
    </div>
  );
};

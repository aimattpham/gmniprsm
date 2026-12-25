import React from 'react';
import { Award, ArrowUpRight, History } from 'lucide-react';
import { GradeReport } from '../types/studio';

interface SavedReviewsViewProps {
  reports: GradeReport[];
  onOpenInGrader: (deliverableId: string) => void;
}

export const SavedReviewsView: React.FC<SavedReviewsViewProps> = ({
  reports,
  onOpenInGrader,
}) => {
  if (reports.length === 0) {
    return (
      <div className="studio-deck lux-card rounded-island p-12 text-center space-y-4">
        <div className="w-12 h-12 lux-card rounded-2xl champagne-pill mx-auto flex items-center justify-center">
          <History className="w-6 h-6 text-champagne" />
        </div>
        <h2 className="text-[1.1875rem] font-bold text-ink">No Saved Reviews Yet</h2>
        <p className="text-[0.84375rem] text-ink-secondary max-w-md mx-auto">
          Every v1, v2, and v3 portfolio submission you grade is archived here so you can watch your score climb to 100/100 Hire-Ready Certified.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[1.25rem] font-bold text-ink">Saved Grading Archive</h2>
          <p className="text-[0.8125rem] text-ink-secondary">
            Historical v1 -&gt; v2 -&gt; v3 rubric reports stored locally in GMNI PRSM.
          </p>
        </div>
        <span className="font-mono text-[0.75rem] font-semibold px-3 py-1 rounded-full champagne-pill">
          {reports.length} reviews logged
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 stagger">
        {reports.map((rep) => (
          <div key={rep.id} className="studio-deck lux-card rounded-deck p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[0.6875rem] uppercase tracking-wider text-champagne font-semibold">
                  {rep.module === 'motion' ? 'Motion & Paid-Ad' : 'Creative Dev'} · v{rep.version}
                </span>
                <span
                  className={`font-mono text-[0.8125rem] font-bold px-2.5 py-0.5 rounded-full ${
                    rep.hire_ready ? 'champagne-pill celebrate' : 'bg-alabaster-well text-ink'
                  }`}
                >
                  {rep.total_score}/100
                </span>
              </div>
              <div className="text-[1rem] font-bold text-ink">{rep.project_name}</div>
              <div className="text-[0.78125rem] text-ink-muted">{rep.deliverable_title}</div>
              <p className="text-[0.8125rem] text-ink-secondary leading-relaxed line-clamp-2">
                {rep.executive_summary}
              </p>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[#E8C87E]/34">
              <span className="font-mono text-[0.6875rem] text-ink-muted">
                {new Date(rep.created_at).toLocaleDateString()} · {rep.fix_to_100.length} fixes listed
              </span>
              <button
                type="button"
                onClick={() => onOpenInGrader(rep.deliverable_id)}
                className="inline-flex items-center gap-1 text-[0.78125rem] font-semibold text-champagne hover:text-champagne-hover"
              >
                <Award className="w-3.5 h-3.5" />
                <span>Submit v{rep.version + 1}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

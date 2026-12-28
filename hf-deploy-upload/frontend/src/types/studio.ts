export type CareerModule = 'motion' | 'creative_dev';

export type StudioView =
  | 'overview'
  | 'curriculum'
  | 'tools'
  | 'portfolio'
  | 'grader'
  | 'interview'
  | 'ai_arsenal'
  | 'jobs'
  | 'reviews';

export type InterviewMode = 'full_loop' | 'recruiter_screen' | 'portfolio_deep_dive';

export interface InterviewTurn {
  id: string;
  role: 'interviewer' | 'candidate';
  text: string;
  stageLabel?: string;
  whisperProvider?: string;
  whisperMs?: number;
  microSignal?: string;
  timestamp: string;
}

export interface InterviewRubricItem {
  id: string;
  label: string;
  score: number;
  max_score: number;
  feedback: string;
}

export interface InterviewQuestionCoaching {
  question: string;
  alex_answer_summary: string;
  what_worked: string;
  upgrade_tip: string;
  s_rank_spoken_answer: string;
}

export interface InterviewGradeReport {
  id: string;
  module: CareerModule;
  mode: InterviewMode;
  work_priority: string;
  overall_score: number;
  hiring_verdict: string;
  executive_summary: string;
  rubric_breakdown: InterviewRubricItem[];
  standout_moments: string[];
  red_flags_or_gaps: string[];
  question_by_question_coaching: InterviewQuestionCoaching[];
  next_drill: string;
  created_at: string;
  engine_mode: string;
}

export interface ShortcutSpec {
  label: string;
  value: string;
}

export interface MicroSprintLesson {
  id: string;
  phaseId: string;
  title: string;
  durationMinutes: number;
  summary: string;
  coreConcepts: string[];
  /** Motion: tool shortcuts & specs; Creative Dev: clean code patterns */
  specsOrPatterns: ShortcutSpec[];
  codeSnippet?: string;
  /** 15-minute hands-on drill / interactive challenge */
  microDrill: {
    title: string;
    steps: string[];
    proofCheck: string;
  };
  /** Common amateur mistakes or perf/a11y pitfalls */
  pitfalls: string[];
  tutorSeedPrompt: string;
}

export interface CurriculumPhase {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  badge: string;
  lessons: MicroSprintLesson[];
}

export interface PortfolioDeliverableBrief {
  id: string;
  number: number;
  title: string;
  archetype: string;
  summary: string;
  creativeFreedomHint: string;
  technicalRequirements: string[];
  deliverableFormats: string[];
  targetScore: number;
}

export interface RubricCriterionScore {
  id: string;
  label: string;
  score: number;
  max_score: number;
  feedback: string;
}

export interface RevisionFixItem {
  priority: 'critical' | 'high' | 'polish';
  timestamp_or_file: string;
  issue: string;
  exact_fix: string;
  code_diff?: string | null;
}

export interface GradeReport {
  id: string;
  module: CareerModule;
  deliverable_id: string;
  deliverable_title: string;
  project_name: string;
  version: number;
  total_score: number;
  hire_ready: boolean;
  verdict_headline: string;
  executive_summary: string;
  anti_template_flag: boolean;
  rubric_breakdown: RubricCriterionScore[];
  fix_to_100: RevisionFixItem[];
  submission_meta: {
    live_url?: string;
    github_url?: string;
    media_filename?: string;
    notes?: string;
  };
  created_at: string;
  engine_mode: string;
}

export interface CaseStudyResponse {
  project_title: string;
  follow_up_questions: string[];
  formatted_case_study: {
    headline: string;
    problem: string;
    creative_and_motion_decisions: string;
    technical_execution: string;
    result_and_impact: string;
    recruiter_3_line_summary: string;
  };
}

export interface TutorMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface PortfolioProjectDraft {
  deliverableId: string;
  customBrandOrConcept: string;
  liveOrVideoUrl: string;
  githubUrl: string;
  completedReqs: string[];
  caseStudyMarkdown?: string;
}

export interface JobApplicationItem {
  id: string;
  company: string;
  roleTitle: string;
  workType: 'Remote' | 'Hybrid' | 'In-Person';
  status: 'Target' | 'Outreach Sent' | 'Interview' | 'Test Project' | 'Offer';
  notes: string;
  createdAt: string;
}

export interface StudioProgressState {
  completedLessonIds: string[];
  streakDays: number;
  portfolioDrafts: Record<string, PortfolioProjectDraft>;
  gradeReports: GradeReport[];
  completedDemoPrompts: string[];
  jobApplications: JobApplicationItem[];
  updatedAt?: string;
}

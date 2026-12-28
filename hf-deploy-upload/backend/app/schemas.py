from __future__ import annotations

from typing import List, Literal, Optional
from pydantic import BaseModel, Field


CareerModule = Literal["motion", "creative_dev"]
PriorityLevel = Literal["critical", "high", "polish"]
EngineMode = str


class RubricCriterionScore(BaseModel):
    id: str
    label: str
    score: int = Field(..., ge=0, le=20)
    max_score: int = Field(..., ge=1, le=20)
    feedback: str


class RevisionFixItem(BaseModel):
    priority: PriorityLevel
    timestamp_or_file: str
    issue: str
    exact_fix: str
    code_diff: Optional[str] = None


class SubmissionMeta(BaseModel):
    live_url: Optional[str] = None
    github_url: Optional[str] = None
    media_filename: Optional[str] = None
    notes: Optional[str] = None


class GradeRequest(BaseModel):
    deliverable_id: str
    deliverable_title: str
    project_name: str
    live_url: Optional[str] = None
    github_url: Optional[str] = None
    media_filename: Optional[str] = None
    code_snippet: Optional[str] = None
    notes: Optional[str] = None
    previous_version: int = Field(default=0, ge=0)
    completed_checklist_count: int = Field(default=0, ge=0)
    total_checklist_count: int = Field(default=5, ge=1)


class GradeReport(BaseModel):
    id: str
    module: CareerModule
    deliverable_id: str
    deliverable_title: str
    project_name: str
    version: int = Field(..., ge=1)
    total_score: int = Field(..., ge=0, le=100)
    hire_ready: bool
    verdict_headline: str
    executive_summary: str
    anti_template_flag: bool
    rubric_breakdown: List[RubricCriterionScore]
    fix_to_100: List[RevisionFixItem]
    submission_meta: SubmissionMeta
    created_at: str
    engine_mode: EngineMode


class CaseStudyRequest(BaseModel):
    module: CareerModule
    project_title: str
    raw_ramble: str
    deliverable_type: Optional[str] = None


class FormattedCaseStudy(BaseModel):
    headline: str
    problem: str
    creative_and_motion_decisions: str
    technical_execution: str
    result_and_impact: str
    recruiter_3_line_summary: str


class CaseStudyResponse(BaseModel):
    project_title: str
    follow_up_questions: List[str]
    formatted_case_study: FormattedCaseStudy


class TutorRequest(BaseModel):
    module: CareerModule
    lesson_id: str
    lesson_title: str
    question: str
    context_summary: Optional[str] = None


class TutorResponse(BaseModel):
    answer: str
    actionable_next_step: str
    engine_mode: EngineMode

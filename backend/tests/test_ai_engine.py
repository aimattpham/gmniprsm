import json

import pytest
from pydantic import ValidationError

from app import ai_arsenal_engine, ai_engine, schemas


def test_provider_failover_and_empty_response(monkeypatch):
    def fails(*args):
        raise TimeoutError("offline")
    monkeypatch.setattr(ai_engine, "PROVIDER_CHAIN", [
        ("first", "KEY", fails), ("empty", "KEY", lambda *args: ""),
        ("second", "KEY", lambda *args: "  useful answer  "),
    ])
    monkeypatch.setattr(ai_engine, "_provider_credential", lambda *args: "test")
    answer, provider, attempts = ai_engine.run_llm_chain_text([{"role": "user", "content": "hello"}])
    assert (answer, provider) == ("useful answer", "second")
    assert [a["status"] for a in attempts] == ["failover", "ok"]


def test_cloud_preferred_skips_local(monkeypatch):
    monkeypatch.setattr(ai_engine, "PROVIDER_CHAIN", [("lmstudio", "KEY", lambda *args: "local")])
    monkeypatch.setattr(ai_engine, "_provider_credential", lambda *args: "test")
    answer, provider, attempts = ai_engine.run_llm_chain_text([], prefer_cloud=True)
    assert answer is None
    assert provider == "hard_fallback"
    assert attempts[0]["status"] == "skipped_cloud_preferred"


def test_tutor_live_and_offline(monkeypatch):
    monkeypatch.setattr(ai_engine, "run_llm_chain_text", lambda *a, **k: (
        '```json\n{"answer":"Use a graph","actionable_next_step":"Try easing"}\n```', "test", []))
    response = ai_engine.answer_tutor("motion", "Easing", "How do curves work?")
    assert schemas.TutorResponse.model_validate(response).answer == "Use a graph"
    monkeypatch.setattr(ai_engine, "run_llm_chain_text", lambda *a, **k: ("not json", "test", []))
    response = ai_engine.answer_tutor("creative_dev", "GSAP", "How do I clean up GSAP?")
    assert response["engine_mode"] == "studio_rubric_engine"
    assert "revert" in response["answer"]


def test_grade_validates_and_clamps_live_rubric(monkeypatch):
    rubric = [{"score": 999, "feedback": "Strong"} for _ in ai_engine.MOTION_RUBRIC_SPEC]
    monkeypatch.setattr(ai_engine, "_call_optional_llm", lambda *a: ({"rubric_breakdown": rubric}, "test"))
    report = ai_engine.grade_submission("motion", {"project_name": "Test"}, 1)
    assert report["total_score"] == 100
    assert report["hire_ready"]
    assert schemas.GradeReport.model_validate(report).version == 1


@pytest.mark.parametrize("bad_item", [None, "bad", {"score": "invalid"}, {"score": float("inf")}])
def test_grade_malformed_rubric_falls_back(monkeypatch, bad_item):
    rubric = [bad_item] * len(ai_engine.CREATIVE_DEV_RUBRIC_SPEC)
    monkeypatch.setattr(ai_engine, "_call_optional_llm", lambda *a: ({"rubric_breakdown": rubric}, "test"))
    report = ai_engine.grade_submission("creative_dev", {"notes": "React project with typed components"}, 1)
    assert 0 <= report["total_score"] <= 100
    assert len(report["rubric_breakdown"]) == 8
    schemas.GradeReport.model_validate(report)


def test_arsenal_offline_and_malformed_provider(monkeypatch):
    monkeypatch.setattr(ai_arsenal_engine, "run_llm_chain_text", lambda *a, **k: ("{broken", "test", []))
    result = ai_arsenal_engine.run_arsenal_tool({"tool_id": "job_gap_fixer", "module": "creative_dev",
                                                 "user_input": "SaaS role using GSAP and React"})
    assert result["ok"]
    assert result["provider_used"] == "job_gap_smart_matcher"
    assert result["missing_keywords"]
    other = ai_arsenal_engine.run_arsenal_tool({"tool_id": "unknown"})
    assert other["ok"] and other["sections"]


def test_schema_rejects_invalid_module_and_counts():
    with pytest.raises(ValidationError):
        schemas.TutorRequest(module="unknown", lesson_id="1", lesson_title="Test", question="Why?")
    with pytest.raises(ValidationError):
        schemas.GradeRequest(deliverable_id="1", deliverable_title="Test", project_name="Test",
                             total_checklist_count=0)


def test_chat_fallback_and_case_study():
    chat = ai_engine.chat_prism_sensei({"message": "What should I do next?", "module": "motion"})
    assert chat["answer"] and chat["provider_used"] == "hard_fallback"
    case = ai_engine.build_case_study("motion", "Launch", "I created a short product animation.")
    schemas.CaseStudyResponse.model_validate(case)

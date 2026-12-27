import json

import pytest

from app import interview_engine as interview


def test_offline_interview_lifecycle():
    start = interview.run_interview_turn({"module": "motion", "mode": "full_loop", "transcript": []})
    assert start["stage_index"] == 0
    assert not start["is_complete"]
    assert start["provider_used"] == "studio_interviewer"
    count = len(interview.INTERVIEW_STAGES["full_loop"])
    transcript = [{"role": "candidate", "text": "I built a portfolio project."}]
    middle = interview.run_interview_turn({"module": "creative_dev", "transcript": transcript})
    assert middle["stage_index"] == 1
    assert not middle["is_complete"]
    transcript = [{"role": "candidate", "text": "Answer"}] * count
    end = interview.run_interview_turn({"transcript": transcript})
    assert end["is_complete"]
    assert end["stage_index"] == count - 1


def test_invalid_mode_and_transcript_are_handled():
    result = interview.run_interview_turn({"mode": "unknown", "transcript": [None, "bad", {}]})
    assert result["total_stages"] == len(interview.INTERVIEW_STAGES["full_loop"])
    assert interview.run_interview_turn({"transcript": "bad"})["stage_index"] == 0
    grade = interview.grade_full_interview({"transcript": [None, "bad", {}]})
    assert 0 <= grade["overall_score"] <= 100


def test_live_turn_and_malformed_json(monkeypatch):
    response = json.dumps({"interviewer_reply": "Tell me about your project.",
                           "live_micro_signal": "Give one specific example.", "is_complete": False})
    monkeypatch.setattr(interview, "run_llm_chain_text", lambda *a, **k: (response, "test", []))
    turn = interview.run_interview_turn({})
    assert turn["interviewer_reply"] == "Tell me about your project."
    assert turn["provider_used"] == "test"
    monkeypatch.setattr(interview, "run_llm_chain_text", lambda *a, **k: ("{invalid", "test", []))
    assert interview.run_interview_turn({})["provider_used"] == "studio_interviewer"


def test_live_grade_uses_rubric_sum_and_clamps(monkeypatch):
    result = {"rubric_breakdown": [{"score": 999, "feedback": "Good"} for _ in interview.INTERVIEW_RUBRIC_SPEC],
              "overall_score": 1, "question_by_question_coaching": [None, {"question": "Why?"}]}
    monkeypatch.setattr(interview, "run_llm_chain_text", lambda *a, **k: (json.dumps(result), "test", []))
    grade = interview.grade_full_interview({"transcript": [{"role": "candidate", "text": "I built a project."}]})
    assert grade["overall_score"] == 100
    assert sum(x["score"] for x in grade["rubric_breakdown"]) == 100
    assert len(grade["question_by_question_coaching"]) == 1
    assert grade["engine_mode"] == "cloud_llm:test"


@pytest.mark.parametrize("bad", [None, {"score": "bad"}, {"score": None}])
def test_malformed_grade_rubric_falls_back(monkeypatch, bad):
    raw = json.dumps({"rubric_breakdown": [bad] * len(interview.INTERVIEW_RUBRIC_SPEC)})
    monkeypatch.setattr(interview, "run_llm_chain_text", lambda *a, **k: (raw, "test", []))
    grade = interview.grade_full_interview({})
    assert grade["engine_mode"] == "studio_interview_rubric"
    assert 0 <= grade["overall_score"] <= 100
    assert len(grade["rubric_breakdown"]) == 5


def test_offline_grade_reflects_specific_evidence():
    empty = interview.grade_full_interview({})
    detailed = interview.grade_full_interview({"module": "creative_dev", "transcript": [
        {"role": "candidate", "text": "I built a React portfolio with GSAP cleanup and tested mobile performance. I shared the GitHub handoff in a Loom update."}
    ] * 3})
    assert detailed["overall_score"] > empty["overall_score"]
    assert detailed["overall_score"] == sum(x["score"] for x in detailed["rubric_breakdown"])

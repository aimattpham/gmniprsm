"""Regression checks for the evaluator itself; no provider calls."""
import json
from pathlib import Path

from run import evaluate, report, validate_result


def test_all_golden_cases_pass_offline():
    path = Path(__file__).with_name("golden.jsonl")
    cases = [json.loads(line) for line in path.read_text().splitlines() if line]
    assert len(cases) >= 20
    assert len({c["id"] for c in cases}) == len(cases)
    results = evaluate(cases, live=False)
    assert not [r for r in results if r["errors"]]


def test_broken_rubric_fails_validation():
    case = {"kind": "portfolio", "input": {"module": "motion"}}
    result = {"total_score": 100, "rubric_breakdown": [], "engine_mode": "hard_fallback"}
    assert "incorrect rubric length" in validate_result(case, result, live=False)


def test_live_mode_rejects_fallback_and_report_counts_failures():
    case = {"kind": "tutor", "input": {}}
    result = {"answer": "A", "actionable_next_step": "B", "engine_mode": "studio_rubric_engine"}
    errors = validate_result(case, result, live=True)
    assert errors
    assert "0/1 cases passed (0.0%)" in report([{"id": "bad", "kind": "tutor", "errors": errors}], "live")

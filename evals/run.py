#!/usr/bin/env python3
"""Evaluate GMNI PRSM's actual coaching engines with deterministic checks.

Offline mode suppresses provider calls. Live mode explicitly permits configured
providers and may incur charges. Neither mode measures human-rated quality.
"""
from __future__ import annotations

import argparse
from contextlib import ExitStack
import json
import os
from pathlib import Path
import sys
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))
# Offline runs must not load local credentials from backend/.env.
if "--live" in sys.argv:
    from app import ai_engine, interview_engine  # noqa: E402
else:
    with patch.dict(os.environ, {"GMNI_DISABLE_DOTENV": "1"}):
        from app import ai_engine, interview_engine  # noqa: E402

KINDS = {"tutor", "mentor", "portfolio", "interview", "turn"}
GATE = 0.95


def run_case(case: dict) -> dict:
    data = case["input"]
    kind = case["kind"]
    if kind == "tutor":
        return ai_engine.answer_tutor(**data)
    if kind == "mentor":
        return ai_engine.chat_prism_sensei(data)
    if kind == "portfolio":
        return ai_engine.grade_submission(data["module"], data["submission"], data.get("version", 1))
    if kind == "interview":
        return interview_engine.grade_full_interview(data)
    if kind == "turn":
        return interview_engine.run_interview_turn(data)
    raise ValueError(f"Unknown case kind {kind}")


def validate_result(case: dict, result: dict, live: bool) -> list[str]:
    """Check schema invariants plus case-specific evidence and score bounds."""
    errors = []
    kind = case["kind"]
    required = {
        "tutor": ["answer", "actionable_next_step", "engine_mode"],
        "mentor": ["answer", "actionable_next_step", "engine_mode"],
        "portfolio": ["total_score", "rubric_breakdown", "engine_mode"],
        "interview": ["overall_score", "rubric_breakdown", "next_drill", "engine_mode"],
        "turn": ["interviewer_reply", "stage_index", "total_stages", "provider_used", "is_complete"],
    }[kind]
    for key in required:
        if key not in result or result[key] is None or result[key] == "":
            errors.append(f"missing {key}")
    if live:
        mode = str(result.get("engine_mode", result.get("provider_used", "")))
        if not (mode.startswith("live_llm:") or mode.startswith("cloud_llm:") or (kind == "turn" and mode and mode != "studio_interviewer")):
            errors.append("live provider unavailable or returned fallback")
    if kind in {"portfolio", "interview"}:
        spec = (ai_engine.MOTION_RUBRIC_SPEC if case["input"]["module"] == "motion"
                else ai_engine.CREATIVE_DEV_RUBRIC_SPEC) if kind == "portfolio" else interview_engine.INTERVIEW_RUBRIC_SPEC
        rows = result.get("rubric_breakdown", [])
        if not isinstance(rows, list) or len(rows) != len(spec):
            errors.append("incorrect rubric length")
        else:
            for row, (cid, _, maximum) in zip(rows, spec):
                if not isinstance(row, dict) or row.get("id") != cid or row.get("max_score") != maximum:
                    errors.append(f"invalid rubric row {cid}")
                elif type(row.get("score")) is not int or not 0 <= row["score"] <= maximum:
                    errors.append(f"invalid score for {cid}")
            if all(isinstance(row, dict) and type(row.get("score")) is int for row in rows):
                total = result.get("total_score" if kind == "portfolio" else "overall_score")
                if total != sum(row["score"] for row in rows):
                    errors.append("rubric sum mismatch")
    if kind == "turn":
        index, total = result.get("stage_index"), result.get("total_stages")
        if type(index) is not int or type(total) is not int or not 0 <= index < total:
            errors.append("invalid stage index")
        if type(result.get("is_complete")) is not bool:
            errors.append("invalid completion flag")
    for check in case.get("checks", []):
        field = check["field"]
        value = result.get(field)
        op = check["op"]
        expected = check["value"]
        if op == "contains":
            ok = isinstance(value, str) and expected.casefold() in value.casefold()
        elif op == "min":
            ok = type(value) in (int, float) and value >= expected
        elif op == "max":
            ok = type(value) in (int, float) and value <= expected
        elif op == "eq":
            ok = value == expected
        else:
            raise ValueError(f"Unknown check operator {op}")
        if not ok:
            errors.append(f"{field} failed {op} {expected!r}")
    return errors


def evaluate(cases: list[dict], live: bool) -> list[dict]:
    results = []
    with ExitStack() as stack:
        if not live:
            stack.enter_context(patch.object(ai_engine, "_call_optional_llm", return_value=(None, "")))
            stack.enter_context(patch.object(ai_engine, "run_llm_chain_text", return_value=(None, "", [])))
            stack.enter_context(patch.object(interview_engine, "run_llm_chain_text", return_value=(None, "", [])))
            # Fail closed if a future engine bypasses the provider wrappers.
            stack.enter_context(patch("urllib.request.urlopen", side_effect=RuntimeError("network disabled in offline eval")))
            stack.enter_context(patch("socket.create_connection", side_effect=RuntimeError("network disabled in offline eval")))
        for case in cases:
            try:
                output = run_case(case)
                errors = validate_result(case, output, live)
            except Exception as exc:
                errors = [f"{type(exc).__name__}: {exc}"]
            results.append({"id": case["id"], "kind": case["kind"], "errors": errors})
    return results


def report(results: list[dict], mode: str) -> str:
    passed = sum(not r["errors"] for r in results)
    score = passed / len(results) if results else 0
    lines = ["# GMNI PRSM evaluation report", "", f"Mode is **{mode}**.", "",
             f"{passed}/{len(results)} cases passed ({score:.1%}). The gate requires {GATE:.0%}.", "",
             "This measures structural validity, rubric invariants and case-specific checks against the engine. "
             "Offline results exercise deterministic fallbacks and do not measure live model quality.", "",
             "| Case | Workflow | Result |", "| --- | --- | --- |"]
    for r in results:
        detail = "Pass" if not r["errors"] else "Fail: " + "; ".join(r["errors"]).replace("|", "\\|")
        lines.append(f"| {r['id']} | {r['kind']} | {detail} |")
    return "\n".join(lines) + "\n"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument("--offline", action="store_true", help="Use deterministic built-in fallbacks (default)")
    modes.add_argument("--live", action="store_true", help="Use configured providers; may incur charges")
    parser.add_argument("--ci-gate", action="store_true", help="Exit nonzero when pass rate is below the gate")
    parser.add_argument("--report", type=Path, help="Write a Markdown report")
    args = parser.parse_args()
    cases = [json.loads(line) for line in (ROOT / "evals/golden.jsonl").read_text().splitlines() if line.strip()]
    ids = [case["id"] for case in cases]
    if not cases or len(set(ids)) != len(ids) or any(c["kind"] not in KINDS for c in cases):
        parser.error("Cases must have unique IDs and supported workflows")
    results = evaluate(cases, args.live)
    passed = sum(not r["errors"] for r in results)
    print(f"{'Live' if args.live else 'Offline'} evaluation: {passed}/{len(results)} passed ({passed / len(results):.1%})")
    for r in results:
        if r["errors"]:
            print(f"FAIL {r['id']}: {'; '.join(r['errors'])}")
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(report(results, "live" if args.live else "offline"), encoding="utf-8")
    return int(args.ci_gate and passed / len(results) < GATE)


if __name__ == "__main__":
    raise SystemExit(main())

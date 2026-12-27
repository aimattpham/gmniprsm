from __future__ import annotations

import base64
import json
import os
import time
import urllib.error
import urllib.request
import uuid
from typing import Any, Dict, List, Tuple

from .observability import timed_engine

from .ai_engine import (
    DEFAULT_TIMEOUT_SECONDS,
    _http_post_json,
    _strip_json_fences,
    _utc_now,
    _valid_rubric,
    gemini_auth_headers,
    gemini_generate_url,
    run_llm_chain_text,
)


def _endpoint(scheme: str, host_parts: Tuple[str, ...], route: str) -> str:
    return f"{scheme}://{'.'.join(host_parts)}{route}"


GROQ_WHISPER_URL = _endpoint("https", ("api", "groq", "com"), "/openai/v1/audio/transcriptions")
OPENAI_WHISPER_URL = _endpoint("https", ("api", "openai", "com"), "/v1/audio/transcriptions")

DESIGN_VOCAB_PROMPT = (
    "Alex, Motion Designer, Paid-Ad Designer, Creative Developer, Figma, Rive, Lottie, "
    "After Effects, DaVinci Resolve, Fusion, Cavalry, Speed Graph, Value Graph, Easy Ease, "
    "9:16, 4:5, safe zones, 3-second hook, thumb-stop, CTA, LUFS, GSAP, ScrollTrigger, "
    "React Three Fiber, TypeScript, Tailwind CSS, Vercel, GitHub, Meta Ad Library, "
    "remote-first, hybrid, W-2, Loom, portfolio, case study."
)

INTERVIEW_STAGES: Dict[str, List[Dict[str, str]]] = {
    "full_loop": [
        {
            "id": "warmup",
            "label": "1. Warmup & Story",
            "focus": "Background, animation degree foundation (without dating it), and why this role.",
        },
        {
            "id": "portfolio",
            "label": "2. Portfolio Deep-Dive",
            "focus": "Walking through a flagship project: problem, hook/architecture, and key craft choices.",
        },
        {
            "id": "craft_probe",
            "label": "3. Live Craft & Technical Probe",
            "focus": "Follow-up grilling on real execution specifics (easing curves, safe zones, 60fps GPU, cleanup).",
        },
        {
            "id": "feedback_scenario",
            "label": "4. Critique & Fast Turnaround",
            "focus": "Handling Creative Director feedback, tight paid-ad deadlines, or tricky bugs calmly.",
        },
        {
            "id": "remote_collab",
            "label": "5. Remote-First & Team Workflow",
            "focus": "Async Loom updates, clean file/repo handoffs, remote-first discipline, hybrid flexibility.",
        },
        {
            "id": "closing",
            "label": "6. Candidate Questions & Close",
            "focus": "Evaluating the smart questions Alex asks the hiring manager and closing presence.",
        },
    ],
    "recruiter_screen": [
        {
            "id": "warmup",
            "label": "1. Intro & Role Fit",
            "focus": "Quick 60-second pitch, animation foundation, and portfolio proof.",
        },
        {
            "id": "portfolio",
            "label": "2. Best Project Highlight",
            "focus": "Explaining one standout piece clearly to a non-technical recruiter.",
        },
        {
            "id": "remote_collab",
            "label": "3. Remote/Hybrid & Logistics",
            "focus": "Remote-first preference, hybrid openness, W-2 readiness, timeline.",
        },
        {
            "id": "closing",
            "label": "4. Questions & Next Steps",
            "focus": "Sharp questions for the recruiter before advancing to the hiring manager.",
        },
    ],
    "portfolio_deep_dive": [
        {
            "id": "portfolio",
            "label": "1. Flagship Piece Walkthrough",
            "focus": "Framing the commercial goal and creative direction in under 90 seconds.",
        },
        {
            "id": "craft_probe",
            "label": "2. Under-the-Hood Craft Grill",
            "focus": "Specific curves, timing, tools, or React/GSAP/Three.js implementation decisions.",
        },
        {
            "id": "iteration",
            "label": "3. v1 to v2 Iteration Story",
            "focus": "What broke or looked weak in v1 and how Alex fixed it to 100/100.",
        },
        {
            "id": "feedback_scenario",
            "label": "4. Live Pivot Challenge",
            "focus": "Adapting the piece for a new aspect ratio, client note, or mobile constraint on the fly.",
        },
        {
            "id": "closing",
            "label": "5. Team & Process Questions",
            "focus": "Asking high-signal creative/engineering workflow questions.",
        },
    ],
}

INTERVIEW_RUBRIC_SPEC: List[Tuple[str, str, int]] = [
    ("story_framing", "Story & Zero-Experience Framing", 20),
    ("craft_depth", "Craft & Technical Depth", 25),
    ("clarity_conciseness", "Spoken Clarity & Conciseness", 20),
    ("remote_readiness", "Remote-First & Team Workflow", 15),
    ("coachability_presence", "Coachability, Questions & Presence", 20),
]


def get_interview_audio_capabilities() -> Dict[str, Any]:
    """Report which cloud Whisper / audio transcription providers are ready (no secrets)."""
    providers: List[str] = []
    if (os.environ.get("GROQ_API_KEY") or "").strip():
        providers.append("groq_whisper_v3_turbo")
    if (os.environ.get("OPENAI_API_KEY") or "").strip():
        providers.append("openai_whisper_1")
    if (os.environ.get("GEMINI_API_KEY") or "").strip():
        providers.append("gemini_cloud_audio")
    if (os.environ.get("CLOUDFLARE_API_TOKEN") or "").strip() and (
        os.environ.get("CLOUDFLARE_ACCOUNT_ID") or ""
    ).strip():
        providers.append("cloudflare_whisper")
    return {
        "cloud_whisper_ready": bool(providers),
        "audio_providers": providers,
        "primary_audio_provider": providers[0] if providers else "browser_speech_fallback",
    }


def _build_multipart_audio(
    audio_bytes: bytes,
    filename: str,
    mime_type: str,
    model: str,
    prompt_hint: str,
) -> Tuple[bytes, str]:
    boundary = f"----GmniPrsmWhisper{uuid.uuid4().hex}"
    parts: List[bytes] = []

    def add_field(name: str, value: str) -> None:
        parts.append(f"--{boundary}\r\n".encode("utf-8"))
        parts.append(f'Content-Disposition: form-data; name="{name}"\r\n\r\n'.encode("utf-8"))
        parts.append(value.encode("utf-8"))
        parts.append(b"\r\n")

    add_field("model", model)
    add_field("language", "en")
    add_field("response_format", "json")
    add_field("temperature", "0")
    if prompt_hint:
        add_field("prompt", prompt_hint)

    parts.append(f"--{boundary}\r\n".encode("utf-8"))
    parts.append(
        f'Content-Disposition: form-data; name="file"; filename="{filename}"\r\n'.encode("utf-8")
    )
    parts.append(f"Content-Type: {mime_type}\r\n\r\n".encode("utf-8"))
    parts.append(audio_bytes)
    parts.append(b"\r\n")
    parts.append(f"--{boundary}--\r\n".encode("utf-8"))

    return b"".join(parts), f"multipart/form-data; boundary={boundary}"


def _call_whisper_endpoint(
    url: str,
    api_key: str,
    model: str,
    audio_bytes: bytes,
    filename: str,
    mime_type: str,
    provider_label: str,
) -> str:
    body, content_type = _build_multipart_audio(
        audio_bytes=audio_bytes,
        filename=filename,
        mime_type=mime_type,
        model=model,
        prompt_hint=DESIGN_VOCAB_PROMPT,
    )
    req = urllib.request.Request(
        url,
        data=body,
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": content_type,
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=25) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
        parsed = json.loads(raw)
        text = str(parsed.get("text", "")).strip()
        if not text:
            raise RuntimeError(f"{provider_label} returned empty transcript")
        return text


def _call_gemini_audio_transcribe(
    api_key: str,
    b64_audio: str,
    mime_type: str,
) -> str:
    clean_mime = (mime_type or "audio/webm").split(";")[0].strip()
    url = gemini_generate_url()
    payload = {
        "contents": [
            {
                "parts": [
                    {
                        "text": (
                            "Transcribe this spoken job interview answer verbatim in clean English. "
                            "Preserve technical terms accurately (Figma, Rive, Lottie, After Effects, "
                            "DaVinci Resolve, Cavalry, Speed Graph, GSAP, ScrollTrigger, React Three Fiber, "
                            "TypeScript, Tailwind, Vercel, GitHub, Meta Ad Library, W-2, remote-first). "
                            "Return ONLY the transcript text with natural punctuation and no commentary."
                        )
                    },
                    {"inlineData": {"mimeType": clean_mime, "data": b64_audio}},
                ]
            }
        ],
        "generationConfig": {"temperature": 0.0},
    }
    data = _http_post_json(
        url,
        headers=gemini_auth_headers(api_key),
        payload=payload,
        timeout=DEFAULT_TIMEOUT_SECONDS,
        provider_name="gemini_audio",
    )
    text = str(data["candidates"][0]["content"]["parts"][0]["text"]).strip()
    if not text:
        raise RuntimeError("gemini_audio returned empty transcript")
    return text


def _call_cloudflare_whisper(account_id: str, api_token: str, audio_bytes: bytes) -> str:
    url = _endpoint(
        "https",
        ("api", "cloudflare", "com"),
        f"/client/v4/accounts/{account_id}/ai/run/@cf/openai/whisper",
    )
    req = urllib.request.Request(
        url,
        data=audio_bytes,
        headers={
            "Authorization": f"Bearer {api_token}",
            "Content-Type": "application/octet-stream",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=25) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
        parsed = json.loads(raw)
        text = str((parsed.get("result") or {}).get("text", "")).strip()
        if not text:
            raise RuntimeError("cloudflare_whisper returned empty transcript")
        return text


def transcribe_interview_audio(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Transcribe recorded microphone audio via Cloud Whisper chain (zero local GPU needed)."""
    audio_b64 = str(payload.get("audio_base64", "")).strip()
    mime_type = str(payload.get("mime_type", "audio/webm")).strip() or "audio/webm"
    if "," in audio_b64:
        header, audio_b64 = audio_b64.split(",", 1)
        if "audio/" in header:
            mime_type = header.split("data:", 1)[-1].split(";", 1)[0]

    if not audio_b64:
        return {"ok": False, "transcript": "", "provider": "none", "error": "No audio data received."}

    try:
        audio_bytes = base64.b64decode(audio_b64)
    except Exception as exc:
        return {"ok": False, "transcript": "", "provider": "none", "error": f"Invalid audio encoding: {exc}"}

    if len(audio_bytes) < 400:
        return {"ok": False, "transcript": "", "provider": "none", "error": "Recording was too short. Speak for at least 1 second."}

    ext = "webm"
    if "mp4" in mime_type or "m4a" in mime_type:
        ext = "m4a"
    elif "wav" in mime_type:
        ext = "wav"
    elif "ogg" in mime_type:
        ext = "ogg"
    filename = f"interview_turn.{ext}"
    clean_mime = mime_type.split(";")[0].strip()

    errors: List[str] = []
    t0 = time.perf_counter()

    # 1. Groq Cloud Whisper (whisper-large-v3-turbo)
    groq_key = (os.environ.get("GROQ_API_KEY") or "").strip()
    if groq_key:
        try:
            text = _call_whisper_endpoint(
                GROQ_WHISPER_URL,
                groq_key,
                "whisper-large-v3-turbo",
                audio_bytes,
                filename,
                clean_mime,
                "groq_whisper_v3_turbo",
            )
            return {
                "ok": True,
                "transcript": text,
                "provider": "groq_whisper_v3_turbo",
                "ms": int((time.perf_counter() - t0) * 1000),
            }
        except Exception as exc:
            errors.append(f"groq_whisper: {str(exc)[:120]}")

    # 2. OpenAI Cloud Whisper (whisper-1)
    openai_key = (os.environ.get("OPENAI_API_KEY") or "").strip()
    if openai_key:
        try:
            text = _call_whisper_endpoint(
                OPENAI_WHISPER_URL,
                openai_key,
                "whisper-1",
                audio_bytes,
                filename,
                clean_mime,
                "openai_whisper_1",
            )
            return {
                "ok": True,
                "transcript": text,
                "provider": "openai_whisper_1",
                "ms": int((time.perf_counter() - t0) * 1000),
            }
        except Exception as exc:
            errors.append(f"openai_whisper: {str(exc)[:120]}")

    # 3. Google Gemini Cloud Native Audio
    gemini_key = (os.environ.get("GEMINI_API_KEY") or "").strip()
    if gemini_key:
        try:
            text = _call_gemini_audio_transcribe(gemini_key, audio_b64, clean_mime)
            return {
                "ok": True,
                "transcript": text,
                "provider": "gemini_cloud_audio",
                "ms": int((time.perf_counter() - t0) * 1000),
            }
        except Exception as exc:
            errors.append(f"gemini_audio: {str(exc)[:120]}")

    # 4. Cloudflare Workers AI Whisper
    cf_token = (os.environ.get("CLOUDFLARE_API_TOKEN") or "").strip()
    cf_account = (os.environ.get("CLOUDFLARE_ACCOUNT_ID") or "").strip()
    if cf_token and cf_account:
        try:
            text = _call_cloudflare_whisper(cf_account, cf_token, audio_bytes)
            return {
                "ok": True,
                "transcript": text,
                "provider": "cloudflare_whisper",
                "ms": int((time.perf_counter() - t0) * 1000),
            }
        except Exception as exc:
            errors.append(f"cloudflare_whisper: {str(exc)[:120]}")

    return {
        "ok": False,
        "transcript": "",
        "provider": "none",
        "error": "No cloud Whisper API responded (" + "; ".join(errors[:2]) + "). Use live browser dictation or type below.",
    }


def _fallback_interviewer_reply(
    module: str,
    stage_idx: int,
    stages: List[Dict[str, str]],
    work_priority: str,
    is_start: bool,
) -> Dict[str, Any]:
    role_title = "Motion & Paid-Ad Designer" if module == "motion" else "Creative Developer"
    stage = stages[min(stage_idx, len(stages) - 1)]
    if is_start:
        reply = (
            f"Hey Alex, thanks for jumping on the call today. I'm Jordan, Creative Lead here, and we're hiring for a {work_priority} {role_title}. "
            f"I checked out your portfolio before we hopped on and loved the energy. To kick us off, tell me a bit about yourself and how you got into this craft."
        )
        return {
            "interviewer_reply": reply,
            "stage_index": 0,
            "stage_label": stage["label"],
            "total_stages": len(stages),
            "live_micro_signal": "Lead with your animation foundation + portfolio proof (skip graduation year).",
            "is_complete": False,
            "provider_used": "studio_interviewer",
        }

    if stage_idx >= len(stages):
        return {
            "interviewer_reply": (
                "That's a really thoughtful question, Alex. We're wrapping up right on time, and I appreciate how clearly you walked through your process today. "
                "I'll share notes with the team right after this call and we'll follow up with next steps shortly!"
            ),
            "stage_index": len(stages) - 1,
            "stage_label": stages[-1]["label"],
            "total_stages": len(stages),
            "live_micro_signal": "Interview complete. Generating your full start-to-end hiring scorecard!",
            "is_complete": True,
            "provider_used": "studio_interviewer",
        }

    prompts_motion = [
        "Nice, I like how directly you connect your animation background to commercial pacing. Pick one project from your portfolio and walk me through the first 3 seconds: how did you hook the viewer?",
        "Got it. If we popped open your Speed Graph or timeline on that piece, what exact easing or timing tweaks made it feel commercial instead of floaty?",
        "Let's say a performance marketer pings you at 2 PM saying the client wants 3 new hook variations in 9:16 and 4:5 by tomorrow morning. Walk me through how you organize and turn that around cleanly.",
        f"Since this role is {work_priority}, how do you keep creative directors in the loop async so nobody has to chase you for status updates or messy project files?",
        "Awesome, we have a few minutes left. What questions do you have for me about the team, the creative pipeline, or what success looks like in the first 90 days?",
    ]
    prompts_dev = [
        "Love that transition from visual motion into interactive engineering. Pick one live project from your portfolio and walk me through the toughest interaction or animation you built in it.",
        "Nice. How did you keep that running at a smooth 60fps on mobile Safari, and how did you handle GSAP or React effect cleanup so nothing leaked?",
        "Imagine a Creative Director reviews your staging link and says the hero feels slightly sluggish on mobile and needs a snappier spring feel before tomorrow's launch. How do you debug and ship that?",
        f"Since this role is {work_priority}, what does your async handoff look like between Figma, GitHub PRs, Vercel preview links, and Loom walkthroughs?",
        "We've got a couple minutes left. What questions do you have for me about our frontend stack, design-engineering workflow, or the first 90 days?",
    ]
    pool = prompts_motion if module == "motion" else prompts_dev
    reply = pool[min(stage_idx - 1, len(pool) - 1)]
    return {
        "interviewer_reply": reply,
        "stage_index": stage_idx,
        "stage_label": stage["label"],
        "total_stages": len(stages),
        "live_micro_signal": f"Now in {stage['label']}: give a concrete example with real tools/numbers.",
        "is_complete": False,
        "provider_used": "studio_interviewer",
    }


@timed_engine("interview_turn", interview_turn=True)
def run_interview_turn(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Run one realistic spoken turn of a live hiring interview via Cloud LLM APIs."""
    module = str(payload.get("module", "motion"))
    mode = str(payload.get("mode", "full_loop"))
    if mode not in INTERVIEW_STAGES:
        mode = "full_loop"
    stages = INTERVIEW_STAGES[mode]
    work_priority = str(payload.get("work_priority", "Remote-First")).strip() or "Remote-First"
    company_vibe = str(payload.get("company_vibe", "High-Growth Creative Tech Studio")).strip()
    raw_transcript = payload.get("transcript")
    transcript = [t for t in raw_transcript if isinstance(t, dict)] if isinstance(raw_transcript, list) else []
    candidate_turns = [t for t in transcript if t.get("role") == "candidate"]
    is_start = len(transcript) == 0

    next_stage_idx = len(candidate_turns)
    should_complete = next_stage_idx >= len(stages)
    active_stage = stages[min(next_stage_idx, len(stages) - 1)]

    role_title = "Motion & Paid-Ad Designer" if module == "motion" else "Creative Developer"

    system_prompt = (
        f"You are Jordan, a realistic, sharp, warm-but-discerning Hiring Manager / Creative Lead at a {company_vibe}, "
        f"conducting a LIVE SPOKEN VIDEO INTERVIEW with Alex for a Junior {role_title} ({work_priority} W-2) role.\n"
        f"CANDIDATE CONTEXT (you only know what is on his resume/portfolio): Alex has an animation degree (graduation year omitted) "
        f"and strong original portfolio pieces, with zero prior corporate agency/tech title.\n"
        f"INTERVIEW FORMAT: {mode} ({len(stages)} stages total).\n"
        f"CURRENT STAGE ({min(next_stage_idx + 1, len(stages))}/{len(stages)}): {active_stage['label']} - {active_stage['focus']}\n"
        f"SHOULD_WRAP_UP_NOW: {str(should_complete).lower()}\n\n"
        f"STRICT SPOKEN CONVERSATION RULES:\n"
        f"1. Sound 100% like a real human talking on a Zoom/Meet call. Natural contractions, warm cadence, zero bullet points, zero markdown, zero emojis.\n"
        f"2. If Alex just answered, ALWAYS react specifically to one concrete thing he actually said (1 short sentence), then ask ONE focused, realistic question for the current stage. If his last answer was vague, gently probe for a specific detail.\n"
        f"3. Keep your spoken response concise (2 to 4 natural sentences, ~45-75 words) so it sounds great spoken aloud.\n"
        f"4. If SHOULD_WRAP_UP_NOW is true, answer Alex's closing question briefly (if he asked one), thank him warmly, and close the interview naturally with is_complete: true.\n"
        f"5. Also provide 'live_micro_signal': a 6-12 word private silent coach tip for Alex about how his last answer landed (or what to focus on next).\n"
        f"Return STRICT JSON ONLY with keys: interviewer_reply (string), live_micro_signal (string), is_complete (boolean)."
    )

    messages: List[Dict[str, str]] = [{"role": "system", "content": system_prompt}]
    if is_start:
        messages.append(
            {
                "role": "user",
                "content": (
                    f"Start the live spoken interview now. Greet Alex naturally, introduce yourself as Jordan, "
                    f"mention the {work_priority} {role_title} role, and ask your Stage 1 opening question."
                ),
            }
        )
    else:
        for turn in transcript[-14:]:
            role = "assistant" if turn.get("role") == "interviewer" else "user"
            txt = str(turn.get("text", "")).strip()
            if txt:
                messages.append({"role": role, "content": txt})

    raw, provider_used, _attempts = run_llm_chain_text(
        messages, json_mode=True, prefer_cloud=True
    )
    if raw:
        try:
            parsed = json.loads(_strip_json_fences(raw))
            reply = str(parsed.get("interviewer_reply", "")).strip()
            if reply:
                return {
                    "interviewer_reply": reply,
                    "stage_index": min(next_stage_idx, len(stages) - 1),
                    "stage_label": active_stage["label"],
                    "total_stages": len(stages),
                    "live_micro_signal": str(
                        parsed.get("live_micro_signal", f"Stage: {active_stage['label']}")
                    ).strip(),
                    "is_complete": bool(parsed.get("is_complete", False)) or should_complete,
                    "provider_used": provider_used,
                }
        except Exception:
            pass

    return _fallback_interviewer_reply(module, next_stage_idx, stages, work_priority, is_start)


def _as_str_list(val: Any) -> List[str]:
    if isinstance(val, list):
        return [str(x).strip() for x in val if x is not None and str(x).strip()]
    if isinstance(val, str) and val.strip():
        return [val.strip()]
    return []


def _sanitize_coaching_items(val: Any) -> List[Dict[str, str]]:
    if not isinstance(val, list):
        return []
    out: List[Dict[str, str]] = []
    for item in val[:8]:
        if not isinstance(item, dict):
            continue
        out.append(
            {
                "question": str(item.get("question") or "").strip(),
                "alex_answer_summary": str(item.get("alex_answer_summary") or "").strip(),
                "what_worked": str(item.get("what_worked") or "").strip(),
                "upgrade_tip": str(item.get("upgrade_tip") or "").strip(),
                "s_rank_spoken_answer": str(item.get("s_rank_spoken_answer") or "").strip(),
            }
        )
    return out


@timed_engine("interview_grade")
def grade_full_interview(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Grade a complete start-to-end spoken interview transcript out of 100 via Cloud LLM."""
    module = str(payload.get("module", "motion"))
    mode = str(payload.get("mode", "full_loop"))
    work_priority = str(payload.get("work_priority", "Remote-First"))
    raw_transcript = payload.get("transcript")
    transcript = [t for t in raw_transcript if isinstance(t, dict)] if isinstance(raw_transcript, list) else []
    role_title = "Motion & Paid-Ad Designer" if module == "motion" else "Creative Developer"

    formatted_lines: List[str] = []
    for idx, t in enumerate(transcript):
        speaker = "INTERVIEWER (Jordan)" if t.get("role") == "interviewer" else "CANDIDATE (Alex)"
        formatted_lines.append(f"[{idx + 1}] {speaker}: {str(t.get('text', '')).strip()}")
    transcript_block = "\n".join(formatted_lines) or "(No transcript recorded)"

    prompt = (
        f"You are an elite Hiring Bar Raiser & Career Coach grading a complete start-to-end spoken job interview "
        f"for Alex applying to a Junior {role_title} ({work_priority} W-2) role.\n"
        f"Alex's profile: Zero prior corporate industry title, older animation degree (graduation year omitted), "
        f"competing as the most qualified & desirable junior candidate via portfolio craft, clarity, and remote-first professionalism.\n"
        f"Interview Mode: {mode}\n\n"
        f"FULL TRANSCRIPT:\n{transcript_block[:10000]}\n\n"
        f"RUBRIC (exact 5 criteria, sum = 100):\n{json.dumps(INTERVIEW_RUBRIC_SPEC)}\n\n"
        f"GRADING INSTRUCTIONS:\n"
        f"1. Be honest, realistic, and deeply constructive, like a senior hiring manager who genuinely wants Alex to land an offer.\n"
        f"2. Quote or reference Alex's ACTUAL spoken answers so the feedback feels razor-sharp and personal.\n"
        f"3. For question_by_question_coaching, review each interviewer question + Alex's answer (up to 6 exchanges), "
        f"noting what worked, what was missing, and an upgraded 's_rank_spoken_answer' (2-4 natural spoken sentences Alex can practice out loud).\n"
        f"Return STRICT JSON ONLY with keys:\n"
        f"- overall_score (int 0-100, equal to sum of rubric_breakdown scores)\n"
        f"- hiring_verdict ('Strong Hire' | 'Hire' | 'Borderline: Polish & Retry' | 'No Hire Yet')\n"
        f"- executive_summary (string, 2-3 punchy sentences)\n"
        f"- rubric_breakdown (list of 5 objects: {{id, label, score, max_score, feedback}})\n"
        f"- standout_moments (list of 2-3 concrete strings)\n"
        f"- red_flags_or_gaps (list of 2-3 concrete strings)\n"
        f"- question_by_question_coaching (list of {{question, alex_answer_summary, what_worked, upgrade_tip, s_rank_spoken_answer}})\n"
        f"- next_drill (string: one 5-minute vocal/interview drill before his next mock run)"
    )

    messages = [
        {
            "role": "system",
            "content": "You are a fair, thorough Hiring Committee Lead. Return strict JSON only.",
        },
        {"role": "user", "content": prompt},
    ]

    raw, provider_used, _attempts = run_llm_chain_text(
        messages, json_mode=True, prefer_cloud=True
    )
    if raw:
        try:
            parsed = json.loads(_strip_json_fences(raw))
            rb = parsed.get("rubric_breakdown")
            if _valid_rubric(rb, len(INTERVIEW_RUBRIC_SPEC)):
                cleaned_rb = []
                total = 0
                for idx, (cid, clabel, cmax) in enumerate(INTERVIEW_RUBRIC_SPEC):
                    item = rb[idx]
                    sc = max(0, min(cmax, int(item.get("score", round(cmax * 0.78)))))
                    total += sc
                    cleaned_rb.append(
                        {
                            "id": cid,
                            "label": clabel,
                            "score": sc,
                            "max_score": cmax,
                            "feedback": str(item.get("feedback", "")).strip(),
                        }
                    )
                verdict = str(parsed.get("hiring_verdict", "")).strip()
                if not verdict:
                    verdict = (
                        "Strong Hire"
                        if total >= 90
                        else "Hire"
                        if total >= 80
                        else "Borderline: Polish & Retry"
                        if total >= 68
                        else "No Hire Yet"
                    )
                return {
                    "id": str(uuid.uuid4()),
                    "module": module,
                    "mode": mode,
                    "work_priority": work_priority,
                    "overall_score": total,
                    "hiring_verdict": verdict,
                    "executive_summary": str(parsed.get("executive_summary", "")).strip(),
                    "rubric_breakdown": cleaned_rb,
                    "standout_moments": _as_str_list(parsed.get("standout_moments")),
                    "red_flags_or_gaps": _as_str_list(parsed.get("red_flags_or_gaps")),
                    "question_by_question_coaching": _sanitize_coaching_items(
                        parsed.get("question_by_question_coaching")
                    ),
                    "next_drill": str(parsed.get("next_drill", "")).strip(),
                    "created_at": _utc_now(),
                    "engine_mode": f"cloud_llm:{provider_used}",
                }
        except Exception:
            pass

    candidate_msgs = [str(t.get("text", "")).strip() for t in transcript if t.get("role") == "candidate"]
    joined = " ".join(candidate_msgs).lower()
    avg_words = sum(len(m.split()) for m in candidate_msgs) / max(1, len(candidate_msgs))

    has_story = any(k in joined for k in ["animation", "portfolio", "degree", "built", "project"])
    has_craft = any(
        k in joined
        for k in [
            "graph", "ease", "hook", "safe zone", "rive", "lottie", "figma", "resolve",
            "gsap", "60fps", "transform", "typescript", "react", "vercel", "mobile", "cleanup",
        ]
    )
    has_remote = any(k in joined for k in ["loom", "async", "remote", "hybrid", "github", "handoff", "update"])
    good_length = 22 <= avg_words <= 140

    scores = [
        ("story_framing", "Story & Zero-Experience Framing", 20, 17 if has_story else 13),
        ("craft_depth", "Craft & Technical Depth", 25, 22 if has_craft else 16),
        ("clarity_conciseness", "Spoken Clarity & Conciseness", 20, 17 if good_length else 14),
        ("remote_readiness", "Remote-First & Team Workflow", 15, 13 if has_remote else 10),
        ("coachability_presence", "Coachability, Questions & Presence", 20, 16 if len(candidate_msgs) >= 3 else 13),
    ]
    total = sum(s[3] for s in scores)
    verdict = "Strong Hire" if total >= 90 else "Hire" if total >= 80 else "Borderline: Polish & Retry"

    return {
        "id": str(uuid.uuid4()),
        "module": module,
        "mode": mode,
        "work_priority": work_priority,
        "overall_score": total,
        "hiring_verdict": verdict,
        "executive_summary": (
            f"You completed {len(candidate_msgs)} spoken interview turn(s) for {role_title} ({work_priority}). "
            f"Tighten your concrete tool/metric proof points and practice crisp 45-second spoken stories to lock in a Strong Hire."
        ),
        "rubric_breakdown": [
            {
                "id": cid,
                "label": clabel,
                "score": sc,
                "max_score": cmax,
                "feedback": "Solid foundation; reinforce with one specific project detail and measurable outcome.",
            }
            for cid, clabel, cmax, sc in scores
        ],
        "standout_moments": [
            "Showed up and practiced answering live out loud without freezing.",
            "Kept answers focused on your portfolio work and readiness to contribute.",
        ],
        "red_flags_or_gaps": [
            "Include at least 2 concrete workflow specifics (e.g., 85% Speed Graph curve, 9:16 safe zones, or GSAP ctx.revert + 60fps GPU transforms).",
            "Mention your async Loom + clean file/PR handoff habit when discussing remote-first collaboration.",
        ],
        "question_by_question_coaching": [],
        "next_drill": "Record a 60-second spoken walkthrough of your #1 portfolio piece hitting Problem -> Craft Decision -> Result, then run another Full Hiring Loop.",
        "created_at": _utc_now(),
        "engine_mode": "studio_interview_rubric",
    }

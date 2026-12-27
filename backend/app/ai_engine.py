from __future__ import annotations

import datetime
import json
import os
import re
import socket
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Tuple

from .observability import record_provider_call, timed_engine


# ---------------------------------------------------------------------------
# Zero-dependency .env loader (loads backend/.env automatically on startup)
# ---------------------------------------------------------------------------
def _load_dotenv() -> None:
    if (os.environ.get("GMNI_DISABLE_DOTENV") or "").lower() in ("1", "true", "yes"):
        return
    env_path = Path(__file__).resolve().parent.parent / ".env"
    if not env_path.is_file():
        return
    try:
        for raw_line in env_path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, val = line.split("=", 1)
            key = key.strip()
            val = val.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = val
    except Exception:
        pass


_load_dotenv()


MOTION_RUBRIC_SPEC: List[Tuple[str, str, int]] = [
    ("hook_pacing", "3-Second Hook & Pacing", 15),
    ("animation_craft", "Animation Craft & Easing", 20),
    ("typography_taste", "Typography, Layout & Visual Taste", 15),
    ("commercial_clarity", "Commercial / Conversion Clarity", 15),
    ("audio_sound", "Audio & Sound Design", 10),
    ("technical_export", "Technical Export & Format Polish", 10),
    ("originality", "Originality & Creative Direction", 10),
    ("presentation", "Portfolio Presentation & Case Study Clarity", 5),
]

CREATIVE_DEV_RUBRIC_SPEC: List[Tuple[str, str, int]] = [
    ("visual_taste", "Visual Taste, Typography & Layout Fidelity", 15),
    ("motion_craft", "Motion Craft & 60fps Feel", 20),
    ("mobile_execution", "Mobile & Cross-Device Execution", 15),
    ("code_architecture", "Code Architecture & TypeScript Hygiene", 15),
    ("performance_gpu", "Performance & GPU Optimization", 10),
    ("accessibility", "Accessibility & Edge Cases", 10),
    ("originality", "Originality & Distinctive Craft", 10),
    ("case_study_github", "Technical Case Study & GitHub Polish", 5),
]


def _utc_now() -> str:
    return datetime.datetime.now(datetime.timezone.utc).isoformat()


def _as_str_list(val: Any) -> List[str]:
    if isinstance(val, list):
        return [str(x).strip() for x in val if x is not None and str(x).strip()]
    if isinstance(val, str) and val.strip():
        return [val.strip()]
    return []


def _sanitize_fix_items(raw_fixes: Any) -> List[Dict[str, Any]]:
    if not isinstance(raw_fixes, list):
        return []
    valid_priorities = {"critical", "high", "polish"}
    cleaned: List[Dict[str, Any]] = []
    for item in raw_fixes:
        if not isinstance(item, dict):
            continue
        raw_prio = str(item.get("priority") or "high").strip().lower()
        if raw_prio not in valid_priorities:
            if "crit" in raw_prio or "block" in raw_prio or "must" in raw_prio:
                raw_prio = "critical"
            elif "pol" in raw_prio or "minor" in raw_prio or "low" in raw_prio:
                raw_prio = "polish"
            else:
                raw_prio = "high"
        code_diff = item.get("code_diff")
        cleaned.append(
            {
                "priority": raw_prio,
                "timestamp_or_file": str(item.get("timestamp_or_file") or "General").strip(),
                "issue": str(item.get("issue") or "Opportunity to tighten polish.").strip(),
                "exact_fix": str(item.get("exact_fix") or "Apply the recommended adjustment and re-submit.").strip(),
                "code_diff": str(code_diff) if isinstance(code_diff, str) and code_diff.strip() else None,
            }
        )
    return cleaned


# ---------------------------------------------------------------------------
# LocalGuide $0 Multi-Provider Failover Chain (exact order)
# 0. LM Studio local models (LMSTUDIO_BASE_URL)
# 1. Google Gemini Free Tier (GEMINI_API_KEY via x-goog-api-key header)
# 2. Groq Free Tier (GROQ_API_KEY)
# 3. OpenRouter :free models (OPENROUTER_API_KEY)
# 4. Cloudflare Workers AI Free Tier (CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID)
# 5. Cohere Free Tier (COHERE_API_KEY)
# 6. Z.AI Free Tier (ZAI_API_KEY)
# 7. Hard Fallback (deterministic built-in mentor/grader — 0% failure guarantee)
# ---------------------------------------------------------------------------
class ProviderFailoverError(Exception):
    """Raised when an LLM provider fails with 429, quota, network, or HTTP error."""


GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models"
DEFAULT_TIMEOUT_SECONDS = 20
LOCAL_TIMEOUT_SECONDS = 3


def _valid_rubric(items: Any, expected: int) -> bool:
    if not isinstance(items, list) or len(items) != expected:
        return False
    try:
        return all(isinstance(item, dict) and ("score" not in item or int(item["score"]) == float(item["score"])) for item in items)
    except (ValueError, TypeError, OverflowError):
        return False


def _strip_json_fences(raw_text: str) -> str:
    cleaned = (raw_text or "").strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.IGNORECASE)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start != -1 and end != -1 and end > start:
        return cleaned[start : end + 1]
    return cleaned


def _http_post_json(
    url: str,
    headers: Dict[str, str],
    payload: Dict[str, Any],
    timeout: float = DEFAULT_TIMEOUT_SECONDS,
    provider_name: str = "llm",
) -> Dict[str, Any]:
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers=headers,
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw = resp.read().decode("utf-8", errors="replace")
            return json.loads(raw)
    except urllib.error.HTTPError as exc:
        err_body = ""
        try:
            err_body = exc.read().decode("utf-8", errors="replace")[:200]
        except Exception:
            pass
        raise ProviderFailoverError(f"{provider_name} HTTP {exc.code}: {err_body}") from exc
    except Exception as exc:
        raise ProviderFailoverError(f"{provider_name} request error: {exc}") from exc


def gemini_model_name() -> str:
    return (
        os.environ.get("SITEBUILDER_GEMINI_MODEL")
        or os.environ.get("GEMINI_MODEL")
        or "gemini-2.5-flash"
    ).strip()


def gemini_generate_url(model: Optional[str] = None) -> str:
    return f"{GEMINI_API_BASE}/{model or gemini_model_name()}:generateContent"


def gemini_auth_headers(api_key: str) -> Dict[str, str]:
    return {"x-goog-api-key": api_key.strip(), "Content-Type": "application/json"}


def _lmstudio_base_url() -> str:
    raw = (os.environ.get("LMSTUDIO_BASE_URL") or "http://127.0.0.1:1234/v1").strip().rstrip("/")
    if "host.docker.internal" in raw:
        raw = raw.replace("host.docker.internal", "127.0.0.1")
    return raw


def _call_lmstudio(messages: List[Dict[str, str]], base_url: str, json_mode: bool) -> str:
    base = (base_url or _lmstudio_base_url()).strip().rstrip("/")
    model = (os.environ.get("SITEBUILDER_LMSTUDIO_MODEL") or "huihui-qwen3-coder-30b-a3b-instruct").strip()
    payload: Dict[str, Any] = {
        "model": model,
        "messages": messages,
        "temperature": 0.35 if not json_mode else 0.25,
        "max_tokens": 2048,
    }
    headers = {"Authorization": "Bearer lm-studio", "Content-Type": "application/json"}
    body = _http_post_json(
        f"{base}/chat/completions",
        headers=headers,
        payload=payload,
        timeout=LOCAL_TIMEOUT_SECONDS,
        provider_name="lmstudio",
    )
    try:
        return str(body["choices"][0]["message"]["content"])
    except (KeyError, IndexError, TypeError) as exc:
        raise ProviderFailoverError(f"lmstudio malformed payload: {exc}") from exc


def _call_gemini(messages: List[Dict[str, str]], api_key: str, json_mode: bool) -> str:
    model = gemini_model_name()
    url = gemini_generate_url(model)
    system_parts = [m["content"] for m in messages if m["role"] == "system"]
    user_parts = [
        {
            "role": "user" if m["role"] == "user" else "model",
            "parts": [{"text": m["content"]}],
        }
        for m in messages
        if m["role"] != "system"
    ]
    gen_cfg: Dict[str, Any] = {"temperature": 0.35 if not json_mode else 0.25}
    if json_mode:
        gen_cfg["responseMimeType"] = "application/json"
    payload: Dict[str, Any] = {"contents": user_parts, "generationConfig": gen_cfg}
    if system_parts:
        payload["systemInstruction"] = {"parts": [{"text": "\n\n".join(system_parts)}]}

    body = _http_post_json(
        url,
        headers=gemini_auth_headers(api_key),
        payload=payload,
        timeout=DEFAULT_TIMEOUT_SECONDS,
        provider_name="gemini",
    )
    try:
        return str(body["candidates"][0]["content"]["parts"][0]["text"])
    except (KeyError, IndexError, TypeError) as exc:
        raise ProviderFailoverError(f"gemini malformed payload: {exc}") from exc


def _call_chat_compatible(
    provider_name: str,
    endpoint: str,
    api_key: str,
    model: str,
    messages: List[Dict[str, str]],
    json_mode: bool,
    extra_headers: Optional[Dict[str, str]] = None,
) -> str:
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }
    if extra_headers:
        headers.update(extra_headers)
    payload: Dict[str, Any] = {
        "model": model,
        "messages": messages,
        "temperature": 0.35 if not json_mode else 0.25,
    }
    if json_mode:
        payload["response_format"] = {"type": "json_object"}
    body = _http_post_json(
        endpoint,
        headers=headers,
        payload=payload,
        timeout=DEFAULT_TIMEOUT_SECONDS,
        provider_name=provider_name,
    )
    try:
        return str(body["choices"][0]["message"]["content"])
    except (KeyError, IndexError, TypeError) as exc:
        raise ProviderFailoverError(f"{provider_name} malformed payload: {exc}") from exc


def _call_groq(messages: List[Dict[str, str]], api_key: str, json_mode: bool) -> str:
    model = os.environ.get("SITEBUILDER_GROQ_MODEL", "openai/gpt-oss-120b")
    return _call_chat_compatible(
        "groq",
        "https://api.groq.com/openai/v1/chat/completions",
        api_key,
        model,
        messages,
        json_mode,
    )


def _call_openrouter(messages: List[Dict[str, str]], api_key: str, json_mode: bool) -> str:
    default_free = "google/gemma-4-31b-it:free"
    configured = (os.environ.get("SITEBUILDER_OPENROUTER_MODEL") or default_free).strip()
    model = configured if configured.endswith(":free") else default_free
    return _call_chat_compatible(
        "openrouter",
        "https://openrouter.ai/api/v1/chat/completions",
        api_key,
        model,
        messages,
        json_mode,
        extra_headers={"X-Title": "GMNI PRSM Design/Developer Mastery Accelerator"},
    )


def _call_cloudflare(messages: List[Dict[str, str]], api_key: str, json_mode: bool) -> str:
    account_id = (os.environ.get("CLOUDFLARE_ACCOUNT_ID") or "").strip()
    model = os.environ.get(
        "SITEBUILDER_CLOUDFLARE_MODEL", "@cf/meta/llama-3.3-70b-instruct-fp8-fast"
    )
    return _call_chat_compatible(
        "cloudflare",
        f"https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/v1/chat/completions",
        api_key,
        model,
        messages,
        json_mode,
    )


def _call_cohere(messages: List[Dict[str, str]], api_key: str, json_mode: bool) -> str:
    model = os.environ.get("SITEBUILDER_COHERE_MODEL", "command-a-03-2025")
    return _call_chat_compatible(
        "cohere",
        "https://api.cohere.ai/compatibility/v1/chat/completions",
        api_key,
        model,
        messages,
        json_mode,
    )


def _call_zai(messages: List[Dict[str, str]], api_key: str, json_mode: bool) -> str:
    model = os.environ.get("SITEBUILDER_ZAI_MODEL", "glm-4.5-flash")
    return _call_chat_compatible(
        "zai",
        "https://api.z.ai/api/paas/v4/chat/completions",
        api_key,
        model,
        messages,
        json_mode,
    )


PROVIDER_CHAIN: List[
    Tuple[str, str, Callable[[List[Dict[str, str]], str, bool], str]]
] = [
    ("lmstudio", "LMSTUDIO_BASE_URL", _call_lmstudio),
    ("gemini", "GEMINI_API_KEY", _call_gemini),
    ("groq", "GROQ_API_KEY", _call_groq),
    ("openrouter", "OPENROUTER_API_KEY", _call_openrouter),
    ("cloudflare", "CLOUDFLARE_API_TOKEN", _call_cloudflare),
    ("cohere", "COHERE_API_KEY", _call_cohere),
    ("zai", "ZAI_API_KEY", _call_zai),
]


_LMSTUDIO_PROBE_CACHE: Dict[str, Any] = {"checked_at": 0.0, "reachable": False}


def _cloud_only_enabled() -> bool:
    return (os.environ.get("GMNI_CLOUD_ONLY") or "").strip().lower() in ("1", "true", "yes", "on")


def _is_local_lmstudio_reachable(base_url: str) -> bool:
    """Fast 0.2s TCP check cached for 60s so PCs without local AI skip LM Studio in 0ms."""
    now = time.monotonic()
    if now - float(_LMSTUDIO_PROBE_CACHE.get("checked_at", 0.0)) < 60.0:
        return bool(_LMSTUDIO_PROBE_CACHE.get("reachable", False))
    reachable = False
    try:
        parsed = urllib.parse.urlparse(base_url)
        host = parsed.hostname or "127.0.0.1"
        port = parsed.port or (443 if parsed.scheme == "https" else 80)
        with socket.create_connection((host, port), timeout=0.2):
            reachable = True
    except Exception:
        reachable = False
    _LMSTUDIO_PROBE_CACHE["checked_at"] = now
    _LMSTUDIO_PROBE_CACHE["reachable"] = reachable
    return reachable


def _provider_credential(provider_name: str, env_var: str) -> str:
    if provider_name == "lmstudio":
        if _cloud_only_enabled():
            return ""
        if (os.environ.get("LMSTUDIO_BASE_URL") or "").strip():
            base = _lmstudio_base_url()
            return base if _is_local_lmstudio_reachable(base) else ""
        return ""
    if provider_name == "cloudflare":
        token = (os.environ.get("CLOUDFLARE_API_TOKEN") or "").strip()
        account = (os.environ.get("CLOUDFLARE_ACCOUNT_ID") or "").strip()
        return token if (token and account) else ""
    return (os.environ.get(env_var) or "").strip()


def get_ai_provider_status() -> Dict[str, Any]:
    """Return active LLM provider chain diagnostics without ever exposing raw secrets."""
    configured: List[str] = []
    for name, env_var, _caller in PROVIDER_CHAIN:
        if _provider_credential(name, env_var):
            configured.append(name)
    return {
        "has_live_llm": bool(configured),
        "cloud_only_mode": _cloud_only_enabled() or ("lmstudio" not in configured),
        "requires_local_gpu": False,
        "provider_order": [p[0] for p in PROVIDER_CHAIN] + ["hard_fallback"],
        "configured_providers": configured,
        "primary_cloud_provider": next((p for p in configured if p != "lmstudio"), "hard_fallback"),
    }


def run_llm_chain_text(
    messages: List[Dict[str, str]],
    json_mode: bool = False,
    prefer_cloud: bool = False,
) -> Tuple[Optional[str], str, List[Dict[str, Any]]]:
    """Run the exact LocalGuide provider priority chain, returning (text, provider_used, attempts)."""
    attempts: List[Dict[str, Any]] = []
    for provider_name, env_var, caller in PROVIDER_CHAIN:
        if prefer_cloud and provider_name == "lmstudio":
            attempts.append({"provider": provider_name, "status": "skipped_cloud_preferred"})
            continue
        cred = _provider_credential(provider_name, env_var)
        if not cred:
            attempts.append({"provider": provider_name, "status": "skipped_no_key"})
            continue
        t0 = time.perf_counter()
        try:
            raw = caller(messages, cred, json_mode)
            record_provider_call(provider_name, "ok" if raw and raw.strip() else "empty",
                                 time.perf_counter() - t0, messages, raw or "")
            if raw and raw.strip():
                attempts.append({
                    "provider": provider_name,
                    "status": "ok",
                    "ms": int((time.perf_counter() - t0) * 1000),
                })
                return raw.strip(), provider_name, attempts
        except Exception as exc:
            record_provider_call(provider_name, "error", time.perf_counter() - t0, messages, "")
            attempts.append({
                "provider": provider_name,
                "status": "failover",
                "detail": str(exc)[:160],
            })
            continue
    attempts.append({"provider": "hard_fallback", "status": "ok"})
    return None, "hard_fallback", attempts


def _call_optional_llm(prompt: str, system_prompt: Optional[str] = None) -> Tuple[Optional[Dict[str, Any]], str]:
    sys_msg = system_prompt or (
        "You are a fair, practical Principal Creative Director and Staff Design Engineer. "
        "Celebrate full creative freedom in visual style, niche, brand, and aesthetic direction. "
        "Never be nitpicky, gatekeepy, or impossible to please. Explain clearly in plain English "
        "for a total beginner. Return strict JSON only."
    )
    messages = [
        {"role": "system", "content": sys_msg},
        {"role": "user", "content": prompt},
    ]
    raw, provider, _attempts = run_llm_chain_text(messages, json_mode=True)
    if not raw:
        return None, "hard_fallback"
    try:
        parsed = json.loads(_strip_json_fences(raw))
        if isinstance(parsed, dict):
            return parsed, provider
    except Exception:
        pass
    return None, "hard_fallback"


# ---------------------------------------------------------------------------
# Global AI Companion: Prism Sensei (Always-available multi-turn chat)
# ---------------------------------------------------------------------------
def _extract_next_step(reply_text: str, default_step: str) -> str:
    match = re.search(
        r"(?:next\s+(?:2|5)[-\s]*minute\s+(?:move|action)\s*:\s*)(.+)",
        reply_text or "",
        flags=re.IGNORECASE,
    )
    if match:
        return match.group(1).strip().strip("*")
    return default_step


_PROVIDER_LABELS: Dict[str, str] = {
    "lmstudio": "LM Studio",
    "gemini": "Gemini",
    "groq": "Groq",
    "openrouter": "OpenRouter",
    "cloudflare": "Cloudflare",
    "cohere": "Cohere",
    "zai": "Z.AI",
    "hard_fallback": "Built-In Mentor",
}


@timed_engine("chat_prism_sensei")
def chat_prism_sensei(payload: Dict[str, Any]) -> Dict[str, Any]:
    module = str(payload.get("module", "motion"))
    active_view = str(payload.get("active_view", "overview"))
    lesson_title = str(payload.get("lesson_title", "")).strip()
    lesson_summary = str(
        payload.get("lesson_summary") or payload.get("context_summary") or ""
    ).strip()
    has_after_effects = bool(payload.get("has_after_effects", False))

    # Support BOTH { messages } and { message, history } payload shapes
    raw_history = payload.get("messages")
    if not isinstance(raw_history, list):
        raw_history = payload.get("history")
    history: List[Dict[str, Any]] = list(raw_history) if isinstance(raw_history, list) else []
    single_message = str(payload.get("message") or "").strip()
    if single_message:
        last_content = str(history[-1].get("content", "")).strip() if history else ""
        if not history or last_content != single_message:
            history.append({"role": "user", "content": single_message})

    track_name = "Motion & Paid-Ad Designer" if module == "motion" else "Creative Developer"
    tool_stack = (
        "Adobe After Effects + Figma + Rive"
        if (module == "motion" and has_after_effects)
        else (
            "100% Free Stack: Figma Free + DaVinci Resolve Free + Cavalry Free + Rive Free"
            if module == "motion"
            else "100% Free Stack: VS Code + Node.js + React + Tailwind + GSAP + Motion + Three.js + Vercel"
        )
    )

    system_prompt = (
        f"You are Prism Sensei, Alex's friendly, hype, zero-jargon AI career mentor inside "
        f"'GMNI PRSM Design/Developer Mastery Accelerator'.\n"
        f"Current Track: {track_name}\n"
        f"Current Tool Stack: {tool_stack}\n"
        f"Current Screen: {active_view}\n"
        f"Current Lesson: {lesson_title or 'General Studio'}\n"
        f"Lesson Context: {lesson_summary or 'Helping Alex learn from zero to hire-ready.'}\n\n"
        f"RULES:\n"
        f"1. Teach from scratch in plain English. Never assume Alex already knows jargon, shortcuts, or software menus.\n"
        f"2. Give exact step-by-step clicks, keyboard shortcuts, or tiny code snippets tailored to his current tool stack ({tool_stack}).\n"
        f"3. Keep answers crisp, warm, encouraging, and directly actionable (short paragraphs or numbered steps, no fluff).\n"
        f"4. Always end with one clear 'Next 2-Minute Move:' so he never feels stuck or overwhelmed."
    )

    llm_messages: List[Dict[str, str]] = [{"role": "system", "content": system_prompt}]
    for m in history[-10:]:
        role = "assistant" if m.get("role") == "assistant" else "user"
        content = str(m.get("content", "")).strip()
        if content:
            llm_messages.append({"role": role, "content": content})

    if len(llm_messages) == 1:
        llm_messages.append({"role": "user", "content": "What should I focus on right now?"})

    default_next_step = (
        f"Open '{lesson_title or 'your active lesson'}' and complete Step 1 of the walkthrough."
    )

    raw_reply, provider_used, attempts = run_llm_chain_text(llm_messages, json_mode=False)
    if raw_reply:
        next_step = _extract_next_step(raw_reply, default_next_step)
        return {
            "answer": raw_reply,
            "reply": raw_reply,
            "actionable_next_step": next_step,
            "engine_mode": f"live_llm:{provider_used}",
            "provider_used": provider_used,
            "provider_label": _PROVIDER_LABELS.get(provider_used, provider_used),
            "attempts": attempts,
        }

    last_q = llm_messages[-1]["content"].lower()
    if "next" in last_q or "what should i do" in last_q:
        fallback = (
            f"Right now you're on **{track_name}** ({lesson_title or active_view}).\n\n"
            f"1. Open **Tab 1: Ground-Up Lesson** and walk through Parts 1, 2, and 3 (From Zero -> Step-by-Step -> Quick Quiz).\n"
            f"2. Jump to **Tab 2: Exercise & Proof Grader** and follow the numbered checklist using {tool_stack}.\n"
            f"3. Click **Take Screen Snapshot** to get an instant 0-100 score and auto-complete the sprint.\n\n"
            f"Next 2-Minute Move: Finish Part 1 of '{lesson_title or 'your current lesson'}' and test the 3-question quiz."
        )
    elif "stuck" in last_q or "help" in last_q or "how" in last_q:
        fallback = (
            f"No stress at all — let's break '{lesson_title or track_name}' down into tiny clicks:\n\n"
            f"1. Check the **Step-by-Step Walkthrough** in Tab 1 (Part 2) so you know the exact menu/button to click in {tool_stack}.\n"
            f"2. If a word sounds weird, tap it in the **Plain-English Jargon Decoder** or open **Glossary & Tools** in the top bar.\n"
            f"3. Practice inside the **Tools & Motion Lab** tab first — it has a built-in Speed Graph lab and live code sandbox right inside this app.\n\n"
            f"Next 2-Minute Move: Open Tools & Motion Lab, test the concept for 60 seconds, then come back to your exercise."
        )
    else:
        fallback = (
            f"Got you! For **{lesson_title or track_name}** using **{tool_stack}**:\n\n"
            f"Focus on one clean step at a time: read the plain-English analogy in Part 1, copy the exact clicks/code from Part 2, "
            f"and snap a screenshot in the Proof Grader once your result matches the Proof Check.\n\n"
            f"Next 2-Minute Move: Try step 1 of your current exercise and ask me if any single button or line of code looks confusing."
        )
    return {
        "answer": fallback,
        "reply": fallback,
        "actionable_next_step": _extract_next_step(fallback, default_next_step),
        "engine_mode": "hard_fallback",
        "provider_used": "hard_fallback",
        "provider_label": _PROVIDER_LABELS["hard_fallback"],
        "attempts": attempts,
    }


@timed_engine("grade_submission")
def grade_submission(module: str, payload: Dict[str, Any], version: int) -> Dict[str, Any]:
    spec = MOTION_RUBRIC_SPEC if module == "motion" else CREATIVE_DEV_RUBRIC_SPEC
    notes = (payload.get("notes") or "").strip()
    notes_lower = notes.lower()
    code_snippet = (payload.get("code_snippet") or "").strip()
    code_lower = code_snippet.lower()
    live_url = (payload.get("live_url") or "").strip()
    github_url = (payload.get("github_url") or "").strip()
    media_filename = (payload.get("media_filename") or "").strip()
    project_name = (payload.get("project_name") or "Untitled Deliverable").strip()
    deliverable_id = payload.get("deliverable_id") or "deliverable-1"
    deliverable_title = payload.get("deliverable_title") or "Portfolio Deliverable"

    llm_prompt = (
        f"Grade this {'Motion & Paid-Ad Designer' if module == 'motion' else 'Creative Developer'} "
        f"portfolio submission out of 100. Passing bar is 100/100 for Hire-Ready Certification.\n"
        f"CRITICAL RATING PHILOSOPHY:\n"
        f"1. Full creative freedom: NEVER dock points for brand choice, niche, music genre, color palette, or artistic direction.\n"
        f"2. Realistic & fair: Do not invent impossible perfectionist nitpicks. If a real hiring manager would say 'this is genuinely hire-ready', award 100/100.\n"
        f"3. Crystal-clear path to 100: For every single point missing below 100, give a concrete, plain-English fix explaining exactly how to turn it into a 100/100.\n"
        f"Deliverable: {deliverable_title}\nProject: {project_name}\nVersion: v{version}\n"
        f"Live/Video URL: {live_url}\nGitHub URL: {github_url}\nUploaded Media: {media_filename}\n"
        f"Notes: {notes}\nCode Snippet: {code_snippet[:2500]}\n"
        f"Rubric criteria (id, label, max_score): {json.dumps(spec)}\n"
        f"Return JSON with keys: verdict_headline (str), executive_summary (str), anti_template_flag (bool), "
        f"rubric_breakdown (list of {{id, label, score, max_score, feedback}}), "
        f"fix_to_100 (list of {{priority: 'critical'|'high'|'polish', timestamp_or_file, issue, exact_fix, code_diff}})."
    )
    llm_result, provider_used = _call_optional_llm(llm_prompt)
    if (
        llm_result
        and _valid_rubric(llm_result.get("rubric_breakdown"), len(spec))
    ):
        total = 0
        cleaned_breakdown = []
        for idx, (cid, clabel, cmax) in enumerate(spec):
            item = llm_result["rubric_breakdown"][idx]
            sc = max(0, min(cmax, int(item.get("score", round(cmax * 0.85)))))
            total += sc
            cleaned_breakdown.append(
                {
                    "id": cid,
                    "label": clabel,
                    "score": sc,
                    "max_score": cmax,
                    "feedback": str(item.get("feedback", "Strong craft aligned with hiring-manager standards.")),
                }
            )
        return {
            "id": str(uuid.uuid4()),
            "module": module,
            "deliverable_id": deliverable_id,
            "deliverable_title": deliverable_title,
            "project_name": project_name,
            "version": version,
            "total_score": total,
            "hire_ready": total == 100,
            "verdict_headline": str(llm_result.get("verdict_headline", "Hiring Manager Review Complete")),
            "executive_summary": str(llm_result.get("executive_summary", "")),
            "anti_template_flag": bool(llm_result.get("anti_template_flag", False)),
            "rubric_breakdown": cleaned_breakdown,
            "fix_to_100": [] if total == 100 else _sanitize_fix_items(llm_result.get("fix_to_100")),
            "submission_meta": {
                "live_url": live_url or None,
                "github_url": github_url or None,
                "media_filename": media_filename or None,
                "notes": notes or None,
            },
            "created_at": _utc_now(),
            "engine_mode": f"live_llm:{provider_used}",
        }

    completed_checks = int(payload.get("completed_checklist_count", 0))
    total_checks = max(1, int(payload.get("total_checklist_count", 5)))
    checklist_ratio = min(1.0, completed_checks / total_checks)
    has_proof_asset = bool(media_filename or live_url or github_url or len(code_snippet) >= 35)
    has_detailed_notes = len(notes) >= 60
    has_any_notes = len(notes) >= 20
    version_progress = min(0.24, max(0, version - 1) * 0.12)

    anti_template_flag = any(
        kw in notes_lower
        for kw in ["canva template", "envato template", "copied tutorial", "tutorial clone", "unaltered template"]
    )

    breakdown: List[Dict[str, Any]] = []
    fixes: List[Dict[str, Any]] = []

    if module == "motion":
        signals = {
            "hook_pacing": any(k in notes_lower for k in ["hook", "3s", "3-sec", "pace", "pacing", "cut", "frame 1", "thumb", "intro", "fast", "opening", "start", "attention"]),
            "animation_craft": any(k in notes_lower for k in ["graph", "ease", "easing", "curve", "overshoot", "smooth", "weight", "bounce", "motion", "keyframe", "rive", "lottie", "snappy", "transition"]),
            "typography_taste": any(k in notes_lower for k in ["type", "typography", "font", "safe", "layout", "grid", "figma", "hierarchy", "contrast", "clean", "text", "readable", "headline"]),
            "commercial_clarity": any(k in notes_lower for k in ["cta", "product", "brand", "conversion", "offer", "value", "demo", "story", "launch", "benefit", "upgrade", "ad", "showreel", "reel", "client"]),
            "audio_sound": any(k in notes_lower for k in ["sfx", "sound", "audio", "whoosh", "click", "music", "beat", "mix", "duck", "lufs", "sync", "track", "voice"]),
            "technical_export": bool(media_filename or live_url) or any(k in notes_lower for k in ["9:16", "4:5", "16:9", "mp4", "h.264", "60fps", "4k", "1080", "export", "embed", "vimeo", "loom"]),
            "originality": not anti_template_flag and (has_any_notes or has_proof_asset),
            "presentation": bool(live_url or media_filename) and (has_any_notes or checklist_ratio >= 0.8),
        }
        feedback_map = {
            "hook_pacing": ("Grabs attention right away with confident pacing that holds a hiring manager's eye.", "Tighten the opening 3 seconds so the strongest visual lands immediately with zero dead air."),
            "animation_craft": ("Smooth, intentional easing and weight that reads as agency-level craft (your style shines).", "Refine your easing curves in the Graph Editor so transitions snap cleanly with natural settle."),
            "typography_taste": ("Strong visual taste, clear hierarchy, and crisp legibility across screens.", "Double-check mobile safe zones and contrast between your hero headline and background."),
            "commercial_clarity": ("The product/brand story and message read effortlessly in seconds.", "Make the core product benefit and final call-to-action crystal clear even on mute."),
            "audio_sound": ("Tactile sound design and rhythmic sync elevate the whole piece.", "Layer subtle sound effects (soft whooshes, UI clicks) and balance your music level."),
            "technical_export": ("Crisp, clean delivery ready for instant recruiter playback.", "Attach your MP4/MOV/Rive export or live link and confirm sharp H.264 quality."),
            "originality": ("Distinctive creative direction that feels genuinely yours, not a stock template.", "Keep pushing your own creative direction so it stands out unmistakably from stock presets."),
            "presentation": ("Clean portfolio framing that tells recruiters your role in 5 seconds.", "Attach a live link or clip and write 2-3 quick sentences explaining your role and choices."),
        }
        fix_templates = {
            "hook_pacing": ("critical", "00:00 - 00:03 (Opening Hook)", "Opening beat can hook faster.", "Start directly in motion on frame 1 (skip slow fade-ins or logo intros) so the main visual or product payoff hits inside 2 seconds.", None),
            "animation_craft": ("critical", "Graph Editor & Transitions", "Motion feel can be snappier.", "Select your main keyframes, apply Easy Ease, then pull the Speed Graph incoming handle to ~80-85% so elements snap in and glide to a smooth stop.", None),
            "typography_taste": ("high", "Type & Safe Zones", "Confirm mobile readability.", "Check that headlines stay clear of TikTok/Reels bottom and right UI overlays and pop cleanly against the background.", None),
            "commercial_clarity": ("high", "Story & Final CTA", "Sharpen the core takeaway.", "Watch your video on mute: make sure the viewer understands the product/story in 5 seconds and holds on a clean final CTA or logo lockup.", None),
            "audio_sound": ("high", "Sound Design & Mix", "Add tactile audio polish.", "Drop in 2-3 subtle whooshes or UI clicks on key visual hits (free on Pixabay Sound Effects) and keep music balanced under any voiceover.", None),
            "technical_export": ("polish", "Export & Proof Link", "Attach your video or live embed.", "Upload your MP4/MOV/Rive file above or paste your Vimeo/portfolio link so a hiring manager can watch it immediately.", None),
            "originality": ("critical", "Creative Direction", "Make sure it feels bespoke.", "Swap out any unaltered stock template presets for your own timing, layout, or visual twist.", None),
            "presentation": ("polish", "Recruiter Context", "Add a 3-line summary.", "Include your link/file plus 2-3 plain-English sentences noting what you built, what tools you used, and what you improved.", None),
        }
    else:
        signals = {
            "visual_taste": any(k in notes_lower or k in code_lower for k in ["clamp", "grid", "type", "typography", "spacing", "tailwind", "design", "layout", "clean", "editorial", "minimal", "ui", "style", "figma"]),
            "motion_craft": any(k in notes_lower or k in code_lower for k in ["gsap", "scroll", "framer", "spring", "lenis", "transform", "bezier", "60fps", "transition", "hover", "three", "shader", "rive", "smooth", "animate"]),
            "mobile_execution": any(k in notes_lower or k in code_lower for k in ["mobile", "responsive", "touch", "sm:", "md:", "viewport", "390", "fallback", "dvh", "phone"]),
            "code_architecture": bool(github_url or len(code_snippet) >= 35) or any(k in notes_lower or k in code_lower for k in ["typescript", "react", "next", "context", "revert", "component", "clean", "hook", "code", "repo"]),
            "performance_gpu": any(k in notes_lower or k in code_lower for k in ["gpu", "transform", "opacity", "draco", "glb", "lighthouse", "lazy", "60fps", "fast", "optimi", "perf", "load"]),
            "accessibility": any(k in notes_lower or k in code_lower for k in ["reduced-motion", "aria", "focus", "keyboard", "a11y", "accessible", "semantic", "tab", "escape"]),
            "originality": not anti_template_flag and (has_any_notes or has_proof_asset),
            "case_study_github": bool(live_url or github_url) and (has_any_notes or checklist_ratio >= 0.8),
        }
        feedback_map = {
            "visual_taste": ("Confident visual taste, crisp typography, and intentional layout rhythm.", "Tighten heading hierarchy and spacing rhythm so the UI reads as agency-grade at first glance."),
            "motion_craft": ("Smooth, purposeful 60fps interaction feel that elevates the whole site.", "Keep animations on GPU-safe transform/opacity with one cohesive easing or spring feel."),
            "mobile_execution": ("Responsive and touch-friendly on phone and desktop with zero awkward overflow.", "Test at 390px phone width, guard hover effects for touch screens, and check mobile smoothness."),
            "code_architecture": ("Clean, readable React/TypeScript structure with solid cleanup discipline.", "Paste your GitHub repo or a key code snippet showing clean TypeScript types and cleanup."),
            "performance_gpu": ("Fast first load and GPU-conscious execution ready for real users.", "Verify fast load times, compressed images/3D models, and GPU-only transform/opacity motion."),
            "accessibility": ("Thoughtful keyboard support, visible focus rings, and reduced-motion respect.", "Confirm Tab/Escape keyboard support and add a prefers-reduced-motion media query."),
            "originality": ("Distinctive creative engineering voice with zero generic starter-template feel.", "Add one signature interactive touch that reflects your own taste and creativity."),
            "case_study_github": ("Recruiter-ready live URL paired with clean GitHub context.", "Attach your live Vercel/Netlify URL + GitHub link with a crisp README."),
        }
        fix_templates = {
            "visual_taste": ("high", "Visual Polish", "Sharpen typography and spacing.", "Use fluid clamp() headline sizing and consistent spacing so desktop and mobile both look intentional.", "h1 { font-size: clamp(2.25rem, 5vw, 4.5rem); letter-spacing: -0.03em; }"),
            "motion_craft": ("critical", "Motion & 60fps Feel", "Make transitions feel silky and unified.", "Animate transform and opacity only (never top/left/width) with one consistent easing curve or spring.", "gsap.from('.hero-line', { y: 28, opacity: 0, duration: 0.75, ease: 'power3.out', stagger: 0.08 });"),
            "mobile_execution": ("high", "Mobile & Touch", "Verify 390px phone layout.", "Open DevTools mobile view (390px), confirm zero horizontal scrolling, and wrap hover effects in @media (hover: hover).", "@media (hover: hover) { .card:hover { transform: translateY(-4px); } }"),
            "code_architecture": ("critical", "Code & Repo Proof", "Show clean React/TypeScript hygiene.", "Add your GitHub link or paste a snippet showing typed props and clean gsap.context() / useEffect cleanup.", "useLayoutEffect(() => {\n  const ctx = gsap.context(() => { /* animations */ }, rootRef);\n  return () => ctx.revert();\n}, []);"),
            "performance_gpu": ("high", "Speed & GPU", "Keep load times snappy.", "Lazy-load heavy 3D/media sections and compress images or .glb models so the hero appears in under 1.5 seconds.", "const Scene3D = React.lazy(() => import('./Scene3D'));"),
            "accessibility": ("high", "Keyboard & Reduced Motion", "Add 5-line motion & keyboard safety.", "Test navigating with Tab/Enter/Escape and add a prefers-reduced-motion CSS rule so motion-sensitive users stay comfortable.", "@media (prefers-reduced-motion: reduce) {\n  *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }\n}"),
            "originality": ("high", "Creative Direction", "Stand out from boilerplate.", "Add your own visual personality or bespoke interaction.", None),
            "case_study_github": ("polish", "Live Link & README", "Make recruiter inspection effortless.", "Attach your live deployed URL (Vercel/Netlify) + GitHub repo link and note what you built.", None),
        }

    total_score = 0
    for cid, clabel, cmax in spec:
        has_signal = signals.get(cid, False)
        if anti_template_flag and cid == "originality":
            ratio = 0.50
        elif not has_proof_asset and not has_any_notes:
            ratio = 0.56 + (checklist_ratio * 0.14)
        else:
            ratio = (
                0.76
                + (0.14 if has_signal else (0.06 if (has_detailed_notes and checklist_ratio >= 0.8) else 0.0))
                + (checklist_ratio * 0.11)
                + (0.05 if has_proof_asset else 0.0)
                + version_progress
            )
        score = max(1, min(cmax, int(round(cmax * min(1.0, ratio)))))
        total_score += score
        good_fb, improve_fb = feedback_map[cid]
        breakdown.append({
            "id": cid,
            "label": clabel,
            "score": score,
            "max_score": cmax,
            "feedback": good_fb if score == cmax else improve_fb,
        })
        if score < cmax:
            missing_pts = cmax - score
            prio, loc, issue, exact_fix, diff = fix_templates[cid]
            fixes.append({
                "priority": prio,
                "timestamp_or_file": f"{loc} (+{missing_pts} pts)",
                "issue": f"{issue} (Worth +{missing_pts} pts toward 100/100)",
                "exact_fix": exact_fix,
                "code_diff": diff,
            })

    prio_rank = {"critical": 0, "high": 1, "polish": 2}
    fixes.sort(key=lambda x: prio_rank.get(x["priority"], 3))
    hire_ready = total_score == 100

    if hire_ready:
        verdict = "100/100 Hire-Ready Certified · Cleared for Hiring Managers"
        summary = (
            f"Version v{version} of {project_name} earns a legit 100/100 across every hiring-manager standard "
            f"while keeping your own creative direction. Lock it into your portfolio and move to the next milestone."
        )
    elif total_score >= 90:
        verdict = f"Almost at 100 ({total_score}/100) · Just +{100 - total_score} pts to Pass"
        summary = (
            f"Version v{version} of {project_name} is already strong and respects your creative direction. "
            f"Complete the {len(fixes)} quick upgrade(s) below (+{100 - total_score} pts total) and submit v{version + 1} to lock in 100/100."
        )
    else:
        verdict = f"Solid Base ({total_score}/100) · +{100 - total_score} pts to Hit 100/100"
        summary = (
            f"Version v{version} of {project_name} has a good foundation. Keep your creative style, follow the exact plain-English steps below "
            f"(+{100 - total_score} pts available), and submit v{version + 1}."
        )

    return {
        "id": str(uuid.uuid4()),
        "module": module,
        "deliverable_id": deliverable_id,
        "deliverable_title": deliverable_title,
        "project_name": project_name,
        "version": version,
        "total_score": total_score,
        "hire_ready": hire_ready,
        "verdict_headline": verdict,
        "executive_summary": summary,
        "anti_template_flag": anti_template_flag,
        "rubric_breakdown": breakdown,
        "fix_to_100": [] if hire_ready else fixes,
        "submission_meta": {
            "live_url": live_url or None,
            "github_url": github_url or None,
            "media_filename": media_filename or None,
            "notes": notes or None,
        },
        "created_at": _utc_now(),
        "engine_mode": "studio_rubric_engine",
    }


@timed_engine("build_case_study")
def build_case_study(module: str, project_title: str, raw_ramble: str) -> Dict[str, Any]:
    prompt = (
        f"Act as a Principal Creative Director interviewing a {'Motion Designer' if module == 'motion' else 'Creative Developer'}. "
        f"Project: {project_title}\nUser's raw notes: {raw_ramble}\n"
        f"Return strict JSON with keys: project_title (str), follow_up_questions (list of 4 sharp questions), "
        f"formatted_case_study ({{headline, problem, creative_and_motion_decisions, technical_execution, result_and_impact, recruiter_3_line_summary}})."
    )
    llm_res, _provider = _call_optional_llm(prompt)
    if llm_res and isinstance(llm_res.get("formatted_case_study"), dict):
        fcs = llm_res["formatted_case_study"]
        required_keys = (
            "headline",
            "problem",
            "creative_and_motion_decisions",
            "technical_execution",
            "result_and_impact",
            "recruiter_3_line_summary",
        )
        normalized_fcs = {k: str(fcs.get(k) or "").strip() for k in required_keys}
        follow_ups = _as_str_list(llm_res.get("follow_up_questions"))
        if all(normalized_fcs.values()) and follow_ups:
            return {
                "project_title": str(llm_res.get("project_title") or project_title).strip(),
                "follow_up_questions": follow_ups[:6],
                "formatted_case_study": normalized_fcs,
            }

    clean_ramble = raw_ramble.strip() or f"Built {project_title} from scratch to demonstrate agency-ready production craft."
    if module == "motion":
        return {
            "project_title": project_title,
            "follow_up_questions": [
                "What exact visual pattern interrupt did you design for frames 1-30 to stop thumb-scrolling?",
                "Which speed-graph easing curves or camera rigs gave the piece its signature weight?",
                "How did you adapt the master comp cleanly across 9:16 and 4:5 platform safe zones?",
                "What audio/SFX cues (whooshes, clicks, music ducking) reinforced the key product reveal?",
            ],
            "formatted_case_study": {
                "headline": f"{project_title} · High-Retention Commercial Motion & Ad System",
                "problem": f"Standard static creative fails to hold attention past 1.5 seconds on mobile feeds. {project_title} was designed to solve thumb-stop retention while making the core product benefit legible with sound on or off.",
                "creative_and_motion_decisions": f"Engineered an immediate 3-second kinetic hook followed by crisp pacing beats and custom graph-editor easing curves. Source context: {clean_ramble}",
                "technical_execution": "Built modular Figma-to-Motion comps with clean hierarchy, platform safe-zone guides (9:16 & 4:5), custom shape mattes, and -14 LUFS sound design.",
                "result_and_impact": "Delivered a modular, agency-ready motion asset pack capable of spawning rapid hook variations in minutes without breaking brand typography or timing.",
                "recruiter_3_line_summary": f"Role: Motion & Paid-Ad Designer · Pipeline: Figma -> Motion Stack -> Sound Design · Built {project_title} with a 3-second thumb-stop hook, snappy graph-editor easing, and multi-format 9:16/4:5 safe-zone delivery.",
            },
        }
    return {
        "project_title": project_title,
        "follow_up_questions": [
            "Which animation bottleneck forced you to stick strictly to GPU-composited transform/opacity?",
            "How did you handle GSAP/ScrollTrigger or 3D scene cleanup across React route transitions?",
            "What mobile fallback or touch-device adjustment kept frame rates at 60fps on iOS Safari?",
            "What measurable Lighthouse or load-time trade-off did you optimize before shipping?",
        ],
        "formatted_case_study": {
            "headline": f"{project_title} · 60fps Interactive Web Experience & Design Engineering",
            "problem": f"Most marketing and product sites feel static or stutter on mobile when heavy motion is bolted on late. {project_title} pairs editorial visual taste with production-grade frontend engineering.",
            "creative_and_motion_decisions": f"Designed a cohesive motion language using spring physics and scroll choreography that guides eye flow without distracting from core conversion content. Source context: {clean_ramble}",
            "technical_execution": "Engineered in React, TypeScript, and Tailwind CSS with GPU-composited transforms, deterministic effect cleanup, fluid clamp() typography, and prefers-reduced-motion accessibility.",
            "result_and_impact": "Shipped a responsive, keyboard-accessible interactive experience that maintains smooth 60fps interaction across desktop and mobile viewports.",
            "recruiter_3_line_summary": f"Role: Creative Developer · Stack: React, TypeScript, Tailwind, GSAP/Motion · Engineered {project_title} with 60fps GPU-composited choreography, strict cleanup hygiene, and full mobile/accessibility parity.",
        },
    }


@timed_engine("answer_tutor")
def answer_tutor(module: str, lesson_title: str, question: str, context_summary: str = "") -> Dict[str, Any]:
    prompt = (
        f"You are Prism Sensei, an elite, beginner-friendly mentor for {'Motion & Paid-Ad Designers' if module == 'motion' else 'Creative Developers'}.\n"
        f"Explain any technical terms in plain English and mention where to get the free/paid software if relevant.\n"
        f"Current Lesson: {lesson_title}\nLesson Context: {context_summary}\nLearner Question: {question}\n"
        f"Return strict JSON with keys: answer (concise, plain-English, practical, specific numbers/shortcuts/code), actionable_next_step (1 concrete 5-minute drill)."
    )
    llm_res, provider_used = _call_optional_llm(prompt)
    if llm_res and llm_res.get("answer"):
        return {
            "answer": str(llm_res["answer"]),
            "actionable_next_step": str(llm_res.get("actionable_next_step", "Apply this directly in your active micro-drill.")),
            "engine_mode": f"live_llm:{provider_used}",
        }

    q = question.lower()
    if module == "motion":
        if "graph" in q or "ease" in q or "curve" in q or "floaty" in q:
            ans = (
                "Switch to the Speed Graph (or Spline Editor in DaVinci Resolve) for position/scale moves. Select both keyframes, apply Easy Ease, "
                "then pull the incoming handle left to ~80-85% influence and outgoing right to ~20-30%. That creates a sharp snap-in and silky settle instead of robotic drift."
            )
            step = "Animate a single UI card sliding 240px in 12 frames using 85% incoming influence and compare it side-by-side with default linear motion."
        elif "hook" in q or "ad" in q or "3" in q:
            ans = (
                "Never fade in from black on a paid ad. Frame 1 must already have motion, high-contrast typography inside the 9:16 safe zone (away from TikTok/Reels buttons), "
                "and a visual pattern interrupt within the first 0.8 seconds."
            )
            step = "Re-cut the first 3 seconds of your current comp so the product or visual payoff appears before 0:02.00."
        else:
            ans = (
                f"For '{lesson_title}', focus on commercial restraint: crisp typography hierarchy (design layouts in free Figma first), snappy 8-14 frame transitions, "
                "clean folder organization, and subtle SFX (free on Pixabay Sound Effects) on every major visual hit."
            )
            step = "Export a 5-second test render at 1080p and scrub it frame-by-frame to catch any robotic keyframes or safe-zone overlaps."
    else:
        if "gsap" in q or "scroll" in q or "clean" in q:
            ans = (
                "Always wrap ScrollTrigger and GSAP timelines inside `gsap.context(() => { ... }, containerRef)` inside `useLayoutEffect`, "
                "and return `() => ctx.revert()`. In plain English, that cleanly shuts off old scroll animations when you leave a page so React never doubles them up."
            )
            step = "Audit one animated component and confirm every ScrollTrigger is reverted cleanly on unmount."
        elif "60fps" in q or "perf" in q or "lag" in q or "jank" in q:
            ans = (
                "Only animate GPU-composited properties: `transform` (move, scale, rotate) and `opacity`. Never animate `top`, `left`, `width`, or `height` "
                "continuously on scroll, because that forces the browser to recalculate the entire page every frame and causes lag."
            )
            step = "Open Chrome DevTools -> Rendering -> Paint Flashing and verify your hero animation triggers zero green layout repaints."
        else:
            ans = (
                f"For '{lesson_title}', build in VS Code (free) with Node.js (nodejs.org), host live on Vercel (free), and pair strong visual spacing with "
                "clean TypeScript, 60fps transform/opacity motion, 390px mobile testing, and `prefers-reduced-motion` support."
            )
            step = "Test your current build at 390px mobile width and via Tab keyboard navigation before moving to the next micro-sprint."

    return {
        "answer": ans,
        "actionable_next_step": step,
        "engine_mode": "studio_rubric_engine",
    }


def _try_gemini_vision_json(prompt: str, image_base64: Optional[str]) -> Optional[Dict[str, Any]]:
    api_key = (os.environ.get("GEMINI_API_KEY") or "").strip()
    if not api_key or not image_base64:
        return None
    mime_type = "image/png"
    b64_data = image_base64
    if "," in image_base64:
        header, b64_data = image_base64.split(",", 1)
        if "jpeg" in header or "jpg" in header:
            mime_type = "image/jpeg"
        elif "webp" in header:
            mime_type = "image/webp"
    url = gemini_generate_url()
    payload = {
        "contents": [
            {
                "parts": [
                    {"text": prompt},
                    {"inlineData": {"mimeType": mime_type, "data": b64_data}},
                ]
            }
        ],
        "generationConfig": {"responseMimeType": "application/json", "temperature": 0.2},
    }
    try:
        data = _http_post_json(
            url,
            headers=gemini_auth_headers(api_key),
            payload=payload,
            timeout=DEFAULT_TIMEOUT_SECONDS,
            provider_name="gemini_vision",
        )
        text = data["candidates"][0]["content"]["parts"][0]["text"]
        return json.loads(_strip_json_fences(text))
    except Exception:
        return None


@timed_engine("grade_exercise_proof")
def grade_exercise_proof(payload: Dict[str, Any]) -> Dict[str, Any]:
    module = str(payload.get("module", "motion"))
    lesson_title = str(payload.get("lesson_title", "Studio Lesson"))
    drill_title = str(payload.get("drill_title", "Hands-On Exercise"))
    drill_steps = payload.get("drill_steps") or []
    completed_steps = payload.get("completed_steps") or []
    proof_check = str(payload.get("proof_check", ""))
    capture_type = str(payload.get("capture_type", "none"))
    capture_filename = str(payload.get("capture_filename", ""))
    capture_width = int(payload.get("capture_width") or 0)
    capture_height = int(payload.get("capture_height") or 0)
    recording_seconds = float(payload.get("recording_seconds") or 0.0)
    learner_notes = str(payload.get("learner_notes", "")).strip()
    image_base64 = payload.get("image_base64")

    has_capture = capture_type in ("snapshot", "recording", "upload") and bool(
        capture_filename or image_base64 or recording_seconds > 0
    )

    if has_capture and isinstance(image_base64, str) and len(image_base64) > 100:
        vision_prompt = (
            f"You are Prism Sensei, a supportive, sharp instructor grading a hands-on exercise snapshot for "
            f"{'Motion & Paid-Ad Design' if module == 'motion' else 'Creative Development'}.\n"
            f"Lesson: {lesson_title}\nExercise: {drill_title}\n"
            f"Expected Steps: {json.dumps(drill_steps)}\nProof Check: {proof_check}\n"
            f"Learner Notes: {learner_notes}\n"
            f"Inspect the attached screenshot carefully. Respect creative freedom, be fair, and return strict JSON with keys:\n"
            f"score (int 0-100), passed (bool, true if score >= 85), verdict (str), summary (str), "
            f"what_looks_good (list of 2-3 strings), fixes_to_100 (list of concrete plain-English fix strings; empty if 100)."
        )
        vision_res = _try_gemini_vision_json(vision_prompt, image_base64)
        if vision_res and isinstance(vision_res.get("score"), (int, float)):
            sc = max(0, min(100, int(vision_res["score"])))
            return {
                "score": sc,
                "passed": sc >= 85,
                "verdict": str(vision_res.get("verdict", "Exercise Reviewed")),
                "summary": str(vision_res.get("summary", "")),
                "what_looks_good": _as_str_list(vision_res.get("what_looks_good")),
                "fixes_to_100": [] if sc == 100 else _as_str_list(vision_res.get("fixes_to_100")),
                "engine_mode": "live_vision_llm:gemini",
            }

    total_steps = max(1, len(drill_steps))
    done_steps = min(total_steps, len(completed_steps))
    step_ratio = done_steps / total_steps
    has_notes = len(learner_notes) >= 15
    good_resolution = capture_width >= 640 or capture_type in ("recording", "upload")

    score = 0
    what_looks_good: List[str] = []
    fixes: List[str] = []

    if has_capture:
        score += 45
        if capture_type == "recording":
            what_looks_good.append(
                f"Screen recording captured ({recording_seconds:.1f}s) showing live motion/interaction proof."
            )
        elif capture_type == "snapshot":
            res_txt = f" ({capture_width}x{capture_height})" if capture_width and capture_height else ""
            what_looks_good.append(f"Live screen snapshot captured{res_txt} for '{drill_title}'.")
        else:
            what_looks_good.append(f"Visual proof uploaded ({capture_filename or 'media file'}).")
    else:
        fixes.append("Capture a live screen snapshot or short screen recording of your work using the buttons above (+45 pts).")

    step_pts = int(round(step_ratio * 35))
    score += step_pts
    if done_steps == total_steps:
        what_looks_good.append(f"All {total_steps}/{total_steps} hands-on exercise steps verified.")
    else:
        remaining = total_steps - done_steps
        fixes.append(f"Complete and check off the remaining {remaining} drill step(s) above (+{35 - step_pts} pts).")

    if has_notes:
        score += 12
        what_looks_good.append("Clear plain-English self-check note explaining what you built.")
    else:
        fixes.append(f"Add a quick 1-sentence note confirming the proof check: \"{proof_check}\" (+12 pts).")

    if has_capture and good_resolution:
        score += 8
        what_looks_good.append("Capture is crisp and legible for instructor verification.")
    elif has_capture:
        fixes.append("Capture a full-window view (at least 640px wide) so layout/curves are clearly visible (+8 pts).")

    score = max(0, min(100, score))
    passed = score >= 85

    if score == 100:
        verdict = "100/100 Exercise Mastered · Sprint Auto-Completed"
        summary = f"Awesome job on '{drill_title}'. Your visual proof, completed steps, and proof check all hit 100/100."
    elif passed:
        verdict = f"Passed ({score}/100) · Sprint Unlocked"
        summary = f"Solid execution on '{drill_title}'. You passed the exercise bar! Apply the quick polish below if you want a clean 100/100."
    else:
        verdict = f"Needs Visual Proof ({score}/100) · Finish Steps to Pass"
        summary = f"Almost there on '{drill_title}'. Follow the exact items below to pass (85+) or hit 100/100."

    return {
        "score": score,
        "passed": passed,
        "verdict": verdict,
        "summary": summary,
        "what_looks_good": what_looks_good,
        "fixes_to_100": [] if score == 100 else fixes,
        "engine_mode": "studio_proof_grader",
    }

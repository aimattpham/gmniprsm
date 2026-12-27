from __future__ import annotations

import base64
from collections import OrderedDict
import hashlib
import json
import os
from pathlib import Path
import re
import struct
import sys
import threading
import time
import urllib.error
import urllib.request
from typing import Any, Dict, Iterator, List, Optional, Tuple

from .observability import timed_engine

from app.ai_engine import (
    DEFAULT_TIMEOUT_SECONDS,
    _strip_json_fences,
    gemini_auth_headers,
    gemini_generate_url,
    run_llm_chain_text,
)


def _endpoint(scheme: str, host_parts: Tuple[str, ...], path: str) -> str:
    return f"{scheme}://{'.'.join(host_parts)}{path}"


# ---------------------------------------------------------------------------
# Multi-Image Cloud Vision (Gemini) for Video Frame Tear-Downs & UI Audits
# ---------------------------------------------------------------------------
def _call_gemini_multi_vision_json(
    system_prompt: str,
    user_prompt: str,
    images_base64: List[str],
) -> Tuple[Optional[Dict[str, Any]], str]:
    api_key = (os.environ.get("GEMINI_API_KEY") or "").strip()
    if not api_key or not images_base64:
        return None, ""
    parts: List[Dict[str, Any]] = [{"text": user_prompt}]
    for raw_img in images_base64[:4]:
        if not isinstance(raw_img, str) or len(raw_img) < 80:
            continue
        mime = "image/jpeg"
        b64 = raw_img
        if "," in raw_img:
            hdr, b64 = raw_img.split(",", 1)
            if "png" in hdr:
                mime = "image/png"
            elif "webp" in hdr:
                mime = "image/webp"
        parts.append({"inlineData": {"mimeType": mime, "data": b64}})

    payload: Dict[str, Any] = {
        "systemInstruction": {"parts": [{"text": system_prompt}]},
        "contents": [{"role": "user", "parts": parts}],
        "generationConfig": {
            "responseMimeType": "application/json",
            "temperature": 0.3,
        },
    }
    req = urllib.request.Request(
        gemini_generate_url(),
        data=json.dumps(payload).encode("utf-8"),
        headers=gemini_auth_headers(api_key),
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=DEFAULT_TIMEOUT_SECONDS) as resp:
            body = json.loads(resp.read().decode("utf-8", errors="replace"))
            text = body["candidates"][0]["content"]["parts"][0]["text"]
            parsed = json.loads(_strip_json_fences(text))
            if isinstance(parsed, dict):
                return parsed, "gemini_vision"
    except Exception:
        pass
    return None, ""


# ---------------------------------------------------------------------------
# Cloud Neural Voice (TTS): OpenAI TTS -> ElevenLabs -> Browser Neural fallback
# ---------------------------------------------------------------------------
def _pcm16_to_wav_bytes(pcm_bytes: bytes, sample_rate: int = 24000, channels: int = 1) -> bytes:
    """Wrap raw 16-bit signed little-endian PCM in a standard 44-byte WAV header."""
    bits_per_sample = 16
    byte_rate = sample_rate * channels * (bits_per_sample // 8)
    block_align = channels * (bits_per_sample // 8)
    data_size = len(pcm_bytes)
    header = struct.pack(
        "<4sI4s4sIHHIIHH4sI",
        b"RIFF",
        36 + data_size,
        b"WAVE",
        b"fmt ",
        16,
        1,
        channels,
        sample_rate,
        byte_rate,
        block_align,
        bits_per_sample,
        b"data",
        data_size,
    )
    return header + pcm_bytes


_TTS_CACHE_DIR = Path(
    (os.environ.get("GMNI_TTS_CACHE_DIR") or "").strip()
    or str(Path(__file__).resolve().parent.parent / "cache" / "tts")
)


def _is_local_pocket_disabled() -> bool:
    return (os.environ.get("GMNI_DISABLE_LOCAL_POCKET_TTS") or "").strip().lower() in ("1", "true", "yes", "on")
_DEFAULT_BUNDLED_TTS_ROOT = Path(__file__).resolve().parent.parent / "bundled_tts"
_DEFAULT_BUNDLED_TTS_DIR = _DEFAULT_BUNDLED_TTS_ROOT / "leda"
_TTS_MEM_CACHE_MAX = 128
_TTS_DISK_CACHE_MAX = 500
_TTS_LOCK = threading.Lock()
_TTS_MEM_CACHE: "OrderedDict[str, Tuple[bytes, str, str]]" = OrderedDict()
_GEMINI_TTS_MODEL_COOLDOWN: Dict[str, float] = {}

# Thread-safe singleton local Kyutai Pocket TTS (CPU-only cloned Gemini Leda voice)
_POCKET_LOAD_LOCK = threading.Lock()
_POCKET_INFER_LOCK = threading.Lock()
_POCKET_MODEL: Any = None
_POCKET_VOICE_STATE: Any = None
_POCKET_SAMPLE_RATE: int = 24000
_POCKET_LOAD_FAILED_UNTIL: float = 0.0
_POCKET_LAST_ERROR: str = ""
_POCKET_WARMING: bool = False


def _tts_cache_key(_voice_style: str, clipped: str) -> str:
    return hashlib.sha256(f"v6_leda_pocket_local:{clipped}".encode("utf-8")).hexdigest()


def _tts_mem_get(key: str) -> Optional[Tuple[bytes, str, str]]:
    with _TTS_LOCK:
        item = _TTS_MEM_CACHE.get(key)
        if item is not None:
            _TTS_MEM_CACHE.move_to_end(key)
        return item


def _tts_mem_put(key: str, audio_bytes: bytes, mime_type: str, provider: str) -> None:
    with _TTS_LOCK:
        _TTS_MEM_CACHE[key] = (audio_bytes, mime_type, provider)
        _TTS_MEM_CACHE.move_to_end(key)
        while len(_TTS_MEM_CACHE) > _TTS_MEM_CACHE_MAX:
            _TTS_MEM_CACHE.popitem(last=False)


def _bundled_tts_roots() -> List[Path]:
    roots: List[Path] = []
    env_root = (os.environ.get("GMNI_BUNDLED_TTS_ROOT") or "").strip()
    if env_root:
        roots.append(Path(env_root))
    env_dir = (os.environ.get("GMNI_BUNDLED_TTS_DIR") or "").strip()
    if env_dir:
        roots.append(Path(env_dir).parent)
    roots.append(_DEFAULT_BUNDLED_TTS_ROOT)
    # Deduplicate preserving order
    seen: List[Path] = []
    for r in roots:
        if r not in seen:
            seen.append(r)
    return seen


def _bundled_tts_dirs() -> List[Path]:
    dirs: List[Path] = []
    env_dir = (os.environ.get("GMNI_BUNDLED_TTS_DIR") or "").strip()
    if env_dir:
        dirs.append(Path(env_dir))
    for root in _bundled_tts_roots():
        cand = root / "leda"
        if cand not in dirs:
            dirs.append(cand)
    return dirs


def _find_bundled_asset(filename: str) -> Optional[Path]:
    for root in _bundled_tts_roots():
        cand = root / filename
        if cand.is_file():
            return cand
    return None


def _tts_disk_get(key: str) -> Optional[Tuple[bytes, str, str]]:
    # 1. Pre-baked bundled Gemini Leda clips (0ms local read, zero API calls, read-only)
    for bundled_dir in _bundled_tts_dirs():
        for ext, mime in ((".mp3", "audio/mpeg"), (".wav", "audio/wav")):
            path = bundled_dir / f"{key}{ext}"
            try:
                if path.is_file():
                    data = path.read_bytes()
                    if len(data) > 400:
                        return data, mime, "gemini_leda_bundled"
            except Exception:
                pass

    # 2. Local runtime cache (previously synthesized pocket_tts / Gemini Leda clips)
    for ext, mime in ((".wav", "audio/wav"), (".mp3", "audio/mpeg")):
        path = _TTS_CACHE_DIR / f"{key}{ext}"
        try:
            if path.is_file():
                data = path.read_bytes()
                if len(data) > 400:
                    try:
                        os.utime(path, None)
                    except Exception:
                        pass
                    return data, mime, "pocket_tts_leda_local"
        except Exception:
            pass
    return None


def _tts_disk_put(key: str, audio_bytes: bytes, mime_type: str) -> None:
    if not audio_bytes or len(audio_bytes) <= 400:
        return
    ext = ".wav" if "wav" in mime_type else ".mp3"
    try:
        _TTS_CACHE_DIR.mkdir(parents=True, exist_ok=True)
        path = _TTS_CACHE_DIR / f"{key}{ext}"
        tmp_path = _TTS_CACHE_DIR / f".{key}.{os.getpid()}.{threading.get_ident()}.tmp"
        tmp_path.write_bytes(audio_bytes)
        tmp_path.replace(path)
        files = sorted(
            [p for p in _TTS_CACHE_DIR.iterdir() if p.suffix in (".mp3", ".wav")],
            key=lambda p: p.stat().st_mtime,
            reverse=True,
        )
        for stale in files[_TTS_DISK_CACHE_MAX:]:
            try:
                stale.unlink(missing_ok=True)
            except Exception:
                pass
    except Exception:
        pass


def _store_tts_cache(key: str, audio_bytes: bytes, mime_type: str, provider: str) -> None:
    _tts_mem_put(key, audio_bytes, mime_type, provider)
    if "mpeg" in mime_type or "mp3" in mime_type or "wav" in mime_type:
        _tts_disk_put(key, audio_bytes, mime_type)


def _split_sentences_for_local_tts(text: str, max_chars: int = 180) -> List[str]:
    cleaned = re.sub(r"\s+", " ", text or "").strip()
    if not cleaned:
        return []
    if len(cleaned) <= max_chars:
        return [cleaned]
    raw_parts = [s.strip() for s in re.split(r"(?<=[.!?])\s+", cleaned) if s.strip()]
    chunks: List[str] = []
    cur = ""
    for part in raw_parts:
        if not cur:
            cur = part
        elif len(cur) + 1 + len(part) <= max_chars:
            cur = f"{cur} {part}"
        else:
            chunks.append(cur)
            cur = part
    if cur:
        chunks.append(cur)
    return chunks or [cleaned]


def _tensor_to_pcm16_bytes(audio_tensor: Any) -> bytes:
    """Convert a float32 [-1, 1] torch tensor / numpy array into 16-bit signed LE PCM bytes."""
    import numpy as np  # type: ignore

    if hasattr(audio_tensor, "detach"):
        arr = audio_tensor.detach().cpu().float().numpy()
    else:
        arr = np.asarray(audio_tensor, dtype=np.float32)
    arr = np.squeeze(arr)
    arr = np.clip(arr, -1.0, 1.0)
    return (arr * 32767.0).astype(np.int16).tobytes()


def _load_pocket_model_smart(prefer_ungated: bool) -> Any:
    """Load Pocket TTS using public ungated weights when safetensors voice state is bundled & no HF token is set."""
    from pocket_tts import TTSModel  # type: ignore

    if prefer_ungated:
        try:
            from pocket_tts.models import tts_model as tm_mod  # type: ignore
            from pocket_tts.utils.config import load_config  # type: ignore

            cfg_path = tm_mod.CONFIGS_DIR / "english.yaml"
            cfg = load_config(str(cfg_path))
            if getattr(cfg, "weights_path_without_voice_cloning", None):
                cfg.weights_path = cfg.weights_path_without_voice_cloning
                model = TTSModel._from_pydantic_config_with_weights(
                    cfg,
                    cfg.default_temperature,
                    getattr(tm_mod, "DEFAULT_SAMPLER_DECODE_STEPS", 1),
                    getattr(tm_mod, "DEFAULT_NOISE_CLAMP", None),
                    cfg.default_eos_threshold,
                    origin=cfg_path,
                )
                model.has_voice_cloning = False
                return model
        except Exception:
            pass
    return TTSModel.load_model()


def _ensure_pocket_tts_loaded() -> Tuple[Any, Any, int]:
    """Load singleton CPU-only Pocket TTS model + preloaded Leda voice state once."""
    global _POCKET_MODEL, _POCKET_VOICE_STATE, _POCKET_SAMPLE_RATE
    global _POCKET_LOAD_FAILED_UNTIL, _POCKET_LAST_ERROR
    if _POCKET_MODEL is not None and _POCKET_VOICE_STATE is not None:
        return _POCKET_MODEL, _POCKET_VOICE_STATE, _POCKET_SAMPLE_RATE
    with _POCKET_LOAD_LOCK:
        if _POCKET_MODEL is not None and _POCKET_VOICE_STATE is not None:
            return _POCKET_MODEL, _POCKET_VOICE_STATE, _POCKET_SAMPLE_RATE
        if time.time() < _POCKET_LOAD_FAILED_UNTIL:
            return None, None, 24000
        try:
            os.environ.setdefault("HF_HUB_DISABLE_PROGRESS_BARS", "1")
            os.environ.setdefault("TQDM_DISABLE", "1")
            try:
                import torch  # type: ignore

                torch.set_num_threads(min(4, max(1, os.cpu_count() or 2)))
            except Exception:
                pass

            safetensors_path = _find_bundled_asset("leda_voice.safetensors")
            ref_wav_path = _find_bundled_asset("leda_ref.wav")
            voice_prompt = safetensors_path or ref_wav_path
            if voice_prompt is None:
                _POCKET_LAST_ERROR = "Missing bundled leda_voice.safetensors and leda_ref.wav"
                _POCKET_LOAD_FAILED_UNTIL = time.time() + 30.0
                return None, None, 24000

            has_hf_token = bool(
                (os.environ.get("HF_TOKEN") or "").strip()
                or (os.environ.get("HUGGING_FACE_HUB_TOKEN") or "").strip()
            )
            prefer_ungated = bool(safetensors_path is not None and not has_hf_token)
            model = _load_pocket_model_smart(prefer_ungated=prefer_ungated)
            voice_state = model.get_state_for_audio_prompt(str(voice_prompt))
            sr = int(getattr(model, "sample_rate", 24000) or 24000)
            _POCKET_MODEL = model
            _POCKET_VOICE_STATE = voice_state
            _POCKET_SAMPLE_RATE = sr
            _POCKET_LAST_ERROR = ""
            return _POCKET_MODEL, _POCKET_VOICE_STATE, _POCKET_SAMPLE_RATE
        except Exception as exc:
            _POCKET_LAST_ERROR = repr(exc)[:300]
            _POCKET_LOAD_FAILED_UNTIL = time.time() + 30.0
            try:
                sys.stderr.write(f"[GMNI PRSM TTS] Pocket TTS load failed: {exc!r}\n")
                sys.stderr.flush()
            except Exception:
                pass
            return None, None, 24000


def warm_pocket_tts_async() -> bool:
    """Kick off background warmup of local Pocket TTS Leda voice once."""
    global _POCKET_WARMING
    if _is_local_pocket_disabled():
        return False
    if _POCKET_MODEL is not None and _POCKET_VOICE_STATE is not None:
        return True
    if _POCKET_WARMING:
        return False
    _POCKET_WARMING = True

    def _run() -> None:
        global _POCKET_WARMING
        try:
            _ensure_pocket_tts_loaded()
        finally:
            _POCKET_WARMING = False

    threading.Thread(target=_run, name="gmni-leda-warmup", daemon=True).start()
    return True


def get_tts_status() -> Dict[str, Any]:
    """Return local Leda TTS readiness diagnostics without secrets."""
    disabled = _is_local_pocket_disabled()
    ready = (not disabled) and _POCKET_MODEL is not None and _POCKET_VOICE_STATE is not None
    return {
        "tts_ready": ready,
        "tts_warming": False if disabled else _POCKET_WARMING,
        "tts_provider": "gemini_neural_tts" if disabled else ("pocket_tts_leda_local" if ready else "pending"),
        "tts_bundled_safetensors": _find_bundled_asset("leda_voice.safetensors") is not None,
        "tts_local_disabled": disabled,
        "tts_last_error": _POCKET_LAST_ERROR,
    }


def _synthesize_pocket_tts_local(clipped: str) -> Optional[Tuple[bytes, str, str]]:
    """Priority 2: 100% local CPU-only Kyutai Pocket TTS cloned Gemini Leda voice (zero API calls)."""
    if _is_local_pocket_disabled():
        return None
    model, voice_state, sample_rate = _ensure_pocket_tts_loaded()
    if model is None or voice_state is None:
        return None
    sentences = _split_sentences_for_local_tts(clipped, max_chars=180)
    if not sentences:
        return None
    pcm_acc = bytearray()
    with _POCKET_INFER_LOCK:
        try:
            for sent in sentences:
                audio_tensor = model.generate_audio(voice_state, sent, copy_state=True)
                pcm_acc.extend(_tensor_to_pcm16_bytes(audio_tensor))
        except Exception:
            return None
    if len(pcm_acc) <= 400:
        return None
    wav_bytes = _pcm16_to_wav_bytes(bytes(pcm_acc), sample_rate=sample_rate, channels=1)
    return wav_bytes, "audio/wav", "pocket_tts_leda_local"


def _call_gemini_leda_once(gemini_key: str, tts_model: str, clipped: str) -> Tuple[Optional[Tuple[bytes, str, str]], int]:
    """Single attempt to synthesize Gemini Leda audio. Returns ((bytes, mime, provider) | None, http_status)."""
    tts_url = gemini_generate_url(tts_model)
    style_prefix = (
        "Say the following in a super cute, upbeat, playful, expressive anime-inspired young female voice. "
        "Sound genuinely fun, warm, natural, and completely real and human with lively pacing and zero robotic tone:\n\n"
    )
    gem_payload = {
        "contents": [{"parts": [{"text": f"{style_prefix}{clipped}"}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {"voiceName": "Leda"}
                }
            },
        },
    }
    req = urllib.request.Request(
        tts_url,
        data=json.dumps(gem_payload).encode("utf-8"),
        headers=gemini_auth_headers(gemini_key),
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            body = json.loads(resp.read().decode("utf-8", errors="replace"))
            part = body["candidates"][0]["content"]["parts"][0]["inlineData"]
            raw_b64 = part.get("data") or ""
            mime = (part.get("mimeType") or "audio/L16;rate=24000").lower()
            if raw_b64:
                raw_bytes = base64.b64decode(raw_b64)
                if "l16" in mime or "pcm" in mime:
                    wav_bytes = _pcm16_to_wav_bytes(raw_bytes, sample_rate=24000, channels=1)
                    return (wav_bytes, "audio/wav", "gemini_neural_tts"), 200
                return (raw_bytes, mime, "gemini_neural_tts"), 200
        return None, 500
    except urllib.error.HTTPError as exc:
        return None, int(exc.code or 500)
    except Exception:
        return None, 500


def _synthesize_gemini_leda(clipped: str) -> Optional[Tuple[bytes, str, str]]:
    """Synthesize Gemini Leda with multi-model fallback (Flash -> Pro) and brief retry instead of a 10-min lockout."""
    gemini_key = (os.environ.get("GEMINI_API_KEY") or "").strip()
    if not gemini_key:
        return None

    primary = (os.environ.get("GMNI_GEMINI_TTS_MODEL") or "gemini-2.5-flash-preview-tts").strip()
    models: List[str] = [primary]
    for fallback_model in ("gemini-2.5-flash-preview-tts", "gemini-2.5-pro-preview-tts"):
        if fallback_model not in models:
            models.append(fallback_model)

    now = time.time()
    for m in models:
        with _TTS_LOCK:
            cool_until = _GEMINI_TTS_MODEL_COOLDOWN.get(m, 0.0)
        if now < cool_until:
            continue
        hit, code = _call_gemini_leda_once(gemini_key, m, clipped)
        if hit is not None:
            return hit
        if code == 429:
            with _TTS_LOCK:
                _GEMINI_TTS_MODEL_COOLDOWN[m] = time.time() + 18.0
        elif code in (500, 502, 503, 504):
            time.sleep(1.0)
            hit2, _ = _call_gemini_leda_once(gemini_key, m, clipped)
            if hit2 is not None:
                return hit2

    time.sleep(2.5)
    for m in models:
        hit, code = _call_gemini_leda_once(gemini_key, m, clipped)
        if hit is not None:
            with _TTS_LOCK:
                _GEMINI_TTS_MODEL_COOLDOWN.pop(m, None)
            return hit
        if code == 429:
            with _TTS_LOCK:
                _GEMINI_TTS_MODEL_COOLDOWN[m] = time.time() + 15.0
    return None


def stream_cloud_voice_chunks(
    payload: Dict[str, Any],
) -> Tuple[bool, str, str, bool, Iterator[bytes]]:
    """Return (ok, provider_used, mime_type, cached, chunk_iterator) using cache -> local Pocket TTS -> Gemini Leda."""
    text = str(payload.get("text") or "").strip()
    voice_style = str(payload.get("voice") or "narrator_anime_girl").strip()
    if not text:
        return False, "none", "audio/wav", False, iter(())
    clipped = text[:1600]
    cache_key = _tts_cache_key(voice_style, clipped)

    # 1. In-memory LRU / on-disk cache (bundled_tts/leda/ first, then backend/cache/tts/)
    mem_hit = _tts_mem_get(cache_key)
    if mem_hit is not None:
        audio_bytes, mime_type, provider = mem_hit
        return True, provider, mime_type, True, iter((audio_bytes,))

    disk_hit = _tts_disk_get(cache_key)
    if disk_hit is not None:
        audio_bytes, mime_type, provider = disk_hit
        _tts_mem_put(cache_key, audio_bytes, mime_type, provider)
        return True, provider, mime_type, True, iter((audio_bytes,))

    # 2. Local CPU-only Pocket TTS cloned Leda voice (ZERO API calls, 100% offline)
    pocket_hit = _synthesize_pocket_tts_local(clipped)
    if pocket_hit is not None:
        audio_bytes, mime_type, provider = pocket_hit
        _store_tts_cache(cache_key, audio_bytes, mime_type, provider)
        return True, provider, mime_type, False, iter((audio_bytes,))

    # 3. Only if pocket_tts is unavailable, fall back to Gemini Leda API (with 10-min 429 cooldown)
    gem_hit = _synthesize_gemini_leda(clipped)
    if gem_hit is not None:
        audio_bytes, mime_type, provider = gem_hit
        _store_tts_cache(cache_key, audio_bytes, mime_type, provider)
        return True, provider, mime_type, False, iter((audio_bytes,))

    return False, "none", "audio/wav", False, iter(())


def synthesize_cloud_voice(payload: Dict[str, Any]) -> Dict[str, Any]:
    t0 = time.perf_counter()
    text = str(payload.get("text") or "").strip()
    voice_style = str(payload.get("voice") or "narrator_anime_girl").strip()
    if not text:
        return {"ok": False, "error": "No script text provided."}
    clipped = text[:1600]
    cache_key = _tts_cache_key(voice_style, clipped)

    # 1. In-memory LRU / on-disk cache (bundled_tts/leda/ first, then backend/cache/tts/)
    mem_hit = _tts_mem_get(cache_key)
    if mem_hit is not None:
        audio_bytes, mime_type, provider = mem_hit
        return {
            "ok": True,
            "provider_used": provider,
            "mime_type": mime_type,
            "audio_base64": base64.b64encode(audio_bytes).decode("ascii"),
            "cached": True,
            "ms": int((time.perf_counter() - t0) * 1000),
        }

    disk_hit = _tts_disk_get(cache_key)
    if disk_hit is not None:
        audio_bytes, mime_type, provider = disk_hit
        _tts_mem_put(cache_key, audio_bytes, mime_type, provider)
        return {
            "ok": True,
            "provider_used": provider,
            "mime_type": mime_type,
            "audio_base64": base64.b64encode(audio_bytes).decode("ascii"),
            "cached": True,
            "ms": int((time.perf_counter() - t0) * 1000),
        }

    # 2. Local CPU-only Pocket TTS cloned Leda voice (ZERO API calls, 100% offline)
    pocket_hit = _synthesize_pocket_tts_local(clipped)
    if pocket_hit is not None:
        audio_bytes, mime_type, provider = pocket_hit
        _store_tts_cache(cache_key, audio_bytes, mime_type, provider)
        return {
            "ok": True,
            "provider_used": provider,
            "mime_type": mime_type,
            "audio_base64": base64.b64encode(audio_bytes).decode("ascii"),
            "cached": False,
            "ms": int((time.perf_counter() - t0) * 1000),
        }

    # 3. Only if pocket_tts is unavailable, fall back to Gemini Leda API (with 10-min 429 cooldown)
    gem_hit = _synthesize_gemini_leda(clipped)
    if gem_hit is not None:
        audio_bytes, mime_type, provider = gem_hit
        _store_tts_cache(cache_key, audio_bytes, mime_type, provider)
        return {
            "ok": True,
            "provider_used": provider,
            "mime_type": mime_type,
            "audio_base64": base64.b64encode(audio_bytes).decode("ascii"),
            "cached": False,
            "ms": int((time.perf_counter() - t0) * 1000),
        }

    return {
        "ok": False,
        "provider_used": "none",
        "mime_type": "",
        "audio_base64": "",
        "cached": False,
        "ms": int((time.perf_counter() - t0) * 1000),
        "error": "Local Pocket TTS Leda voice is not ready yet and Gemini Leda API is unavailable.",
    }


# ---------------------------------------------------------------------------
# Cloud Storyboard Image Generator (Cloudflare Flux -> OpenAI -> Clean SVG Card)
# ---------------------------------------------------------------------------
@timed_engine("generate_cloud_storyboard_image")
def generate_cloud_storyboard_image(payload: Dict[str, Any]) -> Dict[str, Any]:
    prompt = str(payload.get("prompt") or "").strip()
    frame_label = str(payload.get("frame_label") or "Storyboard Frame").strip()
    if not prompt:
        return {"ok": False, "error": "Prompt required."}

    # 1. Cloudflare Workers AI Free Tier Flux
    cf_token = (os.environ.get("CLOUDFLARE_API_TOKEN") or "").strip()
    cf_account = (os.environ.get("CLOUDFLARE_ACCOUNT_ID") or "").strip()
    if cf_token and cf_account:
        url = _endpoint(
            "https",
            ("api", "cloudflare", "com"),
            f"/client/v4/accounts/{cf_account}/ai/run/@cf/black-forest-labs/flux-1-schnell",
        )
        req = urllib.request.Request(
            url,
            data=json.dumps({"prompt": prompt, "num_steps": 4}).encode("utf-8"),
            headers={
                "Authorization": f"Bearer {cf_token}",
                "Content-Type": "application/json",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=35) as resp:
                raw = resp.read()
                ct = (resp.headers.get("Content-Type") or "").lower()
                if "json" in ct:
                    parsed = json.loads(raw.decode("utf-8", errors="replace"))
                    b64 = (parsed.get("result") or {}).get("image")
                    if b64:
                        return {
                            "ok": True,
                            "provider_used": "cloudflare_flux",
                            "image_data_url": f"data:image/png;base64,{b64}",
                        }
                elif raw:
                    return {
                        "ok": True,
                        "provider_used": "cloudflare_flux",
                        "image_data_url": f"data:image/png;base64,{base64.b64encode(raw).decode('ascii')}",
                    }
        except Exception:
            pass

    # 2. OpenAI Image Generation
    openai_key = (os.environ.get("OPENAI_API_KEY") or "").strip()
    if openai_key:
        url = _endpoint("https", ("api", "openai", "com"), "/v1/images/generations")
        req = urllib.request.Request(
            url,
            data=json.dumps(
                {
                    "model": "dall-e-3",
                    "prompt": prompt,
                    "size": "1024x1024",
                    "response_format": "b64_json",
                }
            ).encode("utf-8"),
            headers={
                "Authorization": f"Bearer {openai_key}",
                "Content-Type": "application/json",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=35) as resp:
                parsed = json.loads(resp.read().decode("utf-8", errors="replace"))
                b64 = parsed["data"][0]["b64_json"]
                return {
                    "ok": True,
                    "provider_used": "openai_dalle3",
                    "image_data_url": f"data:image/png;base64,{b64}",
                }
        except Exception:
            pass

    # 3. Deterministic styled SVG Storyboard Frame fallback (never errors out)
    safe_label = frame_label.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")[:48]
    safe_prompt = prompt.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    line1 = safe_prompt[:64]
    line2 = safe_prompt[64:128]
    line3 = safe_prompt[128:192]
    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#14111F"/>
          <stop offset="55%" stop-color="#0B0B10"/>
          <stop offset="100%" stop-color="#1E1436"/>
        </linearGradient>
      </defs>
      <rect width="800" height="450" fill="url(#bg)"/>
      <rect x="28" y="28" width="744" height="394" rx="18" fill="none" stroke="#8B5CF6" stroke-opacity="0.45" stroke-width="2"/>
      <text x="56" y="84" fill="#C4B5FD" font-family="monospace" font-size="16" font-weight="700">{safe_label}</text>
      <text x="56" y="160" fill="#FAFAFA" font-family="sans-serif" font-size="22" font-weight="700">{line1}</text>
      <text x="56" y="196" fill="#D4D4D8" font-family="sans-serif" font-size="18">{line2}</text>
      <text x="56" y="228" fill="#A1A1AA" font-family="sans-serif" font-size="18">{line3}</text>
      <text x="56" y="388" fill="#A78BFA" font-family="monospace" font-size="13">Tip: Add CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID in backend/.env for free Flux storyboard renders</text>
    </svg>"""
    return {
        "ok": True,
        "provider_used": "svg_wireframe_fallback",
        "image_data_url": f"data:image/svg+xml;base64,{base64.b64encode(svg.encode('utf-8')).decode('ascii')}",
    }


# ---------------------------------------------------------------------------
# Tool Specifications for all 20 AI Studio Arsenal Tools
# ---------------------------------------------------------------------------
TOOL_SPECS: Dict[str, Dict[str, str]] = {
    "reel_teardown": {
        "title": "Frame-by-Frame Reel & Ad Tear-Down",
        "role": "Principal Motion & Paid-Ad Creative Director",
        "instruction": (
            "Analyze the uploaded video frames / ad notes like an agency Creative Director hiring a junior Motion & Paid-Ad Designer. "
            "Critique the 3-second thumb-stop hook, pacing, easing/graph feel, typography legibility, and conversion CTA. "
            "Include timestamped notes (0:00-0:03, mid, end), an honest 0-100 score, and exact plain-English fixes for DaVinci Resolve / After Effects / Figma."
        ),
    },
    "safezone_inspector": {
        "title": "Safe-Zone & Mobile Legibility Inspector",
        "role": "Paid Social Performance Design Lead",
        "instruction": (
            "Inspect the uploaded 9:16 or 4:5 ad frame (or layout notes) for TikTok, Instagram Reels, and YouTube Shorts UI overlays. "
            "Check top status bar, right-side like/comment/share buttons, bottom caption & CTA zone, contrast ratio, and thumb-scroll readability on a 390px phone. "
            "Return an exact 0-100 legibility score and pixel-level layout fixes."
        ),
    },
    "ad_storyboard": {
        "title": "Paid-Ad Hook, Script & Storyboard Generator",
        "role": "Direct-Response Paid-Ad Creative Strategist & Motion Director",
        "instruction": (
            "Generate 3 distinct, scroll-stopping 15-second paid-ad concepts (1: Kinetic Typography Hook, 2: Product Hero Reveal, 3: Problem-to-Payoff UGC/Motion Hybrid). "
            "Include a beat-by-beat 0:00 to 0:15 timeline, exact on-screen text, easing notes, AND populate 'storyboard_prompts' with 3 vivid visual prompts (one per key beat) ready for Cloud Image Generation."
        ),
    },
    "voiceover_sfx": {
        "title": "Commercial Voiceover & SFX Cue Sheet Studio",
        "role": "Commercial Sound Designer & Ad Copywriter",
        "instruction": (
            "Write a tight, natural, high-converting 15s or 30s spoken ad voiceover script (put the clean spoken script in 'voiceover_script' with zero stage directions so TTS reads it cleanly). "
            "Also populate 'sfx_cues' with timestamped sound effects (whooshes, sub-drops, UI clicks, risers, music ducking levels at -14 LUFS) ready to drop into DaVinci Resolve or After Effects."
        ),
    },
    "art_direction": {
        "title": "Art Direction & Motion System Generator",
        "role": "Brand Design Director & Motion Systems Architect",
        "instruction": (
            "Build a complete agency-grade visual + motion design system for the user's brand/vibe. "
            "Populate 'swatches' with 5 cohesive hex colors (name + hex + usage), exact Google Fonts pairings (display + body + mono), "
            "and exact cubic-bezier / spring physics motion curves with duration rules."
        ),
    },
    "showreel_planner": {
        "title": "Showreel Cut & Music Sync Planner",
        "role": "Head of Motion Hiring",
        "instruction": (
            "Sequence the user's clips into an unstoppable 30 to 45 second hiring-manager showreel. "
            "Put the strongest 3-second shot at 0:00 (zero slow logo intro), tell them ruthlessly what to cut, map BPM cut beats, and write a clean 2-second end slate."
        ),
    },
    "ui_visual_critic": {
        "title": "Screenshot-to-Fix Visual Design Critic",
        "role": "Staff Design Engineer & Awwwards Jury Member",
        "instruction": (
            "Inspect the uploaded website/UI screenshot (or code/notes) against top creative agency standards. "
            "Grade spacing rhythm, typography scale, contrast, alignment, and visual polish out of 100. "
            "Provide exact copy-paste Tailwind CSS / CSS fixes in 'code_block'."
        ),
    },
    "motion_code_gen": {
        "title": "GSAP / Motion / Three.js Code Generator",
        "role": "Senior Creative Developer",
        "instruction": (
            "Turn the user's plain-English interaction idea into production-ready React + TypeScript + Tailwind + GSAP / Framer Motion / Three.js code. "
            "MANDATORY: use GPU-only transform/opacity, include gsap.context() cleanup in useLayoutEffect (if GSAP), include prefers-reduced-motion support, and explain how it works in plain English."
        ),
    },
    "bug_debugger": {
        "title": "Plain-English Bug & Error Debugger",
        "role": "Patient Senior Frontend Mentor",
        "instruction": (
            "Explain the user's error or broken code in plain English with zero condescension, pinpoint the exact root cause, "
            "and put the clean fixed code inside 'code_block' plus a 2-step check to prevent it next time."
        ),
    },
    "perf_a11y_audit": {
        "title": "60fps Performance & Accessibility Auditor",
        "role": "Principal Web Performance & Accessibility Engineer",
        "instruction": (
            "Audit the user's React/CSS/JS snippet for layout-thrashing animations (top/left/width/height), missing cleanup, heavy re-renders, "
            "mobile Safari touch/viewport issues, keyboard focus traps, ARIA labels, and prefers-reduced-motion. Give a 0-100 score and exact fixed code."
        ),
    },
    "readme_polish": {
        "title": "GitHub README & Live Demo Polish Generator",
        "role": "Engineering Hiring Manager",
        "instruction": (
            "Turn the user's project notes into a clean, agency-grade GitHub README.md inside 'code_block' with a punchy 1-line pitch, "
            "live demo link slot, tech stack, architecture & 60fps engineering decisions, and local setup instructions."
        ),
    },
    "job_tailor": {
        "title": "Job-Post Tailor Engine (Resume + Cover + DM)",
        "role": "Tech & Creative Recruiting Lead",
        "instruction": (
            "Tailor Alex's application to the pasted job description. Context: Alex has an older animation degree, zero prior W-2 experience in this role, "
            "and prioritizes remote-first, hybrid-second, in-person-last roles. "
            "Generate: (1) 4 tailored resume bullets, (2) a crisp 5-sentence cover note, (3) a 3-sentence cold recruiter DM, and (4) exact ATS keywords to mirror."
        ),
    },
    "portfolio_audit": {
        "title": "Portfolio & GitHub Hiring-Manager Audit",
        "role": "Creative Director & Design Hiring Lead",
        "instruction": (
            "Simulate a real hiring manager spending 15 seconds on Alex's portfolio. Score his 5-second clarity, project order, proof quality, "
            "and remote-readiness from 0 to 100. Give exact copy rewrites for his hero headline and project order."
        ),
    },
    "takehome_sim": {
        "title": "Timed Take-Home Test Simulator & Grader",
        "role": "Hiring Panel Lead",
        "instruction": (
            "If the user asks to generate a brief, create a realistic 90-minute agency paid-ad or creative-dev take-home test with clear deliverables, constraints, and grading rubric. "
            "If the user submits their work/notes/screenshot, grade it strictly out of 100 like a real hiring panel with exact fixes to pass."
        ),
    },
    "cd_revisions": {
        "title": "Picky Creative Director Revision Simulator",
        "role": "Demanding Agency Creative Director",
        "instruction": (
            "Act like a real, busy agency Creative Director reviewing Alex's draft or response. "
            "Give 3 realistic, specific timestamped/visual revision notes, then coach Alex on how to reply professionally in Slack/Loom and execute the revision fast."
        ),
    },
    "outreach_salary": {
        "title": "Loom Pitch, Cold Outreach & Salary Coach",
        "role": "Creative Career Strategist & Negotiation Coach",
        "instruction": (
            "Generate ready-to-send outreach and negotiation assets: (1) a 60-second Loom video walkthrough script, "
            "(2) a warm cold email/LinkedIn DM + Day-3 and Day-7 follow-ups, and (3) exact word-for-word salary/offer negotiation scripts for junior remote/hybrid W-2 roles."
        ),
    },
    "adaptive_plan": {
        "title": "Adaptive Weak-Spot Coach & 60-Min Daily Plan",
        "role": "Personal Career Performance Coach",
        "instruction": (
            "Look at Alex's current track, progress stats, and weak spots, then build a crystal-clear, minute-by-minute 60-minute daily training plan "
            "(Minute 0-15, 15-35, 35-55, 55-60) focused on the highest-leverage gaps holding his candidate score below 100."
        ),
    },
    "story_builder": {
        "title": "Animation-Degree-to-Modern-Hire Story Builder",
        "role": "Executive Interview & Personal Brand Coach",
        "instruction": (
            "Craft Alex's unstoppable narrative turning his older animation degree + zero prior W-2 experience into a huge hiring asset (strong timing/visual foundation + modern hunger + proven portfolio). "
            "Generate: (1) 30-second spoken elevator pitch, (2) 'Why the gap / no prior title?' answer, (3) LinkedIn About section, and (4) remote-first collaboration pitch."
        ),
    },
    "screen_copilot": {
        "title": "Live Screen Co-Pilot (Inspect Any App Window)",
        "role": "Senior Motion Director & Staff Frontend Engineer Co-Pilot",
        "instruction": (
            "Inspect the captured live screen of DaVinci Resolve, After Effects, Figma, VS Code, or the browser. "
            "Identify exactly what the user is looking at right now, spot any layout/timeline/code mistakes visible on screen, "
            "and give clear numbered click-by-click instructions (exact panel, menu, or shortcut) to fix or elevate it immediately."
        ),
    },
    "eye_tracking": {
        "title": "3-Second Recruiter Eye-Tracking Heatmap Predictor",
        "role": "Visual Attention Scientist & Conversion Creative Director",
        "instruction": (
            "Predict exactly where a viewer's or recruiter's eye lands during the first 3 seconds on the uploaded ad, thumbnail, or portfolio screenshot. "
            "Populate 'heatmap_pins' with 4 to 5 fixation points ({x_pct: 0-100, y_pct: 0-100, order: 1..5, label: short 2-3 word target, note: why eye lands here}). "
            "Score visual hierarchy 0-100 and list exact fixes if the eye misses the hero headline or CTA."
        ),
    },
    "easing_translator": {
        "title": "Interactive Easing & Motion Physics Translator",
        "role": "Lead Motion Systems & UI Physics Engineer",
        "instruction": (
            "Translate the user's plain-English motion feel (e.g. 'luxury Swiss watch snap', 'snappy Duolingo button', 'silky Apple modal') into exact production math. "
            "Populate 'easing_spec' with: {name, cubic_bezier (e.g. '0.16, 1, 0.3, 1'), duration_ms (integer 120-900), resolve_ae_influence (e.g. 'Out 20% / In 85%'), "
            "gsap_ease (e.g. 'power4.out'), spring_stiffness (integer), spring_damping (integer), feel_note}. "
            "Also put ready-to-paste CSS + GSAP + Framer Motion snippets in 'code_block'."
        ),
    },
    "competitor_ad_spy": {
        "title": "Competitor Ad Spy & Reverse-Engineer",
        "role": "Performance Creative Strategist",
        "instruction": (
            "Dissect the pasted or screenshotted competitor ad (from Meta Ad Library, TikTok, or YouTube). "
            "Break down its exact 0-3s hook mechanism, pacing beat rhythm, typography & safe-zone layout, psychological trigger, and CTA structure. "
            "Then write a concrete blueprint for how Alex can build a 2x stronger spec upgrade for his portfolio."
        ),
    },
    "case_study_exporter": {
        "title": "1-Click Portfolio Case Study HTML Page Exporter",
        "role": "Award-Winning Portfolio Designer & Frontend Developer",
        "instruction": (
            "Turn the user's project notes into a complete, standalone, mobile-responsive, dark-mode editorial HTML5 case study page (with inline CSS, crisp typography, hero metrics, role/tools bar, problem-solution breakdown, and CTA) inside 'case_study_html'. "
            "Make sure the HTML is clean, self-contained, and ready to open in any browser or deploy straight to Vercel."
        ),
    },
    "eye_trainer_game": {
        "title": "Daily Pro vs. Amateur Visual Eye-Trainer Game",
        "role": "Creative Director & Design Taste Coach",
        "instruction": (
            "Create 4 crisp, practical 'Spot the Pro vs. Amateur Choice' visual/motion/UI craft challenges tailored to the user's active track. "
            "Populate 'eye_trainer_questions' with 4 objects: {scenario: string, option_a: string, option_b: string, pro_choice: 'A' or 'B', explanation: concise why hiring managers choose this}. "
            "Vary pro_choice across A and B so it feels like a real interactive test."
        ),
    },
    "agency_brief_gen": {
        "title": "Fake-Agency Ticket & Client Brief Generator",
        "role": "Agency Producer & Creative Operations Lead",
        "instruction": (
            "Generate a hyper-realistic Jira/Linear/Slack client production ticket for Alex's active track. "
            "Include: Brand Name & Product, Target Audience, Exact Deliverables (sizes/fps/breakpoints), Brand Constraints, Hard Deadline, and 2 realistic 'gotcha' client notes so Alex practices real agency execution."
        ),
    },
    "async_remote_sim": {
        "title": "Async Remote-Team Simulator (Slack, Loom & Figma)",
        "role": "Remote Design Director & Team Lead",
        "instruction": (
            "Simulate a realistic remote-work Slack/Loom/Figma handoff situation (or critique the user's draft Slack message). "
            "Show the exact messy teammate/client ping, then coach Alex on writing a concise, senior-level async update with clear status, blocker, Loom timestamp, and next ETA."
        ),
    },
    "deep_lesson_explainer": {
        "title": "Infinite Deep-Dive Lesson Explainer & Custom Drill Builder",
        "role": "Master Mentor Teaching Complete Beginners From Zero",
        "instruction": (
            "Explain any confusing motion, design, or coding concept from absolute zero using plain English, a vivid everyday analogy, "
            "a step-by-step mental model, exact software/code examples, and a custom 15-minute hands-on practice drill."
        ),
    },
    "ats_scanner": {
        "title": "Resume ATS Keyword Scanner (0-100 Match)",
        "role": "Technical & Creative Recruiting ATS Specialist",
        "instruction": (
            "Compare the user's resume/profile against the target job description. "
            "Return an exact 0-100 ATS match 'score', populate 'missing_keywords' with 6 to 12 exact high-value keywords missing from the resume, "
            "and provide ready-to-paste upgraded resume bullets in 'copy_blocks' that naturally weave those keywords in without lying."
        ),
    },
    "recruiter_redflag": {
        "title": "Recruiter BS & Junior Red-Flag Detector",
        "role": "Veteran Hiring Advocate & Career Strategist",
        "instruction": (
            "Analyze the pasted job listing, recruiter message, or unpaid take-home test request for hidden red flags: "
            "free spec-work exploitation, unrealistic unicorn requirements, ghost-job signs, lowball compensation traps, or fake remote bait-and-switch. "
            "Give a 0-100 Legitimacy Score and a polite, confident reply script in 'copy_blocks' to protect Alex's time."
        ),
    },
    "job_gap_fixer": {
        "title": "Job Description Gap Fixer (Exact Lessons, Exercises & Portfolio Fixes)",
        "role": "Principal Hiring Manager, Curriculum Architect & Career Strategist",
        "instruction": (
            "The user pasted a real job description they are applying for. Analyze EVERY requirement, tool, metric, industry nuance, and buzzword in the job post. "
            "Map their exact holes against GMNI PRSM's curriculum and return a crystal-clear, zero-assumed-knowledge fix blueprint: "
            "(1) Score their baseline readiness 0-100 and identify the exact industry (e.g., D2C Paid Ads, SaaS/AI, Gaming, Fintech, HealthTech, Agency). "
            "(2) In 'missing_keywords', list 8 to 14 exact skills, tools, or industry terms from the job post. "
            "(3) In 'sections', include 4 concrete sections: "
            "Section 1 'Plain-English Decoder for Every Buzzword in This Job Post' (explain every niche term as if they know nothing), "
            "Section 2 'Exact GMNI PRSM Lessons to Study / Re-Drill' (name the exact lesson IDs like m-1-3, m-2-1, m-4-2, m-5-2 or cd-3-1, cd-3-2, cd-4-1, cd-5-2, cd-6-1 and why each closes a hole in this job), "
            "Section 3 'Custom Hands-On Exercises Built Specifically for This Job' (3 concrete 30-60 min drills tailored to this company's industry and tools), "
            "Section 4 'Exact Portfolio & Showreel Hole Fixes' (specific edits/additions to their portfolio pieces so this hiring manager says yes in 15 seconds). "
            "(4) In 'copy_blocks', include tailored Resume Bullets and a 4-line Recruiter DM tailored to this exact job post."
        ),
    },
    "proof_of_work_post": {
        "title": "Proof-of-Work LinkedIn & X Post Generator",
        "role": "Creative Personal Brand & Inbound Hiring Strategist",
        "instruction": (
            "Turn the user's finished clip, UI widget, or lesson build into high-signal, non-cringe builder posts that attract remote recruiters and agency founders. "
            "Put 3 ready-to-post versions inside 'copy_blocks': (1) Punchy X/Twitter build-in-public post, (2) High-trust LinkedIn breakdown post, and (3) Short Loom/DM share blurb."
        ),
    },
}


@timed_engine("run_arsenal_tool")
def run_arsenal_tool(payload: Dict[str, Any]) -> Dict[str, Any]:
    tool_id = str(payload.get("tool_id") or "ad_storyboard").strip()
    module = str(payload.get("module") or "motion").strip()
    user_input = str(payload.get("user_input") or "").strip()
    secondary_input = str(payload.get("secondary_input") or "").strip()
    option_value = str(payload.get("option_value") or "").strip()
    images_base64 = payload.get("images_base64") or []
    if not isinstance(images_base64, list):
        images_base64 = []

    spec = TOOL_SPECS.get(tool_id) or TOOL_SPECS["ad_storyboard"]
    track_label = "Motion & Paid-Ad Designer" if module == "motion" else "Creative Developer"

    system_prompt = (
        f"You are a {spec['role']} inside 'GMNI PRSM Design/Developer Mastery Accelerator'.\n"
        f"Target Candidate: Alex (older animation degree, zero prior W-2 experience, targeting Remote-First, Hybrid-Second, In-Person-Last roles as a {track_label}).\n"
        f"Tool: {spec['title']}\n"
        f"Mission: {spec['instruction']}\n\n"
        "OUTPUT FORMAT: Return STRICT valid JSON only (no markdown fences) with these keys:\n"
        "- headline (string: crisp, motivating headline)\n"
        "- score (integer 0-100 or null if not a grading tool)\n"
        "- summary (string: 2-3 clear plain-English sentences)\n"
        "- sections (array of 2 to 4 objects: {title: string, items: array of concise actionable strings})\n"
        "- code_block (string or null: clean copy-paste code, CSS, or README if relevant)\n"
        "- copy_blocks (array of 0 to 3 objects: {label: string, text: string} for ready-to-copy scripts/DMs/bullets)\n"
        "- swatches (array of 0 to 5 objects: {name: string, hex: string, usage: string} for color palettes)\n"
        "- storyboard_prompts (array of 0 to 3 objects: {frame_label: string, prompt: string} for visual storyboard frames)\n"
        "- voiceover_script (string or null: clean spoken script ready for TTS)\n"
        "- sfx_cues (array of 0 to 6 objects: {time: string, sound: string, purpose: string})\n"
        "- easing_spec (object or null: {name, cubic_bezier, duration_ms, resolve_ae_influence, gsap_ease, spring_stiffness, spring_damping, feel_note} when tool is easing_translator)\n"
        "- heatmap_pins (array of 0 to 5 objects: {x_pct, y_pct, order, label, note} when tool is eye_tracking)\n"
        "- missing_keywords (array of strings when tool is ats_scanner)\n"
        "- case_study_html (string or null: complete standalone HTML5 page when tool is case_study_exporter)\n"
        "- eye_trainer_questions (array of 0 to 4 objects: {scenario, option_a, option_b, pro_choice, explanation} when tool is eye_trainer_game)\n"
        "- next_move (string: 1 concrete 5-minute action Alex should do right now)\n"
        "Keep language clear, beginner-friendly, zero fluff, zero em-dashes."
    )

    user_prompt = (
        f"Active Track: {track_label}\n"
        f"Mode / Option: {option_value or 'Standard'}\n"
        f"Primary Input:\n{user_input or 'Give me a complete, practical starter output for my current track.'}\n"
    )
    if secondary_input:
        user_prompt += f"\nAdditional Context / Code / Notes:\n{secondary_input}\n"
    if images_base64:
        user_prompt += f"\nAttached Visual Frames/Screenshots: {len(images_base64)} image(s) attached. Inspect them directly and reference specific visual details you see.\n"

    parsed: Optional[Dict[str, Any]] = None
    provider_used = "hard_fallback"

    if images_base64:
        parsed, v_prov = _call_gemini_multi_vision_json(system_prompt, user_prompt, images_base64)
        if parsed:
            provider_used = v_prov

    if not parsed:
        raw, prov, _attempts = run_llm_chain_text(
            [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            json_mode=True,
            prefer_cloud=True,
        )
        provider_used = prov
        if raw:
            try:
                candidate = json.loads(_strip_json_fences(raw))
                if isinstance(candidate, dict):
                    parsed = candidate
            except Exception:
                parsed = None

    if parsed:
        def _clean_str_list(val: Any) -> List[str]:
            if isinstance(val, list):
                return [str(x).strip() for x in val if x is not None and str(x).strip()]
            if isinstance(val, str) and val.strip():
                return [val.strip()]
            return []

        clean_sections: List[Dict[str, Any]] = []
        if isinstance(parsed.get("sections"), list):
            for sec in parsed["sections"]:
                if isinstance(sec, dict):
                    clean_sections.append(
                        {
                            "title": str(sec.get("title") or "Action Plan").strip(),
                            "items": _clean_str_list(sec.get("items")),
                        }
                    )

        clean_copy_blocks: List[Dict[str, str]] = []
        if isinstance(parsed.get("copy_blocks"), list):
            for cb in parsed["copy_blocks"]:
                if isinstance(cb, dict) and str(cb.get("text") or "").strip():
                    clean_copy_blocks.append(
                        {
                            "label": str(cb.get("label") or "Copy Block").strip(),
                            "text": str(cb.get("text") or "").strip(),
                        }
                    )

        clean_swatches: List[Dict[str, str]] = []
        if isinstance(parsed.get("swatches"), list):
            for sw in parsed["swatches"][:8]:
                if isinstance(sw, dict) and str(sw.get("hex") or "").strip():
                    clean_swatches.append(
                        {
                            "name": str(sw.get("name") or "Color").strip(),
                            "hex": str(sw.get("hex") or "#8B5CF6").strip(),
                            "usage": str(sw.get("usage") or "").strip(),
                        }
                    )

        clean_storyboards: List[Dict[str, str]] = []
        if isinstance(parsed.get("storyboard_prompts"), list):
            for sp in parsed["storyboard_prompts"][:6]:
                if isinstance(sp, dict) and str(sp.get("prompt") or "").strip():
                    clean_storyboards.append(
                        {
                            "frame_label": str(sp.get("frame_label") or "Storyboard Frame").strip(),
                            "prompt": str(sp.get("prompt") or "").strip(),
                        }
                    )

        clean_sfx: List[Dict[str, str]] = []
        if isinstance(parsed.get("sfx_cues"), list):
            for cue in parsed["sfx_cues"][:10]:
                if isinstance(cue, dict) and str(cue.get("sound") or "").strip():
                    clean_sfx.append(
                        {
                            "time": str(cue.get("time") or "0:00").strip(),
                            "sound": str(cue.get("sound") or "").strip(),
                            "purpose": str(cue.get("purpose") or "").strip(),
                        }
                    )

        clean_pins: List[Dict[str, Any]] = []
        if isinstance(parsed.get("heatmap_pins"), list):
            for idx, pin in enumerate(parsed["heatmap_pins"][:6]):
                if isinstance(pin, dict):
                    try:
                        xp = float(pin.get("x_pct", 50))
                        yp = float(pin.get("y_pct", 50))
                        ord_n = int(pin.get("order", idx + 1))
                    except Exception:
                        xp, yp, ord_n = 50.0, 50.0, idx + 1
                    clean_pins.append(
                        {
                            "x_pct": max(0.0, min(100.0, xp)),
                            "y_pct": max(0.0, min(100.0, yp)),
                            "order": ord_n,
                            "label": str(pin.get("label") or f"Target {idx + 1}").strip(),
                            "note": str(pin.get("note") or "").strip(),
                        }
                    )

        clean_eye_qs: List[Dict[str, str]] = []
        if isinstance(parsed.get("eye_trainer_questions"), list):
            for q in parsed["eye_trainer_questions"][:6]:
                if isinstance(q, dict) and q.get("scenario"):
                    pc = str(q.get("pro_choice") or "A").strip().upper()
                    clean_eye_qs.append(
                        {
                            "scenario": str(q.get("scenario") or "").strip(),
                            "option_a": str(q.get("option_a") or "").strip(),
                            "option_b": str(q.get("option_b") or "").strip(),
                            "pro_choice": "B" if pc.startswith("B") else "A",
                            "explanation": str(q.get("explanation") or "").strip(),
                        }
                    )

        raw_easing = parsed.get("easing_spec")
        clean_easing = None
        if isinstance(raw_easing, dict) and raw_easing.get("cubic_bezier"):
            try:
                dur = int(raw_easing.get("duration_ms", 420))
                stiff = int(raw_easing.get("spring_stiffness", 380))
                damp = int(raw_easing.get("spring_damping", 32))
            except Exception:
                dur, stiff, damp = 420, 380, 32
            clean_easing = {
                "name": str(raw_easing.get("name") or "Custom Curve").strip(),
                "cubic_bezier": str(raw_easing.get("cubic_bezier") or "0.16, 1, 0.3, 1").strip(),
                "duration_ms": max(80, min(2500, dur)),
                "resolve_ae_influence": str(raw_easing.get("resolve_ae_influence") or "Outgoing 20% / Incoming 85%").strip(),
                "gsap_ease": str(raw_easing.get("gsap_ease") or "expo.out").strip(),
                "spring_stiffness": stiff,
                "spring_damping": damp,
                "feel_note": str(raw_easing.get("feel_note") or "").strip(),
            }

        raw_score = parsed.get("score")
        clean_score = None
        if isinstance(raw_score, (int, float)) and not isinstance(raw_score, bool):
            clean_score = max(0, min(100, int(round(raw_score))))

        return {
            "ok": True,
            "tool_id": tool_id,
            "provider_used": provider_used,
            "headline": str(parsed.get("headline") or spec["title"]),
            "score": clean_score,
            "summary": str(parsed.get("summary") or ""),
            "sections": clean_sections,
            "code_block": parsed.get("code_block") if isinstance(parsed.get("code_block"), str) else None,
            "copy_blocks": clean_copy_blocks,
            "swatches": clean_swatches,
            "storyboard_prompts": clean_storyboards,
            "voiceover_script": parsed.get("voiceover_script") if isinstance(parsed.get("voiceover_script"), str) else None,
            "sfx_cues": clean_sfx,
            "easing_spec": clean_easing,
            "heatmap_pins": clean_pins,
            "missing_keywords": _clean_str_list(parsed.get("missing_keywords")),
            "case_study_html": parsed.get("case_study_html") if isinstance(parsed.get("case_study_html"), str) else None,
            "eye_trainer_questions": clean_eye_qs,
            "next_move": str(parsed.get("next_move") or "Apply the top item right now and re-test."),
        }

    # Smart deterministic offline Job Description Gap Fixer
    if tool_id == "job_gap_fixer":
        jd_lower = (user_input + " " + secondary_input).lower()
        detected_industry = "D2C E-Commerce & Performance Paid Ads"
        if any(k in jd_lower for k in ("fintech", "bank", "crypto", "trading", "payment", "stripe", "finance")):
            detected_industry = "Fintech & Financial Products"
        elif any(k in jd_lower for k in ("health", "medical", "hipaa", "wellness", "clinic", "patient")):
            detected_industry = "HealthTech & Wellness"
        elif any(k in jd_lower for k in ("game", "gaming", "esports", "unreal", "unity", "trailer", "twitch")):
            detected_industry = "Gaming & Interactive Entertainment"
        elif any(k in jd_lower for k in ("agency", "studio", "client", "pitch", "awwwards", "brand identity")):
            detected_industry = "Creative Agency & Brand Studio"
        elif any(k in jd_lower for k in ("saas", "b2b", "ai ", "software", "dashboard", "product launch")):
            detected_industry = "SaaS, B2B Tech & AI Products"

        if module == "motion":
            checks = [
                ("hook rate", "m-2-1 (Paid Social Ads & Performance Metrics)", "Hook Rate / Hold Rate / CTR / ROAS", "Record 3 different 0-3s opening hooks for one 15s 9:16 ad and annotate which metric each hook targets."),
                ("roas", "m-2-1 (Paid Social Ads & Performance Metrics)", "ROAS & CPA/CAC Diagnostics", "Write a 3-line metric diagnosis under your ad piece explaining how your pacing improves Hold Rate and CTR."),
                ("rive", "m-4-2 (Rive State Machines & Data Binding)", "Rive Interactive State Machines & Data Binding", "Build a 2-state interactive Rive button/card (.riv under 100KB) with hover + click transitions."),
                ("lottie", "m-4-1 (Lottie & dotLottie Export)", "dotLottie (.lottie) & UI Micro-Motion", "Export a clean 60fps vector icon loop as .lottie under 40KB and verify it in LottieFiles preview."),
                ("after effects", "m-1-3 (Speed Graph vs. Value Graph) & m-3-1 (Rigs & Expressions)", "After Effects Speed/Value Graphs & Expressions", "Rebuild one headline reveal using 85% incoming Speed Graph influence and a clean overshoot expression."),
                ("3d", "m-5-1 (ProRes 4444 & Studio 3D Pipeline)", "3D Product Motion (Blender / C4D MoGraph & EXR)", "Composite a 5-second 3D product hero spin with clean alpha shadow onto a 9:16 paid ad plate."),
                ("ai", "m-5-2 (2026 AI Paid-Ad Production Stack)", "AI Video Hybrids (Veo 3.1 / Kling / Runway / ElevenLabs)", "Produce a 15s hybrid ad combining AI B-roll plates (1.5-2.5s cuts) with crisp manual kinetic typography."),
                ("figma", "m-1-2 (Typography & Figma-to-Motion Prep)", "Figma Auto-Layout & Clean Layer Prep", "Prep a 3-frame static ad in Figma with named layers, safe zones, and 1-click handoff to motion."),
                ("sound", "m-2-2 (Commercial Sound Design & -14 LUFS)", "Commercial SFX & -14 LUFS Mixing", "Layer 5 subtle SFX cues (whoosh, click, riser, hit) under your 15s ad and normalize loudness to -14 LUFS."),
            ]
        else:
            checks = [
                ("gsap", "cd-3-1 (GSAP, useGSAP & CSS View Transitions)", "GSAP ScrollTrigger & useGSAP() Cleanup", "Build a scroll-pinned feature section using useGSAP() with zero StrictMode glitches and 60fps GPU transforms."),
                ("framer", "cd-3-2 (Motion / motion/react & LazyMotion)", "Motion (motion/react) & Spring Physics", "Build a tactile spring modal + shared layoutId tab bar wrapped in LazyMotion (~6KB shell)."),
                ("three", "cd-4-1 (Three.js, R3F, WebGPU & Draw Calls)", "Three.js / R3F (<100 Draw Calls, KTX2, InstancedMesh)", "Optimize a 3D hero canvas to <100 draw calls with Draco/KTX2 compression and graceful mobile fallback."),
                ("webgl", "cd-4-1 (Three.js, R3F, WebGPU & Draw Calls)", "WebGL / WebGPU & Shaders", "Ship a lightweight custom fragment shader background capped at dpr={[1, 2]} with prefers-reduced-motion pause."),
                ("next", "cd-3-2 (Next.js App Router & Hydration)", "Next.js App Router, 'use client' & Hydration Safety", "Split a page into Server Component data wrapper + lean 'use client' animated island with zero hydration warnings."),
                ("storybook", "cd-5-2 (Design Systems, Motion Tokens & Storybook)", "Design Systems, Motion Tokens & Storybook", "Document 3 reusable interactive UI components with motion tokens (duration/easing vars) and variant props."),
                ("accessibility", "cd-5-1 (60fps Performance & WCAG Accessibility)", "WCAG Accessibility, Keyboard Focus & Reduced Motion", "Audit your flagship site with keyboard Tab only and wire prefers-reduced-motion fallbacks on every animation."),
                ("tailwind", "cd-1-2 (Modern CSS, Tailwind & Fluid Layouts)", "Tailwind CSS & Responsive 390px-1440px Craft", "Refine your portfolio hero with clamp() fluid typography and concentric border radii across mobile & desktop."),
            ]

        matched_lessons = []
        matched_keywords = []
        custom_drills = []
        for kw, lesson_ref, skill_label, drill in checks:
            if kw in jd_lower:
                matched_lessons.append(f"{lesson_ref}: Closes the '{skill_label}' requirement directly called out in this job post.")
                matched_keywords.append(skill_label)
                custom_drills.append(drill)

        if not matched_lessons:
            matched_lessons = [
                f"{checks[0][1]}: Core hiring-manager baseline for {detected_industry}.",
                f"{checks[1][1]}: Directly proves commercial readiness for this role.",
                f"{checks[2][1]}: High-signal differentiator for first-time remote applicants.",
            ]
            matched_keywords = [c[2] for c in checks[:6]]
            custom_drills = [c[3] for c in checks[:3]]

        return {
            "ok": True,
            "tool_id": tool_id,
            "provider_used": "job_gap_smart_matcher",
            "headline": f"Custom Job Fix Blueprint · {detected_industry}",
            "score": min(94, 62 + len(matched_keywords) * 4),
            "summary": (
                f"Detected target industry: {detected_industry}. Here is the exact map of every hole between this job post "
                "and your current portfolio, paired with the exact GMNI PRSM lessons, custom exercises, and portfolio tweaks to close them fast."
            ),
            "sections": [
                {
                    "title": "1. Exact GMNI PRSM Lessons to Study / Re-Drill Right Now",
                    "items": matched_lessons[:5],
                },
                {
                    "title": "2. Custom Hands-On Exercises Built Specifically for This Job",
                    "items": custom_drills[:4],
                },
                {
                    "title": "3. Exact Portfolio & Showreel Hole Fixes",
                    "items": [
                        f"Reorder your portfolio so the piece closest to {detected_industry} sits in Position #1 (visible in 3 seconds with zero scrolling).",
                        "Add a 2-line Role + Tools + Business Goal badge under every project (explicitly label Spec vs. Paid work).",
                        "Record a 45-second Loom or muted autoplay clip proving you can ship one micro-asset in this exact company's visual style.",
                    ],
                },
            ],
            "code_block": None,
            "copy_blocks": [
                {
                    "label": "Tailored Recruiter / Hiring Manager DM",
                    "text": (
                        f"Hi! Saw your opening for this {track_label} role in {detected_industry}. "
                        "I come from an animation background and built a modern commercial portfolio focused specifically on the exact workflows in your JD. "
                        "I put together a quick 10-second spec sample tailored to your brand here: [Link]. Would love to share a 60s walkthrough!"
                    ),
                }
            ],
            "swatches": [],
            "storyboard_prompts": [],
            "voiceover_script": None,
            "sfx_cues": [],
            "easing_spec": None,
            "heatmap_pins": [],
            "missing_keywords": matched_keywords[:10],
            "case_study_html": None,
            "eye_trainer_questions": [],
            "next_move": f"Open the first recommended lesson above, complete its 15-minute drill, and put that tailored {detected_industry} proof at the top of your portfolio.",
        }

    # Deterministic structured fallback so the tool NEVER crashes even offline
    fallback_html = (
        "<!doctype html><html lang='en'><head><meta charset='utf-8'/>"
        "<meta name='viewport' content='width=device-width,initial-scale=1'/>"
        "<title>Portfolio Case Study</title>"
        "<style>body{margin:0;background:#0b0b10;color:#fafafa;font-family:system-ui,sans-serif;line-height:1.6;padding:48px 24px}"
        ".wrap{max-width:860px;margin:0 auto}.badge{display:inline-block;padding:6px 12px;border-radius:999px;background:rgba(139,92,246,.2);color:#c4b5fd;font-size:12px;font-weight:700;text-transform:uppercase}"
        "h1{font-size:clamp(2rem,5vw,3.5rem);line-height:1.05;margin:16px 0}.card{background:#151520;border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:24px;margin-top:20px}</style>"
        "</head><body><div class='wrap'><span class='badge'>Portfolio Case Study</span>"
        f"<h1>{user_input[:60] or 'Commercial Motion & Interactive Build'}</h1>"
        "<div class='card'><h2>Role &amp; Stack</h2><p>Design, Motion, and Production Delivery tailored for remote commercial teams.</p></div>"
        "<div class='card'><h2>Problem &amp; Execution</h2><p>Engineered a clean, high-contrast commercial deliverable with 60fps discipline and mobile-safe hierarchy.</p></div>"
        "</div></body></html>"
        if tool_id == "case_study_exporter"
        else None
    )

    return {
        "ok": True,
        "tool_id": tool_id,
        "provider_used": "studio_fallback",
        "headline": f"{spec['title']} Ready",
        "score": 86 if tool_id in ("reel_teardown", "safezone_inspector", "ui_visual_critic", "perf_a11y_audit", "portfolio_audit", "eye_tracking", "ats_scanner", "recruiter_redflag") else None,
        "summary": (
            f"Built an instant action plan for {spec['title']} on your {track_label} track. "
            "Add your cloud API keys in backend/.env for live Vision & LLM analysis."
        ),
        "sections": [
            {
                "title": "Immediate Upgrades to Hit 100/100",
                "items": [
                    "Lead with your strongest visual hook in the first 1.5 seconds with zero dead fade-in.",
                    "Check mobile 390px readability and keep headlines inside platform safe zones.",
                    "Use one unified easing feel (snappy out, smooth settle) and verify 60fps playback.",
                ],
            },
            {
                "title": "Hiring-Manager Proof Checklist",
                "items": [
                    "Include a 3-line summary stating your exact role, tools used, and what problem you solved.",
                    "Attach a direct playable link or live Vercel URL so recruiters never have to download files.",
                ],
            },
        ],
        "code_block": (
            "useLayoutEffect(() => {\n"
            "  const ctx = gsap.context(() => {\n"
            "    gsap.from('.hero-item', { y: 24, opacity: 0, duration: 0.7, ease: 'power3.out', stagger: 0.08 });\n"
            "  }, rootRef);\n"
            "  return () => ctx.revert();\n"
            "}, []);"
            if module == "creative_dev" or tool_id == "easing_translator"
            else None
        ),
        "copy_blocks": [
            {
                "label": "3-Sentence Recruiter Pitch",
                "text": (
                    f"Hi! I'm Alex, a {track_label} with an animation degree background focused on high-craft, remote-ready production work. "
                    "I built a modern portfolio from scratch proving real commercial execution rather than relying on templates. "
                    "Here is a 60-second breakdown of my strongest piece relevant to your team."
                ),
            }
        ],
        "swatches": [
            {"name": "Obsidian Base", "hex": "#0B0B10", "usage": "Primary background"},
            {"name": "Electric Violet", "hex": "#8B5CF6", "usage": "Primary accent & CTA"},
            {"name": "Soft Lavender", "hex": "#C4B5FD", "usage": "Highlights & active states"},
            {"name": "Crisp Chalk", "hex": "#FAFAFA", "usage": "Primary headlines"},
            {"name": "Muted Zinc", "hex": "#A1A1AA", "usage": "Secondary body copy"},
        ]
        if tool_id == "art_direction"
        else [],
        "storyboard_prompts": [
            {"frame_label": "Frame 1 (0:00-0:03 Hook)", "prompt": "Bold minimalist dark studio product hero reveal with crisp kinetic typography and purple rim light"},
            {"frame_label": "Frame 2 (0:03-0:10 Payoff)", "prompt": "Dynamic close-up motion shot highlighting core product feature with clean UI callout"},
            {"frame_label": "Frame 3 (0:10-0:15 CTA)", "prompt": "Clean centered brand lockup and bold call-to-action button inside 9:16 mobile safe zone"},
        ]
        if tool_id == "ad_storyboard"
        else [],
        "voiceover_script": (
            "Stop scrolling for three seconds. Most designs look fine until you see them move with real timing and polish. "
            "Built for instant attention, zero clutter, and pure conversion. Tap below to see it live."
            if tool_id == "voiceover_sfx"
            else None
        ),
        "sfx_cues": [
            {"time": "0:00.0", "sound": "Soft sub-bass hit + crisp whoosh", "purpose": "Immediate thumb-stop hook"},
            {"time": "0:03.2", "sound": "Clean tactile UI click", "purpose": "Highlight feature callout"},
            {"time": "0:12.0", "sound": "Gentle riser into soft chime", "purpose": "Final CTA lockup"},
        ]
        if tool_id == "voiceover_sfx"
        else [],
        "easing_spec": {
            "name": "Luxury Commercial Snap-In",
            "cubic_bezier": "0.16, 1, 0.3, 1",
            "duration_ms": 420,
            "resolve_ae_influence": "Outgoing 20% / Incoming 85%",
            "gsap_ease": "expo.out",
            "spring_stiffness": 380,
            "spring_damping": 32,
            "feel_note": "Explosive launch that glides magnetically into place with zero wobble.",
        }
        if tool_id == "easing_translator"
        else None,
        "heatmap_pins": [
            {"x_pct": 50, "y_pct": 32, "order": 1, "label": "Hero Headline", "note": "First 0.4s eye anchor due to scale & contrast"},
            {"x_pct": 50, "y_pct": 58, "order": 2, "label": "Hero Visual", "note": "Secondary focus at 1.1s"},
            {"x_pct": 50, "y_pct": 78, "order": 3, "label": "Primary CTA", "note": "Final conversion landing zone around 2.2s"},
        ]
        if tool_id == "eye_tracking"
        else [],
        "missing_keywords": (
            ["9:16 Safe Zones", "Paid Social Hooks", "DaVinci Resolve", "Rive State Machines", "60fps UI Motion", "-14 LUFS Audio"]
            if tool_id == "ats_scanner"
            else []
        ),
        "case_study_html": fallback_html,
        "eye_trainer_questions": [
            {
                "scenario": "Opening 0:00-0:02 of a 9:16 Paid Social Ad",
                "option_a": "Fade in brand logo from black over 2 seconds before showing the product.",
                "option_b": "Open mid-motion on Frame 1 with the product hero and a crisp 4-word benefit headline inside the safe zone.",
                "pro_choice": "B",
                "explanation": "Paid media buyers judge 3-second thumb-stop rate. Slow black fades lose 70% of scrollers before the ad even starts.",
            },
            {
                "scenario": "Animating a React hero headline on scroll",
                "option_a": "Animate CSS `transform: translateY()` and `opacity` wrapped in `gsap.context()` with `ctx.revert()` cleanup.",
                "option_b": "Animate CSS `margin-top` and `height` inside a plain `useEffect` without cleanup.",
                "pro_choice": "A",
                "explanation": "`transform` and `opacity` run on the GPU at 60fps without triggering layout recalculations, and `ctx.revert()` prevents StrictMode leaks.",
            },
            {
                "scenario": "Card Corner Radius Inside a Rounded Container",
                "option_a": "Outer card radius 24px, padding 8px, inner button radius 24px.",
                "option_b": "Outer card radius 24px, padding 8px, inner button radius 16px (Outer - Padding).",
                "pro_choice": "B",
                "explanation": "Concentric radii (`Inner = Outer - Padding`) create parallel optical curves that immediately look like Apple/Linear craft.",
            },
        ]
        if tool_id == "eye_trainer_game"
        else [],
        "next_move": "Pick one concrete upgrade from the list above, apply it in 5 minutes, and re-run this tool.",
    }

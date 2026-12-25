#!/usr/bin/env python3
"""
One-time Gemini Leda voice conditioning state exporter for Kyutai Pocket TTS.

Reads  : backend/bundled_tts/leda_ref.wav
Writes : backend/bundled_tts/leda_voice.safetensors

Once exported, GMNI PRSM loads the pre-computed KV conditioning state directly
from disk on startup (zero re-encoding, zero API calls, 100% offline CPU).
"""
from __future__ import annotations

import sys
import time
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
BUNDLED_DIR = BACKEND_DIR / "bundled_tts"
REF_WAV = BUNDLED_DIR / "leda_ref.wav"
OUT_SAFETENSORS = BUNDLED_DIR / "leda_voice.safetensors"


def _is_gated_hf_error(exc: BaseException) -> bool:
    msg = str(exc).lower()
    return any(
        needle in msg
        for needle in (
            "gated",
            "401",
            "403",
            "restricted",
            "authorized",
            "not logged in",
            "accept",
            "access to model",
            "voice cloning",
        )
    )


def main() -> int:
    if not REF_WAV.is_file():
        print(f"ERROR: Reference audio missing at {REF_WAV}")
        return 1

    try:
        from pocket_tts import TTSModel, export_model_state  # type: ignore
    except Exception as exc:
        print(f"ERROR: pocket-tts is not installed in this Python environment ({exc}).")
        print("Install with: backend/.venv/bin/pip install pocket-tts scipy --extra-index-url https://download.pytorch.org/whl/cpu")
        return 1

    print(f"[Pocket TTS] Loading CPU model and extracting voice state from {REF_WAV.name}...")
    t0 = time.perf_counter()
    try:
        model = TTSModel.load_model()
        voice_state = model.get_state_for_audio_prompt(str(REF_WAV))
    except Exception as exc:
        if _is_gated_hf_error(exc):
            print(
                "Gated Hugging Face repo detected: accept terms at "
                "https://huggingface.co/kyutai/pocket-tts and run: "
                "backend/.venv/bin/hf auth login"
            )
            return 2
        print(f"ERROR while loading Pocket TTS or extracting voice state: {exc}")
        return 1

    OUT_SAFETENSORS.parent.mkdir(parents=True, exist_ok=True)
    export_model_state(voice_state, str(OUT_SAFETENSORS))
    elapsed = time.perf_counter() - t0
    size_mb = OUT_SAFETENSORS.stat().st_size / (1024 * 1024)
    print(f"[Pocket TTS] Saved {OUT_SAFETENSORS} ({size_mb:.2f} MB) in {elapsed:.1f}s!")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

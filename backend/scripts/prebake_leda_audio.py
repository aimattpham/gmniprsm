#!/usr/bin/env python3
"""
Resumable Gemini Leda Pre-Bake Audio Script for GMNI PRSM.

Parses all static readable text blocks across:
  - frontend/src/data/deepLessonsMotion.ts
  - frontend/src/data/deepLessonsCreativeDev.ts
  - frontend/src/data/groundUpMotion.ts
  - frontend/src/data/groundUpCreativeDev.ts
  - frontend/src/data/motionCurriculum.ts
  - frontend/src/data/creativeDevCurriculum.ts
  - frontend/src/data/careerWisdom.ts
  - frontend/src/data/glossaryAndTools.ts
  - frontend/src/data/industryPlaybooks.ts
  - frontend/src/components/AfterEffectsVisualGuide.tsx

Applies the exact same spoken normalization (useAutoRead.ts), chunking
(voicePlayer.ts), clipping ([:1600]), and SHA-256 cache key
(`v5_cute_anime_girl:<clipped>`) used at runtime in backend/app/ai_arsenal_engine.py.

Usage:
  python3 backend/scripts/prebake_leda_audio.py --dry-run
  python3 backend/scripts/prebake_leda_audio.py
  python3 backend/scripts/prebake_leda_audio.py --limit 25 --delay 6.5
"""
from __future__ import annotations

import argparse
import base64
import datetime
import json
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

SCRIPT_DIR = Path(__file__).resolve().parent
BACKEND_DIR = SCRIPT_DIR.parent
ROOT_DIR = BACKEND_DIR.parent
FRONTEND_SRC = ROOT_DIR / "frontend" / "src"
DATA_DIR = FRONTEND_SRC / "data"
OUTPUT_DIR = BACKEND_DIR / "bundled_tts" / "leda"
MANIFEST_PATH = OUTPUT_DIR / "manifest.json"

sys.path.insert(0, str(BACKEND_DIR))

from app.ai_arsenal_engine import _pcm16_to_wav_bytes, _tts_cache_key  # noqa: E402
from app.ai_engine import gemini_auth_headers, gemini_generate_url  # noqa: E402

FIRST_CHUNK_MAX = 130
NEXT_CHUNK_MAX = 200
MAX_CHUNKS = 10
VOICE_PLAYER_MAX_CHARS = 1400
BACKEND_CLIP_MAX_CHARS = 1600
ESTIMATED_MP3_BYTES_PER_CHAR = 330  # ~48kbps mono MP3 (~6KB/sec at ~18 chars/sec)


# ---------------------------------------------------------------------------
# Lightweight Pure-Python TypeScript Literal Parser (zero external deps)
# ---------------------------------------------------------------------------
class _TsParser:
    def __init__(self, text: str, pos: int = 0) -> None:
        self.text = text
        self.n = len(text)
        self.pos = pos

    def _skip_ws_and_comments(self) -> None:
        t = self.text
        n = self.n
        i = self.pos
        while i < n:
            ch = t[i]
            if ch in " \t\r\n":
                i += 1
            elif ch == "/" and i + 1 < n and t[i + 1] == "/":
                i += 2
                while i < n and t[i] != "\n":
                    i += 1
            elif ch == "/" and i + 1 < n and t[i + 1] == "*":
                i += 2
                end = t.find("*/", i)
                i = n if end == -1 else end + 2
            else:
                break
        self.pos = i

    def _parse_string(self) -> str:
        t = self.text
        quote = t[self.pos]
        self.pos += 1
        out: List[str] = []
        escapes = {
            "n": "\n",
            "r": "\r",
            "t": "\t",
            "\\": "\\",
            "'": "'",
            '"': '"',
            "`": "`",
            "b": "\b",
            "f": "\f",
        }
        while self.pos < self.n:
            ch = t[self.pos]
            self.pos += 1
            if ch == "\\" and self.pos < self.n:
                esc = t[self.pos]
                self.pos += 1
                if esc == "u" and self.pos + 4 <= self.n:
                    hex_part = t[self.pos : self.pos + 4]
                    try:
                        out.append(chr(int(hex_part, 16)))
                        self.pos += 4
                        continue
                    except ValueError:
                        out.append("\\u")
                elif esc == "x" and self.pos + 2 <= self.n:
                    hex_part = t[self.pos : self.pos + 2]
                    try:
                        out.append(chr(int(hex_part, 16)))
                        self.pos += 2
                        continue
                    except ValueError:
                        out.append("\\x")
                else:
                    out.append(escapes.get(esc, esc))
            elif ch == quote:
                break
            else:
                out.append(ch)
        return "".join(out)

    def _parse_ident(self) -> str:
        start = self.pos
        while self.pos < self.n and (self.text[self.pos].isalnum() or self.text[self.pos] in "_$"):
            self.pos += 1
        return self.text[start : self.pos]

    def _parse_number(self) -> Any:
        start = self.pos
        if self.text[self.pos] == "-":
            self.pos += 1
        has_dot = False
        while self.pos < self.n and (self.text[self.pos].isdigit() or (self.text[self.pos] == "." and not has_dot)):
            if self.text[self.pos] == ".":
                has_dot = True
            self.pos += 1
        raw = self.text[start : self.pos]
        try:
            return float(raw) if has_dot else int(raw)
        except ValueError:
            return 0

    def parse_value(self) -> Any:
        self._skip_ws_and_comments()
        if self.pos >= self.n:
            return None
        ch = self.text[self.pos]
        if ch in ("'", '"', "`"):
            return self._parse_string()
        if ch == "{":
            return self._parse_object()
        if ch == "[":
            return self._parse_array()
        if ch == "-" or ch.isdigit():
            return self._parse_number()
        ident = self._parse_ident()
        if ident == "true":
            return True
        if ident == "false":
            return False
        if ident in ("null", "undefined"):
            return None
        return ident

    def _parse_object(self) -> Dict[str, Any]:
        obj: Dict[str, Any] = {}
        self.pos += 1  # skip '{'
        while True:
            self._skip_ws_and_comments()
            if self.pos >= self.n:
                break
            ch = self.text[self.pos]
            if ch == "}":
                self.pos += 1
                break
            if ch == ",":
                self.pos += 1
                continue
            if ch in ("'", '"', "`"):
                key = self._parse_string()
            else:
                key = self._parse_ident()
            self._skip_ws_and_comments()
            if self.pos < self.n and self.text[self.pos] == ":":
                self.pos += 1
                val = self.parse_value()
                if key:
                    obj[key] = val
            else:
                # skip unexpected token
                self.pos += 1
        return obj

    def _parse_array(self) -> List[Any]:
        arr: List[Any] = []
        self.pos += 1  # skip '['
        while True:
            self._skip_ws_and_comments()
            if self.pos >= self.n:
                break
            ch = self.text[self.pos]
            if ch == "]":
                self.pos += 1
                break
            if ch == ",":
                self.pos += 1
                continue
            arr.append(self.parse_value())
        return arr


def _extract_ts_const(file_path: Path, const_name: str) -> Any:
    text = file_path.read_text(encoding="utf-8")
    pattern = re.compile(rf"\b(?:export\s+)?const\s+{re.escape(const_name)}\b[^=]*=\s*")
    m = pattern.search(text)
    if not m:
        raise ValueError(f"Could not find `const {const_name}` in {file_path.name}")
    parser = _TsParser(text, m.end())
    return parser.parse_value()


# ---------------------------------------------------------------------------
# Exact Runtime Normalization & Chunking (mirrors useAutoRead.ts + voicePlayer.ts)
# ---------------------------------------------------------------------------
def normalize_spoken_text(raw: str) -> str:
    txt = str(raw or "")
    txt = re.sub(r"\u2192|->", " to ", txt)
    txt = re.sub(r"[·•★✦♊]", ". ", txt)
    txt = re.sub(r"[\r\n]+", ". ", txt)
    txt = re.sub(r"\s*\.\s*\.\s*", ". ", txt)
    txt = re.sub(r"\s+", " ", txt)
    return txt.strip()


def _split_single_long_sentence(sentence: str, max_chars: int) -> List[str]:
    parts: List[str] = []
    rest = sentence.strip()
    while len(rest) > max_chars:
        cut = rest.rfind(", ", 0, max_chars + 1)
        if cut < int(max_chars * 0.45):
            cut = rest.rfind(" ", 0, max_chars + 1)
        if cut < 1:
            cut = max_chars
        parts.append(rest[:cut].strip())
        rest = re.sub(r"^,\s*", "", rest[cut:]).strip()
    if rest:
        parts.append(rest)
    return parts


def split_into_runtime_chunks(raw_text: str) -> List[str]:
    cleaned = re.sub(r"\s+", " ", str(raw_text or "")).strip()
    if not cleaned:
        return []
    cleaned = cleaned[:VOICE_PLAYER_MAX_CHARS]
    raw_sentences = [s for s in re.split(r"(?<=[.!?])\s+", cleaned) if s]
    units: List[str] = []
    for s in raw_sentences:
        cap = FIRST_CHUNK_MAX if len(units) == 0 else NEXT_CHUNK_MAX
        if len(s) > cap:
            units.extend(_split_single_long_sentence(s, cap))
        else:
            units.append(s)
        if len(units) >= MAX_CHUNKS * 2:
            break

    chunks: List[str] = []
    current = ""
    for u in units:
        limit = FIRST_CHUNK_MAX if len(chunks) == 0 else NEXT_CHUNK_MAX
        if not current:
            current = u
        elif len(current) + 1 + len(u) <= limit:
            current = f"{current} {u}"
        else:
            chunks.append(current)
            current = u
        if len(chunks) >= MAX_CHUNKS:
            break
    if current and len(chunks) < MAX_CHUNKS:
        chunks.append(current)
    return chunks


# ---------------------------------------------------------------------------
# Collect All Static Readable Blocks Across Curriculum, Cards & Guides
# ---------------------------------------------------------------------------
def collect_static_clips() -> Tuple[Dict[str, str], Dict[str, int]]:
    """Return (hash_to_clipped_text, per_source_counts)."""
    blocks_by_source: Dict[str, List[str]] = {}

    def add_block(source: str, text: str, apply_autoread_norm: bool = True) -> None:
        cleaned = normalize_spoken_text(text) if apply_autoread_norm else re.sub(r"\s+", " ", str(text or "")).strip()
        if not cleaned:
            return
        blocks_by_source.setdefault(source, []).append(cleaned)

    # 1. Curriculum lessons (coreConcepts, specsOrPatterns, pitfalls, proofCheck)
    for mod_name, cur_file, cur_const in (
        ("motionCurriculum", "motionCurriculum.ts", "MOTION_PHASES"),
        ("creativeDevCurriculum", "creativeDevCurriculum.ts", "CREATIVE_DEV_PHASES"),
    ):
        phases = _extract_ts_const(DATA_DIR / cur_file, cur_const)
        for phase in phases:
            for lesson in phase.get("lessons") or []:
                for idx, concept in enumerate(lesson.get("coreConcepts") or []):
                    add_block(mod_name, f"Principle {idx + 1}. {concept}")
                for sp in lesson.get("specsOrPatterns") or []:
                    add_block(mod_name, f"{sp.get('label', '')}: {sp.get('value', '')}")
                md = lesson.get("microDrill") or {}
                if md.get("proofCheck"):
                    add_block(mod_name, f"What your finished proof must show. {md['proofCheck']}")
                for pit in lesson.get("pitfalls") or []:
                    add_block(mod_name, f"Mistake to avoid. {pit}")

    # 2. Deep textbook lessons (Motion + Creative Dev)
    for mod_name, deep_file, deep_const in (
        ("deepLessonsMotion", "deepLessonsMotion.ts", "DEEP_LESSONS_MOTION"),
        ("deepLessonsCreativeDev", "deepLessonsCreativeDev.ts", "DEEP_LESSONS_CREATIVE_DEV"),
    ):
        deep_map = _extract_ts_const(DATA_DIR / deep_file, deep_const)
        for _lid, deep in deep_map.items():
            if not isinstance(deep, dict):
                continue
            if deep.get("whyThisGetsYouHired"):
                add_block(mod_name, f"Why this gets you hired. {deep['whyThisGetsYouHired']}")
            for ch in deep.get("chapters") or []:
                ch_text = f"{ch.get('heading', '')}. {ch.get('body', '')} Key takeaway: {ch.get('keyTakeaway', '')}"
                add_block(mod_name, ch_text, apply_autoread_norm=True)
                add_block(mod_name, ch_text, apply_autoread_norm=False)  # explicit Listen button
            we = deep.get("workedExample") or {}
            if we.get("title"):
                steps = ". ".join(str(s) for s in (we.get("stepByStepBreakdown") or []))
                add_block(mod_name, f"Worked example: {we.get('title', '')}. {we.get('scenario', '')}. {steps}")
            for cm in deep.get("softwareClickMap") or []:
                add_block(mod_name, f"{cm.get('tool', '')}. {cm.get('action', '')}. Shortcut: {cm.get('shortcut', '')}")
            for j in deep.get("jargonDecoder") or []:
                add_block(mod_name, f"{j.get('term', '')}. {j.get('plainEnglish', '')}")

    # 3. Ground-up lessons (Motion + Creative Dev)
    for mod_name, g_file, g_const, is_motion in (
        ("groundUpMotion", "groundUpMotion.ts", "GROUND_UP_MOTION", True),
        ("groundUpCreativeDev", "groundUpCreativeDev.ts", "GROUND_UP_CREATIVE_DEV", False),
    ):
        g_map = _extract_ts_const(DATA_DIR / g_file, g_const)
        for _lid, guide in g_map.items():
            if not isinstance(guide, dict):
                continue
            if guide.get("zeroKnowledgeIntro"):
                add_block(mod_name, f"Start from zero. {guide['zeroKnowledgeIntro']}")
            if guide.get("everydayAnalogy"):
                add_block(mod_name, f"Real-world mental model. {guide['everydayAnalogy']}")
            avh = guide.get("amateurVsHired") or {}
            if avh.get("amateur"):
                add_block(mod_name, f"What gets rejected. {avh['amateur']}")
            if avh.get("hired"):
                add_block(mod_name, f"What gets hired. {avh['hired']}")
            for idx, step in enumerate(guide.get("walkthrough") or []):
                free_txt = step.get("exactActionFreeStack", "")
                ae_txt = step.get("exactActionAfterEffects", "")
                title = step.get("stepTitle", "")
                expl = step.get("explanation", "")
                if is_motion and ae_txt:
                    # Free Stack mode auto-read text (includes AE callout)
                    add_block(
                        mod_name,
                        f"Step {idx + 1}: {title}. {expl}. Do this: {free_txt}. On the job in After Effects: {ae_txt}",
                    )
                    # After Effects mode auto-read text
                    add_block(
                        mod_name,
                        f"Step {idx + 1}: {title}. {expl}. Do this: {ae_txt}",
                    )
                else:
                    add_block(
                        mod_name,
                        f"Step {idx + 1}: {title}. {expl}. Do this: {free_txt}",
                    )
            for q_idx, q in enumerate(guide.get("quiz") or []):
                add_block(mod_name, f"Question {q_idx + 1}. {q.get('question', '')}")

    # 4. Career Wisdom
    wisdom_map = _extract_ts_const(DATA_DIR / "careerWisdom.ts", "LESSON_CAREER_WISDOM")
    for _lid, w in wisdom_map.items():
        if not isinstance(w, dict):
            continue
        if w.get("animationDegreeBridge"):
            add_block("careerWisdom", f"Your animation degree superpower. {w['animationDegreeBridge']}")
        if w.get("remoteJobWisdom"):
            add_block("careerWisdom", f"Career insider wisdom. {w['remoteJobWisdom']}")
        qa = w.get("interviewQA") or {}
        if qa.get("question") and qa.get("winningAnswer"):
            add_block("careerWisdom", f"Interview question: {qa['question']}. Winning answer: {qa['winningAnswer']}")

    # 5. Glossary & Software Resources
    glossary = _extract_ts_const(DATA_DIR / "glossaryAndTools.ts", "GLOSSARY_ENTRIES")
    for entry in glossary:
        track = "Both Tracks" if entry.get("module") == "both" else ("Motion" if entry.get("module") == "motion" else "Creative Dev")
        where = f"Where to get it: {entry['whereToGet']}" if entry.get("whereToGet") else ""
        add_block(
            "glossaryAndTools",
            f"{entry.get('term', '')}. {track}. {entry.get('plainEnglish', '')}. In real life: {entry.get('exampleOrAnalogy', '')}. {where}",
        )
    tools = _extract_ts_const(DATA_DIR / "glossaryAndTools.ts", "SOFTWARE_RESOURCES")
    for tool in tools:
        add_block(
            "glossaryAndTools",
            f"{tool.get('name', '')}. {tool.get('category', '')}. {tool.get('pricing', '')}. {tool.get('whatItDoes', '')}. Beginner tip: {tool.get('beginnerTip', '')}. {tool.get('whereToGet', '')}",
        )

    # 6. Industry Playbooks
    playbooks = _extract_ts_const(DATA_DIR / "industryPlaybooks.ts", "INDUSTRY_PLAYBOOKS")
    for _mod, items in playbooks.items():
        for ind in items:
            obsess = ". ".join(str(x) for x in (ind.get("whatTheyObsessOver") or []))
            jargon = ". ".join(f"{j.get('term', '')}: {j.get('plainEnglish', '')}" for j in (ind.get("jargonDecoded") or []))
            add_block(
                "industryPlaybooks",
                f"{ind.get('hiringVolume', '')} Hiring Demand. {ind.get('industry', '')}. {ind.get('tagline', '')}. What Hiring Managers Obsess Over Today. {obsess}. Industry Jargon Decoded (Plain English). {jargon}. Portfolio Fix: {ind.get('portfolioAdapter', '')}. Day-1 Exercise: {ind.get('dayOneExercise', '')}",
            )

    # 7. After Effects Visual Guide (8 offline panels + pins + shortcuts + free equivalents)
    ae_file = FRONTEND_SRC / "components" / "AfterEffectsVisualGuide.tsx"
    ae_panels = _extract_ts_const(ae_file, "AE_PANELS")
    for panel in ae_panels:
        for pin in panel.get("pins") or []:
            add_block("afterEffectsGuide", f"Pin {pin.get('num', '')}: {pin.get('title', '')}. {pin.get('plainEnglish', '')}")
            add_block("afterEffectsGuide", f"{pin.get('num', '')}. {pin.get('title', '')}. {pin.get('plainEnglish', '')}")
        eq_lines = ". ".join(str(x) for x in (panel.get("freeEquivalentLines") or []))
        add_block("afterEffectsGuide", f"{panel.get('freeEquivalentTitle', '')}. {eq_lines}")
    ae_shortcuts = _extract_ts_const(ae_file, "TRANSFORM_SHORTCUTS")
    for sc in ae_shortcuts:
        add_block("afterEffectsGuide", f"Shortcut {sc.get('key', '')}: {sc.get('label', '')}. {sc.get('desc', '')}")

    # Chunk & hash identically to voicePlayer.ts + ai_arsenal_engine.py
    hash_to_text: Dict[str, str] = {}
    per_source_clips: Dict[str, int] = {}
    for source, blocks in blocks_by_source.items():
        source_hashes = set()
        for blk in blocks:
            for chunk in split_into_runtime_chunks(blk):
                clipped = chunk.strip()[:BACKEND_CLIP_MAX_CHARS]
                if not clipped:
                    continue
                key = _tts_cache_key("narrator_anime_girl", clipped)
                if key not in hash_to_text:
                    hash_to_text[key] = clipped
                source_hashes.add(key)
        per_source_clips[source] = len(source_hashes)

    return hash_to_text, per_source_clips


# ---------------------------------------------------------------------------
# Gemini Leda Synthesis + Compact MP3 Encoding
# ---------------------------------------------------------------------------
def _wav_to_mp3_bytes(wav_bytes: bytes) -> Optional[bytes]:
    ffmpeg_bin = shutil.which("ffmpeg")
    if ffmpeg_bin:
        try:
            proc = subprocess.run(
                [
                    ffmpeg_bin,
                    "-hide_banner",
                    "-loglevel",
                    "error",
                    "-f",
                    "wav",
                    "-i",
                    "pipe:0",
                    "-ac",
                    "1",
                    "-ar",
                    "24000",
                    "-b:a",
                    "48k",
                    "-f",
                    "mp3",
                    "pipe:1",
                ],
                input=wav_bytes,
                capture_output=True,
                timeout=20,
            )
            if proc.returncode == 0 and len(proc.stdout) > 400:
                return proc.stdout
        except Exception:
            pass

    try:
        import io
        from pydub import AudioSegment  # type: ignore

        seg = AudioSegment.from_wav(io.BytesIO(wav_bytes)).set_channels(1).set_frame_rate(24000)
        buf = io.BytesIO()
        seg.export(buf, format="mp3", bitrate="48k")
        data = buf.getvalue()
        if len(data) > 400:
            return data
    except Exception:
        pass
    return None


def _synthesize_leda_direct(clipped: str) -> Tuple[Optional[bytes], Optional[str], Optional[int]]:
    """Call Gemini Native TTS Leda directly. Returns (audio_bytes, mime, http_error_code)."""
    gemini_key = (os.environ.get("GEMINI_API_KEY") or "").strip()
    if not gemini_key:
        return None, None, -1
    tts_model = (os.environ.get("GMNI_GEMINI_TTS_MODEL") or "gemini-2.5-flash-preview-tts").strip()
    tts_url = gemini_generate_url(tts_model)
    style_prefix = (
        "Say the following in a super cute, upbeat, playful, expressive anime-inspired young female voice. "
        "Sound genuinely fun, warm, natural, and completely real and human with lively pacing and zero robotic tone:\n\n"
    )
    payload = {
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
        data=json.dumps(payload).encode("utf-8"),
        headers=gemini_auth_headers(gemini_key),
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=25) as resp:
            body = json.loads(resp.read().decode("utf-8", errors="replace"))
            part = body["candidates"][0]["content"]["parts"][0]["inlineData"]
            raw_b64 = part.get("data") or ""
            mime = (part.get("mimeType") or "audio/L16;rate=24000").lower()
            if not raw_b64:
                return None, None, 500
            raw_bytes = base64.b64decode(raw_b64)
            if "l16" in mime or "pcm" in mime:
                return _pcm16_to_wav_bytes(raw_bytes, sample_rate=24000, channels=1), "audio/wav", None
            return raw_bytes, mime, None
    except urllib.error.HTTPError as exc:
        return None, None, exc.code
    except Exception:
        return None, None, 500


def _clip_already_baked(key: str) -> Optional[Path]:
    for ext in (".mp3", ".wav"):
        p = OUTPUT_DIR / f"{key}{ext}"
        if p.is_file() and p.stat().st_size > 400:
            return p
    return None


def _write_manifest(total_expected: int, fmt_label: str) -> Dict[str, Any]:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    files = [
        p
        for p in OUTPUT_DIR.iterdir()
        if p.is_file() and p.suffix in (".mp3", ".wav") and p.stat().st_size > 400
    ]
    total_bytes = sum(p.stat().st_size for p in files)
    manifest = {
        "cache_key_version": "v6_leda_pocket_local",
        "voice": "gemini_leda",
        "provider_label": "gemini_leda_bundled",
        "format": fmt_label,
        "total_expected_clips": total_expected,
        "baked_clips": len(files),
        "remaining_clips": max(0, total_expected - len(files)),
        "total_bytes": total_bytes,
        "total_mb": round(total_bytes / (1024 * 1024), 2),
        "updated_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    }
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    return manifest


def main() -> int:
    parser = argparse.ArgumentParser(description="Pre-bake Gemini Leda anime voice clips for GMNI PRSM.")
    parser.add_argument("--dry-run", action="store_true", help="Print clip counts & estimated bundle size without calling Gemini.")
    parser.add_argument("--delay", type=float, default=6.5, help="Seconds to wait between Gemini TTS requests (default: 6.5).")
    parser.add_argument("--limit", type=int, default=0, help="Optional max number of new clips to bake this run (0 = all).")
    parser.add_argument("--format", choices=["mp3", "wav"], default="mp3", help="Output audio format (default: mp3 via ffmpeg/pydub).")
    args = parser.parse_args()

    hash_to_text, per_source = collect_static_clips()
    total_clips = len(hash_to_text)
    total_chars = sum(len(t) for t in hash_to_text.values())
    est_mp3_mb = (total_chars * ESTIMATED_MP3_BYTES_PER_CHAR) / (1024 * 1024)
    est_wav_mb = (total_chars * 24000 * 2 / 15.0) / (1024 * 1024)  # ~15 chars/sec * 48KB/s

    already_baked = sum(1 for k in hash_to_text if _clip_already_baked(k) is not None)
    remaining = total_clips - already_baked
    has_ffmpeg = bool(shutil.which("ffmpeg"))

    print("=== GMNI PRSM · Gemini Leda Pre-Bake Summary ===")
    print(f"Cache key format : v6_leda_pocket_local:<clipped>")
    print(f"Output directory : {OUTPUT_DIR}")
    print(f"ffmpeg available : {'yes (48kbps mono MP3)' if has_ffmpeg else 'no (will try pydub, else WAV)'}")
    print("\nUnique runtime chunks by source:")
    for src, cnt in per_source.items():
        print(f"  - {src:24s}: {cnt:4d} chunks")
    print(f"\nTotal unique clips : {total_clips}")
    print(f"Already baked      : {already_baked}")
    print(f"Remaining to bake  : {remaining}")
    print(f"Total text chars   : {total_chars:,}")
    print(f"Estimated MP3 size : ~{est_mp3_mb:.1f} MB (48kbps mono)")
    print(f"Estimated WAV size : ~{est_wav_mb:.1f} MB (24kHz PCM fallback)")
    print(f"Est. bake time     : ~{(remaining * args.delay) / 60.0:.1f} min at {args.delay}s spacing")

    if args.dry_run:
        return 0

    if not (os.environ.get("GEMINI_API_KEY") or "").strip():
        print("\nERROR: GEMINI_API_KEY is missing from backend/.env or environment.")
        return 1

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    baked_this_run = 0
    fmt_used = "mp3" if (args.format == "mp3" and has_ffmpeg) else "wav"

    for idx, (key, clipped) in enumerate(hash_to_text.items(), start=1):
        if _clip_already_baked(key) is not None:
            continue
        if args.limit > 0 and baked_this_run >= args.limit:
            print(f"\nReached --limit {args.limit}. Pausing cleanly.")
            break

        if baked_this_run > 0:
            time.sleep(max(0.0, args.delay))

        audio_bytes, mime, err_code = _synthesize_leda_direct(clipped)
        if err_code == 429 or err_code == 403:
            manifest = _write_manifest(total_clips, fmt_used)
            pct = (manifest["baked_clips"] / max(1, total_clips)) * 100.0
            print(
                f"\nPaused cleanly on Gemini HTTP {err_code}: "
                f"{manifest['baked_clips']} / {total_clips} baked ({pct:.1f}%). "
                "Re-run this script after quota resets to resume."
            )
            return 0
        if not audio_bytes:
            print(f"  [skip] clip {idx}/{total_clips} ({key[:10]}) failed (http={err_code})")
            continue

        out_ext = ".wav"
        out_bytes = audio_bytes
        if args.format == "mp3" and mime and "wav" in mime:
            mp3_bytes = _wav_to_mp3_bytes(audio_bytes)
            if mp3_bytes:
                out_bytes = mp3_bytes
                out_ext = ".mp3"
                fmt_used = "mp3"
        elif mime and "mpeg" in mime:
            out_ext = ".mp3"
            fmt_used = "mp3"

        dest = OUTPUT_DIR / f"{key}{out_ext}"
        tmp = OUTPUT_DIR / f".{key}.{os.getpid()}.tmp"
        tmp.write_bytes(out_bytes)
        tmp.replace(dest)
        baked_this_run += 1

        if baked_this_run % 5 == 0 or baked_this_run == 1:
            manifest = _write_manifest(total_clips, fmt_used)
            pct = (manifest["baked_clips"] / max(1, total_clips)) * 100.0
            print(
                f"  [baked] {manifest['baked_clips']} / {total_clips} ({pct:.1f}%) "
                f"· {manifest['total_mb']:.2f} MB · latest={dest.name[:14]}... ({len(out_bytes)}B)"
            )

    manifest = _write_manifest(total_clips, fmt_used)
    print(
        f"\nDone: {manifest['baked_clips']} / {total_clips} baked "
        f"({manifest['remaining_clips']} remaining) · {manifest['total_mb']:.2f} MB"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

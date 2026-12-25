#!/usr/bin/env python3
"""
GMNI PRSM: Alex's Design Career HQ - Cross-Platform Server (macOS & Windows)
Uses FastAPI + Uvicorn when installed, and seamlessly falls back to Python's
built-in http.server so the desktop app runs 100% out of the box with zero pip setup.
"""
from __future__ import annotations

import datetime
import json
import mimetypes
import os
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

BACKEND_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BACKEND_DIR))

os.environ.setdefault("HF_HUB_DISABLE_PROGRESS_BARS", "1")
os.environ.setdefault("TQDM_DISABLE", "1")


def _ensure_stdio_streams() -> None:
    """Prevent crashes on Windows under pythonw.exe where stdout/stderr are None."""
    if sys.stdout is not None and sys.stderr is not None:
        return
    log_handle = None
    try:
        log_dir = BACKEND_DIR / "logs"
        log_dir.mkdir(parents=True, exist_ok=True)
        log_handle = open(log_dir / "server.log", "a", encoding="utf-8", buffering=1)
    except Exception:
        try:
            log_handle = open(os.devnull, "a", encoding="utf-8")
        except Exception:
            return
    if sys.stdout is None:
        sys.stdout = log_handle
    if sys.stderr is None:
        sys.stderr = log_handle


_ensure_stdio_streams()

from app.ai_engine import (
    answer_tutor,
    build_case_study,
    chat_prism_sensei,
    get_ai_provider_status,
    grade_exercise_proof,
    grade_submission,
)
from app.interview_engine import (
    get_interview_audio_capabilities,
    grade_full_interview,
    run_interview_turn,
    transcribe_interview_audio,
)
from app.ai_arsenal_engine import (
    generate_cloud_storyboard_image,
    get_tts_status,
    run_arsenal_tool,
    stream_cloud_voice_chunks,
    synthesize_cloud_voice,
    warm_pocket_tts_async,
)
from app.auth import (
    PUBLIC_API_PATHS,
    SESSION_COOKIE_NAME,
    SESSION_TTL_SECONDS,
    is_hosted_web,
    is_passcode_required,
    is_request_authenticated,
    issue_session_token,
    verify_passcode_with_rate_limit,
)
from app.windows_speech import synthesize_windows_voice
from app.tools_helper import detect_installed_tools, launch_free_tools_installer
from app.database import (
    export_all_progress,
    import_all_progress,
    init_db,
    list_grade_reports,
    load_state,
    next_version_for_project,
    save_grade_report,
    save_state,
)

FRONTEND_DIST = BACKEND_DIR.parent / "frontend" / "dist"
PORT = int(os.environ.get("PORT") or os.environ.get("ALX_PORT") or "8430")
HOST = os.environ.get("ALX_HOST") or ("0.0.0.0" if is_hosted_web() else "127.0.0.1")


def _try_run_uvicorn() -> bool:
    try:
        import uvicorn  # type: ignore
        from app.main import app  # type: ignore

        print(f"[GMNI PRSM] Starting FastAPI/Uvicorn on {HOST}:{PORT}", flush=True)
        uvicorn.run(app, host=HOST, port=PORT, log_level="warning", use_colors=False)
        return True
    except Exception as exc:
        try:
            sys.stderr.write(f"[GMNI PRSM] Uvicorn unavailable, falling back to standalone server: {exc!r}\n")
            sys.stderr.flush()
        except Exception:
            pass
        return False


class StandaloneHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, format: str, *args: object) -> None:
        return

    def _send_json(self, data: object, status: int = 200, extra_headers: dict[str, str] | None = None) -> None:
        raw = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization, X-GMNI-Token")
        if extra_headers:
            for hk, hv in extra_headers.items():
                self.send_header(hk, hv)
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Connection", "close")
        self.end_headers()
        self.wfile.write(raw)

    def _read_json(self) -> dict:
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0:
            return {}
        raw = self.rfile.read(length)
        try:
            return json.loads(raw.decode("utf-8"))
        except Exception:
            return {}

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization, X-GMNI-Token")
        self.send_header("Content-Length", "0")
        self.send_header("Connection", "close")
        self.end_headers()

    def _send_audio_stream(
        self, provider: str, mime_type: str, cached: bool, chunk_iter: object
    ) -> None:
        audio_bytes = b"".join(c for c in chunk_iter if c)  # type: ignore[union-attr]
        if not audio_bytes:
            self._send_json({"ok": False, "error": "Empty audio response."}, 503)
            return
        self.send_response(200)
        self.send_header("Content-Type", mime_type)
        self.send_header("Content-Length", str(len(audio_bytes)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Expose-Headers", "X-TTS-Provider, X-TTS-Cache")
        self.send_header("X-TTS-Provider", provider)
        self.send_header("X-TTS-Cache", "HIT" if cached else "MISS")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Connection", "close")
        self.end_headers()
        try:
            self.wfile.write(audio_bytes)
            self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError):
            return

    def do_GET(self) -> None:
        try:
            self._handle_get()
        except (BrokenPipeError, ConnectionResetError):
            return
        except Exception as exc:
            try:
                self._send_json({"ok": False, "error": str(exc)[:240]}, 500)
            except Exception:
                return

    def _handle_get(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/api/health":
            hosted = is_hosted_web()
            is_win = sys.platform.startswith("win")
            self._send_json({
                "ok": True,
                "app": "GMNI PRSM: Alex's Design Career HQ",
                "version": "2.0.0",
                "mode": "standalone",
                "platform": "web" if hosted else ("windows" if is_win else "macos"),
                "hosted_web": hosted,
                "passcode_required": is_passcode_required(),
                "strict_progression": False if hosted else is_win,
            })
            return
        if path == "/api/auth/status":
            required = is_passcode_required()
            self._send_json({
                "ok": True,
                "required": required,
                "authenticated": (not required) or is_request_authenticated(self.headers),
                "hosted_web": is_hosted_web(),
            })
            return
        if path.startswith("/api/") and path not in PUBLIC_API_PATHS and is_passcode_required():
            if not is_request_authenticated(self.headers):
                self._send_json({"ok": False, "error": "Passcode required", "code": "passcode_required"}, 401)
                return
        if path == "/api/progress/export":
            self._send_json(export_all_progress("default_user"))
            return
        if path == "/api/ai/status":
            self._send_json(
                {
                    "ok": True,
                    **get_ai_provider_status(),
                    **get_interview_audio_capabilities(),
                    **get_tts_status(),
                }
            )
            return
        if path == "/api/auth/login":
            if not is_passcode_required():
                self._send_json({"ok": True, "required": False, "authenticated": True, "token": ""})
                return
            client_ip = (
                (self.headers.get("X-Forwarded-For") or "").split(",")[0].strip()
                or (self.client_address[0] if self.client_address else "unknown")
            )
            ok, reason = verify_passcode_with_rate_limit(client_ip, str(body.get("passcode") or ""))
            if not ok:
                status = 429 if reason == "rate_limited" else 401
                msg = (
                    "Too many incorrect attempts. Wait 15 minutes and try again."
                    if reason == "rate_limited"
                    else "Incorrect passcode. Please try again."
                )
                self._send_json({"ok": False, "error": msg, "code": reason}, status)
                return
            token = issue_session_token()
            cookie = f"{SESSION_COOKIE_NAME}={token}; Path=/; Max-Age={SESSION_TTL_SECONDS}; HttpOnly; SameSite=Lax"
            self._send_json(
                {"ok": True, "required": True, "authenticated": True, "token": token},
                extra_headers={"Set-Cookie": cookie},
            )
            return

        if path == "/api/auth/logout":
            cookie = f"{SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax"
            self._send_json({"ok": True}, extra_headers={"Set-Cookie": cookie})
            return

        if path.startswith("/api/") and path not in PUBLIC_API_PATHS and is_passcode_required():
            if not is_request_authenticated(self.headers):
                self._send_json({"ok": False, "error": "Passcode required", "code": "passcode_required"}, 401)
                return

        if path == "/api/progress/import":
            try:
                self._send_json(import_all_progress(body, "default_user"))
            except ValueError as exc:
                self._send_json({"ok": False, "error": str(exc)}, 400)
            return

        if path == "/api/progress":
            self._send_json({"ok": True, "state": load_state("default_user") or {}, "grade_reports": list_grade_reports()})
            return
        if path == "/api/reviews":
            qs = parse_qs(parsed.query)
            mod = qs.get("module", [None])[0]
            self._send_json({"ok": True, "reports": list_grade_reports(mod)})
            return
        if path == "/api/tools-status":
            self._send_json({"ok": True, "tools": detect_installed_tools()})
            return

        # Serve static frontend dist
        rel = path.lstrip("/") or "index.html"
        file_path = (FRONTEND_DIST / rel).resolve()
        if not str(file_path).startswith(str(FRONTEND_DIST.resolve())) or not file_path.is_file():
            file_path = FRONTEND_DIST / "index.html"
        if not file_path.is_file():
            self._send_json({"error": "Frontend dist not built yet"}, 404)
            return
        mime, _ = mimetypes.guess_type(str(file_path))
        body = file_path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", mime or "application/octet-stream")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Connection", "close")
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self) -> None:
        try:
            self._handle_post()
        except (BrokenPipeError, ConnectionResetError):
            return
        except Exception as exc:
            try:
                self._send_json({"ok": False, "error": str(exc)[:240]}, 500)
            except Exception:
                return

    def _handle_post(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        body = self._read_json()

        if path == "/api/auth/login":
            if not is_passcode_required():
                self._send_json({"ok": True, "required": False, "authenticated": True, "token": ""})
                return
            client_ip = (
                (self.headers.get("X-Forwarded-For") or "").split(",")[0].strip()
                or (self.client_address[0] if self.client_address else "unknown")
            )
            ok, reason = verify_passcode_with_rate_limit(client_ip, str(body.get("passcode") or ""))
            if not ok:
                status = 429 if reason == "rate_limited" else 401
                msg = (
                    "Too many incorrect attempts. Wait 15 minutes and try again."
                    if reason == "rate_limited"
                    else "Incorrect passcode. Please try again."
                )
                self._send_json({"ok": False, "error": msg, "code": reason}, status)
                return
            token = issue_session_token()
            cookie = f"{SESSION_COOKIE_NAME}={token}; Path=/; Max-Age={SESSION_TTL_SECONDS}; HttpOnly; SameSite=Lax"
            self._send_json(
                {"ok": True, "required": True, "authenticated": True, "token": token},
                extra_headers={"Set-Cookie": cookie},
            )
            return

        if path == "/api/auth/logout":
            cookie = f"{SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax"
            self._send_json({"ok": True}, extra_headers={"Set-Cookie": cookie})
            return

        if path.startswith("/api/") and path not in PUBLIC_API_PATHS and is_passcode_required():
            if not is_request_authenticated(self.headers):
                self._send_json({"ok": False, "error": "Passcode required", "code": "passcode_required"}, 401)
                return

        if path == "/api/progress/import":
            try:
                self._send_json(import_all_progress(body, "default_user"))
            except ValueError as exc:
                self._send_json({"ok": False, "error": str(exc)}, 400)
            return

        if path == "/api/progress":
            now = datetime.datetime.now(datetime.timezone.utc).isoformat()
            save_state("default_user", body, now)
            self._send_json({"ok": True, "updated_at": now})
            return

        if path in ("/api/grade/motion", "/api/grade/creative-dev"):
            module = "motion" if path.endswith("motion") else "creative_dev"
            prev_v = int(body.get("previous_version", 0))
            deliverable_id = str(body.get("deliverable_id", "deliverable-1"))
            project_name = str(body.get("project_name", "Untitled Deliverable"))
            version = max(prev_v + 1, next_version_for_project(module, deliverable_id, project_name))
            report = grade_submission(module, body, version)
            save_grade_report(report)
            self._send_json(report)
            return

        if path == "/api/case-study-interview":
            res = build_case_study(
                str(body.get("module", "motion")),
                str(body.get("project_title", "Portfolio Project")),
                str(body.get("raw_ramble", "")),
            )
            self._send_json(res)
            return

        if path == "/api/tutor":
            res = answer_tutor(
                str(body.get("module", "motion")),
                str(body.get("lesson_title", "Studio Lesson")),
                str(body.get("question", "")),
                str(body.get("context_summary", "")),
            )
            self._send_json(res)
            return

        if path == "/api/grade/exercise":
            res = grade_exercise_proof(body)
            self._send_json(res)
            return

        if path == "/api/assistant/chat":
            res = chat_prism_sensei(body)
            self._send_json(res)
            return

        if path == "/api/interview/transcribe":
            res = transcribe_interview_audio(body)
            self._send_json(res)
            return

        if path == "/api/interview/turn":
            res = run_interview_turn(body)
            self._send_json(res)
            return

        if path == "/api/interview/grade":
            res = grade_full_interview(body)
            self._send_json(res)
            return

        if path == "/api/arsenal/run":
            res = run_arsenal_tool(body)
            self._send_json(res)
            return

        if path == "/api/arsenal/storyboard-image":
            res = generate_cloud_storyboard_image(body)
            self._send_json(res)
            return

        if path == "/api/ai/tts/local":
            audio = synthesize_windows_voice(body)
            if not audio:
                self._send_json({"ok": False, "error": "Windows voice unavailable."}, 503)
            else:
                self._send_audio_stream("windows_system_voice", "audio/wav", False, (audio,))
            return

        if path == "/api/ai/tts":
            res = synthesize_cloud_voice(body)
            self._send_json(res)
            return

        if path == "/api/ai/tts/stream":
            ok, provider, mime_type, cached, chunk_iter = stream_cloud_voice_chunks(body)
            if not ok:
                self._send_json({"ok": False, "error": "No neural TTS provider responded."}, 503)
                return
            self._send_audio_stream(provider, mime_type, cached, chunk_iter)
            return

        if path == "/api/ai/tts/warmup":
            warm_pocket_tts_async()
            self._send_json({"ok": True, **get_tts_status()})
            return

        if path == "/api/install-free-tools":
            self._send_json(launch_free_tools_installer())
            return

        self._send_json({"error": f"Unknown route: {path}"}, 404)


def main() -> None:
    init_db()
    warm_pocket_tts_async()
    if _try_run_uvicorn():
        return
    server = ThreadingHTTPServer((HOST, PORT), StandaloneHandler)
    print(f"[GMNI PRSM] Running standalone server on {HOST}:{PORT}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()

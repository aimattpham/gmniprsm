from __future__ import annotations

import datetime
from contextlib import closing
import os
from pathlib import Path
import re
import sqlite3
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, File, Form, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response, StreamingResponse
from fastapi.staticfiles import StaticFiles

from .auth import (
    PUBLIC_API_PATHS,
    SESSION_COOKIE_NAME,
    SESSION_TTL_SECONDS,
    is_hosted_web,
    is_passcode_required,
    is_request_authenticated,
    issue_session_token,
    verify_passcode_with_rate_limit,
)

from .ai_engine import (
    answer_tutor,
    build_case_study,
    chat_prism_sensei,
    get_ai_provider_status,
    grade_exercise_proof,
    grade_submission,
)
from .interview_engine import (
    get_interview_audio_capabilities,
    grade_full_interview,
    run_interview_turn,
    transcribe_interview_audio,
)
from .ai_arsenal_engine import (
    generate_cloud_storyboard_image,
    get_tts_status,
    run_arsenal_tool,
    stream_cloud_voice_chunks,
    synthesize_cloud_voice,
    warm_pocket_tts_async,
)
from .observability import RequestObservabilityMiddleware, prometheus_text
from .ratelimit import RateLimitMiddleware
from .windows_speech import synthesize_windows_voice
from .tools_helper import detect_installed_tools, launch_free_tools_installer
from .database import (
    _get_db_path,
    export_all_progress,
    import_all_progress,
    init_db,
    list_grade_reports,
    load_state,
    next_version_for_project,
    save_grade_report,
    save_state,
)
from .schemas import (
    CaseStudyRequest,
    CaseStudyResponse,
    GradeReport,
    GradeRequest,
    TutorRequest,
    TutorResponse,
)

init_db()
warm_pocket_tts_async()

app = FastAPI(title="GMNI PRSM Design/Developer Mastery Accelerator API", version="1.0.0")

app.add_middleware(RateLimitMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-TTS-Provider", "X-TTS-Cache"],
)


@app.middleware("http")
async def _passcode_gate_middleware(request: Request, call_next: Any) -> Any:
    path = request.url.path
    if (
        request.method == "OPTIONS"
        or not path.startswith("/api/")
        or path in PUBLIC_API_PATHS
        or not is_passcode_required()
    ):
        return await call_next(request)
    if is_request_authenticated(request.headers, request.cookies):
        return await call_next(request)
    return JSONResponse(
        status_code=401,
        content={"ok": False, "error": "Passcode required", "code": "passcode_required"},
    )


UPLOAD_DIR = Path(
    (os.environ.get("GMNI_UPLOAD_DIR") or "").strip()
    or str(Path(__file__).resolve().parent.parent / "uploads")
)
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


@app.get("/healthz")
def liveness() -> Dict[str, Any]:
    return {"ok": True}


@app.get("/readyz")
def readiness() -> Any:
    try:
        # Read-only mode avoids creating a missing database during a probe.
        uri = _get_db_path().resolve().as_uri() + "?mode=ro"
        with closing(sqlite3.connect(uri, uri=True, timeout=1.0)) as conn:
            conn.execute("SELECT state_key FROM studio_state LIMIT 1")
            conn.execute("SELECT id FROM grade_reports LIMIT 1")
    except (sqlite3.Error, OSError):
        return JSONResponse({"ok": False, "database": "unavailable"}, status_code=503)
    return {"ok": True, "database": "ready"}


@app.get("/metrics", include_in_schema=False)
def metrics() -> Response:
    return Response(prometheus_text(), media_type="text/plain; version=0.0.4")


@app.get("/api/health")
def health() -> Dict[str, Any]:
    import sys
    hosted = is_hosted_web()
    is_win = sys.platform.startswith("win")
    return {
        "ok": True,
        "app": "GMNI PRSM Design/Developer Mastery Accelerator",
        "version": "1.0.0",
        "platform": "web" if hosted else ("windows" if is_win else "macos"),
        "hosted_web": hosted,
        "passcode_required": is_passcode_required(),
        "strict_progression": False if hosted else is_win,
    }


@app.get("/api/auth/status")
def auth_status(request: Request) -> Dict[str, Any]:
    required = is_passcode_required()
    return {
        "ok": True,
        "required": required,
        "authenticated": (not required) or is_request_authenticated(request.headers, request.cookies),
        "hosted_web": is_hosted_web(),
    }


@app.post("/api/auth/login")
def auth_login(request: Request, payload: Dict[str, Any]) -> Any:
    if not is_passcode_required():
        return {"ok": True, "required": False, "authenticated": True, "token": ""}
    client_ip = (
        (request.headers.get("x-forwarded-for") or "").split(",")[0].strip()
        or (request.client.host if request.client else "unknown")
    )
    ok, reason = verify_passcode_with_rate_limit(client_ip, str(payload.get("passcode") or ""))
    if not ok:
        status = 429 if reason == "rate_limited" else 401
        msg = (
            "Too many incorrect attempts. Wait 15 minutes and try again."
            if reason == "rate_limited"
            else "Incorrect passcode. Please try again."
        )
        return JSONResponse(status_code=status, content={"ok": False, "error": msg, "code": reason})
    token = issue_session_token()
    is_https = (
        request.url.scheme == "https"
        or (request.headers.get("x-forwarded-proto") or "").split(",")[0].strip().lower() == "https"
    )
    resp = JSONResponse({"ok": True, "required": True, "authenticated": True, "token": token})
    resp.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        max_age=SESSION_TTL_SECONDS,
        httponly=True,
        samesite="lax",
        secure=is_https,
        path="/",
    )
    return resp


@app.post("/api/auth/logout")
def auth_logout() -> Any:
    resp = JSONResponse({"ok": True})
    resp.delete_cookie(key=SESSION_COOKIE_NAME, path="/")
    return resp


@app.get("/api/progress/export")
def export_progress_endpoint() -> Dict[str, Any]:
    return export_all_progress("default_user")


@app.post("/api/progress/import")
def import_progress_endpoint(payload: Dict[str, Any]) -> Any:
    try:
        return import_all_progress(payload, "default_user")
    except ValueError as exc:
        return JSONResponse(status_code=400, content={"ok": False, "error": str(exc)})


@app.get("/api/progress")
def get_progress() -> Dict[str, Any]:
    saved = load_state("default_user") or {}
    reports = list_grade_reports()
    return {"ok": True, "state": saved, "grade_reports": reports}


@app.post("/api/progress")
def put_progress(payload: Dict[str, Any]) -> Dict[str, Any]:
    now = datetime.datetime.now(datetime.timezone.utc).isoformat()
    save_state("default_user", payload, now)
    return {"ok": True, "updated_at": now}


@app.get("/api/reviews")
def get_reviews(module: Optional[str] = None) -> Dict[str, Any]:
    return {"ok": True, "reports": list_grade_reports(module)}


@app.post("/api/grade/motion", response_model=GradeReport)
def grade_motion(req: GradeRequest) -> Dict[str, Any]:
    version = max(
        req.previous_version + 1,
        next_version_for_project("motion", req.deliverable_id, req.project_name),
    )
    report = grade_submission("motion", req.model_dump(), version)
    save_grade_report(report)
    return report


@app.post("/api/grade/creative-dev", response_model=GradeReport)
def grade_creative_dev(req: GradeRequest) -> Dict[str, Any]:
    version = max(
        req.previous_version + 1,
        next_version_for_project("creative_dev", req.deliverable_id, req.project_name),
    )
    report = grade_submission("creative_dev", req.model_dump(), version)
    save_grade_report(report)
    return report


@app.post("/api/upload")
async def upload_media(file: UploadFile = File(...), deliverable_id: str = Form("general")) -> Dict[str, Any]:
    safe_deliv = re.sub(r"[^a-zA-Z0-9_-]", "_", deliverable_id or "general")[:64]
    safe_file = re.sub(r"[^a-zA-Z0-9._-]", "_", Path(file.filename or "clip.mp4").name)[:128]
    safe_name = f"{safe_deliv}_{safe_file}"
    dest = (UPLOAD_DIR / safe_name).resolve()
    if not str(dest).startswith(str(UPLOAD_DIR.resolve())):
        dest = UPLOAD_DIR / "upload_clip.bin"
    content = await file.read()
    dest.write_bytes(content)
    return {"ok": True, "filename": dest.name, "bytes": len(content)}


@app.post("/api/case-study-interview", response_model=CaseStudyResponse)
def case_study_interview(req: CaseStudyRequest) -> Dict[str, Any]:
    return build_case_study(req.module, req.project_title, req.raw_ramble)


@app.get("/api/ai/status")
def ai_status() -> Dict[str, Any]:
    return {
        "ok": True,
        **get_ai_provider_status(),
        **get_interview_audio_capabilities(),
        **get_tts_status(),
    }


@app.post("/api/tutor", response_model=TutorResponse)
def tutor_endpoint(req: TutorRequest) -> Dict[str, Any]:
    return answer_tutor(req.module, req.lesson_title, req.question, req.context_summary or "")


@app.post("/api/grade/exercise")
def grade_exercise_endpoint(payload: Dict[str, Any]) -> Dict[str, Any]:
    return grade_exercise_proof(payload)


@app.post("/api/assistant/chat")
def assistant_chat_endpoint(payload: Dict[str, Any]) -> Dict[str, Any]:
    return chat_prism_sensei(payload)


@app.post("/api/interview/transcribe")
def interview_transcribe_endpoint(payload: Dict[str, Any]) -> Dict[str, Any]:
    return transcribe_interview_audio(payload)


@app.post("/api/interview/turn")
def interview_turn_endpoint(payload: Dict[str, Any]) -> Dict[str, Any]:
    return run_interview_turn(payload)


@app.post("/api/interview/grade")
def interview_grade_endpoint(payload: Dict[str, Any]) -> Dict[str, Any]:
    return grade_full_interview(payload)


@app.post("/api/arsenal/run")
def arsenal_run_endpoint(payload: Dict[str, Any]) -> Dict[str, Any]:
    return run_arsenal_tool(payload)


@app.post("/api/arsenal/storyboard-image")
def arsenal_storyboard_image_endpoint(payload: Dict[str, Any]) -> Dict[str, Any]:
    return generate_cloud_storyboard_image(payload)


@app.post("/api/ai/tts/local")
def ai_local_tts_endpoint(payload: Dict[str, Any]) -> Response:
    audio = synthesize_windows_voice(payload)
    if not audio:
        return JSONResponse({"ok": False, "error": "Windows voice unavailable."}, status_code=503)
    return Response(audio, media_type="audio/wav", headers={"Cache-Control": "no-store"})


@app.post("/api/ai/tts")
def ai_tts_endpoint(payload: Dict[str, Any]) -> Dict[str, Any]:
    return synthesize_cloud_voice(payload)


@app.post("/api/ai/tts/stream")
def ai_tts_stream_endpoint(payload: Dict[str, Any]) -> Any:
    ok, provider, mime_type, cached, chunk_iter = stream_cloud_voice_chunks(payload)
    if not ok:
        return JSONResponse(
            status_code=503,
            content={"ok": False, "error": "No neural TTS provider responded."},
        )
    return StreamingResponse(
        chunk_iter,
        media_type=mime_type,
        headers={
            "X-TTS-Provider": provider,
            "X-TTS-Cache": "HIT" if cached else "MISS",
            "Cache-Control": "no-store",
        },
    )


@app.post("/api/ai/tts/warmup")
def ai_tts_warmup_endpoint() -> Dict[str, Any]:
    warm_pocket_tts_async()
    return {"ok": True, **get_tts_status()}


@app.get("/api/tools-status")
def tools_status_endpoint() -> Dict[str, Any]:
    return {"ok": True, "tools": detect_installed_tools()}


@app.post("/api/install-free-tools")
def install_free_tools_endpoint() -> Dict[str, Any]:
    return launch_free_tools_installer()


# Observe all requests, including authentication and rate-limit responses.
app.add_middleware(RequestObservabilityMiddleware)


# Serve built frontend static files when present
FRONTEND_DIST = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"
if FRONTEND_DIST.exists():
    app.mount("/", StaticFiles(directory=str(FRONTEND_DIST), html=True), name="frontend")

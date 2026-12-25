from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import threading
import time
from typing import Any, Mapping, Tuple

SESSION_COOKIE_NAME = "gmni_session"
SESSION_TTL_SECONDS = 30 * 24 * 60 * 60  # 30 days
PUBLIC_API_PATHS = {
    "/api/health",
    "/api/auth/status",
    "/api/auth/login",
    "/api/auth/logout",
}

_RATE_LOCK = threading.Lock()
_FAILED_ATTEMPTS: dict[str, list[float]] = {}
_MAX_FAILS = 10
_WINDOW_SECONDS = 15 * 60


def _env_truthy(name: str) -> bool:
    return (os.environ.get(name) or "").strip().lower() in ("1", "true", "yes", "on")


def is_hosted_web() -> bool:
    return (
        _env_truthy("GMNI_HOSTED_WEB")
        or bool((os.environ.get("SPACE_ID") or "").strip())
        or bool((os.environ.get("RENDER") or "").strip())
    )


def get_configured_passcode() -> str:
    return (os.environ.get("GMNI_ACCESS_PASSCODE") or "").strip()


def is_passcode_required() -> bool:
    return bool(get_configured_passcode())


def _signing_key() -> bytes:
    explicit = (os.environ.get("GMNI_SESSION_SECRET") or "").strip()
    if explicit:
        return explicit.encode("utf-8")
    passcode = get_configured_passcode()
    return hashlib.sha256(f"{passcode}:gmni-prsm-v2".encode("utf-8")).digest()


def issue_session_token() -> str:
    payload = {"exp": int(time.time()) + SESSION_TTL_SECONDS, "v": 1}
    raw = json.dumps(payload, separators=(",", ":")).encode("utf-8")
    b64 = base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")
    sig = hmac.new(_signing_key(), b64.encode("ascii"), hashlib.sha256).hexdigest()
    return f"{b64}.{sig}"


def verify_session_token(token: str) -> bool:
    if not token or "." not in token:
        return False
    if not is_passcode_required():
        return True
    try:
        b64, sig = token.strip().split(".", 1)
        expected = hmac.new(_signing_key(), b64.encode("ascii"), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig, expected):
            return False
        padded = b64 + "=" * (-len(b64) % 4)
        payload = json.loads(base64.urlsafe_b64decode(padded).decode("utf-8"))
        return isinstance(payload, dict) and int(payload.get("exp") or 0) > int(time.time())
    except Exception:
        return False


def verify_passcode_with_rate_limit(client_ip: str, candidate: str) -> Tuple[bool, str]:
    configured = get_configured_passcode()
    if not configured:
        return True, ""
    ip = (client_ip or "unknown").strip()[:64]
    now = time.time()
    with _RATE_LOCK:
        history = [t for t in _FAILED_ATTEMPTS.get(ip, []) if now - t < _WINDOW_SECONDS]
        _FAILED_ATTEMPTS[ip] = history
        if len(history) >= _MAX_FAILS:
            return False, "rate_limited"

    if hmac.compare_digest((candidate or "").strip().encode("utf-8"), configured.encode("utf-8")):
        with _RATE_LOCK:
            _FAILED_ATTEMPTS.pop(ip, None)
        return True, ""

    with _RATE_LOCK:
        history = [t for t in _FAILED_ATTEMPTS.get(ip, []) if now - t < _WINDOW_SECONDS]
        history.append(now)
        _FAILED_ATTEMPTS[ip] = history
    return False, "invalid_passcode"


def parse_cookie_header(cookie_header: str) -> dict[str, str]:
    out: dict[str, str] = {}
    if not cookie_header:
        return out
    for part in cookie_header.split(";"):
        if "=" not in part:
            continue
        k, v = part.split("=", 1)
        out[k.strip()] = v.strip()
    return out


def extract_token_from_headers_and_cookies(
    headers: Mapping[str, Any], cookies: Mapping[str, str] | None = None
) -> str:
    lower_headers = {str(k).lower(): str(v) for k, v in headers.items()}
    x_tok = lower_headers.get("x-gmni-token", "").strip()
    if x_tok:
        return x_tok
    auth_hdr = lower_headers.get("authorization", "").strip()
    if auth_hdr.lower().startswith("bearer "):
        return auth_hdr[7:].strip()
    if cookies and cookies.get(SESSION_COOKIE_NAME):
        return cookies[SESSION_COOKIE_NAME].strip()
    parsed = parse_cookie_header(lower_headers.get("cookie", ""))
    return parsed.get(SESSION_COOKIE_NAME, "").strip()


def is_request_authenticated(
    headers: Mapping[str, Any], cookies: Mapping[str, str] | None = None
) -> bool:
    if not is_passcode_required():
        return True
    token = extract_token_from_headers_and_cookies(headers, cookies)
    return verify_session_token(token)

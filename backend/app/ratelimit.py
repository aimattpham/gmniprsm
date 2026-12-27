"""Bounded, process-local sliding-window limits for expensive API routes."""
from __future__ import annotations

from collections import OrderedDict, deque
import math
import os
import threading
import time
from typing import Any, Callable

from starlette.responses import JSONResponse

from .observability import increment

_PROTECTED = frozenset({
    "/api/grade/motion", "/api/grade/creative-dev", "/api/case-study-interview",
    "/api/tutor", "/api/grade/exercise", "/api/assistant/chat",
    "/api/interview/transcribe", "/api/interview/turn", "/api/interview/grade",
    "/api/arsenal/run", "/api/arsenal/storyboard-image", "/api/ai/tts",
    "/api/ai/tts/stream", "/api/ai/tts/local",
})


def _positive_int(name: str, default: int) -> int:
    try:
        return max(1, int(os.environ.get(name, str(default))))
    except ValueError:
        return default


class SlidingWindowLimiter:
    def __init__(self, limit: int = 60, window: float = 60, max_clients: int = 10000,
                 clock: Callable[[], float] = time.monotonic) -> None:
        if limit < 1 or window <= 0 or max_clients < 1:
            raise ValueError("Limits must be positive")
        self.limit, self.window, self.max_clients = limit, window, max_clients
        self.clock = clock
        self._lock = threading.Lock()
        self._clients: OrderedDict[str, deque[float]] = OrderedDict()

    def check(self, client: str) -> tuple[bool, int]:
        now = self.clock()
        with self._lock:
            history = self._clients.get(client)
            if history is None:
                # Remove expired clients from the oldest end before admitting new ones.
                while self._clients:
                    oldest, times = next(iter(self._clients.items()))
                    if times[-1] > now - self.window:
                        break
                    del self._clients[oldest]
                if len(self._clients) >= self.max_clients:
                    return False, max(1, math.ceil(self.window))
                history = deque()
                self._clients[client] = history
            while history and history[0] <= now - self.window:
                history.popleft()
            if len(history) >= self.limit:
                return False, max(1, math.ceil(history[0] + self.window - now))
            history.append(now)
            self._clients.move_to_end(client)
            return True, 0


class RateLimitMiddleware:
    def __init__(self, app: Any, limiter: SlidingWindowLimiter | None = None) -> None:
        self.app = app
        self.limiter = limiter or SlidingWindowLimiter(
            limit=_positive_int("GMNI_AI_RATE_LIMIT", 60),
            window=_positive_int("GMNI_AI_RATE_WINDOW_SECONDS", 60),
        )

    async def __call__(self, scope: dict, receive: Callable, send: Callable) -> None:
        path = scope.get("path", "")
        if scope["type"] == "http" and scope["method"] == "POST" and path in _PROTECTED:
            # ASGI client is set by the server's trusted proxy configuration.
            client = (scope.get("client") or ("unknown", 0))[0]
            allowed, retry_after = self.limiter.check(client)
            if not allowed:
                increment("gmni_rate_limit_rejections_total", (path,))
                response = JSONResponse({"ok": False, "error": "Too many requests", "code": "rate_limited"},
                                        status_code=429, headers={"Retry-After": str(retry_after)})
                await response(scope, receive, send)
                return
        await self.app(scope, receive, send)

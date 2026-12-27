"""Process-local Prometheus metrics and request logging.

Labels are limited to route templates and fixed engine/provider names. User input,
credentials and URL query strings are never recorded.
"""
from __future__ import annotations

import functools
import json
import logging
import math
import os
import threading
import time
from typing import Any, Callable

_BUCKETS = (0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, 30, 60, 120)
_SPECS = {
    "gmni_http_requests_total": ("counter", "HTTP requests", ("method", "route", "status")),
    "gmni_http_request_seconds": ("histogram", "HTTP request duration in seconds", ("method", "route")),
    "gmni_engine_call_seconds": ("histogram", "Engine execution duration in seconds", ("engine",)),
    "gmni_llm_call_seconds": ("histogram", "Provider attempt duration in seconds", ("provider", "outcome")),
    "gmni_llm_estimated_tokens_total": ("counter", "Estimated tokens, using four characters per token", ("provider", "direction")),
    "gmni_llm_estimated_cost_usd_total": ("counter", "Estimated cost in USD at configured rates", ("provider",)),
    "gmni_interview_turns_total": ("counter", "Interview turn requests", ()),
    "gmni_rate_limit_rejections_total": ("counter", "Rate limit rejections", ("route",)),
}
_LOCK = threading.Lock()
_VALUES: dict[tuple[str, tuple[str, ...]], Any] = {}


def _key(name: str, labels: tuple[str, ...]) -> tuple[str, tuple[str, ...]]:
    if len(labels) != len(_SPECS[name][2]):
        raise ValueError("Incorrect metric label count")
    return name, labels


def increment(name: str, labels: tuple[str, ...] = (), amount: float = 1) -> None:
    key = _key(name, labels)
    with _LOCK:
        _VALUES[key] = _VALUES.get(key, 0) + amount


def observe(name: str, labels: tuple[str, ...], seconds: float) -> None:
    key = _key(name, labels)
    with _LOCK:
        buckets, count, total = _VALUES.get(key, ([0] * len(_BUCKETS), 0, 0.0))
        for i, limit in enumerate(_BUCKETS):
            if seconds <= limit:
                buckets[i] += 1
        _VALUES[key] = (buckets, count + 1, total + seconds)


def _escape(value: str) -> str:
    return str(value).replace("\\", "\\\\").replace("\n", "\\n").replace('"', '\\"')


def _labels(names: tuple[str, ...], values: tuple[str, ...]) -> str:
    if not names:
        return ""
    return "{" + ",".join(f'{key}="{_escape(value)}"' for key, value in zip(names, values)) + "}"


def prometheus_text() -> str:
    lines: list[str] = []
    with _LOCK:
        for name, (kind, help_text, names) in _SPECS.items():
            lines.extend((f"# HELP {name} {help_text}", f"# TYPE {name} {kind}"))
            for (metric, values), value in sorted(_VALUES.items()):
                if metric != name:
                    continue
                if kind == "counter":
                    lines.append(f"{name}{_labels(names, values)} {value:g}")
                else:
                    buckets, count, total = value
                    for limit, n in zip(_BUCKETS, buckets):
                        lines.append(f'{name}_bucket{_labels(names + ("le",), values + (str(limit),))} {n}')
                    lines.append(f'{name}_bucket{_labels(names + ("le",), values + ("+Inf",))} {count}')
                    lines.append(f"{name}_sum{_labels(names, values)} {total:g}")
                    lines.append(f"{name}_count{_labels(names, values)} {count}")
    return "\n".join(lines) + "\n"


def record_provider_call(provider: str, outcome: str, elapsed: float, messages: list[dict[str, str]], output: str) -> None:
    """Record estimates without retaining prompts or responses.

    GMNI_LLM_PRICES_USD_PER_MILLION is an optional JSON object mapping provider
    names to objects with input and output USD prices per million tokens.
    Unknown prices do not generate a cost sample.
    """
    observe("gmni_llm_call_seconds", (provider, outcome), elapsed)
    input_tokens = math.ceil(sum(len(str(m.get("content", ""))) for m in messages) / 4)
    output_tokens = math.ceil(len(output) / 4)
    increment("gmni_llm_estimated_tokens_total", (provider, "input"), input_tokens)
    increment("gmni_llm_estimated_tokens_total", (provider, "output"), output_tokens)
    try:
        prices = json.loads(os.environ.get("GMNI_LLM_PRICES_USD_PER_MILLION", "{}"))
        rates = prices.get(provider)
        if not isinstance(rates, dict):
            return
        input_rate, output_rate = float(rates["input"]), float(rates["output"])
        if not all(math.isfinite(v) and v >= 0 for v in (input_rate, output_rate)):
            return
        increment("gmni_llm_estimated_cost_usd_total", (provider,), (input_tokens * input_rate + output_tokens * output_rate) / 1_000_000)
    except (ValueError, TypeError, KeyError, AttributeError):
        pass


def timed_engine(name: str, *, interview_turn: bool = False) -> Callable:
    def decorate(func: Callable) -> Callable:
        @functools.wraps(func)
        def wrapped(*args: Any, **kwargs: Any) -> Any:
            if interview_turn:
                increment("gmni_interview_turns_total")
            start = time.perf_counter()
            try:
                return func(*args, **kwargs)
            finally:
                observe("gmni_engine_call_seconds", (name,), time.perf_counter() - start)
        return wrapped
    return decorate


_LOG = logging.getLogger("gmni.http")
if not _LOG.handlers:
    _handler = logging.StreamHandler()
    _handler.setFormatter(logging.Formatter("%(message)s"))
    _LOG.addHandler(_handler)
    _LOG.setLevel(logging.INFO)
    _LOG.propagate = False


def route_template(scope: dict) -> str:
    return getattr(scope.get("route"), "path", "unmatched")


class RequestObservabilityMiddleware:
    """Measure the complete ASGI response, including streamed bodies."""
    def __init__(self, app: Any) -> None:
        self.app = app

    async def __call__(self, scope: dict, receive: Callable, send: Callable) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        start = time.perf_counter()
        status = 500

        async def measured_send(message: dict) -> None:
            nonlocal status
            if message["type"] == "http.response.start":
                status = message["status"]
            await send(message)

        try:
            await self.app(scope, receive, measured_send)
        finally:
            elapsed = time.perf_counter() - start
            route = route_template(scope)
            method = scope["method"]
            # Avoid arbitrary method strings creating unbounded time series.
            if method not in {"GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"}:
                method = "OTHER"
            increment("gmni_http_requests_total", (method, route, str(status)))
            observe("gmni_http_request_seconds", (method, route), elapsed)
            _LOG.info(json.dumps({"event": "http_request", "method": method, "route": route,
                                  "status": status, "duration_ms": round(elapsed * 1000, 2)}))

import json

from fastapi.testclient import TestClient

from app import main, observability
from app.ratelimit import RateLimitMiddleware, SlidingWindowLimiter


def test_probes_and_metrics(monkeypatch, tmp_path):
    client = TestClient(main.app)
    assert client.get("/healthz").json() == {"ok": True}
    assert client.get("/readyz").json()["database"] == "ready"
    monkeypatch.setenv("GMNI_DATA_DIR", str(tmp_path / "missing"))
    assert client.get("/readyz").status_code == 503
    assert not (tmp_path / "missing").exists()
    assert client.get("/api/health").status_code == 200
    metrics = client.get("/metrics")
    assert metrics.status_code == 200
    assert "text/plain" in metrics.headers["content-type"]
    assert 'gmni_http_requests_total{method="GET",route="/readyz",status="503"}' in metrics.text
    assert 'gmni_http_request_seconds_count{method="GET",route="/healthz"}' in metrics.text
    assert "gmni_http_request_seconds_bucket" in metrics.text


def test_provider_estimates_and_price_configuration(monkeypatch):
    monkeypatch.setenv("GMNI_LLM_PRICES_USD_PER_MILLION", json.dumps({"test": {"input": 2, "output": 4}}))
    observability.record_provider_call("test", "ok", 0.2, [{"content": "12345678"}], "1234")
    metrics = observability.prometheus_text()
    assert 'gmni_llm_estimated_tokens_total{provider="test",direction="input"} 2' in metrics
    assert 'gmni_llm_estimated_cost_usd_total{provider="test"} 8e-06' in metrics
    assert 'gmni_llm_call_seconds_count{provider="test",outcome="ok"}' in metrics
    monkeypatch.setenv("GMNI_LLM_PRICES_USD_PER_MILLION", "invalid")
    observability.record_provider_call("unpriced", "error", 0, [], "")
    assert 'gmni_llm_call_seconds_count{provider="unpriced",outcome="error"}' in observability.prometheus_text()


def test_sliding_window_and_capacity():
    now = [0.0]
    limiter = SlidingWindowLimiter(limit=2, window=10, max_clients=2, clock=lambda: now[0])
    assert limiter.check("a") == (True, 0)
    now[0] = 2
    assert limiter.check("a") == (True, 0)
    assert limiter.check("a") == (False, 8)
    assert limiter.check("b")[0]
    assert not limiter.check("c")[0]
    now[0] = 10
    assert limiter.check("a")[0]
    now[0] = 21
    assert limiter.check("c")[0]


def test_rate_limit_protects_ai_and_leaves_probes_available():
    client = TestClient(RateLimitMiddleware(main.app, SlidingWindowLimiter(limit=1, window=60)))
    first = client.post("/api/interview/turn", json={})
    assert first.status_code == 200
    rejected = client.post("/api/tutor", json={})
    assert rejected.status_code == 429
    assert int(rejected.headers["retry-after"]) > 0
    assert rejected.json()["code"] == "rate_limited"
    assert client.get("/healthz").status_code == 200
    assert 'gmni_rate_limit_rejections_total{route="/api/tutor"}' in observability.prometheus_text()


def test_unknown_routes_do_not_leak_path_into_metrics():
    client = TestClient(main.app)
    client.get("/api/private-user-value")
    assert 'route="unmatched"' in observability.prometheus_text()
    assert "private-user-value" not in observability.prometheus_text()


def test_engine_and_interview_metrics_do_not_capture_user_text():
    client = TestClient(main.app)
    before = observability.prometheus_text()
    previous = next((float(line.split()[-1]) for line in before.splitlines()
                     if line.startswith("gmni_interview_turns_total ")), 0)
    response = client.post("/api/interview/turn", json={"transcript": [
        {"role": "candidate", "text": "private interview answer"}
    ]})
    assert response.status_code == 200
    metrics = client.get("/metrics").text
    assert f"gmni_interview_turns_total {previous + 1:g}\n" in metrics
    assert 'gmni_engine_call_seconds_count{engine="interview_turn"}' in metrics
    assert "private interview answer" not in metrics


def test_readiness_rejects_missing_schema(monkeypatch, tmp_path):
    import sqlite3

    path = tmp_path / "empty"
    path.mkdir()
    sqlite3.connect(path / "alx_career_studio.db").close()
    monkeypatch.setenv("GMNI_DATA_DIR", str(path))
    assert TestClient(main.app).get("/readyz").status_code == 503

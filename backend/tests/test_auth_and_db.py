from types import SimpleNamespace

from fastapi.testclient import TestClient
import pytest

from app import auth, database, main


def test_open_access_and_authentication(monkeypatch):
    client = TestClient(main.app)
    assert client.get("/api/auth/status").json()["authenticated"]
    monkeypatch.setenv("GMNI_ACCESS_PASSCODE", "test-passcode")
    monkeypatch.setenv("GMNI_SESSION_SECRET", "test-signing-key")
    assert client.get("/api/progress").status_code == 401
    assert client.get("/healthz").status_code == 200
    assert client.post("/api/auth/login", json={"passcode": "wrong"}).status_code == 401
    login = client.post("/api/auth/login", json={"passcode": "test-passcode"})
    assert login.status_code == 200
    token = login.json()["token"]
    assert "HttpOnly" in login.headers["set-cookie"]
    assert auth.verify_session_token(token)
    assert client.get("/api/progress").status_code == 200
    assert client.post("/api/auth/logout").status_code == 200
    assert client.get("/api/progress").status_code == 401
    assert client.get("/api/progress", headers={"Authorization": f"Bearer {token}"}).status_code == 200
    assert not auth.verify_session_token(token + "bad")


def test_token_expiry_and_header_precedence(monkeypatch):
    monkeypatch.setenv("GMNI_ACCESS_PASSCODE", "test-passcode")
    monkeypatch.setattr(auth, "time", SimpleNamespace(time=lambda: 1000))
    token = auth.issue_session_token()
    monkeypatch.setattr(auth, "time", SimpleNamespace(time=lambda: 1000 + auth.SESSION_TTL_SECONDS))
    assert not auth.verify_session_token(token)
    assert auth.extract_token_from_headers_and_cookies(
        {"X-GMNI-Token": "first", "Authorization": "Bearer second"}, {auth.SESSION_COOKIE_NAME: "third"}
    ) == "first"
    assert auth.parse_cookie_header("bad; a=1; b=two=three") == {"a": "1", "b": "two=three"}


def test_login_attempt_limit(monkeypatch):
    monkeypatch.setenv("GMNI_ACCESS_PASSCODE", "test-passcode")
    monkeypatch.setattr(auth, "_FAILED_ATTEMPTS", {})
    monkeypatch.setattr(auth, "time", SimpleNamespace(time=lambda: 1000))
    for _ in range(auth._MAX_FAILS):
        assert auth.verify_passcode_with_rate_limit("client", "wrong") == (False, "invalid_passcode")
    assert auth.verify_passcode_with_rate_limit("client", "test-passcode") == (False, "rate_limited")
    assert auth.verify_passcode_with_rate_limit("other", "test-passcode") == (True, "")
    monkeypatch.setattr(auth, "time", SimpleNamespace(time=lambda: 1000 + auth._WINDOW_SECONDS))
    assert auth.verify_passcode_with_rate_limit("client", "test-passcode") == (True, "")


def test_schema_state_and_report_crud():
    conn = database.get_conn()
    try:
        tables = {row["name"] for row in conn.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        assert {"studio_state", "grade_reports"} <= tables
        assert conn.execute("SELECT name FROM sqlite_master WHERE name='idx_grade_reports_module'").fetchone()
    finally:
        conn.close()
    assert database.load_state("user") is None
    database.save_state("user", {"lesson": 1}, "2026-01-01")
    database.save_state("user", {"lesson": 2}, "2026-01-02")
    assert database.load_state("user") == {"lesson": 2}
    report = {"id": "r1", "module": "motion", "deliverable_id": "d1", "project_name": "Example",
              "version": 1, "total_score": 82, "hire_ready": False, "created_at": "2026-01-01"}
    assert database.next_version_for_project("motion", "d1", "Example") == 1
    database.save_grade_report(report)
    assert database.next_version_for_project("motion", "d1", "example") == 2
    assert database.list_grade_reports("motion") == [report]
    assert database.list_grade_reports("creative_dev") == []
    bundle = database.export_all_progress("user")
    assert bundle["state"] == {"lesson": 2}
    assert bundle["grade_reports"] == [report]
    assert database.import_all_progress(bundle, "other")["imported_reports"] == 1
    assert database.load_state("other")["lesson"] == 2


def test_import_filters_invalid_reports_and_rejects_non_objects():
    with pytest.raises(ValueError):
        database.import_all_progress([])
    result = database.import_all_progress({"state": {"a": 1}, "grade_reports": [None, {}, {"id": "x"}]})
    assert result["imported_reports"] == 0
    assert database.load_state("default_user")["a"] == 1

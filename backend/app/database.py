from __future__ import annotations

import datetime
import json
import os
import sqlite3
import urllib.request
from pathlib import Path
from typing import Any, Dict, List

_DEFAULT_DB_DIR = Path(__file__).resolve().parent.parent / "data"


def _get_db_dir() -> Path:
    env_dir = (os.environ.get("GMNI_DATA_DIR") or "").strip()
    return Path(env_dir) if env_dir else _DEFAULT_DB_DIR


def _get_db_path() -> Path:
    return _get_db_dir() / "alx_career_studio.db"


DB_DIR = _get_db_dir()
DB_PATH = _get_db_path()


def _upstash_config() -> tuple[str, str]:
    url = (os.environ.get("UPSTASH_REDIS_REST_URL") or "").strip().rstrip("/")
    token = (os.environ.get("UPSTASH_REDIS_REST_TOKEN") or "").strip()
    return url, token


def _upstash_cmd(cmd: List[Any]) -> Any:
    url, token = _upstash_config()
    if not url or not token:
        return None
    try:
        req = urllib.request.Request(
            url,
            data=json.dumps(cmd).encode("utf-8"),
            headers={
                "Authorization": f"Bearer {token}",
                "Content-Type": "application/json",
            },
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=4.0) as resp:
            parsed = json.loads(resp.read().decode("utf-8", errors="replace"))
            return parsed.get("result")
    except Exception:
        return None


def _cloud_mirror_state(state_key: str, payload: Dict[str, Any], updated_at: str) -> None:
    if not all(_upstash_config()):
        return
    blob = json.dumps({"payload": payload, "updated_at": updated_at})
    _upstash_cmd(["SET", f"gmni:state:{state_key}", blob])


def _cloud_load_state(state_key: str) -> Dict[str, Any] | None:
    if not all(_upstash_config()):
        return None
    raw = _upstash_cmd(["GET", f"gmni:state:{state_key}"])
    if not isinstance(raw, str) or not raw:
        return None
    try:
        obj = json.loads(raw)
        if isinstance(obj, dict) and isinstance(obj.get("payload"), dict):
            return obj["payload"]
    except Exception:
        return None
    return None


def _cloud_mirror_report(report: Dict[str, Any]) -> None:
    if not all(_upstash_config()):
        return
    rid = str(report.get("id") or "")
    if rid:
        _upstash_cmd(["HSET", "gmni:grade_reports", rid, json.dumps(report)])


def _cloud_load_reports() -> List[Dict[str, Any]]:
    if not all(_upstash_config()):
        return []
    raw = _upstash_cmd(["HVALS", "gmni:grade_reports"])
    if not isinstance(raw, list):
        return []
    out: List[Dict[str, Any]] = []
    for item in raw:
        if isinstance(item, str):
            try:
                parsed = json.loads(item)
                if isinstance(parsed, dict) and parsed.get("id"):
                    out.append(parsed)
            except Exception:
                continue
    return out


def get_conn() -> sqlite3.Connection:
    db_dir = _get_db_dir()
    db_path = db_dir / "alx_career_studio.db"
    db_dir.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path), timeout=5.0)
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA busy_timeout=5000;")
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    conn = get_conn()
    try:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS studio_state (
                state_key TEXT PRIMARY KEY,
                payload_json TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS grade_reports (
                id TEXT PRIMARY KEY,
                module TEXT NOT NULL,
                deliverable_id TEXT NOT NULL,
                project_name TEXT NOT NULL,
                version INTEGER NOT NULL,
                total_score INTEGER NOT NULL,
                hire_ready INTEGER NOT NULL,
                report_json TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_grade_reports_module
            ON grade_reports(module, created_at DESC);
            """
        )
        conn.commit()
    finally:
        conn.close()


def save_state(state_key: str, payload: Dict[str, Any], updated_at: str) -> None:
    conn = get_conn()
    try:
        conn.execute(
            """
            INSERT INTO studio_state (state_key, payload_json, updated_at)
            VALUES (?, ?, ?)
            ON CONFLICT(state_key) DO UPDATE SET
                payload_json = excluded.payload_json,
                updated_at = excluded.updated_at
            """,
            (state_key, json.dumps(payload), updated_at),
        )
        conn.commit()
    finally:
        conn.close()
    _cloud_mirror_state(state_key, payload, updated_at)


def load_state(state_key: str) -> Dict[str, Any] | None:
    conn = get_conn()
    try:
        row = conn.execute(
            "SELECT payload_json FROM studio_state WHERE state_key = ?", (state_key,)
        ).fetchone()
        if row:
            return json.loads(row["payload_json"])
    finally:
        conn.close()
    cloud = _cloud_load_state(state_key)
    if cloud:
        now = datetime.datetime.now(datetime.timezone.utc).isoformat()
        save_state(state_key, cloud, str(cloud.get("updatedAt") or now))
        return cloud
    return None


def save_grade_report(report: Dict[str, Any]) -> None:
    conn = get_conn()
    try:
        conn.execute(
            """
            INSERT OR REPLACE INTO grade_reports
            (id, module, deliverable_id, project_name, version, total_score, hire_ready, report_json, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                report["id"],
                report["module"],
                report["deliverable_id"],
                report["project_name"],
                int(report["version"]),
                int(report["total_score"]),
                1 if report["hire_ready"] else 0,
                json.dumps(report),
                report["created_at"],
            ),
        )
        conn.commit()
    finally:
        conn.close()
    _cloud_mirror_report(report)


def list_grade_reports(module: str | None = None) -> List[Dict[str, Any]]:
    conn = get_conn()
    try:
        if module:
            rows = conn.execute(
                "SELECT report_json FROM grade_reports WHERE module = ? ORDER BY created_at DESC LIMIT 100",
                (module,),
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT report_json FROM grade_reports ORDER BY created_at DESC LIMIT 100"
            ).fetchall()
        local_reports = [json.loads(r["report_json"]) for r in rows]
    finally:
        conn.close()
    if local_reports:
        return local_reports
    cloud_reports = _cloud_load_reports()
    if module:
        cloud_reports = [r for r in cloud_reports if r.get("module") == module]
    return sorted(cloud_reports, key=lambda r: str(r.get("created_at") or ""), reverse=True)[:100]


def export_all_progress(state_key: str = "default_user") -> Dict[str, Any]:
    return {
        "schema_version": 1,
        "exported_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "state": load_state(state_key) or {},
        "grade_reports": list_grade_reports(),
    }


def import_all_progress(bundle: Dict[str, Any], state_key: str = "default_user") -> Dict[str, Any]:
    if not isinstance(bundle, dict):
        raise ValueError("Backup file must be a JSON object.")
    now = datetime.datetime.now(datetime.timezone.utc).isoformat()
    raw_state = bundle.get("state") if isinstance(bundle.get("state"), dict) else bundle
    raw_reports = bundle.get("grade_reports")
    if not isinstance(raw_reports, list):
        raw_reports = raw_state.get("gradeReports") if isinstance(raw_state.get("gradeReports"), list) else []

    init_db()
    imported_reports = 0
    for rep in raw_reports:
        if isinstance(rep, dict) and rep.get("id") and rep.get("module") and rep.get("deliverable_id"):
            clean_rep = {
                **rep,
                "project_name": str(rep.get("project_name") or "Untitled Deliverable"),
                "version": int(rep.get("version") or 1),
                "total_score": int(rep.get("total_score") or 0),
                "hire_ready": bool(rep.get("hire_ready", False)),
                "created_at": str(rep.get("created_at") or now),
            }
            save_grade_report(clean_rep)
            imported_reports += 1

    clean_state = dict(raw_state) if isinstance(raw_state, dict) else {}
    clean_state["updatedAt"] = str(clean_state.get("updatedAt") or now)
    save_state(state_key, clean_state, now)
    return {
        "ok": True,
        "imported_reports": imported_reports,
        "updated_at": now,
    }


def next_version_for_project(module: str, deliverable_id: str, project_name: str) -> int:
    conn = get_conn()
    try:
        row = conn.execute(
            """
            SELECT MAX(version) AS max_v FROM grade_reports
            WHERE module = ? AND deliverable_id = ? AND lower(project_name) = lower(?)
            """,
            (module, deliverable_id, project_name),
        ).fetchone()
        max_v = row["max_v"] if row and row["max_v"] is not None else 0
        return int(max_v) + 1
    finally:
        conn.close()

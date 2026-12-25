from __future__ import annotations

import json
import sqlite3
from pathlib import Path
from typing import Any, Dict, List

DB_DIR = Path(__file__).resolve().parent.parent / "data"
DB_PATH = DB_DIR / "alx_career_studio.db"


def get_conn() -> sqlite3.Connection:
    DB_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(DB_PATH), timeout=5.0)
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


def load_state(state_key: str) -> Dict[str, Any] | None:
    conn = get_conn()
    try:
        row = conn.execute(
            "SELECT payload_json FROM studio_state WHERE state_key = ?", (state_key,)
        ).fetchone()
        if not row:
            return None
        return json.loads(row["payload_json"])
    finally:
        conn.close()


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
        return [json.loads(r["report_json"]) for r in rows]
    finally:
        conn.close()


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

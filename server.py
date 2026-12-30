#!/usr/bin/env python3
"""智慧园区 AIoT 能碳与运维智能体 · 零依赖演示服务。

功能：
- 静态托管 web/ 下的前端页面（可离线演示，也可通过本服务访问）；
- 提供 /api/health 与 /api/audit，把运行、下钻、导出预览等操作落 SQLite 审计流水；
- 仅使用 Python 标准库，无需安装任何依赖。

用法：
    python3 server.py --port 8770
"""
from __future__ import annotations

import argparse
import json
import os
import sqlite3
import urllib.parse
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any, Dict, List, Tuple

ROOT = Path(__file__).resolve().parent
WEB_DIR = (ROOT / "web").resolve()
DEFAULT_DB = ROOT / "var" / "audit.db"
CST = timezone(timedelta(hours=8))
ALLOWED_ACTIONS = {"run_demo", "drilldown", "export_preview", "reset"}
CONTENT_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".svg": "image/svg+xml; charset=utf-8",
    ".png": "image/png",
    ".json": "application/json; charset=utf-8",
    ".ico": "image/x-icon",
}


def db_path() -> Path:
    return Path(os.environ.get("AIOT_AUDIT_DB") or DEFAULT_DB)


def now_text() -> str:
    return datetime.now(CST).strftime("%Y-%m-%d %H:%M:%S")


def connect() -> sqlite3.Connection:
    path = db_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(path), timeout=10)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with connect() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS audit (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                ts TEXT NOT NULL,
                action TEXT NOT NULL,
                actor TEXT NOT NULL,
                module TEXT DEFAULT '',
                detail TEXT NOT NULL,
                audit_id TEXT DEFAULT ''
            )
            """
        )
        conn.commit()


def add_audit(payload: Dict[str, Any]) -> Dict[str, Any]:
    action = str(payload.get("action") or "").strip()
    if action not in ALLOWED_ACTIONS:
        raise ValueError(f"不支持的操作类型：{action or '(空)'}")
    detail = str(payload.get("detail") or "").strip()[:500]
    if not detail:
        raise ValueError("detail 不能为空")
    actor = str(payload.get("actor") or "演示用户").strip()[:60]
    module = str(payload.get("module") or "").strip()[:60]
    audit_id = str(payload.get("audit_id") or "").strip()[:80]
    ts = now_text()
    with connect() as conn:
        cur = conn.execute(
            "INSERT INTO audit (ts, action, actor, module, detail, audit_id) VALUES (?, ?, ?, ?, ?, ?)",
            (ts, action, actor, module, detail, audit_id),
        )
        conn.commit()
        return {"id": cur.lastrowid, "ts": ts, "action": action, "actor": actor, "module": module, "detail": detail, "audit_id": audit_id}


def list_audit(limit: int = 50) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
    limit = max(1, min(int(limit), 200))
    with connect() as conn:
        rows = conn.execute("SELECT * FROM audit ORDER BY id DESC LIMIT ?", (limit,)).fetchall()
        total = conn.execute("SELECT COUNT(*) FROM audit").fetchone()[0]
        by_action_rows = conn.execute("SELECT action, COUNT(*) AS n FROM audit GROUP BY action").fetchall()
    items = [dict(r) for r in rows]
    stats = {"total": total, "by_action": {r["action"]: r["n"] for r in by_action_rows}}
    return items, stats


class Handler(BaseHTTPRequestHandler):
    server_version = "SmartCampusAIoT/1.0"

    def log_message(self, fmt: str, *args: Any) -> None:
        if "/api/" in (args[0] if args else ""):
            super().log_message(fmt, *args)

    def _send_json(self, data: Any, status: int = 200) -> None:
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _send_file(self, path: Path) -> None:
        if not path.is_file():
            self._send_json({"error": "文件不存在"}, 404)
            return
        body = path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", CONTENT_TYPES.get(path.suffix.lower(), "application/octet-stream"))
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self) -> Dict[str, Any]:
        length = int(self.headers.get("Content-Length") or 0)
        if length <= 0 or length > 20000:
            raise ValueError("请求体为空或过大")
        raw = self.rfile.read(length)
        try:
            data = json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            raise ValueError("请求体不是合法 JSON")
        if not isinstance(data, dict):
            raise ValueError("请求体必须是 JSON 对象")
        return data

    def _resolve_web(self, request_path: str) -> Path:
        rel = request_path.lstrip("/") or "index.html"
        target = (WEB_DIR / rel).resolve()
        if target != WEB_DIR and WEB_DIR not in target.parents:
            raise ValueError("非法路径")
        return target

    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        try:
            if path == "/api/health":
                with connect() as conn:
                    count = conn.execute("SELECT COUNT(*) FROM audit").fetchone()[0]
                self._send_json({"status": "ok", "app": "smart-campus-aiot-agent", "version": "1.0.0-demo", "audit_count": count})
                return
            if path == "/api/audit":
                qs = urllib.parse.parse_qs(parsed.query)
                limit = int((qs.get("limit") or ["50"])[0])
                items, stats = list_audit(limit)
                self._send_json({"items": items, "stats": stats})
                return
            if path == "/api":
                self._send_json({
                    "name": "smart-campus-aiot-agent",
                    "endpoints": ["GET /api/health", "GET /api/audit?limit=50", "POST /api/audit"],
                    "note": "离线演示能力在 web/index.html；本服务补充审计流水持久化。",
                })
                return
            if path.startswith("/api/"):
                self._send_json({"error": "接口不存在"}, 404)
                return
            if path == "/favicon.ico":
                self._send_file(WEB_DIR / "assets" / "logo.svg")
                return
            target = self._resolve_web(path)
            if target.is_dir():
                target = target / "index.html"
            self._send_file(target)
        except (ValueError, KeyError) as exc:
            self._send_json({"error": str(exc)}, 400)
        except Exception as exc:  # 演示兜底，避免服务中断
            self._send_json({"error": f"服务异常：{exc}"}, 500)

    def do_POST(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/audit":
            try:
                data = self._read_json()
                item = add_audit(data)
                self._send_json({"ok": True, "item": item}, 201)
            except ValueError as exc:
                self._send_json({"error": str(exc)}, 400)
            except Exception as exc:
                self._send_json({"error": f"写入失败：{exc}"}, 500)
            return
        self._send_json({"error": "接口不存在"}, 404)


def run(host: str = "127.0.0.1", port: int = 8770) -> None:
    init_db()
    httpd = ThreadingHTTPServer((host, port), Handler)
    print(f"智慧园区 AIoT 演示服务已启动：http://{host}:{port}")
    print(f"审计库：{db_path()}")
    print("按 Ctrl+C 结束。")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n已停止。")
    finally:
        httpd.server_close()


def main() -> int:
    parser = argparse.ArgumentParser(description="智慧园区 AIoT 演示服务")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8770)
    args = parser.parse_args()
    run(args.host, args.port)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

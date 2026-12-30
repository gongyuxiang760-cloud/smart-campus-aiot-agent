import json
import os
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from http.server import ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
import sys
sys.path.insert(0, str(ROOT))

import server


class ServerTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        os.environ["AIOT_AUDIT_DB"] = str(Path(self.tmp.name) / "audit.db")
        server.init_db()
        self.httpd = ThreadingHTTPServer(("127.0.0.1", 0), server.Handler)
        self.port = self.httpd.server_address[1]
        threading.Thread(target=self.httpd.serve_forever, daemon=True).start()

    def tearDown(self):
        self.httpd.shutdown()
        self.httpd.server_close()
        os.environ.pop("AIOT_AUDIT_DB", None)
        self.tmp.cleanup()

    def _req(self, path, method="GET", data=None, raw=False):
        req = urllib.request.Request(f"http://127.0.0.1:{self.port}{path}", method=method)
        body = None
        if data is not None:
            body = json.dumps(data).encode("utf-8")
            req.add_header("Content-Type", "application/json")
        with urllib.request.urlopen(req, data=body, timeout=10) as resp:
            content = resp.read().decode("utf-8")
            if raw:
                return resp.status, resp.headers.get("Content-Type", ""), content
            return resp.status, json.loads(content)

    def test_static_and_health(self):
        status, ctype, html = self._req("/", raw=True)
        self.assertEqual(status, 200)
        self.assertIn("text/html", ctype)
        self.assertIn("星海园区", html)
        self.assertNotIn("敢为", html)
        status, ctype, js = self._req("/app.js", raw=True)
        self.assertIn("javascript", ctype)
        self.assertIn("recordAudit", js)
        status, health = self._req("/api/health")
        self.assertEqual(status, 200)
        self.assertEqual(health["status"], "ok")
        self.assertEqual(health["audit_count"], 0)

    def test_audit_post_and_list(self):
        for action, detail in [("run_demo", "生成能碳简报"), ("drilldown", "下钻A座写字楼"), ("export_preview", "导出报告预览")]:
            status, res = self._req("/api/audit", "POST", {"action": action, "detail": detail, "actor": "测试员", "module": "energy-assistant", "audit_id": "XH-TEST-001"})
            self.assertEqual(status, 201)
            self.assertTrue(res["ok"])
        # reset event
        self._req("/api/audit", "POST", {"action": "reset", "detail": "重置演示"})
        status, data = self._req("/api/audit?limit=10")
        self.assertEqual(status, 200)
        self.assertEqual(data["stats"]["total"], 4)
        self.assertEqual(data["items"][0]["action"], "reset")
        self.assertEqual(data["stats"]["by_action"]["run_demo"], 1)

    def test_invalid_audit_rejected(self):
        with self.assertRaises(urllib.error.HTTPError) as cm:
            self._req("/api/audit", "POST", {"action": "evil", "detail": "x"})
        self.assertEqual(cm.exception.code, 400)
        with self.assertRaises(urllib.error.HTTPError) as cm:
            self._req("/api/audit", "POST", {"action": "run_demo", "detail": ""})
        self.assertEqual(cm.exception.code, 400)

    def test_no_external_script_dependency(self):
        html = (ROOT / "web" / "index.html").read_text(encoding="utf-8")
        self.assertNotIn("http://", html)
        self.assertNotIn("https://", html)


if __name__ == "__main__":
    unittest.main()

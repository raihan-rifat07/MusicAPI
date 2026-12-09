import json
import os
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import cf_clearance
from cf_clearance import _parse_cookies, _parse_session, cf_get, clear_session, enabled


class _StubServiceHandler(BaseHTTPRequestHandler):
    calls = 0
    fail_with = 0
    cookie_form = "list"

    def log_message(self, *args):
        pass

    def do_POST(self):
        _StubServiceHandler.calls += 1
        length = int(self.headers.get("Content-Length") or 0)
        body = json.loads(self.rfile.read(length) or b"{}")
        assert body.get("url"), "service needs a url"
        assert body.get("mode") == "waf-session"
        if _StubServiceHandler.fail_with:
            self.send_response(_StubServiceHandler.fail_with)
            self.end_headers()
            return
        if _StubServiceHandler.cookie_form == "string":
            cookies = "cf_clearance=abc123; cf_bm=xyz"
        elif _StubServiceHandler.cookie_form == "dict":
            cookies = {"cf_clearance": "abc123"}
        else:
            cookies = [{"name": "cf_clearance", "value": "abc123"}]
        payload = {
            "code": 200,
            "cookies": cookies,
            "headers": {"user-agent": "StubUA/1.0"},
            "token": "turnstile-token-1",
        }
        data = json.dumps(payload).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


class _StubTargetHandler(BaseHTTPRequestHandler):
    hits = 0

    def log_message(self, *args):
        pass

    def do_GET(self):
        _StubTargetHandler.hits += 1
        cookie = self.headers.get("Cookie") or ""
        if "cf_clearance=abc123" in cookie:
            body = b"OK-WITH-SESSION"
            self.send_response(200)
        else:
            body = b"challenge"
            self.send_response(403)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


def _start(handler):
    srv = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    return srv


class CfClearanceTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.service = _start(_StubServiceHandler)
        cls.target = _start(_StubTargetHandler)
        cls.service_url = f"http://127.0.0.1:{cls.service.server_address[1]}"
        cls.target_url = f"http://127.0.0.1:{cls.target.server_address[1]}/page"

    @classmethod
    def tearDownClass(cls):
        cls.service.shutdown()
        cls.target.shutdown()

    def setUp(self):
        os.environ["CF_CLEARANCE_URL"] = self.service_url
        os.environ["CF_CLEARANCE_TIMEOUT_MS"] = "5000"
        os.environ["CF_CLEARANCE_TTL_MS"] = "900000"
        _StubServiceHandler.calls = 0
        _StubServiceHandler.fail_with = 0
        _StubServiceHandler.cookie_form = "list"
        _StubTargetHandler.hits = 0
        clear_session()

    def tearDown(self):
        for key in ("CF_CLEARANCE_URL", "CF_CLEARANCE_AUTH_TOKEN",
                    "CF_CLEARANCE_TIMEOUT_MS", "CF_CLEARANCE_TTL_MS"):
            os.environ.pop(key, None)
        clear_session()

    def test_disabled_by_default(self):
        os.environ.pop("CF_CLEARANCE_URL", None)
        self.assertFalse(enabled())
        r = cf_get(self.target_url, timeout=5)
        self.assertEqual(r.status_code, 403)
        self.assertEqual(_StubServiceHandler.calls, 0)

    def test_session_retry_and_reuse(self):
        r = cf_get(self.target_url, timeout=5)
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.text, "OK-WITH-SESSION")
        self.assertEqual(_StubServiceHandler.calls, 1)
        r2 = cf_get(self.target_url, timeout=5)
        self.assertEqual(r2.status_code, 200)
        self.assertEqual(_StubServiceHandler.calls, 1)

    def test_parallel_requests_mint_once(self):
        results = []
        threads = [threading.Thread(target=lambda: results.append(cf_get(self.target_url, timeout=5)))
                   for _ in range(10)]
        for t in threads:
            t.start()
        for t in threads:
            t.join()
        self.assertTrue(all(r.status_code == 200 for r in results))
        self.assertEqual(_StubServiceHandler.calls, 1)

    def test_ttl_expiry_refetches(self):
        os.environ["CF_CLEARANCE_TTL_MS"] = "50"
        cf_get(self.target_url, timeout=5)
        self.assertEqual(_StubServiceHandler.calls, 1)
        import time
        time.sleep(0.08)
        cf_get(self.target_url, timeout=5)
        self.assertEqual(_StubServiceHandler.calls, 2)

    def test_cookie_string_and_dict_forms(self):
        _StubServiceHandler.cookie_form = "string"
        s = cf_clearance.get_session(self.target_url, force_refresh=True)
        self.assertEqual(s["cookies"].get("cf_clearance"), "abc123")
        _StubServiceHandler.cookie_form = "dict"
        s = cf_clearance.get_session(self.target_url, force_refresh=True)
        self.assertEqual(s["cookies"].get("cf_clearance"), "abc123")
        self.assertEqual(s["token"], "turnstile-token-1")
        self.assertEqual(s["headers"].get("user-agent"), "StubUA/1.0")

    def test_service_500_fails_soft(self):
        _StubServiceHandler.fail_with = 500
        r = cf_get(self.target_url, timeout=5)
        self.assertEqual(r.status_code, 403)
        self.assertEqual(_StubServiceHandler.calls, 1)

    def test_service_unreachable_fails_soft(self):
        os.environ["CF_CLEARANCE_URL"] = "http://127.0.0.1:1"
        r = cf_get(self.target_url, timeout=5)
        self.assertEqual(r.status_code, 403)

    def test_parse_session_rejects_bad_code(self):
        self.assertIsNone(_parse_session({"code": 500, "cookies": []}))
        self.assertIsNone(_parse_session({"code": 200, "cookies": []}))
        self.assertIsNone(_parse_session("nope"))
        self.assertEqual(
            _parse_cookies("cf_clearance=abc123; cf_bm=xyz").get("cf_clearance"),
            "abc123")


if __name__ == "__main__":
    unittest.main()

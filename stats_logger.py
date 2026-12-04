"""ApiHubStats logger — Flask before_request/after_request (stdlib only).

Fire-and-forget: the POST runs in a daemon thread, never awaited.
No-op when COLLECTOR_URL or STATS_KEY env is missing; collector down
=> requests keep working normally.

Usage (in app.py, after the app is created):
    from stats_logger import init_stats_logging
    init_stats_logging(app, "music")
"""
import json
import os
import re
import threading
import time
import urllib.request
from datetime import datetime, timezone

from flask import g, request

_SENSITIVE = re.compile(r"key|token|password|authorization|api_key|secret|passwd|auth", re.I)
_SKIP_PREFIXES = ("/static/", "/favicon.ico")


def _redact_query(args) -> dict:
    return {k: ("***" if _SENSITIVE.search(k) else v) for k, v in args.items()}


def _redact_path(path: str) -> str:
    if "?" not in path:
        return path
    base, qs = path.split("?", 1)
    parts = []
    for pair in qs.split("&"):
        k = pair.split("=", 1)[0]
        parts.append(f"{k}=***" if _SENSITIVE.search(k or "") else pair)
    return base + "?" + "&".join(parts)


def _send(url: str, key: str, event: dict) -> None:
    try:
        req = urllib.request.Request(
            url.rstrip("/") + "/api/event",
            data=json.dumps(event).encode(),
            headers={"Content-Type": "application/json", "X-Stats-Key": key},
            method="POST",
        )
        urllib.request.urlopen(req, timeout=0.5).read()
    except Exception:
        pass  # collector down/unreachable => swallow, API unaffected


def init_stats_logging(app, api_id: str) -> None:
    collector = os.environ.get("COLLECTOR_URL", "")
    key = os.environ.get("STATS_KEY", "")
    if not collector or not key:
        return  # env-gated no-op: nothing registered

    @app.before_request
    def _stats_start():
        g._stats_started = time.monotonic()

    @app.after_request
    def _stats_log(response):
        if request.path.startswith(_SKIP_PREFIXES):
            return response
        try:
            rule = request.url_rule.rule if request.url_rule else request.path
            event = {
                "api": api_id, "endpoint": rule, "method": request.method,
                "path": _redact_path(request.full_path.rstrip("?") if request.query_string else request.path),
                "query": _redact_query(request.args),
                "ip": (request.headers.get("X-Forwarded-For", "").split(",")[0].strip()
                       or request.remote_addr or ""),
                "ua": request.headers.get("User-Agent", ""),
                "referer": request.headers.get("Referer", ""),
                "origin": request.headers.get("Origin", ""),
                "status": response.status_code,
                "ms": round((time.monotonic() - getattr(g, "_stats_started", time.monotonic())) * 1000),
                "size": int(response.headers.get("Content-Length", 0) or 0),
                "headers": {"content-type": request.headers.get("Content-Type", ""),
                            "accept": request.headers.get("Accept", "")},
                "bodySize": int(request.headers.get("Content-Length", 0) or 0),
                "bodyType": request.headers.get("Content-Type", ""),
                "rateLimited": response.status_code == 429,
                "error": f"HTTP {response.status_code}" if response.status_code >= 400 else "",
                "ts": datetime.now(timezone.utc).isoformat(),
            }
            threading.Thread(target=_send, args=(collector, key, event), daemon=True).start()
        except Exception:
            pass  # logging must never break a response
        return response

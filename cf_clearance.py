# cf_clearance.py — Cloudflare clearance client (env-gated, default OFF).
#
# Speaks the shared POST /cf-clearance-scraper API of:
#   - AyGemuy/cftoken-api (MIT) — Docker service, port 3000
#   - 0xsongsu/cf-clearance-scraper (see its LICENSE; its README states ISC)
# No solver code is vendored here. This module only talks to a clearance
# service the operator deploys separately; without one, nothing changes.
# MusicAPI itself stays AGPL-3.0.
#
# Config (environment):
#   CF_CLEARANCE_URL         e.g. http://localhost:3000 — unset/empty = OFF
#   CF_CLEARANCE_AUTH_TOKEN  sent as `authToken` when the service requires it
#   CF_CLEARANCE_TIMEOUT_MS  request timeout to the service (default 45000)
#   CF_CLEARANCE_TTL_MS      how long a minted session is reused (default 900000)
#
# Behaviour:
#   - cf_get() behaves exactly like requests.get() while OFF.
#   - While ON it tries the direct request first; only on a 403/503 does it
#     mint one WAF session for the URL's origin and retry once with that
#     session's cookies + headers. A minted session is cached per origin and
#     reused until its TTL expires, so a block does not re-solve per request.
#   - Any failure to reach the service, or a non-200 answer from it, fails
#     soft: the caller gets the original response, as if the layer was off.

import os
import threading
import time
from urllib.parse import urlparse

import requests

_ENDPOINT = "/cf-clearance-scraper"
_CF_STATUSES = (403, 503)


def _env_int(name, default):
    try:
        return int(os.environ.get(name, "") or default)
    except (TypeError, ValueError):
        return default


def _base_url():
    return (os.environ.get("CF_CLEARANCE_URL") or "").strip().rstrip("/")


def enabled():
    return bool(_base_url())


def _timeout_s():
    return _env_int("CF_CLEARANCE_TIMEOUT_MS", 45000) / 1000.0


def _ttl_s():
    return _env_int("CF_CLEARANCE_TTL_MS", 900000) / 1000.0


def _origin(url):
    p = urlparse(url)
    return f"{p.scheme}://{p.netloc}".lower()


def _parse_cookies(raw):
    out = {}
    if isinstance(raw, dict):
        for k, v in raw.items():
            if k:
                out[str(k)] = str(v)
    elif isinstance(raw, str):
        for part in raw.split(";"):
            part = part.strip()
            if "=" in part:
                k, v = part.split("=", 1)
                if k.strip():
                    out[k.strip()] = v.strip()
    elif isinstance(raw, (list, tuple)):
        for item in raw:
            if isinstance(item, dict):
                name = item.get("name")
                if name:
                    out[str(name)] = str(item.get("value", ""))
            elif isinstance(item, str):
                for part in item.split(";"):
                    part = part.strip()
                    if "=" in part:
                        k, v = part.split("=", 1)
                        if k.strip():
                            out[k.strip()] = v.strip()
    return out


def _parse_session(payload):
    if not isinstance(payload, dict):
        return None
    for key in ("code", "status"):
        val = payload.get(key)
        if val is not None and val not in (200, "200"):
            return None
    data = payload.get("data") if isinstance(payload.get("data"), dict) else payload
    cookies = _parse_cookies(data.get("cookies") or payload.get("cookies"))
    headers = data.get("headers") or payload.get("headers") or {}
    if not isinstance(headers, dict):
        headers = {}
    headers = {str(k): str(v) for k, v in headers.items() if v is not None}
    token = (data.get("token") or data.get("turnstileToken")
             or payload.get("token") or payload.get("turnstileToken"))
    if not cookies and not headers and not token:
        return None
    return {"cookies": cookies, "headers": headers, "token": token or ""}


class _SessionCache:

    def __init__(self):
        self._lock = threading.Lock()
        self._sessions = {}
        self._inflight = {}

    def get(self, url, force_refresh=False):
        base = _base_url()
        if not base:
            return None
        origin = _origin(url)
        now = time.time()
        with self._lock:
            hit = self._sessions.get(origin)
            if hit and not force_refresh and now - hit[0] < _ttl_s():
                return hit[1]
            event = self._inflight.get(origin)
            if event is None:
                event = threading.Event()
                self._inflight[origin] = event
                owner = True
            else:
                owner = False
        if not owner:
            event.wait(timeout=_timeout_s() + 5)
            with self._lock:
                hit = self._sessions.get(origin)
                if hit and time.time() - hit[0] < _ttl_s():
                    return hit[1]
            return None
        try:
            session = self._mint(base, url)
        finally:
            with self._lock:
                self._inflight.pop(origin, None)
                event.set()
        if session is None:
            return None
        with self._lock:
            self._sessions[origin] = (time.time(), session)
        return session

    def _mint(self, base, url):
        body = {"url": url, "mode": "waf-session"}
        token = (os.environ.get("CF_CLEARANCE_AUTH_TOKEN") or "").strip()
        if token:
            body["authToken"] = token
        try:
            r = requests.post(base + _ENDPOINT, json=body,
                              headers={"Content-Type": "application/json"},
                              timeout=_timeout_s())
        except Exception as e:
            print(f"CF clearance service unreachable ({base}): {e}")
            return None
        if r.status_code != 200:
            print(f"CF clearance service HTTP {r.status_code} for {url}")
            return None
        try:
            session = _parse_session(r.json())
        except Exception as e:
            print(f"CF clearance bad response for {url}: {e}")
            return None
        if session is None:
            print(f"CF clearance returned no session for {url}")
        return session

    def clear(self, url=None):
        with self._lock:
            if url is None:
                self._sessions.clear()
            else:
                self._sessions.pop(_origin(url), None)


_cache = _SessionCache()


def get_session(url, force_refresh=False):
    return _cache.get(url, force_refresh=force_refresh)


def clear_session(url=None):
    _cache.clear(url)


def cf_get(url, headers=None, timeout=15, **kwargs):
    if not enabled():
        return requests.get(url, headers=headers, timeout=timeout, **kwargs)
    try:
        r = requests.get(url, headers=headers, timeout=timeout, **kwargs)
    except Exception:
        raise
    if r.status_code not in _CF_STATUSES:
        return r
    session = get_session(url)
    if not session:
        return r
    merged = dict(headers or {})
    for k, v in session["headers"].items():
        merged[k] = v
    try:
        return requests.get(url, headers=merged, cookies=session["cookies"],
                            timeout=timeout, **kwargs)
    except Exception:
        return r

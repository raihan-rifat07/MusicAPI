
from flask import Flask, render_template, jsonify, request, Response, redirect
import os
import requests
import re

import music_api
import jiosaavn
import spotify as spotify_api
import gaana as gaana_api
import resolver as resolver_api








from music_api import _base_title, _norm_text, _pc_bucket


def _merge_songs(songs, query):
    q = _norm_text(query)

    def key(t):
        name = _norm_text(t.get("name"))
        base = _base_title(t.get("name"))
        tier = 0 if base == q else (1 if base.startswith(q) else 2)
        pc = int(t.get("playCount") or 0)
        weight = 10 if t.get("play_url") else 1



        return (tier, -_pc_bucket(pc) * weight, 0 if name == q else 1, -pc)

    return sorted(songs or [], key=key)

app = Flask(__name__)
app.config["TEMPLATES_AUTO_RELOAD"] = True
# Sessions/OAuth need a secret; set SECRET_KEY in production so logins
# survive restarts (per-process fallback keeps local dev zero-config).
import secrets as _secrets
from datetime import timedelta as _timedelta

app.secret_key = os.environ.get("SECRET_KEY") or _secrets.token_hex(32)
app.config["PERMANENT_SESSION_LIFETIME"] = _timedelta(days=30)
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"

# Native apps (Tauri desktop / Capacitor Android) call this API cross-origin
# from their webview origins; allow exactly those, with credentials.
_NATIVE_ORIGINS = {
    "https://localhost", "capacitor://localhost",
    "http://tauri.localhost", "https://tauri.localhost", "tauri://localhost",
}


@app.before_request
def _native_preflight():
    if request.method == "OPTIONS" and request.headers.get("Origin") in _NATIVE_ORIGINS:
        return Response(status=204)


@app.after_request
def _native_cors(resp):
    origin = request.headers.get("Origin")
    if origin in _NATIVE_ORIGINS:
        resp.headers["Access-Control-Allow-Origin"] = origin
        resp.headers["Access-Control-Allow-Credentials"] = "true"
        resp.headers["Access-Control-Allow-Headers"] = "Authorization, Content-Type"
        resp.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, PATCH, DELETE, OPTIONS"
        resp.headers["Vary"] = "Origin"
    return resp

# Sargam feature merge: accounts, cloud library, rooms.
try:
    import db as _db
    _db.init_db()
    from auth import bp as _auth_bp
    from library_api import bp as _library_bp
    from rooms import bp as _rooms_bp
    app.register_blueprint(_auth_bp)
    app.register_blueprint(_library_bp)
    app.register_blueprint(_rooms_bp)

    @app.teardown_appcontext
    def _close_db(_exc):
        _db.Session.remove()
except Exception as _e:  # never let account features break the music API
    print(f"Account features disabled: {_e}")

from stats_logger import init_stats_logging

init_stats_logging(app, "music")


def _is_spotify_id(sid):
    return str(sid or "").startswith("sp:")


def _is_gaana_id(sid):
    return str(sid or "").startswith("ga:")


def _is_apple_id(sid):
    return str(sid or "").startswith("am:")


def _is_soundcloud_id(sid):
    return str(sid or "").startswith("sc:")


def _safe_search(fn, query, limit=None):

    try:
        return fn(query) if limit is None else fn(query, limit=limit)
    except Exception as e:
        print(f"Search source failed ({fn.__module__}.{fn.__name__}): {e}")
        return None


def _pool_result(fut, default, timeout=10):
    try:
        return fut.result(timeout=0) or default
    except Exception:
        return default


def _pool_wait(futs, timeout=10):
    from concurrent.futures import wait
    try:
        wait(futs, timeout=timeout)
    except Exception:
        pass


_SOURCES = ("jiosaavn", "spotify", "gaana", "apple", "soundcloud", "both")


def _parse_limit(default, maximum):
    """Clamped ?limit= value, or None when it is not a number."""
    try:
        return max(1, min(int(request.args.get("limit", default)), maximum))
    except (TypeError, ValueError):
        return None


def _query_arg():
    return request.args.get("query", "").strip()


@app.errorhandler(404)
@app.errorhandler(405)
@app.errorhandler(500)
def _api_error(e):
    # API clients always get the JSON error shape; pages keep Flask's HTML.
    if request.path.startswith("/api/"):
        return jsonify({"error": e.name}), e.code
    return e.get_response()


_FRONTEND_DIST = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                              "frontend", "dist")


@app.route("/")
def index():
    # React + Vite frontend when built; legacy vanilla UI otherwise.
    dist_index = os.path.join(_FRONTEND_DIST, "index.html")
    if os.path.isfile(dist_index):
        from flask import send_from_directory
        return send_from_directory(_FRONTEND_DIST, "index.html")
    return render_template("index.html")


@app.route("/assets/<path:filename>")
def frontend_assets(filename):
    from flask import abort, send_from_directory
    if not os.path.isdir(_FRONTEND_DIST):
        abort(404)
    return send_from_directory(os.path.join(_FRONTEND_DIST, "assets"),
                               filename)


@app.route("/api/debug")
def _debug():
    return jsonify({"path": request.path, "args": dict(request.args), "headers": {k: v for k, v in request.headers.items() if k.lower().startswith("x-")}})


@app.route("/manifest.webmanifest")
def pwa_manifest():
    return jsonify({
        "name": "MusicAPI", "short_name": "MusicAPI",
        "description": "Music streaming with synced lyrics",
        "start_url": "/", "display": "standalone",
        "background_color": "#0B0B0D", "theme_color": "#0B0B0D",
        "icons": [
            {"src": "/static/icon-192.png", "sizes": "192x192",
             "type": "image/png"},
            {"src": "/static/icon-512.png", "sizes": "512x512",
             "type": "image/png", "purpose": "any maskable"},
        ]}), 200, {"Content-Type": "application/manifest+json"}


@app.route("/sw.js")
def service_worker():
    js = """
const CACHE = 'musicapi-v3';
// v3: navigations are NETWORK-ONLY. v1/v2 cached the HTML shell, and a
// cached shell references hashed JS/CSS that no longer exists after a
// redeploy -> the bundle 404s and the phone shows a permanent white
// page. A stale shell must never be served again; offline navigations
// get a small offline page instead.
const OFFLINE_HTML = '<!DOCTYPE html><html><head><meta charset="utf-8">'
  + '<meta name="viewport" content="width=device-width, initial-scale=1">'
  + '<title>MusicAPI — Offline</title></head>'
  + '<body style="margin:0;background:#0B0B0D;color:#F5F5F4;font-family:system-ui,sans-serif">'
  + '<div style="min-height:100dvh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;text-align:center">'
  + '<h1 style="font-size:20px;margin:0">You are offline</h1>'
  + '<p style="color:#A1A1AA;margin:0">MusicAPI needs a connection to load.</p>'
  + '<button onclick="location.reload()" style="padding:12px 20px;border-radius:12px;border:0;background:#F5F5F4;color:#0B0B0D;font-size:15px;font-weight:700">Reload</button>'
  + '</div></body></html>';
self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.pathname.startsWith('/api/')) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).catch(() => new Response(OFFLINE_HTML,
      { headers: { 'Content-Type': 'text/html' } })));
    return;
  }
  // Versioned immutable assets (/assets/index-<hash>.js): cache-first.
  if (url.pathname.startsWith('/assets/')) {
    e.respondWith(caches.match(e.request).then((hit) => hit ||
      fetch(e.request).then((res) => {
        if (res.ok && url.origin === self.location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy))
            .catch(() => {});
        }
        return res;
      })));
    return;
  }
  e.respondWith(
    fetch(e.request).then((res) => {
      // Never cache error pages: v1 stored e.g. a 404 HTML page under a
      // JS bundle URL, and the cache fallback then served that HTML as
      // the bundle (blank page) whenever the network fetch failed.
      if (res.ok && url.origin === self.location.origin) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy))
          .catch(() => {});
      }
      return res;
    }).catch(() => caches.match(e.request)));
});
"""
    return Response(js, mimetype="application/javascript",
                    headers={"Service-Worker-Allowed": "/",
                             "Cache-Control": "no-cache"})


_IMG_HOSTS = ("saavncdn.com", "scdn.co", "mzstatic.com", "sndcdn.com",
              "ytimg.com", "googleusercontent.com", "jiosaavn.com",
              "cdn-profiles.tunein.com")

# Audio hosts that do not send CORS headers (Saavn) or may not
# (Gaana/Youtube audio). Proxied streams get ACAO:* + Range passthrough.
_AUDIO_HOSTS = ("saavncdn.com", "scdn.co", "mzstatic.com", "sndcdn.com",
                "googlevideo.com", "gaana.com", "jiosaavn.com")


@app.route("/api/img")
def image_proxy():
    """Cover-art proxy for known music CDNs (hotlink/CORS-safe covers)."""
    from urllib.parse import urlparse
    url = request.args.get("url", "")
    host = (urlparse(url).hostname or "").lower()
    if not url.startswith("https://") or not any(
            host == h or host.endswith("." + h) for h in _IMG_HOSTS):
        return jsonify({"error": "Image host not allowed"}), 400
    try:
        r = requests.get(url, timeout=15,
                         headers={"User-Agent": "MusicAPI/4.0"})
        r.raise_for_status()
    except Exception as e:
        return jsonify({"error": f"Image fetch failed: {e}"}), 502
    return Response(r.content,
                    content_type=r.headers.get("Content-Type", "image/jpeg"),
                    headers={"Cache-Control": "public, max-age=86400"})


@app.route("/api/audio")
def audio_proxy():
    """Stream proxy for audio CDNs that send no CORS headers (notably
    JioSaavn's aac.saavncdn.com). The <audio> element uses
    crossOrigin="anonymous" + a WebAudio graph, so a stream without
    Access-Control-Allow-Origin plays silently (timer runs, no sound).
    Same-origin proxy adds the header and passes Range through so
    seeking works. Only known audio hosts are allowed."""
    from urllib.parse import urlparse
    url = request.args.get("url", "")
    host = (urlparse(url).hostname or "").lower()
    if not url.startswith("https://") or not any(
            host == h or host.endswith("." + h) for h in _AUDIO_HOSTS):
        return jsonify({"error": "Audio host not allowed"}), 400
    headers = {"User-Agent": "MusicAPI/4.0"}
    if request.headers.get("Range"):
        headers["Range"] = request.headers["Range"]
    try:
        r = requests.get(url, timeout=30, headers=headers, stream=True)
    except Exception as e:
        return jsonify({"error": f"Audio fetch failed: {e}"}), 502
    if r.status_code not in (200, 206):
        return jsonify({"error": f"Upstream {r.status_code}"}), 502
    resp_headers = {
        "Content-Type": r.headers.get("Content-Type", "audio/mp4"),
        "Accept-Ranges": "bytes",
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, max-age=3600",
    }
    if r.headers.get("Content-Length"):
        resp_headers["Content-Length"] = r.headers["Content-Length"]
    if r.headers.get("Content-Range"):
        resp_headers["Content-Range"] = r.headers["Content-Range"]
    return Response(r.iter_content(chunk_size=65536),
                    status=r.status_code, headers=resp_headers,
                    direct_passthrough=True)


@app.route("/api/health")
def health():
    return jsonify({"ok": True, "app": "MusicAPI", "version": "4.0.0",
                    "spotify": spotify_api.available(),
                    "gaana": gaana_api.available(),
                    "apple": resolver_api.available(),
                    "soundcloud": resolver_api.available()})


@app.route("/api/discover")
def discover():
    source = request.args.get("source", "both")
    if source not in _SOURCES:
        return jsonify({"error": "source must be jiosaavn, spotify, gaana, apple, soundcloud or both"}), 400
    try:
        language = request.args.get("language", "")
        data = music_api.get_discover_data(language)

        if source in ("spotify", "both"):
            # Charts are decoration on this payload: never let a slow
            # Spotify upstream hold the whole home screen hostage.
            from concurrent.futures import ThreadPoolExecutor
            ex = ThreadPoolExecutor(max_workers=1)
            try:
                fut = ex.submit(spotify_api.get_charts)
                _pool_wait([fut], timeout=5)
                data["spotify_charts"] = _pool_result(fut, []) or []
            finally:
                ex.shutdown(wait=False, cancel_futures=True)
        # Aliases: the frontend reads top_playlists/top_albums too.
        data["top_playlists"] = data.get("featured_playlists") or []
        data["top_albums"] = data.get("featured_albums") or []
        return jsonify(data)
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/search")
def search_all():
    query = _query_arg()
    if not query:
        return jsonify({"error": "Query parameter is required"}), 400
    source = request.args.get("source", "both")
    if source not in _SOURCES:
        return jsonify({"error": "source must be jiosaavn, spotify, gaana, apple, soundcloud or both"}), 400
    try:
        if source == "spotify":
            return jsonify(spotify_api.search_all(query))
        if source == "gaana":
            return jsonify(gaana_api.search_all(query))
        if source == "apple":
            return jsonify(resolver_api.apple_search_all(query, limit=10))
        if source == "soundcloud":
            tracks = resolver_api.sc_search_tracks(query, limit=10)
            return jsonify({"songs": tracks, "albums": [], "playlists": [],
                            "artists": [], "topQuery": [dict(tracks[0], type="song")] if tracks else [],
                            "sectionsOrder": ["topQuery", "songs"] if tracks else []})
        if source == "jiosaavn":
            return jsonify(music_api.search_all(query))
        from concurrent.futures import ThreadPoolExecutor
        ex = ThreadPoolExecutor(max_workers=3)
        try:
            f_js = ex.submit(_safe_search, music_api.search_all, query)
            f_sp = ex.submit(_safe_search, spotify_api.search_all, query)
            f_ga = ex.submit(_safe_search, gaana_api.search_all, query)
            _pool_wait([f_js, f_sp, f_ga], timeout=10)
            js = _pool_result(f_js, {})
            sp = _pool_result(f_sp, {})
            ga = _pool_result(f_ga, {})
        finally:
            ex.shutdown(wait=False, cancel_futures=True)
        merged = {
            "songs": _merge_songs((sp.get("songs") or []) + (ga.get("songs") or []) + (js.get("songs") or []), query),
            "albums": (sp.get("albums") or []) + (ga.get("albums") or []) + (js.get("albums") or []),
            "playlists": (sp.get("playlists") or []) + (ga.get("playlists") or []) + (js.get("playlists") or []),
            "artists": (sp.get("artists") or []) + (ga.get("artists") or []) + (js.get("artists") or []),
            "topQuery": (sp.get("topQuery") or []) + (ga.get("topQuery") or []) + (js.get("topQuery") or []),
            "sectionsOrder": js.get("sectionsOrder") or sp.get("sectionsOrder") or ga.get("sectionsOrder") or [],
        }
        return jsonify(merged)
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/search/songs")
def search_songs():
    query = _query_arg()
    if not query:
        return jsonify({"error": "Query parameter is required"}), 400
    source = request.args.get("source", "both")
    if source not in _SOURCES:
        return jsonify({"error": "source must be jiosaavn, spotify, gaana, apple, soundcloud or both"}), 400
    limit = _parse_limit(10, 20)
    if limit is None:
        return jsonify({"error": "limit must be a number"}), 400
    try:
        if source == "spotify":
            return jsonify(spotify_api.search_tracks(query, limit=limit))
        if source == "gaana":
            return jsonify(gaana_api.search_tracks(query, limit=limit))
        if source == "apple":
            return jsonify(resolver_api.apple_search_tracks(query, limit=limit))
        if source == "soundcloud":
            return jsonify(resolver_api.sc_search_tracks(query, limit=limit))
        if source == "jiosaavn":
            return jsonify(music_api.search_tracks(query, limit=limit))
        from concurrent.futures import ThreadPoolExecutor
        ex = ThreadPoolExecutor(max_workers=3)
        try:
            f_js = ex.submit(_safe_search, music_api.search_tracks, query, limit)
            f_sp = ex.submit(_safe_search, spotify_api.search_tracks, query, limit)
            f_ga = ex.submit(_safe_search, gaana_api.search_tracks, query, limit)
            _pool_wait([f_js, f_sp, f_ga], timeout=10)
            js = _pool_result(f_js, [])
            sp = _pool_result(f_sp, [])
            ga = _pool_result(f_ga, [])
        finally:
            ex.shutdown(wait=False, cancel_futures=True)
        return jsonify(_merge_songs((sp or []) + (ga or []) + (js or []), query))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/suggest")
def suggest():

    query = _query_arg()
    if not query:
        return jsonify([])
    source = request.args.get("source", "both")
    if source not in _SOURCES:
        return jsonify({"error": "source must be jiosaavn, spotify, gaana, apple, soundcloud or both"}), 400
    try:
        if source == "spotify":
            return jsonify(spotify_api.suggest_items(query, limit=7))
        if source == "gaana":
            return jsonify(gaana_api.suggest_items(query, limit=7))
        if source in ("apple", "soundcloud"):
            fn = (resolver_api.apple_search_tracks if source == "apple"
                  else resolver_api.sc_search_tracks)
            return jsonify([{"title": t.get("name", ""), "type": "song",
                             "artist": t.get("artist", ""),
                             "image": t.get("image", ""), "id": t.get("id", "")}
                            for t in fn(query, limit=7)])
        if source == "both":
            from concurrent.futures import ThreadPoolExecutor
            ex = ThreadPoolExecutor(max_workers=3)
            try:
                f_sp = ex.submit(_safe_search, spotify_api.suggest_items, query, 3)
                f_ga = ex.submit(_safe_search, gaana_api.suggest_items, query, 2)
                f_js = ex.submit(_safe_search, music_api.suggest_items, query, 7)
                _pool_wait([f_sp, f_ga, f_js], timeout=4)
                sp = _pool_result(f_sp, [], timeout=4)
                ga = _pool_result(f_ga, [], timeout=4)
                js = _pool_result(f_js, [], timeout=4)
            finally:
                ex.shutdown(wait=False, cancel_futures=True)
            return jsonify(((sp or []) + (ga or []) + (js or []))[:7])
        return jsonify(music_api.suggest_items(query, limit=7))
    except Exception:
        return jsonify([])


@app.route("/api/songs/<song_id>")
def song_details(song_id):
    try:
        if _is_spotify_id(song_id):
            data = spotify_api.get_track_details(song_id)
            if data:
                return jsonify(data)
            return jsonify({"error": "Song not found"}), 404
        if _is_gaana_id(song_id):
            data = gaana_api.get_track_details(song_id)
            if data:
                return jsonify(data)
            return jsonify({"error": "Song not found"}), 404
        if _is_apple_id(song_id):
            data = resolver_api.apple_get_track(song_id)
            if data:
                return jsonify(data)
            return jsonify({"error": "Song not found"}), 404
        if _is_soundcloud_id(song_id):
            data = resolver_api.sc_get_track(song_id)
            if data:
                return jsonify(data)
            return jsonify({"error": "Song not found"}), 404
        data = music_api.get_song_details(song_id)
        if data:
            return jsonify(data)
        return jsonify({"error": "Song not found"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/albums/<album_id>")
def album_tracks(album_id):
    try:
        if _is_spotify_id(album_id):
            return jsonify(spotify_api.get_album_tracks(album_id))
        if _is_gaana_id(album_id):
            return jsonify(gaana_api.get_album_tracks(album_id))
        if _is_apple_id(album_id):
            return jsonify(resolver_api.apple_get_album_tracks(album_id))
        if _is_soundcloud_id(album_id):
            return jsonify([])
        return jsonify(music_api.get_album_tracks(album_id))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/playlists/<playlist_id>")
def playlist_tracks(playlist_id):
    try:
        if _is_spotify_id(playlist_id):
            return jsonify(spotify_api.get_playlist(playlist_id))
        if _is_gaana_id(playlist_id):
            return jsonify(gaana_api.get_playlist_tracks(playlist_id))
        if _is_apple_id(playlist_id):

            return jsonify({"error": "Apple Music playlists need the official "
                            "MusicKit API (paid Apple developer token)"}), 501
        if _is_soundcloud_id(playlist_id):
            return jsonify(resolver_api.sc_get_playlist_tracks(playlist_id))
        return jsonify(music_api.get_playlist_tracks(playlist_id))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/artists/<artist_id>")
def artist_details(artist_id):
    try:
        if _is_spotify_id(artist_id):
            data = spotify_api.get_artist_details(artist_id)
            if data:
                return jsonify(data)
            return jsonify({"error": "Artist not found"}), 404
        if _is_gaana_id(artist_id):
            data = gaana_api.get_artist_details(artist_id)
            if data:
                return jsonify(data)
            return jsonify({"error": "Artist not found"}), 404
        if _is_apple_id(artist_id):
            data = resolver_api.apple_get_artist(artist_id)
            if data:
                return jsonify(data)
            return jsonify({"error": "Artist not found"}), 404
        if _is_soundcloud_id(artist_id):
            data = resolver_api.sc_get_artist(artist_id)
            if data:
                return jsonify(data)
            return jsonify({"error": "Artist not found"}), 404
        data = music_api.get_artist_details(artist_id)
        if data:
            return jsonify(data)
        return jsonify({"error": "Artist not found"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/recommendations/<track_id>")
def recommendations(track_id):
    try:
        if _is_spotify_id(track_id):
            return jsonify(spotify_api.get_recommendations(track_id))
        if _is_gaana_id(track_id):
            return jsonify(gaana_api.get_recommendations(track_id))
        if _is_apple_id(track_id) or _is_soundcloud_id(track_id):
            return jsonify([])
        return jsonify(music_api.get_recommendations(track_id))
    except Exception as e:
        return jsonify({"error": str(e)}), 500




@app.route("/api/gaana/search")
def gaana_search():
    query = _query_arg()
    if not query:
        return jsonify({"error": "Query parameter is required"}), 400
    try:
        return jsonify(gaana_api.search_all(query))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/gaana/track/<track_id>")
def gaana_track(track_id):
    try:
        data = gaana_api.get_track_details(track_id)
        if data:
            return jsonify(data)
        return jsonify({"error": "Track not found"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/gaana/albums/<album_id>")
def gaana_album(album_id):
    try:
        return jsonify(gaana_api.get_album_tracks(album_id))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/gaana/playlists/<playlist_id>")
def gaana_playlist(playlist_id):
    try:
        return jsonify(gaana_api.get_playlist_tracks(playlist_id))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/gaana/artists/<artist_id>")
def gaana_artist(artist_id):
    try:
        data = gaana_api.get_artist_details(artist_id)
        if data:
            return jsonify(data)
        return jsonify({"error": "Artist not found"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/gaana/recommendations/<track_id>")
def gaana_recommendations(track_id):
    try:
        return jsonify(gaana_api.get_recommendations(track_id))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/gaana/stream/<track_id>")
def gaana_stream(track_id):

    try:
        data = gaana_api.get_stream_info(track_id)
        if data:
            return jsonify(data)
        return jsonify({"error": "Track not found"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500








@app.route("/api/video/resolve")
def video_resolve():
    title = request.args.get("title", "").strip()
    artist = request.args.get("artist", "").strip()
    if not title:
        return jsonify({"error": "title parameter is required"}), 400
    import video as video_api
    try:
        data = video_api.resolve_video(title, artist)
    except Exception as e:
        return jsonify({"error": str(e)}), 502
    if not data:
        return jsonify({"error": "No playable video found"}), 404
    return jsonify(data)


@app.route("/api/video/stream")
def video_stream():

    vid = request.args.get("id", "").strip()
    kind = request.args.get("kind", "video")
    if kind not in ("video", "audio"):
        return jsonify({"error": "kind must be video or audio"}), 400
    if vid and not re.fullmatch(r"[A-Za-z0-9_-]{6,20}", vid):
        return jsonify({"error": "Video not found"}), 404
    quality = request.args.get("quality", type=int)
    import video as video_api
    try:
        data = video_api.resolve_video_by_id(vid) if vid else None
    except Exception as e:
        return jsonify({"error": str(e)}), 502
    if not data:
        return jsonify({"error": "Video not found"}), 404
    if kind == "audio":
        return redirect(data["audio"]["url"], code=302)
    fmt = next((v for v in data["video"]
                if quality and v["height"] == quality), None)
    return redirect(fmt["url"] if fmt else data["best_video_url"], code=302)




@app.route("/api/spotify/search")
def spotify_search():
    query = _query_arg()
    if not query:
        return jsonify({"error": "Query parameter is required"}), 400
    try:
        return jsonify(spotify_api.search_all(query))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/spotify/track/<track_id>")
def spotify_track(track_id):
    try:
        data = spotify_api.get_track_details(track_id)
        if data:
            return jsonify(data)
        return jsonify({"error": "Track not found"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/spotify/albums/<album_id>")
def spotify_album(album_id):
    try:
        return jsonify(spotify_api.get_album_tracks(album_id))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/spotify/playlists/<playlist_id>")
def spotify_playlist(playlist_id):
    try:
        return jsonify(spotify_api.get_playlist(playlist_id))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/spotify/artists/<artist_id>")
def spotify_artist(artist_id):
    try:
        data = spotify_api.get_artist_details(artist_id)
        if data:
            return jsonify(data)
        return jsonify({"error": "Artist not found"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/spotify/charts")
def spotify_charts():
    try:
        return jsonify(spotify_api.get_charts())
    except Exception as e:
        return jsonify({"error": str(e)}), 502


@app.route("/api/spotify/recommendations/<track_id>")
def spotify_recommendations(track_id):
    try:
        return jsonify(spotify_api.get_recommendations(track_id))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/spotify/full-audio/<track_id>")
def spotify_full_audio(track_id):
    if os.environ.get("SPOTIFY_FULL_AUDIO", "1") == "0":
        return jsonify({"error": "Full audio disabled", "preview_only": True}), 501
    try:
        res = spotify_api.get_full_audio_url(track_id)
        if res:
            return jsonify(res)
        track = spotify_api.get_track_details(track_id)
        return jsonify({"error": "Full audio unavailable",
                        "preview_url": (track or {}).get("preview_url", "")}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/apple/full-audio/<track_id>")
def apple_full_audio(track_id):
    try:
        res = resolver_api.apple_full_audio(track_id)
        if res:
            return jsonify(res)
        track = resolver_api.apple_get_track(track_id)
        return jsonify({"error": "Full audio unavailable",
                        "preview_url": (track or {}).get("preview_url", "")}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500









@app.route("/api/resolve")
def resolve_link():

    url = request.args.get("url", "")
    if not url:
        return jsonify({"error": "url parameter is required"}), 400
    try:
        return jsonify(resolver_api.resolve_url(url))
    except resolver_api.UnsupportedKindError as e:
        return jsonify({"error": str(e)}), 501
    except resolver_api.NotFoundError as e:
        return jsonify({"error": str(e)}), 404
    except resolver_api.UpstreamError as e:
        return jsonify({"error": str(e)}), 502
    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/apple/search")
def apple_search():

    query = _query_arg()
    if not query:
        return jsonify({"error": "Query parameter is required"}), 400
    limit = _parse_limit(10, 25)
    if limit is None:
        return jsonify({"error": "limit must be a number"}), 400
    try:
        return jsonify(resolver_api.apple_search_all(query, limit=limit))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/apple/charts")
def apple_charts():

    kind = request.args.get("kind", "songs")
    country = request.args.get("country", "us")
    try:
        limit = int(request.args.get("limit", 10))
    except ValueError:
        return jsonify({"error": "limit must be a number"}), 400
    if limit not in (10, 25, 50):
        limit = 10 if limit < 18 else (25 if limit < 38 else 50)
    try:
        return jsonify(resolver_api.apple_charts(kind, country, limit))
    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    except Exception as e:
        return jsonify({"error": str(e)}), 502


@app.route("/api/apple/browse")
def apple_browse():

    limit = _parse_limit(10, 25)
    if limit is None:
        return jsonify({"error": "limit must be a number"}), 400
    try:
        return jsonify(resolver_api.apple_browse(limit=limit))
    except Exception as e:
        return jsonify({"error": str(e)}), 502


@app.route("/api/apple/browse/genre/<genre_id>")
def apple_browse_genre(genre_id):

    limit = _parse_limit(10, 50)
    if limit is None:
        return jsonify({"error": "limit must be a number"}), 400
    try:
        data = resolver_api.apple_genre_charts(genre_id, limit=limit)
        if data is None:
            return jsonify({"error": "Unknown genre id — see /api/apple/browse"}), 404
        return jsonify(data)
    except Exception as e:
        return jsonify({"error": str(e)}), 502


@app.route("/api/apple/radio")
def apple_radio():

    return jsonify(resolver_api.apple_radio_stations())


@app.route("/api/apple/radio/<station_id>")
def apple_radio_one(station_id):
    st = resolver_api.apple_radio_station(station_id)
    if not st:
        return jsonify({"error": "Unknown radio station"}), 404
    st["now_playing"] = resolver_api.apple_radio_now_playing(station_id)
    return jsonify(st)


@app.route("/api/apple/radio/<station_id>/stream")
def apple_radio_stream(station_id):

    url = resolver_api.apple_radio_stream_url(station_id)
    if url:
        return redirect(url, code=302)
    return jsonify({"error": "Live radio stream unavailable right now"}), 404


@app.route("/api/apple/track/<track_id>")
def apple_track(track_id):
    try:
        data = resolver_api.apple_get_track(track_id)
        if data:
            return jsonify(data)
        return jsonify({"error": "Track not found"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/apple/album/<album_id>")
def apple_album(album_id):
    try:
        return jsonify(resolver_api.apple_get_album_tracks(album_id))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/apple/artist/<artist_id>")
def apple_artist(artist_id):
    try:
        data = resolver_api.apple_get_artist(artist_id)
        if data:
            return jsonify(data)
        return jsonify({"error": "Artist not found"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/soundcloud/search")
def soundcloud_search():
    query = _query_arg()
    if not query:
        return jsonify({"error": "Query parameter is required"}), 400
    try:
        return jsonify(resolver_api.sc_search_tracks(query, limit=10))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/soundcloud/track/<track_id>")
def soundcloud_track(track_id):
    try:
        data = resolver_api.sc_get_track(track_id)
        if data:
            return jsonify(data)
        return jsonify({"error": "Track not found"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/soundcloud/playlist/<playlist_id>")
def soundcloud_playlist(playlist_id):
    try:
        return jsonify(resolver_api.sc_get_playlist_tracks(playlist_id))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/soundcloud/artist/<artist_id>")
def soundcloud_artist(artist_id):
    try:
        data = resolver_api.sc_get_artist(artist_id)
        if data:
            return jsonify(data)
        return jsonify({"error": "Artist not found"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/soundcloud/stream/<track_id>")
def soundcloud_stream(track_id):

    try:
        url = resolver_api.sc_get_stream_url(track_id)
        if url:
            return redirect(url, code=302)
        return jsonify({"error": "SoundCloud stream unavailable"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/lyrics")
def lyrics():

    artist = request.args.get("artist", "")
    title = request.args.get("title", "")
    if not artist or not title:
        return jsonify({"error": "Artist and title parameters are required"}), 400
    clean_artist = re.sub(r"\(feat\..*?\)", "", artist, flags=re.IGNORECASE)
    clean_artist = re.sub(r"\[.*?\]", "", clean_artist)
    clean_artist = re.sub(r"\(.*?\)", "", clean_artist)
    clean_artist = re.sub(r"\s+", " ", clean_artist).strip() or artist
    clean_title = re.sub(r"\(feat\..*?\)", "", title, flags=re.IGNORECASE)
    clean_title = re.sub(r"\[.*?\]", "", clean_title)
    clean_title = re.sub(r"\(.*?\)", "", clean_title)
    clean_title = re.sub(r"\s+", " ", clean_title).strip() or title
    duration = request.args.get("duration", type=int)
    isrc = request.args.get("isrc") or None
    youtube_id = request.args.get("v") or None
    spotify_url = request.args.get("url") or None
    # Sargam 11-provider race + LiriQo concurrently; prefer word-synced.
    try:
        from concurrent.futures import ThreadPoolExecutor

        import lyrics as lyrics_api

        def _liriqo():
            return lyrics_api.get_lyrics(
                clean_title, clean_artist, duration=duration, isrc=isrc,
                youtube_id=youtube_id, spotify_url=spotify_url)

        def _race():
            import lyrics_providers
            return lyrics_providers.race_lyrics(
                clean_title, clean_artist, duration=duration)

        from concurrent.futures import as_completed
        pool = ThreadPoolExecutor(max_workers=2)
        futs = [pool.submit(_race), pool.submit(_liriqo)]
        hits = []
        try:
            for fut in as_completed(futs, timeout=18):
                try:
                    result = fut.result()
                except Exception as e:
                    print(f"Lyrics provider error: {e}")
                    continue
                if result and result.get("success"):
                    # Word-synced is the best outcome: don't wait for the
                    # slower source (LiriQo retries can take 30s+).
                    if result.get("syncLevel") == "word":
                        return jsonify(result)
                    hits.append(result)
        except Exception:
            pass
        finally:
            pool.shutdown(wait=False, cancel_futures=True)
        if hits:
            return jsonify(hits[0])
    except Exception as e:
        print(f"Lyrics race error: {e}")

    headers = {"User-Agent": "MusicAPI/3.6.0"}
    try:
        resp = requests.get("https://lrclib.net/api/search",
                            params={"track_name": clean_title, "artist_name": clean_artist},
                            headers=headers, timeout=8)
        if resp.status_code == 200:
            for res in resp.json() or []:
                synced = res.get("syncedLyrics") or ""
                plain = res.get("plainLyrics") or ""
                if synced:
                    lines = []
                    for line in synced.split("\n"):
                        m = re.match(r"\[(\d+):(\d+(?:\.\d+)?)\](.*)", line)
                        if m:
                            t = int(m.group(1)) * 60 + float(m.group(2))
                            lines.append({"t": round(t, 2), "text": m.group(3).strip()})
                    if lines:
                        return jsonify({"success": True, "synced": lines, "plain": plain,
                                        "provider": "LRCLib", "syncLevel": "line",
                                        "source": "lrclib"})
                if plain:
                    return jsonify({"success": True, "synced": [], "plain": plain,
                                    "provider": "LRCLib", "syncLevel": "plain",
                                    "source": "lrclib"})
    except Exception as e:
        print(f"LRCLib error: {e}")
    return jsonify({"success": False, "error": "Lyrics not found"}), 404


@app.route("/api/download/<track_id>")
def download_track(track_id):


    if _is_spotify_id(track_id):
        return jsonify({"error": "Download not available for Spotify tracks"}), 404
    if _is_gaana_id(track_id):
        return jsonify({"error": "Download not available for Gaana tracks (HLS stream only)"}), 404
    if _is_apple_id(track_id):
        return jsonify({"error": "Download not available for Apple Music tracks (preview only)"}), 404
    if _is_soundcloud_id(track_id):
        return jsonify({"error": "Download not available for SoundCloud tracks (HLS stream only)"}), 404
    try:
        track_data = music_api.get_song_details(track_id)
        if not track_data:
            return jsonify({"error": "Track not found"}), 404
        download_url = None
        requested_quality = request.args.get("quality", "320kbps")
        quality_map = {"320kbps": 320, "160kbps": 160, "96kbps": 96, "48kbps": 48, "12kbps": 12}
        target = quality_map.get(requested_quality, 320)
        urls = track_data.get("downloadUrls", []) or []

        def _br(u):
            try:
                return int(u.get("quality", "0").replace("kbps", ""))
            except Exception:
                return 0

        urls = sorted(urls, key=_br)
        chosen = next((u for u in urls if str(target) in u.get("quality", "")), None) or (urls[-1] if urls else None)
        if chosen:
            download_url = chosen.get("url")
        if not download_url:
            return jsonify({"error": "Download URL not available"}), 404
        artist = re.sub(r"[^\w\s-]", "", track_data.get("artist", "Unknown"))
        name = re.sub(r"[^\w\s-]", "", track_data.get("name", "Unknown"))
        filename = f"{artist} - {name}.mp3"

        def generate():
            try:
                r = requests.get(download_url, stream=True, timeout=60)
                r.raise_for_status()
                for chunk in r.iter_content(chunk_size=8192):
                    if chunk:
                        yield chunk
            except Exception as e:
                print(f"Error streaming file: {e}")

        return Response(generate(), mimetype="audio/mpeg",
                        headers={"Content-Disposition": f'attachment; filename="{filename}"',
                                 "Content-Type": "audio/mpeg"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


if __name__ == "__main__":
    # Never default to the Werkzeug debugger (remote code execution if
    # this port is ever exposed); opt in locally with FLASK_DEBUG=1.
    app.run(host=os.environ.get("HOST", "127.0.0.1"),
            port=int(os.environ.get("PORT", "5000")),
            debug=os.environ.get("FLASK_DEBUG") == "1", threaded=True)

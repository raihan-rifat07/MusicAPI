"""MusicAPI — Apple Music-style web player. Flask + direct JioSaavn backend
+ Spotify as a second source (see spotify.py — public embed/scraper data,
30s previews; full audio only via spotDL/YouTube, labelled)
+ Gaana as a third source (see gaana.py — public Gaana pages, decrypted
HLS audio; no key, no account)
+ AniyaMusic-style link resolver (see resolver.py — Apple Music via the
free iTunes Search API, SoundCloud via public api-v2, Spotify links via
spotify.py; GET /api/resolve?url= for MusifyBot).

Same Apple Music-style shell (48px title bar, 256px acrylic sidebar,
floating liquid-glass player dock, full-screen Now Playing with fluid
mesh + live lyrics), served as a Flask web app.

Music comes from JioSaavn directly (see jiosaavn.py / music_api.py —
the merged MusicAPI v2.0.0 backend, no third-party API), from Spotify
(see spotify.py), from Gaana (see gaana.py), and via the link resolver
(see resolver.py — Apple Music + SoundCloud links). Lyrics from LiriQo
first, LRCLib fallback (see lyrics.py). Video mode resolves a YouTube
video's DIRECT streams with yt-dlp and plays them in our own custom
player (see video.py) — no YouTube embed, no YouTube Music source.
No API key, no account.
"""
from flask import Flask, render_template, jsonify, request, Response, redirect
import os
import requests
import re

import music_api
import jiosaavn
import spotify as spotify_api
import gaana as gaana_api
import resolver as resolver_api

# Cross-source song ranking (used only for source=both): exact (base-)title
# match first, then playCount — but a fully-playable track (JioSaavn 320k)
# counts 10x its playCount bucket, so a famous original only outranks it
# when it is an order of magnitude more played. This keeps the old
# JioSaavn-first behaviour for "tum hi ho" / "tu mil jaaye" (exact match +
# full audio) while letting the real "Starboy" (4.9B Spotify plays vs 57k
# for the best JioSaavn cover) win. See tests/test_spotify.py.
from music_api import _base_title, _norm_text, _pc_bucket


def _merge_songs(songs, query):
    q = _norm_text(query)

    def key(t):
        name = _norm_text(t.get("name"))
        base = _base_title(t.get("name"))
        tier = 0 if base == q else (1 if base.startswith(q) else 2)
        pc = int(t.get("playCount") or 0)
        weight = 10 if t.get("play_url") else 1
        # Same tie-break as music_api._rank_songs: inside a playCount
        # bucket, the bare exact title ("Tum Hi Ho") beats the
        # parenthetical variant ("Tum Hi Ho (From ...)").
        return (tier, -_pc_bucket(pc) * weight, 0 if name == q else 1, -pc)

    return sorted(songs or [], key=key)

app = Flask(__name__)
app.config["TEMPLATES_AUTO_RELOAD"] = True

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
    """One source's search, never raising — a failing source must not
    fail the merged request (each source is best-effort in both-mode)."""
    try:
        return fn(query) if limit is None else fn(query, limit=limit)
    except Exception as e:
        print(f"Search source failed ({fn.__module__}.{fn.__name__}): {e}")
        return None


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/health")
def health():
    return jsonify({"ok": True, "app": "MusicAPI", "version": "3.5.0",
                    "spotify": spotify_api.available(),
                    "gaana": gaana_api.available(),
                    "apple": resolver_api.available(),
                    "soundcloud": resolver_api.available()})


@app.route("/api/discover")
def discover():
    try:
        language = request.args.get("language", "")
        data = music_api.get_discover_data(language)
        # Spotify Top Charts rail (verified charts only) — additive, and
        # only when the source includes Spotify. JioSaavn data untouched.
        if request.args.get("source", "both") in ("spotify", "both"):
            try:
                data["spotify_charts"] = spotify_api.get_charts()
            except Exception:
                data["spotify_charts"] = []
        return jsonify(data)
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/search")
def search_all():
    query = request.args.get("query", "")
    if not query:
        return jsonify({"error": "Query parameter is required"}), 400
    source = request.args.get("source", "both")
    if source not in ("jiosaavn", "spotify", "gaana", "apple", "soundcloud", "both"):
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
        js = music_api.search_all(query)
        if source == "jiosaavn":
            return jsonify(js)
        # both: merge all three sources, each best-effort (one side
        # failing must not fail the request). The three upstream calls
        # run in parallel — Gaana page fetches are the slowest.
        from concurrent.futures import ThreadPoolExecutor
        with ThreadPoolExecutor(max_workers=2) as ex:
            f_sp = ex.submit(_safe_search, spotify_api.search_all, query)
            f_ga = ex.submit(_safe_search, gaana_api.search_all, query)
            sp = f_sp.result() or {}
            ga = f_ga.result() or {}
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
    query = request.args.get("query", "")
    if not query:
        return jsonify({"error": "Query parameter is required"}), 400
    source = request.args.get("source", "both")
    if source not in ("jiosaavn", "spotify", "gaana", "apple", "soundcloud", "both"):
        return jsonify({"error": "source must be jiosaavn, spotify, gaana, apple, soundcloud or both"}), 400
    try:
        limit = min(int(request.args.get("limit", 10)), 20)
        if source == "spotify":
            return jsonify(spotify_api.search_tracks(query, limit=limit))
        if source == "gaana":
            return jsonify(gaana_api.search_tracks(query, limit=limit))
        if source == "apple":
            return jsonify(resolver_api.apple_search_tracks(query, limit=limit))
        if source == "soundcloud":
            return jsonify(resolver_api.sc_search_tracks(query, limit=limit))
        js = music_api.search_tracks(query, limit=limit)
        if source == "jiosaavn":
            return jsonify(js)
        from concurrent.futures import ThreadPoolExecutor
        with ThreadPoolExecutor(max_workers=2) as ex:
            f_sp = ex.submit(_safe_search, spotify_api.search_tracks, query, limit)
            f_ga = ex.submit(_safe_search, gaana_api.search_tracks, query, limit)
            sp = f_sp.result() or []
            ga = f_ga.result() or []
        return jsonify(_merge_songs((sp or []) + (ga or []) + (js or []), query))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/suggest")
def suggest():
    """Autocomplete suggestions for the sidebar search popover.

    Uses music_api.suggest_items(), which shares the cached autocomplete
    payload with search_all() — a suggest right after a search (or vice
    versa) costs no upstream call. Returns structured items
    [{title, type, artist, image, id}] (max 7); the frontend also accepts
    the old bare-array-of-strings shape for backward compatibility.
    """
    query = request.args.get("query", "")
    if not query:
        return jsonify([])
    source = request.args.get("source", "both")
    try:
        if source == "spotify":
            return jsonify(spotify_api.suggest_items(query, limit=7))
        if source == "gaana":
            return jsonify(gaana_api.suggest_items(query, limit=7))
        items = music_api.suggest_items(query, limit=7)
        if source == "both":
            items = (spotify_api.suggest_items(query, limit=3) or []) + (gaana_api.suggest_items(query, limit=2) or []) + (items or [])
        return jsonify(items[:7])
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
        return jsonify(music_api.get_album_tracks(album_id))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/playlists/<playlist_id>")
def playlist_tracks(playlist_id):
    try:
        if _is_spotify_id(playlist_id):
            return jsonify(spotify_api.get_playlist_tracks(playlist_id))
        if _is_gaana_id(playlist_id):
            return jsonify(gaana_api.get_playlist_tracks(playlist_id))
        if _is_apple_id(playlist_id):
            # Apple Music playlists are not in the free iTunes API.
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
        return jsonify(music_api.get_recommendations(track_id))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# --- Gaana-only routes -------------------------------------------------------

@app.route("/api/gaana/search")
def gaana_search():
    query = request.args.get("query", "")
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
    """Upstream-style stream info: HLS link when decryptable, else available=false.

    Never fabricates a URL — link is None when Gaana withholds the stream."""
    try:
        data = gaana_api.get_stream_info(track_id)
        if data:
            return jsonify(data)
        return jsonify({"error": "Track not found"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# --- Custom video player routes -------------------------------------------
# Video playback only — NOT a YouTube Music source. yt-dlp resolves a
# YouTube video's direct video-only + audio-only stream URLs (see
# video.py); the custom player plays them in sync. No embed, no
# YouTube Music search/metadata in the source switcher.

@app.route("/api/video/resolve")
def video_resolve():
    title = request.args.get("title", "")
    artist = request.args.get("artist", "")
    if not title:
        return jsonify({"error": "title parameter is required"}), 400
    import video as video_api
    data = video_api.resolve_video(title, artist)
    if not data:
        return jsonify({"error": "No playable video found"}), 404
    return jsonify(data)


@app.route("/api/video/stream")
def video_stream():
    """Fresh 302 redirect to a direct stream URL for a known video id.

    ?id=<youtube id>&kind=video|audio&quality=<height, video only>.
    Used on Retry — the signed URLs expire, so the redirect always
    resolves fresh instead of reusing a stale URL."""
    vid = request.args.get("id", "")
    kind = request.args.get("kind", "video")
    quality = request.args.get("quality", type=int)
    import video as video_api
    data = video_api.resolve_video_by_id(vid) if vid else None
    if not data:
        return jsonify({"error": "Video not found"}), 404
    if kind == "audio":
        return redirect(data["audio"]["url"], code=302)
    fmt = next((v for v in data["video"]
                if quality and v["height"] == quality), None)
    return redirect(fmt["url"] if fmt else data["best_video_url"], code=302)


# --- Spotify-only routes -----------------------------------------------------

@app.route("/api/spotify/search")
def spotify_search():
    query = request.args.get("query", "")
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
        return jsonify(spotify_api.get_playlist_tracks(playlist_id))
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
    return jsonify(spotify_api.get_charts())


@app.route("/api/spotify/recommendations/<track_id>")
def spotify_recommendations(track_id):
    try:
        return jsonify(spotify_api.get_recommendations(track_id))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/spotify/full-audio/<track_id>")
def spotify_full_audio(track_id):
    """Full audio via spotDL (YouTube-matched, NOT Spotify audio).

    200 {"audio_source": "youtube", "play_url": ...} on success;
    404 when spotDL cannot resolve it (player falls back to the 30s
    Spotify preview); 501 when spotDL is not installed/disabled.
    Never returns a fabricated URL.
    """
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


# --- AniyaMusic-style link resolver (Apple Music + SoundCloud + Spotify) --
# See resolver.py. MusifyBot calls GET /api/resolve?url=<link>. Apple =
# free iTunes Search API (30s previews only, no full audio exists without
# a MusicKit token); SoundCloud = public api-v2 (full audio via encrypted
# HLS, client_id discovered live from a public page, never hardcoded).
# No yt-dlp / YouTube anywhere here (YouTube Music ban, 2026-12-05).

@app.route("/api/resolve")
def resolve_link():
    """Resolve one Apple Music / SoundCloud / Spotify link.

    200 unified JSON {source, type, title, artist, image, url, tracks,
    audio_kind, play_url, preview_url, audio_source, note}; 400 for a
    missing/invalid URL; 404 when the entity is unavailable; 501 for an
    Apple Music playlist (no free endpoint exists for it).
    """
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
    """Grouped Apple search: {songs, albums, artists, topQuery} — iTunes
    Search API, free, no key (tracks + albums + artists in one call)."""
    query = request.args.get("query", "")
    if not query:
        return jsonify({"error": "Query parameter is required"}), 400
    try:
        limit = min(int(request.args.get("limit", 10)), 25)
        return jsonify(resolver_api.apple_search_all(query, limit=limit))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/apple/charts")
def apple_charts():
    """iTunes RSS top chart: ?kind=songs|albums|videos&country=us&limit=10.
    Free, no key. Songs carry a 30s preview_url (one batched lookup)."""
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
    """Apple browse: live genre list + US top songs/albums (iTunes RSS).
    Curated playlists are MusicKit-only — playlists_available=false,
    no fake playlists."""
    try:
        limit = min(int(request.args.get("limit", 10)), 25)
        return jsonify(resolver_api.apple_browse(limit=limit))
    except Exception as e:
        return jsonify({"error": str(e)}), 502


@app.route("/api/apple/browse/genre/<genre_id>")
def apple_browse_genre(genre_id):
    """Top songs + top albums for one iTunes genre id (live genre list)."""
    try:
        limit = min(int(request.args.get("limit", 10)), 50)
        data = resolver_api.apple_genre_charts(genre_id, limit=limit)
        if data is None:
            return jsonify({"error": "Unknown genre id — see /api/apple/browse"}), 404
        return jsonify(data)
    except Exception as e:
        return jsonify({"error": str(e)}), 502


@app.route("/api/apple/radio")
def apple_radio():
    """The 6 live Apple Music radio stations (verified metadata; stream
    URLs are resolved fresh per play, never stored). Free via TuneIn —
    no Apple Music subscription, no token."""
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
    """302 to a freshly resolved signed HLS URL (TuneIn OPML, public,
    no key). Resolved on every play — the accessKey is short-lived."""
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
    query = request.args.get("query", "")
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
    """Fresh 302 to the signed HLS (.m3u8) URL for a SoundCloud track.

    Resolved fresh on every play (signed URLs expire); 404 when the
    track is not streamable or the media endpoint cannot be reached.
    Same pattern as /api/video/stream."""
    try:
        url = resolver_api.sc_get_stream_url(track_id)
        if url:
            return redirect(url, code=302)
        return jsonify({"error": "SoundCloud stream unavailable"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/lyrics")
def lyrics():
    """Plain + synced lyrics — LiriQo first, LRCLib fallback.

    LiriQo (lyrics.py) searches 10 providers with word/line/plain timing
    and returns provider attribution; when it misses or fails, the old
    LRCLib lookup runs unchanged. Response keeps the old shape
    {success, synced: [{t, text, words?}], plain} and adds
    {provider, syncLevel, source: "liriqo" | "lrclib"}.
    Optional params: duration (seconds), isrc, v (YouTube video id),
    url (Spotify track URL) — all forwarded to LiriQo when present.
    """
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
    try:
        import lyrics as lyrics_api
        hit = lyrics_api.get_lyrics(clean_title, clean_artist,
                                    duration=duration, isrc=isrc,
                                    youtube_id=youtube_id,
                                    spotify_url=spotify_url)
        if hit:
            return jsonify(hit)
    except Exception as e:
        print(f"LiriQo error: {e}")
    # Fallback: LRCLib, as before.
    headers = {"User-Agent": "MusicAPI/3.5.0"}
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
    # Spotify tracks have no downloadable stream (DRM) and Gaana tracks
    # are HLS playlists, not files — download is JioSaavn-only.
    if _is_spotify_id(track_id):
        return jsonify({"error": "Download not available for Spotify tracks"}), 404
    if _is_gaana_id(track_id):
        return jsonify({"error": "Download not available for Gaana tracks (HLS stream only)"}), 404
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
    app.run(debug=True, threaded=True)

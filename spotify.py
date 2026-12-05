"""Spotify source for MusicAPI — search/metadata via the public web surfaces
verified in ~/workspace/.spotify-rea/ (API-SPEC.md).

Primary path: ``spotifyscraper`` (3.9.2, httpx only) — no API key, no account.
Live-verified 2026-12-05: search("Starboy") returns the real The Weeknd track
first, track/album/artist/playlist lookups, 4 charts, related artists,
discography. Preview audio is the 30s ``p.scdn.co/mp3-preview/`` URL
(cross-checked identical to the one in the public embed page).

Fallback path: the public embed page (``open.spotify.com/embed/<kind>/<id>``)
``__NEXT_DATA__`` JSON, fetched with plain ``requests`` — same data, zero
extra deps. Used only when the library call raises. The embed track entity
carries ``artists`` as a list (not ``subtitle``) — ``_norm_track`` handles
both. NOTE (2026-12-05 diagnosis): a 404 on ``/api/songs/sp:2ODvWsOgouMbaA5xf0RkJe``
was NOT an upstream breakage — that id is the Starboy *album*, and a track
lookup for an album id correctly reports "entity unavailable"; the raw
KeyError 'state' from the shell page that followed is now a clear error
with one retry.

Hard limits (do NOT work around them):
- No full-track Spotify stream exists (DRM). ``play_url`` stays "" for
  Spotify tracks; the player uses ``preview_url`` (30s) instead.
- Full audio is YouTube-matched audio via spotDL (``spotdl url`` subprocess),
  labelled ``audio_source="youtube"``. It FAILED in this VM (YT-DLP error on
  the YouTube Music match), so it is optional and always degrades to preview.
- Lyrics stay on LRCLib (existing /api/lyrics); the Spotify lyrics endpoint
  needs a user bearer (401 without one) and is NOT used. No sp_dc cookie is
  ever collected, stored, or sent.
- The anonymous token printed in embed pages is NEVER logged or stored, and
  it is NOT used against the official API (live-verified 429 QUOTA_EXCEEDED).
"""
import json
import os
import re
import subprocess
import threading
import time

import requests

from music_api import _clean_image_url, _dedupe_songs, _rank_songs, detect_mood

UA = {"User-Agent": "MusicAPI/3.5.0 (Spotify source; spotifyscraper/embed)"}
EMBED = "https://open.spotify.com/embed/{kind}/{sid}"
_SP_ID = re.compile(r"^[A-Za-z0-9]{22}$")

_CACHE_TTL = 180
_CACHE_MAX = 200
_CACHE = {}
_CACHE_LOCK = threading.Lock()

# Verified charts only — list_charts() 2026-12-05. Anything else is not a chart.
CHARTS = [
    {"key": "top-50-global", "name": "Top 50 - Global",
     "playlist_id": "37i9dQZEVXbMDoHDwVN2tF"},
    {"key": "top-50-usa", "name": "Top 50 - USA",
     "playlist_id": "37i9dQZEVXbLRQDuF5jeBp"},
    {"key": "top-songs-global", "name": "Top Songs - Global",
     "playlist_id": "37i9dQZEVXbNG2KDcFcKOF"},
    {"key": "todays-top-hits", "name": "Today's Top Hits",
     "playlist_id": "37i9dQZF1DXcBWIGoYBM5M"},
]

_client = None
_client_lock = threading.Lock()


def _cache_get(key):
    with _CACHE_LOCK:
        ent = _CACHE.get(key)
        if not ent:
            return None
        if time.time() - ent[0] > _CACHE_TTL:
            del _CACHE[key]
            return None
        return ent[1]


def _cache_put(key, value):
    with _CACHE_LOCK:
        if len(_CACHE) >= _CACHE_MAX:
            oldest = min(_CACHE, key=lambda k: _CACHE[k][0])
            del _CACHE[oldest]
        _CACHE[key] = (time.time(), value)


def available():
    """True when the spotifyscraper library imports (it is optional)."""
    try:
        import spotify_scraper  # noqa: F401
        return True
    except Exception:
        return False


def _client_get():
    """Shared SpotifyClient, built lazily.

    VM-only workaround: the default NO_PROXY here contains IPv6 literals
    (``[::1]``) which httpx fails to parse (``InvalidURL: Invalid port``).
    Render has no such env, so this only rewrites the broken value.
    """
    global _client
    with _client_lock:
        if _client is not None:
            return _client
        try:
            no_proxy = os.environ.get("NO_PROXY", "")
            if "[" in no_proxy:
                os.environ["NO_PROXY"] = "localhost,127.0.0.1"
                os.environ["no_proxy"] = "localhost,127.0.0.1"
            from spotify_scraper import SpotifyClient
            _client = SpotifyClient()
        except Exception as e:
            print(f"Spotify client init failed: {e}")
            _client = False
        return _client or None


def _sp_id(raw):
    """Accept 'sp:<22-char id>', a bare 22-char id, or a spotify:track:… URI."""
    s = str(raw or "").strip()
    s = s[3:] if s.startswith("sp:") else s
    if s.startswith("spotify:"):
        s = s.rsplit(":", 1)[-1]
    return s if _SP_ID.match(s) else ""


def _largest_image(images):
    best, best_w = "", 0
    for img in images or []:
        if isinstance(img, dict):
            url, w = img.get("url", ""), img.get("width") or img.get("maxWidth") or 0
        else:
            url, w = getattr(img, "url", ""), getattr(img, "width", 0) or 0
        if url and (w or 0) >= best_w:
            best, best_w = url, w or 0
    return _clean_image_url(best) if best else ""


def _norm_track(t, album_name=""):
    """spotifyscraper Track (or embed item) -> MusicAPI track dict."""
    if t is None:
        return None
    album_id = ""
    artist_id = ""
    if isinstance(t, dict):  # embed trackList item / embed entity
        sid = str(t.get("uri", "")).rsplit(":", 1)[-1] or str(t.get("id", ""))
        name = t.get("title") or t.get("name") or ""
        # Embed entities carry artists as a list [{name, uri}, ...]; trackList
        # items carry a "subtitle" string instead. Prefer the list (it also
        # yields the artist id); fall back to the subtitle.
        artist = (t.get("subtitle") or "").replace("\u00a0", ", ")
        arts = t.get("artists") or []
        if arts:
            artist = ", ".join(str(a.get("name", "")) for a in arts if isinstance(a, dict) and a.get("name"))
            first_uri = str(arts[0].get("uri", "")) if isinstance(arts[0], dict) else ""
            if first_uri:
                artist_id = f"sp:{first_uri.rsplit(':', 1)[-1]}"
        preview = (t.get("audioPreview") or {}).get("url", "") or ""
        duration_ms = t.get("duration") or 0
        image = _largest_image((t.get("visualIdentity") or {}).get("image") or [])
        year = ""
        rd = (t.get("releaseDate") or {}).get("isoString", "")
        if rd:
            year = rd[:4]
        play_count = 0
    else:  # spotifyscraper Track object
        sid = getattr(t, "id", "")
        name = getattr(t, "name", "")
        artist = ", ".join(getattr(a, "name", "") for a in (getattr(t, "artists", None) or []))
        artist_id = ""
        _arts = getattr(t, "artists", None) or []
        if _arts:
            artist_id = f"sp:{getattr(_arts[0], 'id', '')}" if getattr(_arts[0], "id", "") else ""
        preview = getattr(t, "preview_url", "") or ""
        duration_ms = getattr(t, "duration_ms", 0) or 0
        image = _largest_image(getattr(t, "images", None) or [])
        alb = getattr(t, "album", None)
        album_name = album_name or (getattr(alb, "name", "") if alb else "")
        album_id = f"sp:{getattr(alb, 'id', '')}" if alb and getattr(alb, "id", "") else ""
        rd = getattr(t, "release_date", "") or ""
        year = str(rd)[:4] if rd else ""
        play_count = getattr(t, "play_count", 0) or 0
    if not sid or not name:
        return None
    return {
        "id": f"sp:{sid}",
        "name": str(name),
        "artist": str(artist or "Unknown Artist"),
        "album": str(album_name or ""),
        "albumId": album_id,
        "artistId": artist_id,
        "duration": str(int(duration_ms) // 1000) if duration_ms else "",
        "year": str(year or ""),
        "playCount": int(play_count or 0),
        "play_url": "",  # no Spotify full stream exists (DRM) — see module docstring
        "preview_url": str(preview or ""),
        "audio_source": "spotify-preview",
        "source": "spotify",
        "downloadUrls": [],
        "image": image or "/static/default-album.png",
        "language": "",
        "url": f"https://open.spotify.com/track/{sid}",
        "mood": detect_mood(str(name), str(album_name or "")),
    }


# --- embed fallback (plain requests, __NEXT_DATA__ only) -------------------

def _embed_data(kind, sid):
    """Embed page __NEXT_DATA__ -> state.data.

    Spotify sometimes answers a bare shell page (no __NEXT_DATA__, or a
    blob whose pageProps has no "state" — that is also what an unavailable
    entity's page looks like, and it used to surface as a raw KeyError
    'state'). Retry once after a short pause, then raise a clear error.
    """
    last_err = None
    for attempt in range(2):
        try:
            r = requests.get(EMBED.format(kind=kind, sid=sid), headers=UA, timeout=15)
            r.raise_for_status()
            m = re.search(r'<script id="__NEXT_DATA__" type="application/json">(.*?)</script>',
                          r.text, re.S)
            if not m:
                raise ValueError("embed page has no __NEXT_DATA__ (shell page?)")
            data = json.loads(m.group(1))
            # NOTE: settings.session.accessToken in this blob is deliberately
            # never read, logged, or stored (anonymous token, quota-limited,
            # 429 on the official API — see API-SPEC.md §2).
            state = (data.get("props") or {}).get("pageProps", {}).get("state")
            if not isinstance(state, dict) or "data" not in state:
                raise ValueError("embed page has no usable state (shell page or entity unavailable)")
            return state["data"]
        except Exception as e:
            last_err = e
            print(f"Spotify embed fetch failed ({kind}/{sid}, attempt {attempt + 1}): {e}")
            time.sleep(1)
    raise ValueError(f"embed fetch failed for {kind}/{sid}: {last_err}")


def _embed_tracks(kind, sid):
    data = _embed_data(kind, sid)
    ent = data.get("entity") or {}
    album_name = ent.get("name", "") if kind == "album" else ""
    out = []
    for item in ent.get("trackList") or []:
        t = _norm_track(item, album_name=album_name)
        if t:
            out.append(t)
    return ent, out


# --- search -----------------------------------------------------------------

def _search_once(query, limit=10):
    """One upstream search call; returns the raw SearchResults or None."""
    c = _client_get()
    if c is None:
        return None
    try:
        return c.search(query, limit=limit)
    except Exception as e:
        print(f"Spotify search failed ({query!r}): {e}")
        return None


def _albums_from(res):
    out = []
    for a in (res.albums or []):
        out.append({
            "id": f"sp:{getattr(a, 'id', '')}",
            "name": str(getattr(a, "name", "") or "Unknown Album"),
            "artist": ", ".join(getattr(x, "name", "") for x in (getattr(a, "artists", None) or [])) or "Various Artists",
            "image": _largest_image(getattr(a, "images", None) or []),
            "year": str(getattr(a, "release_date", "") or "")[:4],
            "type": "album", "source": "spotify",
        })
    return [a for a in out if a["id"] != "sp:"]


def _playlists_from(res):
    out = []
    for p in (res.playlists or []):
        out.append({
            "id": f"sp:{getattr(p, 'id', '')}",
            "name": str(getattr(p, "name", "") or "Unknown Playlist"),
            "description": str(getattr(p, "description", "") or "Playlist"),
            "image": _largest_image(getattr(p, "images", None) or []),
            "type": "playlist", "source": "spotify",
        })
    return [p for p in out if p["id"] != "sp:"]


def _artists_from(res):
    out = []
    for a in (res.artists or []):
        out.append({
            "id": f"sp:{getattr(a, 'id', '')}",
            "name": str(getattr(a, "name", "") or "Unknown Artist"),
            "image": _largest_image(getattr(a, "images", None) or []),
            "type": "artist", "source": "spotify",
        })
    return [a for a in out if a["id"] != "sp:"]


def search_tracks(query, limit=10):
    key = f"sp:tracks:{query.strip().lower()}:{limit}"
    hit = _cache_get(key)
    if hit is not None:
        return hit
    res = _search_once(query, limit=limit)
    out = [t for t in (_norm_track(t) for t in ((res.tracks or []) if res else [])) if t]
    if out and not out[0].get("preview_url"):
        # Search payloads carry no preview/playCount; enrich ONLY the top
        # hit (the one the user almost always plays) via the track lookup
        # — one extra call, cached — instead of N calls for the whole list.
        try:
            detail = get_track_details(out[0]["id"])
            if detail:
                out[0] = detail
        except Exception:
            pass
    _cache_put(key, out)
    return out


def search_albums(query, limit=6):
    res = _search_once(query, limit=limit)
    return _albums_from(res) if res else []


def search_playlists(query, limit=6):
    res = _search_once(query, limit=limit)
    return _playlists_from(res) if res else []


def search_artists(query, limit=6):
    res = _search_once(query, limit=limit)
    return _artists_from(res) if res else []


def search_all(query):
    """Unified Spotify search — same shape as music_api.search_all().

    ONE upstream search call serves all four sections (a second call per
    section would quadruple latency)."""
    key = f"sp:all:{query.strip().lower()}"
    hit = _cache_get(key)
    if hit is not None:
        return hit
    res = _search_once(query, limit=10)
    tracks = _rank_songs(_dedupe_songs(
        [t for t in (_norm_track(t) for t in ((res.tracks or []) if res else [])) if t]), query)
    if tracks and not tracks[0].get("preview_url"):
        # See search_tracks(): search payloads carry no preview/playCount —
        # enrich only the top hit via the (cached) track lookup.
        try:
            detail = get_track_details(tracks[0]["id"])
            if detail:
                tracks[0] = detail
        except Exception:
            pass
    albums = _albums_from(res) if res else []
    playlists = _playlists_from(res) if res else []
    artists = _artists_from(res) if res else []
    top = []
    if tracks:
        top.append(dict(tracks[0], type="song"))
    elif artists:
        top.append(dict(artists[0], type="artist", description="Artist"))
    sections = {"topQuery": top, "songs": tracks, "albums": albums,
                "artists": artists, "playlists": playlists}
    result = {"songs": tracks, "albums": albums, "playlists": playlists,
              "artists": artists, "topQuery": top,
              "sectionsOrder": [k for k in ("topQuery", "songs", "albums", "artists", "playlists")
                                if sections[k]]}
    _cache_put(key, result)
    return result


def suggest_items(query, limit=7):
    out, seen = [], set()
    try:
        res = search_all(query)
    except Exception:
        return out
    for t in (res.get("songs") or [])[:3]:
        out.append({"title": t["name"], "type": "song", "artist": t["artist"],
                    "image": t["image"], "id": t["id"]})
    for a in (res.get("artists") or [])[:2]:
        out.append({"title": a["name"], "type": "artist", "artist": "",
                    "image": a["image"], "id": a["id"]})
    for a in (res.get("albums") or [])[:1]:
        out.append({"title": a["name"], "type": "album", "artist": a.get("artist", ""),
                    "image": a["image"], "id": a["id"]})
    for p in (res.get("playlists") or [])[:1]:
        out.append({"title": p["name"], "type": "playlist", "artist": "",
                    "image": p["image"], "id": p["id"]})
    deduped = []
    for it in out:
        k = (it["title"].lower(), it["type"])
        if k not in seen:
            seen.add(k)
            deduped.append(it)
    return deduped[:limit]


# --- entity detail ------------------------------------------------------------

def get_track_details(track_id):
    sid = _sp_id(track_id)
    if not sid:
        return None
    key = f"sp:track:{sid}"
    hit = _cache_get(key)
    if hit is not None:
        return hit
    out = None
    c = _client_get()
    if c is not None:
        try:
            out = _norm_track(c.get_track(f"https://open.spotify.com/track/{sid}"))
        except Exception as e:
            print(f"Spotify track lookup failed ({sid}): {e}")
    if out is None:
        try:
            ent, _ = _embed_tracks("track", sid)
            out = _norm_track(ent)
        except Exception as e:
            print(f"Spotify embed track fallback failed ({sid}): {e}")
    if out:
        _cache_put(key, out)
    return out


def get_album_tracks(album_id):
    sid = _sp_id(album_id)
    if not sid:
        return []
    key = f"sp:album:{sid}"
    hit = _cache_get(key)
    if hit is not None:
        return hit
    out = []
    c = _client_get()
    if c is not None:
        try:
            al = c.get_album(f"https://open.spotify.com/album/{sid}")
            out = [t for t in (_norm_track(t, album_name=getattr(al, "name", ""))
                               for t in (getattr(al, "tracks", None) or [])) if t]
        except Exception as e:
            print(f"Spotify album lookup failed ({sid}): {e}")
    if not out:
        try:
            _, out = _embed_tracks("album", sid)
        except Exception as e:
            print(f"Spotify embed album fallback failed ({sid}): {e}")
    _cache_put(key, out)
    return out


def get_playlist_tracks(playlist_id):
    sid = _sp_id(playlist_id)
    if not sid:
        return []
    key = f"sp:playlist:{sid}"
    hit = _cache_get(key)
    if hit is not None:
        return hit
    out = []
    c = _client_get()
    if c is not None:
        try:
            pl = c.get_playlist(f"https://open.spotify.com/playlist/{sid}")
            out = [t for t in (_norm_track(t) for t in (getattr(pl, "tracks", None) or [])) if t]
        except Exception as e:
            print(f"Spotify playlist lookup failed ({sid}): {e}")
    if not out:
        try:
            _, out = _embed_tracks("playlist", sid)
        except Exception as e:
            print(f"Spotify embed playlist fallback failed ({sid}): {e}")
    _cache_put(key, out)
    return out


def get_artist_details(artist_id):
    sid = _sp_id(artist_id)
    if not sid:
        return None
    key = f"sp:artist:{sid}"
    hit = _cache_get(key)
    if hit is not None:
        return hit
    out = None
    c = _client_get()
    if c is not None:
        try:
            ar = c.get_artist(f"https://open.spotify.com/artist/{sid}")
            top_songs = [t for t in (_norm_track(t) for t in (getattr(ar, "top_tracks", None) or [])) if t]
            top_albums = []
            try:
                for alb in c.get_discography(f"https://open.spotify.com/artist/{sid}") or []:
                    top_albums.append({
                        "id": f"sp:{getattr(alb, 'id', '')}",
                        "name": str(getattr(alb, "name", "") or "Unknown Album"),
                        "artist": str(getattr(ar, "name", "")),
                        "image": _largest_image(getattr(alb, "images", None) or []),
                        "year": str(getattr(alb, "release_date", "") or "")[:4],
                        "type": "album", "source": "spotify"})
            except Exception as e:
                print(f"Spotify discography failed ({sid}): {e}")
            related = []
            try:
                for ra in c.get_related_artists(f"https://open.spotify.com/artist/{sid}") or []:
                    related.append({
                        "id": f"sp:{getattr(ra, 'id', '')}",
                        "name": str(getattr(ra, "name", "")),
                        "image": _largest_image(getattr(ra, "images", None) or []),
                        "type": "artist", "source": "spotify"})
            except Exception as e:
                print(f"Spotify related artists failed ({sid}): {e}")
            out = {
                "id": f"sp:{sid}",
                "name": str(getattr(ar, "name", "") or "Unknown Artist"),
                "image": _largest_image(getattr(ar, "images", None) or []),
                "follower_count": str(getattr(ar, "followers", 0) or 0),
                "bio": "",
                "top_songs": top_songs,
                "top_albums": [a for a in top_albums if a["id"] != "sp:"][:10],
                "related_artists": [a for a in related if a["id"] != "sp:"],
            }
        except Exception as e:
            print(f"Spotify artist lookup failed ({sid}): {e}")
    if out is None:
        try:
            ent, tracks = _embed_tracks("artist", sid)
            out = {
                "id": f"sp:{sid}",
                "name": str(ent.get("name", "") or "Unknown Artist"),
                "image": _largest_image((ent.get("visualIdentity") or {}).get("image") or []),
                "follower_count": "", "bio": "",
                "top_songs": tracks, "top_albums": [], "related_artists": [],
            }
        except Exception as e:
            print(f"Spotify embed artist fallback failed ({sid}): {e}")
    if out:
        _cache_put(key, out)
    return out


def get_charts():
    """The 4 live-verified charts (name + playlist id).

    Cover = first track's cover (fetched once, cached with the charts) so
    the Home rail shows real artwork instead of a placeholder."""
    hit = _cache_get("sp:charts")
    if hit is not None:
        return hit
    out = []
    for c in CHARTS:
        image = ""
        try:
            tracks = get_playlist_tracks(c["playlist_id"])
            if tracks:
                image = tracks[0].get("image", "") or ""
        except Exception:
            pass
        out.append({"key": c["key"], "name": c["name"],
                    "id": f"sp:{c['playlist_id']}", "playlist_id": c["playlist_id"],
                    "type": "playlist", "source": "spotify",
                    "image": image})
    _cache_put("sp:charts", out)
    return out


def get_recommendations(track_id, limit=20):
    """No /v1/recommendations (deprecated for new apps). Related artists'
    top tracks + the seed artist's top tracks instead — all verified live."""
    seed = get_track_details(track_id)
    if not seed:
        return []
    sid = _sp_id(track_id)
    out, seen = [], {sid}
    artist_ids = []
    # Seed artist id from the track's artist page is not in the track
    # payload, so resolve via search on "artist — title" is unreliable;
    # instead use the related-artists of the first artist found by name.
    c = _client_get()
    if c is not None:
        try:
            res = c.search(seed["artist"].split(",")[0].strip(), limit=3)
            for a in res.artists or []:
                if a.name.lower() == seed["artist"].split(",")[0].strip().lower():
                    artist_ids.append(getattr(a, "id", ""))
                    break
        except Exception as e:
            print(f"Spotify recs artist resolve failed: {e}")
    for aid in artist_ids:
        try:
            for ra in c.get_related_artists(f"https://open.spotify.com/artist/{aid}") or []:
                rid = getattr(ra, "id", "")
                if not rid:
                    continue
                try:
                    rart = c.get_artist(f"https://open.spotify.com/artist/{rid}")
                    for t in (getattr(rart, "top_tracks", None) or [])[:2]:
                        nt = _norm_track(t)
                        if nt and nt["id"] not in seen:
                            seen.add(nt["id"])
                            out.append(nt)
                except Exception:
                    continue
                if len(out) >= limit:
                    break
        except Exception as e:
            print(f"Spotify recs related failed: {e}")
        if len(out) >= limit:
            break
    if len(out) < 6:
        # Fallback: same-artist top tracks via artist search.
        try:
            for t in search_tracks(f"{seed['artist'].split(',')[0].strip()} songs", limit=10):
                if t["id"] not in seen:
                    seen.add(t["id"])
                    out.append(t)
        except Exception:
            pass
    return out[:limit]


# --- full audio (spotDL — YouTube-matched, NOT Spotify audio) ------------------

def get_full_audio_url(track_id):
    """Resolve a playable full-audio URL for a Spotify track via spotDL.

    Returns {"audio_source": "youtube", "play_url": url} or None.
    FAILED live in this VM (YT-DLP error on the YouTube Music match for
    Starboy) — callers must degrade to the 30s preview on None. Never
    returns a fabricated URL; only a URL spotDL itself printed.
    """
    if os.environ.get("SPOTIFY_FULL_AUDIO", "1") == "0":
        return None
    sid = _sp_id(track_id)
    if not sid:
        return None
    key = f"sp:full:{sid}"
    hit = _cache_get(key)
    if hit is not None:
        return hit
    spotdl_bin = os.environ.get("SPOTDL_BIN", "spotdl")
    url = None
    try:
        proc = subprocess.run(
            [spotdl_bin, "url", f"https://open.spotify.com/track/{sid}"],
            capture_output=True, text=True, timeout=90)
        for line in (proc.stdout or "").splitlines():
            line = line.strip()
            if line.startswith("http://") or line.startswith("https://"):
                url = line
    except FileNotFoundError:
        print("Spotify full audio: spotdl binary not found")
    except subprocess.TimeoutExpired:
        print(f"Spotify full audio: spotdl timed out ({sid})")
    except Exception as e:
        print(f"Spotify full audio failed ({sid}): {e}")
    if url:
        # Best-effort reachability check — a failed HEAD does not discard a
        # URL spotDL resolved (some hosts reject HEAD); it is only logged.
        try:
            r = requests.head(url, headers=UA, timeout=10, allow_redirects=True)
            print(f"Spotify full audio HEAD {r.status_code} for {sid}")
        except Exception as e:
            print(f"Spotify full audio HEAD failed ({sid}): {e}")
        result = {"audio_source": "youtube", "play_url": url}
        _cache_put(key, result)
        return result
    return None

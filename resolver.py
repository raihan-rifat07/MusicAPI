"""AniyaMusic-style link resolver for MusicAPI — Apple Music + SoundCloud
+ Spotify link-resolve. MusifyBot calls ``GET /api/resolve?url=`` with a
track/album/playlist/artist link from any of the three and gets back a
unified MusicAPI-shaped response (source, type, title, artist, tracks,
playable audio URL + what kind it is).

How each source really works (all live-verified 2026-12-07 from this VM):

Spotify — already a MusicAPI source (see spotify.py). Link-resolve just
parses the URL and reuses get_track_details / get_album_tracks /
get_playlist_tracks / get_artist_details. Playable = 30s p.scdn.co preview
(``audio_kind="preview"``); full audio stays the existing spotDL path
(``/api/spotify/full-audio/<id>``, YouTube-matched, labelled).

Apple Music — the official MusicKit API needs a paid developer token, so
this uses the FREE iTunes Search API (no key, no account):
``itunes.apple.com/search`` + ``/lookup``. Track/album/artist resolve;
every track carries a 30s ``audio-ssl.itunes.apple.com`` preview
(``audio_kind="preview"``). FULL Apple Music audio is NOT possible here
— it needs a MusicKit developer token + a user subscription, and no
endpoint returns it without one. Nothing is faked: ``play_url`` stays "".
Apple Music playlists are NOT in the iTunes API at all (no playlist
endpoint) — resolving one returns 501, honestly, instead of a guess.
Artwork is upgraded 100x100 -> 600x600 (same mzstatic URL pattern).

SoundCloud — public api-v2 (``api-v2.soundcloud.com``), the same API the
SoundCloud website itself uses. It needs a ``client_id`` — that id is
NOT a secret: SoundCloud serves it to every anonymous visitor inside
``window.__sc_hydration`` (hydratable ``apiClient``) on any public page.
This module re-discovers it live from a public SoundCloud page on first
use (cached 30 min, refreshed on 401/403) and NEVER hardcodes it; an
operator may also set their own app id via ``SOUNDCLOUD_CLIENT_ID``.
Track metadata + search + sets (playlists) + user tracks all resolve.
Full audio = encrypted-HLS transcoding: the track payload lists
transcoding URLs, one GET (with client_id) returns the signed m3u8.
``play_url`` for a SoundCloud track is our own
``/api/soundcloud/stream/<id>`` (302 to a fresh m3u8, like video.py) —
never a stale signed URL, never a fabricated one.
LIMIT (honest): the ``/media/.../stream/...`` endpoint HANGS / 403s from
this VM (curl 60s timeout, requests 403 then read-timeout; api-v2
resolve/search/tracks work fine from the same VM, so it is the media
host, not the API). Stream resolution is therefore implemented with a
short timeout + retry and reported via ``stream_available`` on the
single-track resolve; it needs a live re-check on Render / a real
connection before anyone promises SoundCloud playback works.

No yt-dlp, no YouTube anywhere in this module — the YouTube Music ban
(2026-12-05, user-cancelled) is respected; video.py is untouched.
"""
import json
import os
import re
import threading
import time
import urllib.parse

import requests

from music_api import detect_mood

UA = {"User-Agent": "MusicAPI/3.5.0 (AniyaMusic-style link resolver)"}
ITUNES = "https://itunes.apple.com"
SC_API = "https://api-v2.soundcloud.com"
SC_PAGE = "https://soundcloud.com"
SC_UA = {"User-Agent": ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                        "AppleWebKit/537.36 (KHTML, like Gecko) "
                        "Chrome/120.0 Safari/537.36")}

_CACHE_TTL = 180
_CACHE_MAX = 200
_CACHE = {}
_CACHE_LOCK = threading.Lock()

_SP_ID = re.compile(r"^[A-Za-z0-9]{22}$")


class UnsupportedKindError(ValueError):
    """The URL is a supported service but a kind we honestly cannot serve
    (e.g. an Apple Music playlist — no iTunes API endpoint exists)."""


class NotFoundError(ValueError):
    """The upstream says the entity does not exist / is unavailable."""


class UpstreamError(ValueError):
    """The upstream could not be reached (timeout / 5xx / client_id
    discovery failed) — a 502, not a bad-URL 400."""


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
    """True — the resolver has no optional imports (requests only)."""
    try:
        import requests  # noqa: F401
        return True
    except Exception:
        return False


# ---------------------------------------------------------------------------
# URL parsing (offline, pure)
# ---------------------------------------------------------------------------

def parse_url(url):
    """A music link -> {"source", "kind", "id"} or None.

    Spotify: open.spotify.com/<kind>/<22-char id> or spotify:<kind>:<id>.
    Apple: music.apple.com/<cc>/album/<slug>/<collectionId>[?i=<trackId>]
    (track when ?i= is present, album otherwise),
    music.apple.com/<cc>/artist/<slug>/<artistId>,
    music.apple.com/<cc>/playlist/<slug>/<pl.id> (kind=playlist).
    SoundCloud: soundcloud.com/<user>/<slug> (track),
    soundcloud.com/<user>/sets/<slug> (playlist),
    soundcloud.com/<user> (artist). The id for SoundCloud comes from the
    live /resolve call, so parse returns the URL itself as "id".
    """
    if not url or not isinstance(url, str):
        return None
    u = url.strip()
    if not u:
        return None
    try:
        p = urllib.parse.urlparse(u)
    except Exception:
        return None
    host = (p.netloc or "").lower().split(":")[0]
    path = p.path.strip("/")
    qs = urllib.parse.parse_qs(p.query)

    if host in ("open.spotify.com", "www.open.spotify.com"):
        m = re.match(r"^(track|album|playlist|artist)/([A-Za-z0-9]{22})/?$", path)
        if m and _SP_ID.match(m.group(2)):
            return {"source": "spotify", "kind": m.group(1), "id": m.group(2)}
        return None
    if u.startswith("spotify:"):
        parts = u.split(":")
        if len(parts) == 3 and parts[1] in ("track", "album", "playlist", "artist") \
                and _SP_ID.match(parts[2]):
            return {"source": "spotify", "kind": parts[1], "id": parts[2]}
        return None
    if host in ("music.apple.com", "www.music.apple.com", "itunes.apple.com"):
        m = re.match(r"^[a-z]{2}/album/[^/]+/(\d+)/?$", path)
        if m:
            track_id = (qs.get("i") or [None])[0]
            if track_id and track_id.isdigit():
                return {"source": "apple", "kind": "track", "id": track_id}
            return {"source": "apple", "kind": "album", "id": m.group(1)}
        m = re.match(r"^[a-z]{2}/artist/[^/]+/(\d+)/?$", path)
        if m:
            return {"source": "apple", "kind": "artist", "id": m.group(1)}
        m = re.match(r"^[a-z]{2}/playlist/[^/]+/(pl\.[A-Za-z0-9]+)/?$", path)
        if m:
            return {"source": "apple", "kind": "playlist", "id": m.group(1)}
        return None
    if host in ("soundcloud.com", "www.soundcloud.com", "m.soundcloud.com"):
        parts = [seg for seg in path.split("/") if seg]
        if len(parts) >= 3 and parts[1] == "sets":
            return {"source": "soundcloud", "kind": "playlist", "id": u}
        if len(parts) == 2:
            return {"source": "soundcloud", "kind": "track", "id": u}
        if len(parts) == 1:
            return {"source": "soundcloud", "kind": "artist", "id": u}
        return None
    return None


# ---------------------------------------------------------------------------
# Apple Music — iTunes Search API (free, no key)
# ---------------------------------------------------------------------------

def _itunes(params):
    """GET itunes.apple.com/search|lookup — one retry on 5xx/timeout."""
    last_err = None
    for attempt in range(2):
        try:
            r = requests.get(ITUNES + params[0], params=params[1],
                             headers=UA, timeout=15)
            if r.status_code == 404:
                raise NotFoundError("iTunes lookup: not found")
            r.raise_for_status()
            return r.json()
        except NotFoundError:
            raise
        except Exception as e:
            last_err = e
            print(f"iTunes request failed (attempt {attempt + 1}): {e}")
            time.sleep(1)
    raise UpstreamError(f"iTunes request failed: {last_err}")


def _apple_artwork(url100):
    """mzstatic 100x100 -> 600x600 (same image, bigger rendition)."""
    if not url100:
        return ""
    return str(url100).replace("100x100bb.jpg", "600x600bb.jpg")


def _norm_apple_track(t):
    """iTunes track result -> MusicAPI track dict (preview-only)."""
    if not isinstance(t, dict):
        return None
    tid = t.get("trackId")
    name = t.get("trackName", "")
    if not tid or not name:
        return None
    rd = str(t.get("releaseDate", "") or "")
    return {
        "id": f"am:{tid}",
        "name": str(name),
        "artist": str(t.get("artistName", "") or "Unknown Artist"),
        "album": str(t.get("collectionName", "") or ""),
        "albumId": f"am:{t.get('collectionId')}" if t.get("collectionId") else "",
        "artistId": f"am:{t.get('artistId')}" if t.get("artistId") else "",
        "duration": str(int(t.get("trackTimeMillis", 0) or 0) // 1000),
        "year": rd[:4],
        "playCount": 0,
        "play_url": "",  # full Apple Music audio needs MusicKit token + sub
        "preview_url": str(t.get("previewUrl", "") or ""),
        "audio_source": "apple-preview",
        "source": "apple",
        "downloadUrls": [],
        "image": _apple_artwork(t.get("artworkUrl100", "")) or "/static/default-album.png",
        "language": "",
        "url": str(t.get("trackViewUrl", "") or ""),
        "mood": detect_mood(str(name), str(t.get("collectionName", "") or "")),
    }


def apple_search_tracks(query, limit=10):
    key = f"am:search:{query.strip().lower()}:{limit}"
    hit = _cache_get(key)
    if hit is not None:
        return hit
    d = _itunes(("/search", {"term": query, "media": "music",
                             "entity": "song", "limit": limit}))
    out = [t for t in (_norm_apple_track(r) for r in (d.get("results") or [])) if t]
    _cache_put(key, out)
    return out


def apple_get_track(track_id):
    tid = str(track_id or "").removeprefix("am:").strip()
    if not tid.isdigit():
        return None
    key = f"am:track:{tid}"
    hit = _cache_get(key)
    if hit is not None:
        return hit
    d = _itunes(("/lookup", {"id": tid, "entity": "song"}))
    out = None
    for r in d.get("results") or []:
        if r.get("wrapperType") == "track" and str(r.get("trackId")) == tid:
            out = _norm_apple_track(r)
            break
    if out:
        _cache_put(key, out)
    return out


def apple_get_album_tracks(album_id):
    cid = str(album_id or "").removeprefix("am:").strip()
    if not cid.isdigit():
        return []
    key = f"am:album:{cid}"
    hit = _cache_get(key)
    if hit is not None:
        return hit
    d = _itunes(("/lookup", {"id": cid, "entity": "song", "limit": 200}))
    out = [t for t in (_norm_apple_track(r) for r in (d.get("results") or [])
                       if r.get("wrapperType") == "track") if t]
    _cache_put(key, out)
    return out


def apple_get_album_info(album_id):
    cid = str(album_id or "").removeprefix("am:").strip()
    if not cid.isdigit():
        return None
    d = _itunes(("/lookup", {"id": cid}))
    for r in d.get("results") or []:
        if r.get("wrapperType") == "collection":
            return {"id": f"am:{cid}", "name": str(r.get("collectionName", "")),
                    "artist": str(r.get("artistName", "")),
                    "image": _apple_artwork(r.get("artworkUrl100", "")),
                    "year": str(r.get("releaseDate", "") or "")[:4]}
    return None


def apple_get_artist(artist_id):
    aid = str(artist_id or "").removeprefix("am:").strip()
    if not aid.isdigit():
        return None
    key = f"am:artist:{aid}"
    hit = _cache_get(key)
    if hit is not None:
        return hit
    d = _itunes(("/lookup", {"id": aid, "entity": "song", "limit": 10}))
    name, image = "", ""
    tracks = []
    for r in d.get("results") or []:
        if r.get("wrapperType") == "artist":
            name = str(r.get("artistName", "") or "")
        elif r.get("wrapperType") == "track":
            image = image or _apple_artwork(r.get("artworkUrl100", ""))
            t = _norm_apple_track(r)
            if t:
                tracks.append(t)
    if not name and not tracks:
        return None
    out = {"id": f"am:{aid}", "name": name or "Unknown Artist",
           "image": image or "/static/default-album.png",
           "follower_count": "", "bio": "",
           "top_songs": tracks, "top_albums": [], "related_artists": []}
    _cache_put(key, out)
    return out


# ---------------------------------------------------------------------------
# SoundCloud — public api-v2, client_id discovered live from a public page
# ---------------------------------------------------------------------------

_SC_CID = {"value": "", "at": 0.0}
_SC_CID_TTL = 1800  # the page marks it isExpiring — re-discover often
_SC_CID_LOCK = threading.Lock()


def _extract_client_id(html):
    """__sc_hydration JSON -> apiClient id (the id SoundCloud serves to
    every anonymous visitor). Returns "" when the page shape changed."""
    if not html:
        return ""
    m = re.search(r"window\.__sc_hydration\s*=\s*(\[.*?\]);</script>",
                  html, re.S)
    if not m:
        return ""
    try:
        data = json.loads(m.group(1))
    except Exception:
        return ""
    for entry in data:
        if isinstance(entry, dict) and entry.get("hydratable") == "apiClient":
            cid = (entry.get("data") or {}).get("id", "")
            return str(cid or "")
    return ""


def _soundcloud_client_id(force_refresh=False):
    """Public web client_id: env override first, else live discovery from
    a public soundcloud.com page. Never hardcoded, never logged."""
    env_cid = os.environ.get("SOUNDCLOUD_CLIENT_ID", "").strip()
    if env_cid:
        return env_cid
    with _SC_CID_LOCK:
        if not force_refresh and _SC_CID["value"] \
                and time.time() - _SC_CID["at"] < _SC_CID_TTL:
            return _SC_CID["value"]
        cid = ""
        try:
            r = requests.get(SC_PAGE, headers=SC_UA, timeout=15)
            r.raise_for_status()
            cid = _extract_client_id(r.text)
        except Exception as e:
            print(f"SoundCloud client_id discovery failed: {e}")
        if cid:
            _SC_CID["value"], _SC_CID["at"] = cid, time.time()
        return cid


def _sc_get(path, params=None, force_refresh_cid=False):
    """GET api-v2 with client_id; one client_id refresh on 401/403."""
    cid = _soundcloud_client_id(force_refresh=force_refresh_cid)
    if not cid:
        raise UpstreamError("SoundCloud client_id unavailable")
    q = dict(params or {})
    q["client_id"] = cid
    last_err = None
    for attempt in range(2):
        try:
            r = requests.get(SC_API + path, params=q, headers=SC_UA, timeout=15)
            if r.status_code in (401, 403) and attempt == 0:
                cid = _soundcloud_client_id(force_refresh=True)
                if cid:
                    q["client_id"] = cid
                    continue
                raise UpstreamError("SoundCloud rejected the client_id (401/403)")
            if r.status_code == 404:
                raise NotFoundError(f"SoundCloud {path}: not found")
            r.raise_for_status()
            return r.json()
        except (NotFoundError, ValueError):
            raise
        except Exception as e:
            last_err = e
            print(f"SoundCloud request failed ({path}, attempt {attempt + 1}): {e}")
            time.sleep(1)
    raise UpstreamError(f"SoundCloud request failed ({path}): {last_err}")


def _sc_image(url):
    """SoundCloud artwork -large -> -t500x500 (same image, bigger)."""
    if not url:
        return ""
    return str(url).replace("-large.jpg", "-t500x500.jpg")


def _norm_sc_track(t, stream_url=None):
    """api-v2 track object -> MusicAPI track dict (full audio via HLS)."""
    if not isinstance(t, dict):
        return None
    # Playlist entries nest the track under "track" (no id/title at top).
    if isinstance(t.get("track"), dict):
        return _norm_sc_track(t["track"], stream_url=stream_url)
    tid = t.get("id")
    name = t.get("title", "")
    if not tid or not name:
        return None
    user = t.get("user") or {}
    return {
        "id": f"sc:{tid}",
        "name": str(name),
        "artist": str(user.get("username", "") or "Unknown Artist"),
        "album": "",
        "albumId": "",
        "artistId": f"sc:{user.get('id')}" if user.get("id") else "",
        "duration": str(int(t.get("duration", 0) or 0) // 1000),
        "year": str(t.get("created_at", "") or "")[:4],
        "playCount": int(t.get("playback_count", 0) or 0),
        # Full audio: our /api/soundcloud/stream/<id> 302s to a fresh
        # signed m3u8. Empty only when the track is not streamable.
        "play_url": (stream_url if stream_url is not None
                     else (f"/api/soundcloud/stream/sc:{tid}"
                           if t.get("streamable") else "")),
        "preview_url": "",
        "audio_source": "soundcloud-hls",
        "source": "soundcloud",
        "downloadUrls": [],
        "image": _sc_image(t.get("artwork_url", "") or user.get("avatar_url", "")) \
            or "/static/default-album.png",
        "language": "",
        "url": str(t.get("permalink_url", "") or ""),
        "mood": detect_mood(str(name), ""),
    }


def sc_search_tracks(query, limit=10):
    key = f"sc:search:{query.strip().lower()}:{limit}"
    hit = _cache_get(key)
    if hit is not None:
        return hit
    d = _sc_get("/search/tracks", {"q": query, "limit": limit})
    out = [t for t in (_norm_sc_track(r) for r in (d.get("collection") or [])) if t]
    _cache_put(key, out)
    return out


def sc_get_track(track_id):
    tid = str(track_id or "").removeprefix("sc:").strip()
    if not tid.isdigit():
        return None
    key = f"sc:track:{tid}"
    hit = _cache_get(key)
    if hit is not None:
        return hit
    d = _sc_get(f"/tracks/{tid}")
    out = _norm_sc_track(d)
    if out:
        _cache_put(key, out)
    return out


def sc_get_playlist_tracks(playlist_id):
    """A set (playlist): resolve by id, or by URL via sc_resolve()."""
    pid = str(playlist_id or "").removeprefix("sc:").strip()
    key = f"sc:playlist:{pid}"
    hit = _cache_get(key)
    if hit is not None:
        return hit
    if pid.isdigit():
        d = _sc_get(f"/playlists/{pid}")
    else:
        d = sc_resolve(playlist_id)
        if not isinstance(d, dict) or d.get("kind") != "playlist":
            return []
    items = d.get("tracks") or []
    # api-v2 returns FULL track objects only for the first few playlist
    # entries — the rest are id-only stubs {id, kind, monetization_model,
    # policy}. Fetch the stubs by id (in parallel) so a playlist resolve
    # returns the playlist's real tracks, not just the first 5.
    from concurrent.futures import ThreadPoolExecutor

    def _fetch_stub(item):
        if isinstance(item, dict) and item.get("title"):
            return item
        if isinstance(item, dict) and item.get("id"):
            try:
                return _sc_get(f"/tracks/{item['id']}")
            except Exception as e:
                print(f"SoundCloud playlist stub fetch failed ({item.get('id')}): {e}")
                return None
        return None

    with ThreadPoolExecutor(max_workers=5) as ex:
        resolved = list(ex.map(_fetch_stub, items))
    out = []
    for item in resolved:
        t = _norm_sc_track(item)
        if t:
            out.append(t)
    _cache_put(key, out)
    return out


def sc_get_playlist_info(playlist_id):
    pid = str(playlist_id or "").removeprefix("sc:").strip()
    if pid.isdigit():
        d = _sc_get(f"/playlists/{pid}")
    else:
        d = sc_resolve(playlist_id)
    if not isinstance(d, dict) or d.get("kind") != "playlist":
        return None
    user = d.get("user") or {}
    return {"id": f"sc:{d.get('id')}", "name": str(d.get("title", "")),
            "artist": str(user.get("username", "")),
            "image": _sc_image(d.get("artwork_url", "")),
            "track_count": int(d.get("track_count", 0) or 0)}


def sc_get_artist(artist_id):
    aid = str(artist_id or "").removeprefix("sc:").strip()
    if not aid.isdigit():
        return None
    key = f"sc:artist:{aid}"
    hit = _cache_get(key)
    if hit is not None:
        return hit
    user = _sc_get(f"/users/{aid}")
    tracks = []
    try:
        d = _sc_get(f"/users/{aid}/tracks", {"limit": 10})
        tracks = [t for t in (_norm_sc_track(r) for r in (d.get("collection") or [])) if t]
    except Exception as e:
        print(f"SoundCloud artist tracks failed ({aid}): {e}")
    out = {"id": f"sc:{aid}",
           "name": str(user.get("username", "") or "Unknown Artist"),
           "image": _sc_image(user.get("avatar_url", "")) or "/static/default-album.png",
           "follower_count": str(user.get("followers_count", 0) or 0),
           "bio": str(user.get("description", "") or ""),
           "top_songs": tracks, "top_albums": [], "related_artists": []}
    _cache_put(key, out)
    return out


def sc_resolve(url):
    """api-v2 /resolve for a soundcloud.com URL -> raw entity dict."""
    return _sc_get("/resolve", {"url": url})


def sc_get_stream_url(track_id):
    """Track -> fresh signed HLS (.m3u8) URL, or None.

    Prefers the HLS playlist transcoding; the /media/.../stream/...
    endpoint is flaky from some egress IPs (hangs / 403s from this VM —
    see module docstring), so this has a short timeout + one retry and
    returns None instead of hanging the request. The player endpoint
    /api/soundcloud/stream/<id> calls this fresh at play time.
    """
    tid = str(track_id or "").removeprefix("sc:").strip()
    if not tid.isdigit():
        return None
    # Deliberately NOT cached: the returned m3u8 is signed and short-lived,
    # so every play resolves it fresh (same as video.py's fresh-per-play).
    try:
        d = _sc_get(f"/tracks/{tid}")
    except Exception as e:
        print(f"SoundCloud stream: track fetch failed ({tid}): {e}")
        return None
    transcodings = ((d.get("media") or {}).get("transcodings") or [])
    hls = [t for t in transcodings
           if "mpegurl" in str((t.get("format") or {}).get("mime_type", ""))]
    ordered = (hls + [t for t in transcodings if t not in hls])[:2]
    # Tracks can carry a secret_token — the media endpoint then needs it
    # alongside client_id (without it the transcoding 404s). It is only
    # ever sent back to SoundCloud, never logged or stored.
    secret = d.get("secret_token") or ""
    for t in ordered:
        stream_endpoint = t.get("url", "")
        if not stream_endpoint:
            continue
        for attempt in range(2):
            try:
                cid = _soundcloud_client_id()
                if not cid:
                    return None
                params = {"client_id": cid}
                if secret:
                    params["secret_token"] = secret
                r = requests.get(stream_endpoint, params=params,
                                 headers=SC_UA, timeout=12)
                if r.status_code in (401, 403) and attempt == 0:
                    _soundcloud_client_id(force_refresh=True)
                    continue
                r.raise_for_status()
                url = (r.json() or {}).get("url", "")
                if url:
                    return url
            except Exception as e:
                print(f"SoundCloud stream fetch failed ({tid}, attempt {attempt + 1}): {e}")
                time.sleep(1)
    return None


# ---------------------------------------------------------------------------
# Unified link-resolve
# ---------------------------------------------------------------------------

def resolve_url(url):
    """One link -> unified resolve response (the MusifyBot endpoint).

    {"source", "type", "title", "artist", "image", "url", "tracks",
     "audio_kind": "preview" | "full" | "mixed" | "none",
     "play_url", "preview_url", "note", ...}
    Single track: tracks has 1 entry + top-level play/preview_url.
    Album/playlist/artist: tracks = its tracks (artist = top tracks).
    Raises ValueError (bad/unsupported URL), UnsupportedKindError
    (Apple playlist), NotFoundError (entity unavailable).
    """
    parsed = parse_url(url)
    if not parsed:
        raise ValueError("Unsupported or invalid URL — expected an Apple Music, "
                         "SoundCloud or Spotify track/album/playlist/artist link")
    source, kind, sid = parsed["source"], parsed["kind"], parsed["id"]

    if source == "apple" and kind == "playlist":
        raise UnsupportedKindError(
            "Apple Music playlists are not in the free iTunes Search API — "
            "they need the official MusicKit API (paid Apple developer "
            "token). Track/album/artist links work.")

    if source == "spotify":
        import spotify as spotify_api
        if kind == "track":
            t = spotify_api.get_track_details(sid)
            if not t:
                raise NotFoundError("Spotify track not found")
            return _single(source, "track", t, url,
                           audio_kind="preview",
                           note="Spotify: 30s preview. Full audio via "
                                "/api/spotify/full-audio/<id> (spotDL, "
                                "YouTube-matched, labelled).")
        if kind == "album":
            tracks = spotify_api.get_album_tracks(sid)
            if not tracks:
                raise NotFoundError("Spotify album not found")
            return _collection(source, "album", tracks, url,
                               title=tracks[0].get("album", "") or "Album",
                               artist=tracks[0].get("artist", ""))
        if kind == "playlist":
            tracks = spotify_api.get_playlist_tracks(sid)
            if not tracks:
                raise NotFoundError("Spotify playlist not found")
            return _collection(source, "playlist", tracks, url,
                               title="Spotify Playlist")
        if kind == "artist":
            ar = spotify_api.get_artist_details(sid)
            if not ar:
                raise NotFoundError("Spotify artist not found")
            return _collection(source, "artist", ar.get("top_songs") or [], url,
                               title=ar.get("name", ""), artist=ar.get("name", ""),
                               image=ar.get("image", ""))
        raise ValueError(f"Unsupported Spotify kind: {kind}")

    if source == "apple":
        if kind == "track":
            t = apple_get_track(sid)
            if not t:
                raise NotFoundError("Apple Music track not found")
            return _single(source, "track", t, url, audio_kind="preview",
                           note="Apple Music: 30s iTunes preview only — full "
                                "audio needs a MusicKit developer token + "
                                "subscription, no free endpoint returns it.")
        if kind == "album":
            tracks = apple_get_album_tracks(sid)
            if not tracks:
                raise NotFoundError("Apple Music album not found")
            # Album info is a second upstream call — best-effort only; a
            # timeout there must not fail a resolve whose tracks are in hand.
            try:
                info = apple_get_album_info(sid) or {}
            except Exception as e:
                print(f"Apple album info best-effort failed ({sid}): {e}")
                info = {}
            return _collection(source, "album", tracks, url,
                               title=info.get("name") or tracks[0].get("album", ""),
                               artist=info.get("artist") or tracks[0].get("artist", ""),
                               image=info.get("image") or tracks[0].get("image", ""))
        if kind == "artist":
            ar = apple_get_artist(sid)
            if not ar:
                raise NotFoundError("Apple Music artist not found")
            return _collection(source, "artist", ar.get("top_songs") or [], url,
                               title=ar.get("name", ""), artist=ar.get("name", ""),
                               image=ar.get("image", ""))
        raise ValueError(f"Unsupported Apple kind: {kind}")

    if source == "soundcloud":
        ent = sc_resolve(sid)
        real_kind = (ent or {}).get("kind", "")
        if kind == "track" and real_kind == "track":
            t = _norm_sc_track(ent)
            if not t:
                raise NotFoundError("SoundCloud track not found")
            stream_ok = sc_get_stream_url(f"sc:{ent.get('id')}") is not None \
                if ent.get("streamable") else False
            return _single(source, "track", t, url, audio_kind="full",
                           stream_available=stream_ok,
                           note="SoundCloud: full audio via encrypted HLS. "
                                "Stream endpoint is flaky from some IPs — "
                                "stream_available=false means the player "
                                "endpoint could not verify it right now.")
        if kind == "playlist" and real_kind == "playlist":
            # /resolve embeds only the first few playlist tracks (5 of 17
            # for this set) — fetch the full list via /playlists/{id}.
            tracks = sc_get_playlist_tracks(f"sc:{ent.get('id')}")
            if not tracks:
                raise NotFoundError("SoundCloud playlist not found or empty")
            user = ent.get("user") or {}
            return _collection(source, "playlist", tracks, url,
                               title=str(ent.get("title", "")),
                               artist=str(user.get("username", "")),
                               image=_sc_image(ent.get("artwork_url", "")))
        if kind == "artist" and real_kind == "user":
            ar = sc_get_artist(f"sc:{ent.get('id')}")
            if not ar:
                raise NotFoundError("SoundCloud artist not found")
            return _collection(source, "artist", ar.get("top_songs") or [], url,
                               title=ar.get("name", ""), artist=ar.get("name", ""),
                               image=ar.get("image", ""))
        raise NotFoundError(f"SoundCloud URL did not resolve as a {kind} "
                            f"(got {real_kind or 'nothing'})")

    raise ValueError(f"Unsupported source: {source}")


def _single(source, kind, track, url, audio_kind, note="", stream_available=None):
    out = {
        "source": source,
        "type": kind,
        "title": track.get("name", ""),
        "artist": track.get("artist", ""),
        "image": track.get("image", ""),
        "url": url,
        "tracks": [track],
        "audio_kind": audio_kind,
        "play_url": track.get("play_url", ""),
        "preview_url": track.get("preview_url", ""),
        "audio_source": track.get("audio_source", ""),
        "note": note,
    }
    if stream_available is not None:
        out["stream_available"] = stream_available
    if source == "spotify":
        out["full_audio_endpoint"] = \
            f"/api/spotify/full-audio/{track.get('id', '')}"
    return out


def _collection(source, kind, tracks, url, title="", artist="", image=""):
    kinds = {t.get("audio_source", "") for t in tracks}
    if len(kinds) == 1:
        audio_kind = "preview" if "preview" in next(iter(kinds)) else "full"
    elif kinds:
        audio_kind = "mixed"
    else:
        audio_kind = "none"
    return {
        "source": source,
        "type": kind,
        "title": title,
        "artist": artist,
        "image": image or (tracks[0].get("image", "") if tracks else ""),
        "url": url,
        "tracks": tracks,
        "track_count": len(tracks),
        "audio_kind": audio_kind,
        "play_url": "",
        "preview_url": "",
        "audio_source": next(iter(kinds)) if len(kinds) == 1 else "",
        "note": ("Apple Music: 30s previews only — no free full audio."
                 if source == "apple" else
                 "SoundCloud: full audio via encrypted HLS "
                 "(per-track /api/soundcloud/stream/<id>)."
                 if source == "soundcloud" else
                 "Spotify: 30s previews; full audio via "
                 "/api/spotify/full-audio/<id>."),
    }

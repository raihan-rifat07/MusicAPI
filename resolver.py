"""Link resolver: Apple Music + SoundCloud + Spotify URLs -> unified
MusicAPI response (``GET /api/resolve?url=``).

- Spotify: reuses spotify.py; 30s preview only.
- Apple Music: free iTunes Search API (no key); 30s preview only —
  full audio needs a paid MusicKit token + subscription. Playlists
  unsupported (no iTunes playlist endpoint) -> 501.
- SoundCloud: public api-v2; client_id discovered live from a public
  page (never hardcoded; ``SOUNDCLOUD_CLIENT_ID`` override). Full audio
  via ``/api/soundcloud/stream/<id>`` (302 to a fresh signed HLS);
  stream is unverified from this VM — re-check on a live connection.
- No yt-dlp / YouTube in this module.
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
# Apple Music — iTunes RSS charts + genre browse (free, no key)
# ---------------------------------------------------------------------------
# RSS feed: https://itunes.apple.com/<cc>/rss/<topsongs|topalbums|
# topmusicvideos>/limit=<n>/json — verified live 2026-12-09 (US songs,
# albums, videos; IN songs; BD storefront returns an empty feed).
# Genre list: .../WebObjects/MZStoreServices.woa/ws/genres?id=34 (live,
# top-level subgenres carry their own rssUrls). Genre ids come from that
# endpoint — never guessed. Curated Apple playlists need the MusicKit API
# (paid developer token) — there is no free endpoint for them, so browse
# is charts + genres only, honestly labelled.
# ---------------------------------------------------------------------------

_CHART_KINDS = {"songs": "topsongs", "albums": "topalbums", "videos": "topmusicvideos"}
_GENRE_CACHE = {"at": 0.0, "data": None}
_GENRE_TTL = 3600


def _rss_get(url):
    """GET an iTunes RSS JSON feed — one retry on 5xx/timeout."""
    last_err = None
    for attempt in range(2):
        try:
            r = requests.get(url, headers=UA, timeout=15)
            r.raise_for_status()
            return r.json()
        except Exception as e:
            last_err = e
            print(f"iTunes RSS failed (attempt {attempt + 1}): {e}")
            time.sleep(1)
    raise UpstreamError(f"iTunes RSS request failed: {last_err}")


def _rss_image(images):
    """Largest im:image rendition; mzstatic 170x170 -> 600x600 (same image)."""
    best = ""
    for im in (images or []):
        label = str((im or {}).get("label", "") or "")
        if label:
            best = label
    if not best:
        return ""
    return best.replace("170x170bb.png", "600x600bb.png") \
               .replace("170x170bb.jpg", "600x600bb.jpg")


def _links(entry):
    """RSS link is a list for songs/videos but a single dict for albums."""
    link = (entry or {}).get("link")
    if isinstance(link, dict):
        return [link]
    if isinstance(link, list):
        return [x for x in link if isinstance(x, dict)]
    return []


def _label(obj):
    """{"label": "..."} -> the label; anything else -> "" (RSS fields
    are dicts, but a stray string must not crash the parse)."""
    if isinstance(obj, dict):
        return str(obj.get("label", "") or "")
    return ""


def _rss_ids(entry):
    """Track/collection ids from an RSS entry (im:id + album link ?i=)."""
    ids = {}
    im_id = ((entry.get("id") or {}).get("attributes") or {}).get("im:id", "")
    if str(im_id or "").isdigit():
        ids["im_id"] = str(im_id)
    for link in _links(entry):
        href = str(((link or {}).get("attributes") or {}).get("href", "") or "")
        if not href:
            continue
        m = re.search(r"/album/[^/]+/(\d+)", href)
        if m:
            ids.setdefault("collection_id", m.group(1))
        q = urllib.parse.parse_qs(urllib.parse.urlparse(href).query)
        if q.get("i", [None])[0] and str(q["i"][0]).isdigit():
            ids.setdefault("track_id", str(q["i"][0]))
    return ids


def _norm_rss_entry(entry, rank, kind):
    """One RSS feed.entry -> chart dict (preview filled in later for songs)."""
    if not isinstance(entry, dict):
        return None
    name = _label(entry.get("im:name"))
    if not name:
        return None
    artist = _label(entry.get("im:artist"))
    if not artist:
        title = _label(entry.get("title"))
        if " - " in title:
            artist = title.split(" - ", 1)[1].strip()
    ids = _rss_ids(entry)
    coll = entry.get("im:collection") or {}
    coll_name = _label(coll.get("im:name")) if isinstance(coll, dict) else ""
    item_count = _label(entry.get("im:itemCount"))
    url = ""
    for link in _links(entry):
        attrs = (link or {}).get("attributes") or {}
        if attrs.get("rel") == "alternate":
            url = str(attrs.get("href", "") or "")
            break
    if kind == "albums":
        cid = ids.get("collection_id") or ids.get("im_id")
        eid = f"am:{cid}" if cid else ""
    else:
        tid = ids.get("track_id") or ids.get("im_id")
        eid = f"am:{tid}" if tid else ""
    return {
        "rank": rank,
        "id": eid,
        "name": name,
        "artist": artist or "Unknown Artist",
        "album": coll_name if kind == "songs" else name,
        "albumId": f"am:{ids['collection_id']}" if ids.get("collection_id") else "",
        "artistId": "",
        "duration": "",
        "year": "",
        "play_url": "",
        "preview_url": "",
        "audio_source": "apple-preview" if kind == "songs" else "",
        "source": "apple",
        "image": _rss_image(entry.get("im:image")) or "/static/default-album.png",
        "url": url,
        "track_count": int(item_count) if str(item_count).isdigit() else 0,
    }


def _enrich_song_previews(entries):
    """One batched iTunes lookup fills previewUrl + duration for chart songs."""
    tids = [e["id"][3:] for e in entries if e.get("id", "").startswith("am:") and e["id"][3:].isdigit()]
    if not tids:
        return entries
    try:
        d = _itunes(("/lookup", {"id": ",".join(tids), "entity": "song"}))
    except Exception as e:
        print(f"Apple chart preview enrichment failed: {e}")
        return entries
    by_id = {}
    for r in (d.get("results") or []):
        if r.get("wrapperType") == "track" and r.get("trackId"):
            by_id[str(r["trackId"])] = r
    for e in entries:
        r = by_id.get(e["id"][3:])
        if r:
            e["preview_url"] = str(r.get("previewUrl", "") or "")
            e["duration"] = str(int(r.get("trackTimeMillis", 0) or 0) // 1000)
            rd = str(r.get("releaseDate", "") or "")
            e["year"] = rd[:4]
            e["artistId"] = f"am:{r['artistId']}" if r.get("artistId") else ""
    return entries


def _feed_entries(feed):
    """feed.entry is a list normally, a single dict when 1 entry."""
    raw = (feed.get("feed") or {}).get("entry") or []
    if isinstance(raw, dict):
        return [raw]
    return [x for x in raw if isinstance(x, dict)]


def apple_charts(kind="songs", country="us", limit=10):
    """iTunes RSS top chart. kind=songs|albums|videos; country=2-letter
    storefront (bd returns an empty feed — reported, not faked);
    limit=10|25|50 (RSS caps at 100, we clamp to 50)."""
    if kind not in _CHART_KINDS:
        raise ValueError("kind must be songs, albums or videos")
    cc = str(country or "us").strip().lower()
    if not re.fullmatch(r"[a-z]{2}", cc):
        raise ValueError("country must be a 2-letter storefront code")
    limit = max(1, min(int(limit), 50))
    key = f"am:chart:{kind}:{cc}:{limit}"
    hit = _cache_get(key)
    if hit is not None:
        return hit
    feed = _rss_get(f"{ITUNES}/{cc}/rss/{_CHART_KINDS[kind]}/limit={limit}/json")
    raw = _feed_entries(feed)
    entries = [e for e in (_norm_rss_entry(x, i + 1, kind) for i, x in enumerate(raw)) if e]
    if kind == "songs":
        entries = _enrich_song_previews(entries)
    out = {"kind": kind, "country": cc, "limit": limit, "entries": entries,
           "source": "itunes-rss",
           "note": ("No iTunes chart for this storefront — try country=us."
                    if not entries else "")}
    _cache_put(key, out)
    return out


def apple_genres():
    """Top-level iTunes music genres, live from the genres endpoint
    (id + name only — subgenres are not exposed here)."""
    if _GENRE_CACHE["data"] and time.time() - _GENRE_CACHE["at"] < _GENRE_TTL:
        return _GENRE_CACHE["data"]
    r = requests.get(ITUNES + "/WebObjects/MZStoreServices.woa/ws/genres?id=34",
                     headers=UA, timeout=15)
    r.raise_for_status()
    subs = (r.json().get("34") or {}).get("subgenres") or {}
    out = [{"id": str(v.get("id", "")), "name": str(v.get("name", ""))}
           for v in subs.values() if v.get("id") and v.get("name")]
    _GENRE_CACHE["data"], _GENRE_CACHE["at"] = out, time.time()
    return out


def apple_genre_charts(genre_id, limit=10):
    """Top songs + top albums for one genre (id must be a live genre id)."""
    gid = str(genre_id or "").strip()
    genres = {g["id"]: g["name"] for g in apple_genres()}
    if gid not in genres:
        return None
    limit = max(1, min(int(limit), 50))
    key = f"am:genre:{gid}:{limit}"
    hit = _cache_get(key)
    if hit is not None:
        return hit
    songs = _rss_get(f"{ITUNES}/us/rss/topsongs/limit={limit}/genre={gid}/json")
    albums = _rss_get(f"{ITUNES}/us/rss/topalbums/limit={limit}/genre={gid}/json")
    s_raw = _feed_entries(songs)
    a_raw = _feed_entries(albums)
    s_entries = [e for e in (_norm_rss_entry(x, i + 1, "songs") for i, x in enumerate(s_raw)) if e]
    a_entries = [e for e in (_norm_rss_entry(x, i + 1, "albums") for i, x in enumerate(a_raw)) if e]
    out = {"genre": {"id": gid, "name": genres[gid]}, "country": "us",
           "songs": _enrich_song_previews(s_entries), "albums": a_entries,
           "source": "itunes-rss"}
    _cache_put(key, out)
    return out


def apple_browse(limit=10):
    """Browse = genre list + US top songs/albums (curated playlists are
    MusicKit-only — not faked here)."""
    limit = max(1, min(int(limit), 25))
    key = f"am:browse:{limit}"
    hit = _cache_get(key)
    if hit is not None:
        return hit
    charts = apple_charts("songs", "us", limit)
    albums = apple_charts("albums", "us", limit)
    out = {"genres": apple_genres(),
           "top_songs": charts.get("entries") or [],
           "top_albums": albums.get("entries") or [],
           "country": "us",
           "playlists_available": False,
           "note": ("Apple Music curated playlists need the MusicKit API "
                    "(paid developer token) — no free endpoint returns them.")}
    _cache_put(key, out)
    return out


def apple_search_all(query, limit=10):
    """iTunes search, grouped: tracks + albums + artists in parallel.
    Reuses apple_search_tracks for songs (no duplicate track code)."""
    from concurrent.futures import ThreadPoolExecutor
    q = (query or "").strip()
    if not q:
        return {"songs": [], "albums": [], "artists": [], "topQuery": []}
    key = f"am:searchall:{q.lower()}:{limit}"
    hit = _cache_get(key)
    if hit is not None:
        return hit

    def _albums():
        try:
            d = _itunes(("/search", {"term": q, "media": "music",
                                     "entity": "album", "limit": limit}))
        except Exception as e:
            print(f"Apple album search failed: {e}")
            return []
        out = []
        for r in (d.get("results") or []):
            cid = r.get("collectionId")
            if not cid:
                continue
            rd = str(r.get("releaseDate", "") or "")
            out.append({"id": f"am:{cid}", "name": str(r.get("collectionName", "")),
                        "artist": str(r.get("artistName", "") or "Unknown Artist"),
                        "image": _apple_artwork(r.get("artworkUrl100", "")),
                        "year": rd[:4],
                        "track_count": int(r.get("trackCount", 0) or 0),
                        "url": str(r.get("collectionViewUrl", "") or ""),
                        "source": "apple"})
        return out

    def _artists():
        try:
            d = _itunes(("/search", {"term": q, "media": "music",
                                     "entity": "musicArtist", "limit": limit}))
        except Exception as e:
            print(f"Apple artist search failed: {e}")
            return []
        out = []
        for r in (d.get("results") or []):
            aid = r.get("artistId")
            if not aid:
                continue
            out.append({"id": f"am:{aid}", "name": str(r.get("artistName", "")),
                        "artist": str(r.get("artistName", "")),
                        "image": "", "genre": str(r.get("primaryGenreName", "") or ""),
                        "url": str(r.get("artistLinkUrl", "") or ""),
                        "source": "apple"})
        return out

    with ThreadPoolExecutor(max_workers=3) as ex:
        f_songs = ex.submit(apple_search_tracks, q, limit)
        f_albums = ex.submit(_albums)
        f_artists = ex.submit(_artists)
        songs = f_songs.result() or []
        albums = f_albums.result() or []
        artists = f_artists.result() or []
    out = {"songs": songs, "albums": albums, "artists": artists,
           "topQuery": [dict(songs[0], type="song")] if songs else [],
           "sectionsOrder": ["topQuery", "songs", "albums", "artists"]}
    _cache_put(key, out)
    return out


# ---------------------------------------------------------------------------
# Apple Music Radio — live stations via TuneIn's public OPML (no key)
# ---------------------------------------------------------------------------
# REA 2026-12-09, all verified live from this VM:
# - music.apple.com/us/radio lists the 6 live stations with real ids:
#   Apple Music 1 ra.978194965, Hits ra.1498155548, Country ra.1498157166,
#   Música Uno ra.1740613864, Club ra.1740613859, Chill ra.1740614260.
# - amp-api.music.apple.com without a developer token -> 401 (paid only);
#   Apple sign-in is also required on music.apple.com itself. No token or
#   cookie is collected or used here.
# - TuneIn (Apple's 2025-08-27 distribution partner) carries all 6
#   stations free, no sign-in: station ids s345732 / s345724 / s345725 /
#   s345727 / s345726 / s345733 (verified via tunein.com search pages +
#   api.radiotime.com profiles).
# - GET opml.radiotime.com/Tune.ashx?id=<s-id>&partnerId=RadioTime
#   &formats=mp3,aac,hls&render=json returns a real Apple HLS master
#   playlist (itsliveradio.apple.com/.../index-cmaf.m3u8?accessKey=...,
#   64kbps, verified 200 + #EXTM3U for all 6 stations). The accessKey is
#   signed + short-lived, so the stream URL is resolved FRESH on every
#   play (never cached, never hardcoded) — same pattern as SoundCloud.
# - No show/episode data is available free: show info comes only from
#   the station description + the TuneIn now-playing field (best-effort).
# ---------------------------------------------------------------------------

TUNEIN_TUNE = "https://opml.radiotime.com/Tune.ashx"

APPLE_RADIO_STATIONS = [
    {"id": "apple-music-1", "name": "Apple Music 1",
     "tagline": "The new music that matters.",
     "description": ("Apple Music 1 is the center for pop culture conversation and "
                     "artist-led programming — a global destination for artists to "
                     "release new music, break news, and speak directly to fans."),
     "apple_station_id": "ra.978194965", "tunein_id": "s345732",
     "image": "https://cdn-profiles.tunein.com/s345732/images/logod.png",
     "url": "https://music.apple.com/us/station/apple-music-1/ra.978194965"},
    {"id": "apple-music-hits", "name": "Apple Music Hits",
     "tagline": "The sounds of the season.",
     "description": ("Apple Music Hits offers a full catalog of music that fans know "
                     "and love from the '80s, '90s and 2000s."),
     "apple_station_id": "ra.1498155548", "tunein_id": "s345724",
     "image": "https://cdn-profiles.tunein.com/s345724/images/logod.png",
     "url": "https://music.apple.com/us/station/apple-music-hits/ra.1498155548"},
    {"id": "apple-music-country", "name": "Apple Music Country",
     "tagline": "Where it sounds like home.",
     "description": ("As country music grows into a diverse, global force, Apple "
                     "Music Country is its definitive home."),
     "apple_station_id": "ra.1498157166", "tunein_id": "s345725",
     "image": "https://cdn-profiles.tunein.com/s345725/images/logod.png",
     "url": "https://music.apple.com/us/station/apple-music-country/ra.1498157166"},
    {"id": "apple-musica-uno", "name": "Apple Música Uno",
     "tagline": "Latin music's new home.",
     "description": ("A celebration of Latin music's diversity, from reggaetón to "
                     "Música Mexicana."),
     "apple_station_id": "ra.1740613864", "tunein_id": "s345727",
     "image": "https://cdn-profiles.tunein.com/s345727/images/logod.png",
     "url": "https://music.apple.com/us/station/apple-m%C3%BAsica-uno/ra.1740613864"},
    {"id": "apple-music-club", "name": "Apple Music Club",
     "tagline": "Where the mix never ends.",
     "description": ("Apple Music Club is a sonic space for anyone who loves dance "
                     "and electronic music, curating global DJ mixes and club culture."),
     "apple_station_id": "ra.1740613859", "tunein_id": "s345726",
     "image": "https://cdn-profiles.tunein.com/s345726/images/logod.png",
     "url": "https://music.apple.com/us/station/apple-music-club/ra.1740613859"},
    {"id": "apple-music-chill", "name": "Apple Music Chill",
     "tagline": "Listen and let go.",
     "description": ("Apple Music Chill is an escape, a refuge, a sanctuary in sound."),
     "apple_station_id": "ra.1740614260", "tunein_id": "s345733",
     "image": "https://cdn-profiles.tunein.com/s345733/images/logod.png",
     "url": "https://music.apple.com/us/station/apple-music-chill/ra.1740614260"},
]


def apple_radio_stations():
    """The 6 live Apple Music radio stations (verified metadata only —
    stream URLs are resolved fresh per play, never stored here)."""
    return [dict(s, live=True, audio_kind="live",
                 stream_endpoint=f"/api/apple/radio/{s['id']}/stream",
                 note="Live radio via TuneIn (Apple's free distribution "
                      "partner) — no Apple Music subscription needed.")
            for s in APPLE_RADIO_STATIONS]


def apple_radio_station(station_id):
    for s in APPLE_RADIO_STATIONS:
        if s["id"] == str(station_id or "").strip().lower():
            return dict(s, live=True, audio_kind="live",
                        stream_endpoint=f"/api/apple/radio/{s['id']}/stream")
    return None


def apple_radio_stream_url(station_id):
    """Fresh signed HLS URL for a station, via TuneIn's public OPML.
    Returns None when TuneIn cannot serve it right now (no fake URL)."""
    st = apple_radio_station(station_id)
    if not st:
        return None
    try:
        r = requests.get(TUNEIN_TUNE,
                         params={"id": st["tunein_id"], "partnerId": "RadioTime",
                                 "formats": "mp3,aac,hls", "render": "json"},
                         headers=UA, timeout=15)
        r.raise_for_status()
        body = (r.json() or {}).get("body") or []
        for el in body:
            if (el or {}).get("element") == "audio" and "m3u8" in str(el.get("url", "")):
                return str(el["url"])
        # Fallback: any audio element that is not the notcompatible stub.
        for el in body:
            url = str((el or {}).get("url", "") or "")
            if url and "notcompatible" not in url:
                return url
        return None
    except Exception as e:
        print(f"Apple radio stream resolve failed ({station_id}): {e}")
        return None


def apple_radio_now_playing(station_id):
    """Best-effort now-playing text from TuneIn's public OPML search
    (no free Apple endpoint exposes the live schedule)."""
    st = apple_radio_station(station_id)
    if not st:
        return ""
    try:
        r = requests.get("https://opml.radiotime.com/Search.ashx",
                         params={"query": st["name"]}, headers=UA, timeout=15)
        if r.status_code != 200:
            return ""
        import xml.etree.ElementTree as ET
        root = ET.fromstring(r.text)
        for el in root.iter("outline"):
            if el.get("guide_id") == st["tunein_id"]:
                return str(el.get("playing") or el.get("subtext") or "")
    except Exception as e:
        print(f"Apple radio now-playing failed ({station_id}): {e}")
    return ""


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

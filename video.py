"""YouTube video resolver for MusicAPI's custom video player.

This is VIDEO PLAYBACK only — it is NOT a YouTube Music source: no
ytmusicapi, no source-switcher option, no /api/ytmusic/* routes. The
player resolves a YouTube video by title+artist (ytsearch) and plays its
DIRECT stream URLs in our own <video> element with custom controls
(BeegAPI-style). No YouTube embed, no YouTube branding anywhere.

Hard fact (verified live 2026-12-05): YouTube serves NO combined
video+audio format for these videos (Starboy, Tum Hi Ho — the combined
list is empty; even the per-format HLS manifests are video-only).
So the player plays TWO direct streams in sync: a video-only mp4
(720p/1080p/...) in <video> + the best audio-only m4a (itag 140) in a
hidden <audio>, kept in sync by the frontend. A single-URL mp4 would
play silent — that is deliberately NOT what we do.

URLs are signed and expire (a few hours), so every play resolves fresh
and the cache is SHORT (5 min). /api/video/stream redirects to a fresh
URL for the same video id — used on Retry after expiry.
"""

import threading
import time

import yt_dlp

_CACHE_TTL = 300  # 5 min — googlevideo URLs expire, so cache stays short
_CACHE_MAX = 50
_CACHE = {}
_CACHE_LOCK = threading.Lock()
_MISS = object()  # cached "nothing playable" — distinct from "not cached"


def _cache_get(key):
    with _CACHE_LOCK:
        entry = _CACHE.get(key)
        if entry and time.time() - entry[0] < _CACHE_TTL:
            return entry[1]
        if entry:
            _CACHE.pop(key, None)
    return None


def _cache_put(key, value):
    with _CACHE_LOCK:
        if len(_CACHE) >= _CACHE_MAX:
            _CACHE.pop(next(iter(_CACHE)), None)
        _CACHE[key] = (time.time(), value)


_YDL_OPTS = {
    "quiet": True,
    "no_warnings": True,
    "skip_download": True,
    "noplaylist": True,
    "socket_timeout": 30,
}


def _pick_video_formats(info):
    """Video-only mp4 formats, ONE per height (YouTube lists the same
    height in several codecs — avc1, vp9, av01 — so dedupe by height,
    preferring avc1/mp4 for widest playback support). Height desc."""
    by_height = {}
    for f in info.get("formats") or []:
        if not f.get("url"):
            continue
        if f.get("vcodec") in (None, "none"):
            continue
        if f.get("acodec") not in (None, "none"):
            continue  # combined — none exist for these videos, skip anyway
        if f.get("ext") != "mp4":
            continue
        height = f.get("height")
        if not height:
            continue
        cand = {"format_id": f.get("format_id"), "ext": "mp4",
                "height": height, "fps": f.get("fps"), "url": f["url"]}
        cur = by_height.get(height)
        # Prefer avc1 (H.264) over vp9/av01 at the same height.
        if cur is None or str(f.get("vcodec") or "").startswith("avc1"):
            by_height[height] = cand
    out = sorted(by_height.values(), key=lambda x: -x["height"])
    return out


def _pick_audio(info):
    """Best audio-only stream (m4a 140 preferred — plays everywhere)."""
    best = None
    for f in info.get("formats") or []:
        if not f.get("url"):
            continue
        if f.get("acodec") in (None, "none"):
            continue
        if f.get("vcodec") not in (None, "none"):
            continue
        # Prefer m4a (AAC) over opus/webm for Safari compatibility.
        score = (1 if f.get("ext") == "m4a" else 0, f.get("abr") or 0)
        if best is None or score > best[0]:
            best = (score, {"format_id": f.get("format_id"),
                            "ext": f.get("ext"),
                            "abr": f.get("abr"),
                            "url": f["url"]})
    return best[1] if best else None


def _norm(info):
    video = _pick_video_formats(info)
    audio = _pick_audio(info)
    if not video or not audio:
        return None
    # Default quality: 720p when available, else the highest available.
    default = next((v for v in video if v["height"] == 720), video[0])
    return {
        "video_id": info.get("id"),
        "title": info.get("title"),
        "channel": info.get("channel") or info.get("uploader"),
        "duration": info.get("duration"),
        "thumbnail": info.get("thumbnail"),
        "video": video,
        "audio": audio,
        "default_quality": default["height"],
        "best_video_url": default["url"],
    }


def resolve_video(title, artist):
    """ytsearch1: '<title> <artist>' -> first video, normalized.
    Returns None when nothing playable is found."""
    query = f"{(title or '').strip()} {(artist or '').strip()}".strip()
    if not query:
        return None
    key = ("resolve", query.lower())
    hit = _cache_get(key)
    if hit is not None:
        return None if hit is _MISS else hit
    try:
        with yt_dlp.YoutubeDL(_YDL_OPTS) as ydl:
            info = ydl.extract_info(f"ytsearch1:{query}", download=False)
    except Exception as e:
        print(f"yt-dlp search failed ({query!r}): {e}")
        _cache_put(key, _MISS)
        return None
    entries = info.get("entries") or [info]
    result = None
    for entry in entries:
        if not entry:
            continue
        result = _norm(entry)
        if result:
            break
    _cache_put(key, result if result is not None else _MISS)
    return result


def resolve_video_by_id(video_id):
    """Fresh resolve for a known YouTube video id (Retry / stream routes)."""
    video_id = (video_id or "").strip()
    if not video_id:
        return None
    key = ("by_id", video_id)
    hit = _cache_get(key)
    if hit is not None:
        return None if hit is _MISS else hit
    try:
        with yt_dlp.YoutubeDL(_YDL_OPTS) as ydl:
            info = ydl.extract_info(
                f"https://www.youtube.com/watch?v={video_id}", download=False)
    except Exception as e:
        print(f"yt-dlp lookup failed ({video_id!r}): {e}")
        _cache_put(key, _MISS)
        return None
    result = _norm(info)
    _cache_put(key, result if result is not None else _MISS)
    return result

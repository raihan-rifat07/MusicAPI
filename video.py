

import threading
import os
import time

import yt_dlp

_CACHE_TTL = 300
_MISS_TTL = 30
_CACHE_MAX = 50
_CACHE = {}
_CACHE_LOCK = threading.Lock()
_MISS = object()                                                          


def _cache_get(key):
    with _CACHE_LOCK:
        entry = _CACHE.get(key)
        if entry and time.time() < entry[0]:
            return entry[1]
        if entry:
            _CACHE.pop(key, None)
    return None


def _cache_put(key, value, ttl=_CACHE_TTL):
    with _CACHE_LOCK:
        if len(_CACHE) >= _CACHE_MAX:
            _CACHE.pop(next(iter(_CACHE)), None)
        _CACHE[key] = (time.time() + ttl, value)


_YDL_OPTS = {
    "quiet": True,
    "ignoreerrors": True,
    "no_warnings": True,
    "skip_download": True,
    "noplaylist": True,
    "socket_timeout": 10,
    "retries": 1,
    "extractor_args": {"youtube": {"player_client": ["android"]}},
}
if os.environ.get("YTDLP_NO_CHECK_CERT"):
    _YDL_OPTS["nocheckcertificate"] = True


def _fmt_rank(cand):
    ext = cand.get("ext")
    if ext == "mp4":
        return 2
    return 1


def _pick_video_formats(info):

    by_height = {}
    combined = []
    for f in info.get("formats") or []:
        if not f.get("url"):
            continue
        if f.get("vcodec") in (None, "none"):
            continue
        if f.get("ext") not in ("mp4", "webm"):
            continue
        height = f.get("height")
        if not height:
            continue
        cand = {"format_id": f.get("format_id"), "ext": f.get("ext"),
                "height": height, "fps": f.get("fps"), "url": f["url"]}
        if f.get("acodec") in (None, "none"):
            cur = by_height.get(height)
            if cur is None or _fmt_rank(cand) > _fmt_rank(cur):
                by_height[height] = cand
        else:
            combined.append(cand)
    out = sorted(by_height.values(), key=lambda x: -x["height"])
    combined.sort(key=lambda x: (-x["height"], -_fmt_rank(x)))
    return out, combined


def _pick_audio(info):

    best = None
    for f in info.get("formats") or []:
        if not f.get("url"):
            continue
        if f.get("acodec") in (None, "none"):
            continue
        if f.get("vcodec") not in (None, "none"):
            continue

        score = (1 if f.get("ext") == "m4a" else 0, f.get("abr") or 0)
        if f.get("ext") not in ("m4a", "webm"):
            continue
        if best is None or score > best[0]:
            best = (score, {"format_id": f.get("format_id"),
                            "ext": f.get("ext"),
                            "abr": f.get("abr"),
                            "url": f["url"]})
    return best[1] if best else None



def _norm(info):
    if not isinstance(info, dict):
        # yt-dlp with ignoreerrors returns None for unavailable videos.
        return None
    video, combined = _pick_video_formats(info)
    audio = _pick_audio(info)
    if not video and combined:
        video = combined[:1]
    if not audio and combined:
        audio = {"format_id": combined[0]["format_id"], "ext": combined[0]["ext"],
                 "abr": None, "url": combined[0]["url"]}
    if not video or not audio:
        return None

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


def _search_once(query, opts):
    try:
        with yt_dlp.YoutubeDL(opts) as ydl:
            return ydl.extract_info(f"ytsearch10:{query}", download=False)
    except Exception as e:
        print(f"yt-dlp search failed ({query!r}): {e}")
        return None


def _first_playable(info):
    entries = (info or {}).get("entries") or [info]
    for entry in entries:
        if not entry:
            continue
        result = _norm(entry)
        if result:
            return result
    return None


def resolve_video(title, artist):

    query = f"{(title or '').strip()} {(artist or '').strip()}".strip()
    if not query:
        return None
    key = ("resolve", query.lower())
    hit = _cache_get(key)
    if hit is not None:
        return None if hit is _MISS else hit
    info = _search_once(query, _YDL_OPTS)
    if info is None:
        info = _search_once(query, _YDL_OPTS)
    result = _first_playable(info)
    _cache_put(key, result if result is not None else _MISS,
               ttl=_MISS_TTL if result is None else _CACHE_TTL)
    return result


def resolve_video_by_id(video_id):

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
        _cache_put(key, _MISS, ttl=_MISS_TTL)
        return None
    result = _norm(info)
    _cache_put(key, result if result is not None else _MISS,
               ttl=_MISS_TTL if result is None else _CACHE_TTL)
    return result

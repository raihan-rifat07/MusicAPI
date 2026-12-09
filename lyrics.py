

import os
import threading
import time

import requests


APP_VERSION = "3.6.0"
BASE_URL = "https://api.liriqo-alfarrizi.my.id/v1"
USER_AGENT = f"MusicAPI/{APP_VERSION}"




DEFAULT_CLIENT_ID = "musicapi-render-1"

REQUEST_TIMEOUT = 30
_CACHE_TTL = 180
_CACHE_MAX = 200
_CACHE = {}
_CACHE_LOCK = threading.Lock()
_MISS = object()                                                   

PROVIDER_NAMES = {
    "apple_music_liriqo": "Apple Music",
    "unison_community": "Unison",
    "netease": "NetEase",
    "petitlyrics": "PetitLyrics",
    "kugou_legato": "KuGou",
    "kuwo": "Kuwo",
    "migu": "Migu",
    "qq_portato": "QQ Music",
    "lrclib": "LRCLib",
    "ytm_line": "YouTube Music",
}


def client_id():
    return os.environ.get("LIRIQO_CLIENT_ID") or DEFAULT_CLIENT_ID


def headers():
    return {"User-Agent": USER_AGENT, "X-Client-ID": client_id()}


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


def ping():

    try:
        r = requests.get(f"{BASE_URL}/health", headers=headers(),
                         timeout=10)
        if r.status_code == 200:
            return r.json()
    except Exception as e:
        print(f"LiriQo health failed: {e}")
    return None


def _norm_track(track):

    if not track:
        return None
    timed = track.get("timed") or []
    synced = []
    for line in timed:
        text = (line.get("text") or "").strip()
        if not text:
            continue
        item = {"t": round((line.get("start") or 0) / 1000.0, 2),
                "text": text}
        words = line.get("words") or []
        norm_words = []
        for w in words:
            wt = (w.get("text") or "")
            if wt == "":
                continue
            norm_words.append({
                "text": wt,
                "t0": round((w.get("start") or 0) / 1000.0, 2),
                "t1": round((w.get("end") or 0) / 1000.0, 2),
            })
        if norm_words:
            item["words"] = norm_words
        synced.append(item)
    plain = (track.get("plain") or "").strip()
    if not synced and not plain:
        return None
    provider_id = track.get("provider") or ""
    return {
        "success": True,
        "synced": synced,
        "plain": plain,
        "provider": PROVIDER_NAMES.get(provider_id, provider_id or "LiriQo"),
        "provider_id": provider_id,
        "upstream": track.get("upstreamProvider") or track.get("lyricsSource") or "",
        "syncLevel": track.get("syncLevel") or ("line" if synced else "plain"),
        "tier": track.get("tier") or "",
        "source": "liriqo",
    }


def get_lyrics(title, artist, duration=None, isrc=None,
               youtube_id=None, spotify_url=None):

    title = (title or "").strip()
    artist = (artist or "").strip()
    if not title or not artist:
        return None
    key = ("lq", title.lower(), artist.lower(), duration, isrc,
           youtube_id, spotify_url)
    hit = _cache_get(key)
    if hit is not None:
        return None if hit is _MISS else hit

    params = {"title": title, "artist": artist}
    if duration:
        try:
            params["duration"] = int(duration)
        except (TypeError, ValueError):
            pass
    if isrc:
        params["isrc"] = isrc
    if youtube_id:
        params["v"] = youtube_id
    if spotify_url:
        params["url"] = spotify_url

    data = None
    for attempt in range(3):
        try:
            r = requests.get(f"{BASE_URL}/lyrics", params=params,
                             headers=headers(), timeout=REQUEST_TIMEOUT)
        except Exception as e:
            print(f"LiriQo request failed ({title!r}): {e}")
            break
        if r.status_code == 429:

            try:
                wait = float(r.headers.get("Retry-After") or 5)
            except ValueError:
                wait = 5
            wait = min(max(wait, 1), 30)
            print(f"LiriQo 429, retrying after {wait}s")
            if attempt < 2:
                time.sleep(wait)
                continue
            break
        if r.status_code in (500, 502, 503, 504):
            if attempt < 1:
                time.sleep(2 * (attempt + 1))
                continue
            break
        if r.status_code != 200:
            print(f"LiriQo HTTP {r.status_code} ({title!r})")
            break
        try:
            data = r.json()
        except Exception as e:
            print(f"LiriQo bad JSON ({title!r}): {e}")
            break
        break

    if not data or data.get("error"):
        if data and data.get("error"):
            print(f"LiriQo error ({title!r}): {data.get('error')}")
        _cache_put(key, _MISS)
        return None
    result = _norm_track(data.get("primary"))
    if result is None:

        _cache_put(key, _MISS)
        return None
    _cache_put(key, result)
    return result

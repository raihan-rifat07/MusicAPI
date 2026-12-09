
import base64
import json
import re
import threading
import time

import requests
from Crypto.Cipher import AES

from cf_clearance import cf_get
from music_api import _clean_image_url, _dedupe_songs, _rank_songs, detect_mood

UA = {"User-Agent": "Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:49.0) Gecko/20100101 Firefox/49.0"}
GAANA_BASE_URL = "https://gaana.com"
REQUEST_TIMEOUT = 12




CURRENT_STREAM_KEY = base64.b64decode("Z3kxdCNiQGpsKGIkd3RtZQ==")
LEGACY_STREAM_KEY = "g@1n!(f1#r.0$)&%".encode("utf-8")
LEGACY_STREAM_IV = "asd!@#!@#@!12312".encode("utf-8")

_PRELOADED_SCRIPT = re.compile(
    r'<script id="preloaded-state"[^>]*>(.*?)</script>', re.S)
_PRELOADED_INLINE = "window.__PRELOADED_STATE__ = "
_REGEX_BLOB = re.compile(r"> ({[^<]*}) <")
_JSONDEC = json.JSONDecoder()

_CACHE_TTL = 180
_CACHE_MAX = 200
_CACHE = {}
_CACHE_LOCK = threading.Lock()






_FETCH_MIN_GAP = 2.5
_FETCH_LOCK = threading.Lock()
_FETCH_LAST = [0.0]


def _throttle():
    with _FETCH_LOCK:
        now = time.monotonic()
        wait = _FETCH_MIN_GAP - (now - _FETCH_LAST[0])
        if wait > 0:
            time.sleep(wait)
        _FETCH_LAST[0] = time.monotonic()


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

    try:
        import Crypto              
        return True
    except Exception:
        return False




def fetch_text(link):
    _throttle()
    r = cf_get(link, headers=UA, timeout=REQUEST_TIMEOUT)
    r.raise_for_status()
    return r.text


def get_preloaded_state(response):

    if not response:
        return None
    m = _PRELOADED_SCRIPT.search(response)
    if m:
        try:
            return json.loads(m.group(1))
        except Exception:
            pass
    start = response.find(_PRELOADED_INLINE)
    if start != -1:
        raw = response[start + len(_PRELOADED_INLINE):].lstrip()
        try:
            state, _ = _JSONDEC.raw_decode(raw)
            return state
        except Exception:
            return None
    return None


def build_gaana_url(kind, value):
    if not value:
        raise ValueError("A URL or seokey is required")
    value = str(value).strip()
    if value.startswith(("http://", "https://")):
        return value
    value = value.strip("/")
    if kind == "lyrics":
        kind = "song"
    return GAANA_BASE_URL + "/" + kind + "/" + value


def resolve_url_info(link):
    from urllib.parse import urlparse
    parsed = urlparse(link or "")
    parts = [p for p in parsed.path.split("/") if p]
    kind = parts[0] if parts else "home"
    if kind == "lyrics":
        kind = "song"
    return {"status": True, "type": kind, "url": link,
            "seokey": parts[1] if len(parts) > 1 else "",
            "path": parsed.path or "/", "host": parsed.netloc}




def _pkcs7_unpad_bytes(data):
    pad = data[-1]
    if pad < 1 or pad > AES.block_size:
        raise ValueError("Invalid stream padding")
    return data[:-pad]


def _decrypt_current_link(message):
    iv_position = int(message[0])
    iv = message[iv_position:iv_position + 16].encode("utf-8")
    encrypted = message[iv_position + 16:]
    encrypted = encrypted + ("=" * (-len(encrypted) % 4))
    cipher_text = base64.b64decode(encrypted)
    aes = AES.new(CURRENT_STREAM_KEY, AES.MODE_CBC, iv)
    return _pkcs7_unpad_bytes(aes.decrypt(cipher_text)).decode("utf-8")


def _decrypt_legacy_link(message):
    aes = AES.new(LEGACY_STREAM_KEY, AES.MODE_CBC, LEGACY_STREAM_IV)
    message = message + ("=" * (-len(message) % 4))
    return _unpad((aes.decrypt(base64.b64decode(message))).decode("utf-8"))


def _unpad(s):
    return s[0:-ord(s[-1])]


def decrypt_link(message):
    if not message:
        return None
    try:
        return _decrypt_current_link(message)
    except Exception:
        try:
            return _decrypt_legacy_link(message)
        except Exception:
            return None


def select_stream(streams):

    if not isinstance(streams, dict):
        return "", None
    first_bitrate = ""
    for quality in ("extreme", "high", "medium", "normal", "auto"):
        stream = streams.get(quality)
        if isinstance(stream, list):
            stream = stream[0] if stream else None
        if not isinstance(stream, dict):
            continue
        bitrate = stream.get("bitRate") or stream.get("bitrate") or ""
        if bitrate and not first_bitrate:
            first_bitrate = bitrate
        message = stream.get("message")
        if not message:
            continue
        link = decrypt_link(message)
        if link:
            return bitrate, link
    return first_bitrate, None




def _parse_play_count(raw):

    if isinstance(raw, (int, float)):
        return int(raw)
    s = str(raw or "").strip().upper().replace("+", "").replace(",", "")
    if not s:
        return 0
    try:
        if s.endswith("M"):
            return int(float(s[:-1]) * 1_000_000)
        if s.endswith("K"):
            return int(float(s[:-1]) * 1_000)
        return int(float(s))
    except (TypeError, ValueError):
        return 0


def _artist_names(artist):
    if isinstance(artist, list):
        names = []
        for item in artist:
            if isinstance(item, dict) and item.get("name"):
                names.append(item["name"])
            elif isinstance(item, str):
                names.append(item)
        return ", ".join(names)
    if isinstance(artist, str):
        parts = []
        for chunk in artist.split(","):
            parts.append(chunk.split("#")[0].strip())
        return ", ".join(p for p in parts if p)
    return ""


def _artist_seokey(artist):
    if isinstance(artist, list):
        for item in artist:
            if isinstance(item, dict) and item.get("seokey"):
                return item["seokey"]
    return ""


def _format_duration(duration):
    try:
        seconds = int(float(duration))
        return str(seconds)
    except (TypeError, ValueError):
        return str(duration or "")


def _track_to_song(track, fallback_link="", with_stream=False):

    if not isinstance(track, dict):
        return None
    seokey = track.get("seokey") or ""
    name = track.get("track_title") or track.get("title") or track.get("name") or ""
    if not seokey or not name:
        return None
    artist = _artist_names(track.get("artist"))
    album = track.get("album_title") or track.get("albumtitle") or track.get("album") or ""
    album_seokey = track.get("albumseokey") or ""
    image = (track.get("artwork_large") or track.get("artwork_web")
             or track.get("artwork") or track.get("atw") or "")
    image = image.replace("175x175", "640x640") if image else ""
    play_url, bitrate = "", track.get("bitrate") or ""
    if with_stream:
        bitrate, play_url = select_stream(track.get("urls") or track.get("path"))
    rd = track.get("release_date") or track.get("released") or ""
    return {
        "id": f"ga:{seokey}",
        "name": str(name),
        "artist": str(artist or "Unknown Artist"),
        "album": str(album),
        "albumId": f"ga:{album_seokey}" if album_seokey else "",
        "artistId": f"ga:{_artist_seokey(track.get('artist'))}" if _artist_seokey(track.get("artist")) else "",
        "duration": _format_duration(track.get("duration")),
        "year": str(rd)[:4] if rd else "",
        "playCount": _parse_play_count(track.get("play_ct")),
        "play_url": str(play_url or ""),
        "preview_url": "",                                               

        "audio_source": "gaana-hls" if play_url else "gaana",
        "source": "gaana",
        "downloadUrls": [],
        "image": _clean_image_url(image),
        "language": str(track.get("language") or ""),
        "url": f"https://gaana.com/song/{seokey}",
        "mood": detect_mood(str(name), str(album)),
        "bitrate": str(bitrate or ""),
    }


def _song_from_regex_blobs(response, fallback_link):

    songs = []
    for raw in set(_REGEX_BLOB.findall(response or "")):
        try:
            js = _JSONDEC.decode(raw)
        except Exception:
            continue
        try:
            bitrate, playable = select_stream(js.get("path"))
            songs.append({
                "status": True, "title": js.get("title", ""),
                "album": js.get("albumtitle", ""),
                "thumb": (js.get("albumartwork_large") or "").replace("175x175", "640x640"),
                "language": js.get("language", ""),
                "gaana_url": js.get("share_url", "") or fallback_link,
                "duration": js.get("duration", ""),
                "artist": _artist_names(js.get("artist")),
                "released": js.get("release_date", ""),
                "bitrate": bitrate, "link": playable,
            })
        except Exception:
            continue
    return songs




def _tracks_from_state(state, fallback_link, with_stream):

    song_state = (state or {}).get("song") or {}
    for section in ("songDetail", "songInfo", "albumSongs"):
        data = song_state.get(section) or {}
        tracks = data.get("tracks") if isinstance(data, dict) else None
        if not tracks:
            continue
        out, seen = [], set()
        for track in tracks:
            if not isinstance(track, dict):
                continue
            key = track.get("track_id") or track.get("seokey") or track.get("track_title")
            if key in seen:
                continue
            seen.add(key)
            song = _track_to_song(track, fallback_link, with_stream=with_stream)
            if song:
                out.append(song)
        if out:
            return out
    return []


def get_song(link, lyrics=False):

    response = fetch_text(link)
    state = get_preloaded_state(response)
    if state:
        songs = _tracks_from_state(state, link, with_stream=True)
        if songs:
            return songs[0]
    for raw in _song_from_regex_blobs(response, link):
        seokey = (raw.get("gaana_url") or "").rstrip("/").rsplit("/", 1)[-1] or link.rstrip("/").rsplit("/", 1)[-1]
        bitrate = raw.get("bitrate") or ""
        return {
            "id": f"ga:{seokey}",
            "name": str(raw.get("title") or ""),
            "artist": str(raw.get("artist") or "Unknown Artist"),
            "album": str(raw.get("album") or ""),
            "albumId": "", "artistId": "",
            "duration": _format_duration(raw.get("duration")),
            "year": str(raw.get("released") or "")[:4],
            "playCount": 0,
            "play_url": str(raw.get("link") or ""),
            "preview_url": "",
            "audio_source": "gaana-hls" if raw.get("link") else "gaana",
            "source": "gaana", "downloadUrls": [],
            "image": _clean_image_url(raw.get("thumb") or ""),
            "language": str(raw.get("language") or ""),
            "url": raw.get("gaana_url") or link,
            "mood": detect_mood(str(raw.get("title") or ""), str(raw.get("album") or "")),
            "bitrate": str(bitrate),
        }
    return None


def get_song_by_seokey(seokey, lyrics=False):
    return get_song(build_gaana_url("song", seokey), lyrics)


def get_album(link, lyrics=False):

    response = fetch_text(link)
    state = get_preloaded_state(response)
    if state:
        album_state = state.get("album") or {}
        song_state = state.get("song") or {}
        for section in (album_state.get("albumDetail") or {},
                        song_state.get("albumSongs") or {}):
            tracks = section.get("tracks") if isinstance(section, dict) else None
            if not tracks:
                continue
            songs, seen = [], set()
            for track in tracks:
                if not isinstance(track, dict):
                    continue
                key = track.get("track_id") or track.get("seokey") or track.get("track_title")
                if key in seen:
                    continue
                seen.add(key)
                song = _track_to_song(track, link, with_stream=True)
                if song:
                    songs.append(song)
            if songs:
                first = tracks[0]
                album_seokey = first.get("albumseokey") or ""
                return {
                    "status": True, "type": "album",
                    "title": first.get("album_title") or songs[0].get("album") or "",
                    "album_id": first.get("album_id") or "",
                    "gaana_url": (GAANA_BASE_URL + "/album/" + album_seokey) if album_seokey else link,
                    "thumb": songs[0].get("image") or "",
                    "language": songs[0].get("language") or "",
                    "artist": songs[0].get("artist") or "",
                    "released": songs[0].get("year") or "",
                    "total_tracks": len(songs), "tracks": songs,
                }
    songs = _tracks_from_state(state, link, with_stream=True) if state else []
    if songs:
        return {"status": True, "type": "album", "title": songs[0].get("album") or "",
                "gaana_url": link, "thumb": songs[0].get("image") or "",
                "language": songs[0].get("language") or "",
                "artist": songs[0].get("artist") or "",
                "released": songs[0].get("year") or "",
                "total_tracks": len(songs), "tracks": songs}
    return None


def get_album_by_seokey(seokey, lyrics=False):
    return get_album(build_gaana_url("album", seokey), lyrics)


def get_lyrics(link):

    if "/song/" in link:
        link = link.replace("/song/", "/lyrics/")
    if "/lyrics/" not in link:
        return None
    try:
        source = fetch_text(link)
    except Exception:
        return None
    state = get_preloaded_state(source)
    if state:
        song_lyrics = (state.get("lyrics") or {}).get("songLyrics") or {}
        if isinstance(song_lyrics, dict):
            for key in ("lyrics", "lyric", "content", "text"):
                if song_lyrics.get(key):
                    return str(song_lyrics[key]).strip()
    m = re.search(r'<div class="seelyrics">(.*?)</div>', source, re.S)
    if m:
        text = re.sub(r"<[^>]+>", "", m.group(1))
        return text.strip() or None
    return None




def _normalize_search_item(item):
    item_type = item.get("ty") or item.get("type") or ""
    seokey = item.get("seo") or item.get("seokey") or ""
    url_type = {"Track": "song", "Song": "song", "Album": "album",
                "Artist": "artist", "Playlist": "playlist",
                "Podcast": "podcast"}.get(item_type, (item_type or "item").lower())
    return {
        "type": url_type,
        "id": str(item.get("iid") or item.get("id") or ""),
        "title": item.get("ti") or item.get("title") or item.get("name") or "",
        "subtitle": item.get("sti") or item.get("subtitle") or "",
        "artist": item.get("sti") or "",
        "language": item.get("language") or ", ".join(item.get("lang") or []),
        "thumb": item.get("aw") or item.get("artwork") or "",
        "gaana_url": GAANA_BASE_URL + "/" + url_type + "/" + seokey if seokey else "",
        "seokey": seokey,
        "tags": item.get("tags") or [],
    }


def search(query, item_type="all", limit=None):

    if not query:
        raise ValueError("Search query is required")
    from urllib.parse import quote
    link = GAANA_BASE_URL + "/search/" + quote(str(query).strip())
    groups = []
    for _attempt in range(2):
        try:
            state = get_preloaded_state(fetch_text(link))
        except Exception as e:
            print(f"Gaana search fetch failed ({query!r}): {e}")
            break
        search_state = (state or {}).get("search") or {}
        groups = (((search_state.get("searchAll") or {}).get("data") or {}).get("gr") or [])
        if groups:
            break
        time.sleep(1.0 * (_attempt + 1))
    requested = str(item_type or "all").strip().lower()
    results, seen = [], set()
    for group in groups:
        for item in group.get("gd") or []:
            if not isinstance(item, dict):
                continue
            result = _normalize_search_item(item)
            if requested not in {"all", "", result["type"].lower()}:
                continue
            key = (result["type"], result["id"], result["seokey"])
            if key in seen:
                continue
            seen.add(key)
            results.append(result)
            if limit is not None and len(results) >= limit:
                return {"status": True, "query": query, "results": results}
    return {"status": True, "query": query, "results": results}




def _ga_id(raw):

    s = str(raw or "").strip()
    if s.startswith("ga:"):
        s = s[3:]
    if s.startswith(("http://", "https://")):
        s = s.rstrip("/").rsplit("/", 1)[-1]
    return s


def _norm_search_track(item):
    if not isinstance(item, dict) or item.get("type") != "song":
        return None
    return {
        "id": f"ga:{item['seokey']}",
        "name": str(item.get("title") or ""),
        "artist": str(item.get("artist") or item.get("subtitle") or "Unknown Artist"),
        "album": "",
        "albumId": "", "artistId": "",
        "duration": "", "year": "",
        "playCount": 0,
        "play_url": "",                                                        
        "preview_url": "",
        "audio_source": "gaana",
        "source": "gaana",
        "downloadUrls": [],
        "image": _clean_image_url(item.get("thumb") or ""),
        "language": str(item.get("language") or ""),
        "url": item.get("gaana_url") or f"https://gaana.com/song/{item['seokey']}",
        "mood": detect_mood(str(item.get("title") or ""), ""),
    }


def _norm_search_entity(item, kind):
    return {
        "id": f"ga:{item['seokey']}",
        "name": str(item.get("title") or "Unknown"),
        "artist": str(item.get("artist") or item.get("subtitle") or ""),
        "image": _clean_image_url(item.get("thumb") or ""),
        "year": "",
        "type": kind, "source": "gaana",
    }


def search_tracks(query, limit=10):
    key = f"ga:tracks:{query.strip().lower()}:{limit}"
    hit = _cache_get(key)
    if hit is not None:
        return hit
    try:
        payload = search(query, "song", limit)
    except Exception as e:
        print(f"Gaana search failed ({query!r}): {e}")
        return []
    out = [t for t in (_norm_search_track(i) for i in (payload.get("results") or [])) if t]
    if out:


        try:
            detail = get_track_details(out[0]["id"])
            if detail:
                out[0] = detail
        except Exception:
            pass



    if out:
        _cache_put(key, out)
    return out


def search_albums(query, limit=6):
    try:
        payload = search(query, "album", limit)
    except Exception:
        return []
    return [_norm_search_entity(i, "album") for i in (payload.get("results") or [])
            if i.get("seokey")]


def search_playlists(query, limit=6):
    try:
        payload = search(query, "playlist", limit)
    except Exception:
        return []
    return [_norm_search_entity(i, "playlist") for i in (payload.get("results") or [])
            if i.get("seokey")]


def search_artists(query, limit=6):
    try:
        payload = search(query, "artist", limit)
    except Exception:
        return []
    return [_norm_search_entity(i, "artist") for i in (payload.get("results") or [])
            if i.get("seokey")]


def search_all(query):

    key = f"ga:all:{query.strip().lower()}"
    hit = _cache_get(key)
    if hit is not None:
        return hit
    try:
        payload = search(query, "all")
    except Exception as e:
        print(f"Gaana search failed ({query!r}): {e}")
        payload = {"results": []}
    items = payload.get("results") or []
    tracks = _rank_songs(_dedupe_songs(
        [t for t in (_norm_search_track(i) for i in items) if t]), query)
    if tracks:
        try:
            detail = get_track_details(tracks[0]["id"])
            if detail:
                tracks[0] = detail
        except Exception:
            pass
    albums = [_norm_search_entity(i, "album") for i in items
              if i.get("type") == "album" and i.get("seokey")][:6]
    playlists = [_norm_search_entity(i, "playlist") for i in items
                 if i.get("type") == "playlist" and i.get("seokey")][:6]
    artists = [_norm_search_entity(i, "artist") for i in items
               if i.get("type") == "artist" and i.get("seokey")][:6]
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
    if tracks or albums or playlists or artists:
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




def get_track_details(track_id):
    seokey = _ga_id(track_id)
    if not seokey:
        return None
    key = f"ga:track:{seokey}"
    hit = _cache_get(key)
    if hit is not None:
        return hit
    out = None
    try:
        out = get_song_by_seokey(seokey)
    except Exception as e:
        print(f"Gaana track lookup failed ({seokey}): {e}")
    if out:
        _cache_put(key, out)
    return out


def get_album_tracks(album_id):
    seokey = _ga_id(album_id)
    if not seokey:
        return []
    key = f"ga:album:{seokey}"
    hit = _cache_get(key)
    if hit is not None:
        return hit
    out = []
    try:
        album = get_album_by_seokey(seokey)
        out = (album or {}).get("tracks") or []
    except Exception as e:
        print(f"Gaana album lookup failed ({seokey}): {e}")
    if out:
        _cache_put(key, out)
    return out


def get_playlist_tracks(playlist_id):
    seokey = _ga_id(playlist_id)
    if not seokey:
        return []
    key = f"ga:playlist:{seokey}"
    hit = _cache_get(key)
    if hit is not None:
        return hit
    out = []
    try:
        response = fetch_text(build_gaana_url("playlist", seokey))
        state = get_preloaded_state(response)
        detail = ((state or {}).get("playlist") or {}).get("playlistDetail") or {}
        tracks = detail.get("tracks") or []
        seen = set()
        for track in tracks:
            if not isinstance(track, dict):
                continue
            k = track.get("track_id") or track.get("seokey") or track.get("track_title")
            if k in seen:
                continue
            seen.add(k)
            song = _track_to_song(track, build_gaana_url("playlist", seokey),
                                  with_stream=True)
            if song:
                out.append(song)
    except Exception as e:
        print(f"Gaana playlist lookup failed ({seokey}): {e}")
    if out:
        _cache_put(key, out)
    return out


def get_artist_details(artist_id):
    seokey = _ga_id(artist_id)
    if not seokey:
        return None
    key = f"ga:artist:{seokey}"
    hit = _cache_get(key)
    if hit is not None:
        return hit
    out = None
    try:
        response = fetch_text(build_gaana_url("artist", seokey))
        state = get_preloaded_state(response)
        artist = (((state or {}).get("artist") or {}).get("artistDetail") or {}).get("artist") or {}
        if artist:
            name = str(artist.get("name") or "Unknown Artist")
            image = _clean_image_url(artist.get("atw") or artist.get("artwork") or "")





            first_token = name.split()[0] if name.split() else name
            top_songs = search_tracks(name, limit=10) or search_tracks(first_token, limit=10)
            top_albums = search_albums(name, limit=10) or search_albums(first_token, limit=10)
            related = [a for a in (search_artists(name, limit=6)
                                    or search_artists(first_token, limit=6))
                       if a["id"] != f"ga:{seokey}"]
            out = {
                "id": f"ga:{seokey}",
                "name": name,
                "image": image,
                "follower_count": "",
                "bio": str(artist.get("desc") or ""),
                "top_songs": top_songs,
                "top_albums": top_albums,
                "related_artists": related,
            }
    except Exception as e:
        print(f"Gaana artist lookup failed ({seokey}): {e}")



    if out and (out.get("top_songs") or out.get("top_albums")):
        _cache_put(key, out)
    return out


def get_recommendations(track_id, limit=20):

    seed = get_track_details(track_id)
    if not seed:
        return []
    out, seen = [], {seed["id"]}
    artist = (seed.get("artist") or "").split(",")[0].strip()
    if artist:
        try:
            for t in search_tracks(f"{artist} songs", limit=10):
                if t["id"] not in seen:
                    seen.add(t["id"])
                    out.append(t)
        except Exception:
            pass
    if len(out) < 6:
        try:
            for t in search_tracks(seed.get("album") or seed["name"], limit=10):
                if t["id"] not in seen:
                    seen.add(t["id"])
                    out.append(t)
        except Exception:
            pass
    return out[:limit]


def get_stream_info(track_id):

    track = get_track_details(track_id)
    if not track:
        return None
    link = track.get("play_url") or ""
    return {
        "status": True,
        "available": bool(link),
        "title": track.get("name", ""),
        "bitrate": track.get("bitrate", ""),
        "link": link or None,
        "stream": link or None,
        "stream_url": link or None,
        "audio_url": link or None,
        "hls_url": link or None,
        "format": "hls" if link else None,
        "gaana_url": track.get("url", ""),
        "note": None if link else "Gaana did not expose a decryptable stream link for this request.",
    }

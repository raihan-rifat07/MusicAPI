"""Direct JioSaavn client — pure-Python port of the relevant parts of
sumitkolhe/jiosaavn-api (MIT), so MusicAPI no longer depends on a
third-party deployed instance.

Talks straight to https://www.jiosaavn.com/api.php (the same endpoint
that API uses) and returns payloads in the SAME shape that API returns,
so the rest of the app does not need to change how it parses results.

No API key, no account. Only stdlib + requests.
"""

import base64
import html
import json
import random

import requests

BASE_URL = "https://www.jiosaavn.com/api.php"
TIMEOUT = 15

# Same pool the jiosaavn-api project rotates through.
USER_AGENTS = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36 Edg/134.0.0.0",
    "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Mobile Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:136.0) Gecko/20100101 Firefox/136.0",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_3_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.3.1 Mobile/15E148 Safari/604.1",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.3.1 Safari/605.1.15",
]

# ---------------------------------------------------------------------------
# Pure-Python DES (FIPS 46-3) — only used to decrypt JioSaavn's
# encrypted_media_url (DES-ECB, key "38346591", PKCS7 padded).
# Verified live: decrypts to https://aac.saavncdn.com/..._96.mp4
# ---------------------------------------------------------------------------

_IP = [58, 50, 42, 34, 26, 18, 10, 2, 60, 52, 44, 36, 28, 20, 12, 4, 62, 54, 46, 38, 30, 22, 14, 6, 64, 56, 48, 40, 32, 24, 16, 8,
       57, 49, 41, 33, 25, 17, 9, 1, 59, 51, 43, 35, 27, 19, 11, 3, 61, 53, 45, 37, 29, 21, 13, 5, 63, 55, 47, 39, 31, 23, 15, 7]
_FP = [40, 8, 48, 16, 56, 24, 64, 32, 39, 7, 47, 15, 55, 23, 63, 31, 38, 6, 46, 14, 54, 22, 62, 30, 37, 5, 45, 13, 53, 21, 61, 29,
       36, 4, 44, 12, 52, 20, 60, 28, 35, 3, 43, 11, 51, 19, 59, 27, 34, 2, 42, 10, 50, 18, 58, 26, 33, 1, 41, 9, 49, 17, 57, 25]
_E = [32, 1, 2, 3, 4, 5, 4, 5, 6, 7, 8, 9, 8, 9, 10, 11, 12, 13, 12, 13, 14, 15, 16, 17, 16, 17, 18, 19, 20, 21, 20, 21, 22, 23, 24, 25, 24, 25, 26, 27, 28, 29, 28, 29, 30, 31, 32, 1]
_P = [16, 7, 20, 21, 29, 12, 28, 17, 1, 15, 23, 26, 5, 18, 31, 10, 2, 8, 24, 14, 32, 27, 3, 9, 19, 13, 30, 6, 22, 11, 4, 25]
_S = [
    [14, 4, 13, 1, 2, 15, 11, 8, 3, 10, 6, 12, 5, 9, 0, 7, 0, 15, 7, 4, 14, 2, 13, 1, 10, 6, 12, 11, 9, 5, 3, 8, 4, 1, 14, 8, 13, 6, 2, 11, 15, 12, 9, 7, 3, 10, 5, 0, 15, 12, 8, 2, 4, 9, 1, 7, 5, 11, 3, 14, 10, 0, 6, 13],
    [15, 1, 8, 14, 6, 11, 3, 4, 9, 7, 2, 13, 12, 0, 5, 10, 3, 13, 4, 7, 15, 2, 8, 14, 12, 0, 1, 10, 6, 9, 11, 5, 0, 14, 7, 11, 10, 4, 13, 1, 5, 8, 12, 6, 9, 3, 2, 15, 13, 8, 10, 1, 3, 15, 4, 2, 11, 6, 7, 12, 0, 5, 14, 9],
    [10, 0, 9, 14, 6, 3, 15, 5, 1, 13, 12, 7, 11, 4, 2, 8, 13, 7, 0, 9, 3, 4, 6, 10, 2, 8, 5, 14, 12, 11, 15, 1, 13, 6, 4, 9, 8, 15, 3, 0, 11, 1, 2, 12, 5, 10, 14, 7, 1, 10, 13, 0, 6, 9, 8, 7, 4, 15, 14, 3, 11, 5, 2, 12],
    [7, 13, 14, 3, 0, 6, 9, 10, 1, 2, 8, 5, 11, 12, 4, 15, 13, 8, 11, 5, 6, 15, 0, 3, 4, 7, 2, 12, 1, 10, 14, 9, 10, 6, 9, 0, 12, 11, 7, 13, 15, 1, 3, 14, 5, 2, 8, 4, 3, 15, 0, 6, 10, 1, 13, 8, 9, 4, 5, 11, 12, 7, 2, 14],
    [2, 12, 4, 1, 7, 10, 11, 6, 8, 5, 3, 15, 13, 0, 14, 9, 14, 11, 2, 12, 4, 7, 13, 1, 5, 0, 15, 10, 3, 9, 8, 6, 4, 2, 1, 11, 10, 13, 7, 8, 15, 9, 12, 5, 6, 3, 0, 14, 11, 8, 12, 7, 1, 14, 2, 13, 6, 15, 0, 9, 10, 4, 5, 3],
    [12, 1, 10, 15, 9, 2, 6, 8, 0, 13, 3, 4, 14, 7, 5, 11, 10, 15, 4, 2, 7, 12, 9, 5, 6, 1, 13, 14, 0, 11, 3, 8, 9, 14, 15, 5, 2, 8, 12, 3, 7, 0, 4, 10, 1, 13, 11, 6, 4, 3, 2, 12, 9, 5, 15, 10, 11, 14, 1, 7, 6, 0, 8, 13],
    [4, 11, 2, 14, 15, 0, 8, 13, 3, 12, 9, 7, 5, 10, 6, 1, 13, 0, 11, 7, 4, 9, 1, 10, 14, 3, 5, 12, 2, 15, 8, 6, 1, 4, 11, 13, 12, 3, 7, 14, 10, 15, 6, 8, 0, 5, 9, 2, 6, 11, 13, 8, 1, 4, 10, 7, 9, 5, 0, 15, 14, 2, 3, 12],
    [13, 2, 8, 4, 6, 15, 11, 1, 10, 9, 3, 14, 5, 0, 12, 7, 1, 15, 13, 8, 10, 3, 7, 4, 12, 5, 6, 11, 0, 14, 9, 2, 7, 11, 4, 1, 9, 12, 14, 2, 0, 6, 10, 13, 15, 3, 5, 8, 2, 1, 14, 7, 4, 10, 8, 13, 15, 12, 9, 0, 3, 5, 6, 11],
]
_PC1 = [57, 49, 41, 33, 25, 17, 9, 1, 58, 50, 42, 34, 26, 18, 10, 2, 59, 51, 43, 35, 27, 19, 11, 3, 60, 52, 44, 36, 63, 55, 47, 39, 31, 23, 15, 7, 62, 54, 46, 38, 30, 22, 14, 6, 61, 53, 45, 37, 29, 21, 13, 5, 28, 20, 12, 4]
_PC2 = [14, 17, 11, 24, 1, 5, 3, 28, 15, 6, 21, 10, 23, 19, 12, 4, 26, 8, 16, 7, 27, 20, 13, 2, 41, 52, 31, 37, 47, 55, 30, 40, 51, 45, 33, 48, 44, 49, 39, 56, 34, 53, 46, 42, 50, 36, 29, 32]
_SHIFTS = [1, 1, 2, 2, 2, 2, 2, 2, 1, 2, 2, 2, 2, 2, 2, 1]


def _permute(bits, table):
    return [bits[i - 1] for i in table]


def _key_schedule(key_bytes):
    kbits = []
    for b in key_bytes:
        for i in range(7, -1, -1):
            kbits.append((b >> i) & 1)
    cd = _permute(kbits, _PC1)
    c, d = cd[:28], cd[28:]
    subkeys = []
    for s in _SHIFTS:
        c = c[s:] + c[:s]
        d = d[s:] + d[:s]
        subkeys.append(_permute(c + d, _PC2))
    return subkeys


def _feistel(r, k):
    e = _permute(r, _E)
    x = [a ^ b for a, b in zip(e, k)]
    out = []
    for i in range(8):
        chunk = x[i * 6:(i + 1) * 6]
        row = (chunk[0] << 1) | chunk[5]
        col = (chunk[1] << 3) | (chunk[2] << 2) | (chunk[3] << 1) | chunk[4]
        v = _S[i][row * 16 + col]
        out.extend([(v >> 3) & 1, (v >> 2) & 1, (v >> 1) & 1, v & 1])
    return _permute(out, _P)


def _des_block(block, subkeys):
    bits = []
    for b in block:
        for i in range(7, -1, -1):
            bits.append((b >> i) & 1)
    bits = _permute(bits, _IP)
    l, r = bits[:32], bits[32:]
    for k in subkeys[::-1]:  # decrypt: subkeys in reverse
        l, r = r, [a ^ b for a, b in zip(l, _feistel(r, k))]
    out = _permute(r + l, _FP)
    res = bytearray()
    for i in range(0, 64, 8):
        v = 0
        for bit in out[i:i + 8]:
            v = (v << 1) | bit
        res.append(v)
    return bytes(res)


def _des_ecb_decrypt(data, key=b"38346591"):
    subkeys = _key_schedule(key)
    out = b""
    for i in range(0, len(data), 8):
        out += _des_block(data[i:i + 8], subkeys)
    if out:
        pad = out[-1]
        if 0 < pad <= 8 and out[-pad:] == bytes([pad]) * pad:
            out = out[:-pad]
    return out


# ---------------------------------------------------------------------------
# Link helpers (mirrors jiosaavn-api's link.helper.ts)
# ---------------------------------------------------------------------------

def create_download_links(encrypted_media_url):
    """Decrypt encrypted_media_url -> 5 quality links (12/48/96/160/320)."""
    if not encrypted_media_url:
        return []
    try:
        decrypted = _des_ecb_decrypt(base64.b64decode(encrypted_media_url)).decode("utf-8")
    except Exception:
        return []
    qualities = [
        ("_12", "12kbps"),
        ("_48", "48kbps"),
        ("_96", "96kbps"),
        ("_160", "160kbps"),
        ("_320", "320kbps"),
    ]
    return [{"quality": bitrate, "url": decrypted.replace("_96", qid)}
            for qid, bitrate in qualities]


def create_image_links(link):
    """50x50 / 150x150 / 500x500 variants of a c.saavncdn.com image."""
    if not link:
        return []
    import re
    qualities = ["50x50", "150x150", "500x500"]
    return [{"quality": q,
             "url": re.sub(r"150x150|50x50", q, link).replace("http://", "https://")}
            for q in qualities]


# ---------------------------------------------------------------------------
# Raw API call (mirrors jiosaavn-api's useFetch)
# ---------------------------------------------------------------------------

def _api(call, params, ctx="web6dot0"):
    query = {
        "__call": call,
        "_format": "json",
        "_marker": "0",
        "api_version": "4",
        "ctx": ctx,
    }
    query.update(params)
    headers = {
        "Content-Type": "application/json",
        "User-Agent": random.choice(USER_AGENTS),
    }
    resp = requests.get(BASE_URL, params=query, headers=headers, timeout=TIMEOUT)
    resp.raise_for_status()
    return resp.json()


def _to_int(value):
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


# ---------------------------------------------------------------------------
# Payload builders (mirrors jiosaavn-api's *.helper.ts)
# ---------------------------------------------------------------------------

def create_artist_map_payload(artist):
    if not isinstance(artist, dict):
        return None
    return {
        "id": artist.get("id"),
        "name": html.unescape(str(artist.get("name") or "")),
        "role": artist.get("role"),
        "image": create_image_links(artist.get("image") or ""),
        "type": artist.get("type"),
        "url": artist.get("perma_url"),
    }


def _artist_list(items):
    if not items:
        return None
    return [p for p in (create_artist_map_payload(a) for a in items) if p]


def create_song_payload(song):
    if not isinstance(song, dict):
        return None
    more = song.get("more_info") or {}
    artist_map = more.get("artistMap") or {}
    return {
        "id": song.get("id"),
        "name": html.unescape(str(song.get("title") or "")),
        "type": song.get("type"),
        "year": song.get("year") or None,
        "releaseDate": more.get("release_date") or None,
        "duration": _to_int(more.get("duration")),
        "label": more.get("label") or None,
        "explicitContent": song.get("explicit_content") == "1",
        "playCount": _to_int(song.get("play_count")),
        "language": song.get("language"),
        "hasLyrics": more.get("has_lyrics") == "true",
        "lyricsId": more.get("lyrics_id") or None,
        "url": song.get("perma_url"),
        "copyright": more.get("copyright_text") or None,
        "album": {
            "id": more.get("album_id") or None,
            "name": more.get("album") or None,
            "url": more.get("album_url") or None,
        },
        "artists": {
            "primary": _artist_list(artist_map.get("primary_artists")),
            "featured": _artist_list(artist_map.get("featured_artists")),
            "all": _artist_list(artist_map.get("artists")),
        },
        "image": create_image_links(song.get("image") or ""),
        "downloadUrl": create_download_links(more.get("encrypted_media_url")),
    }


def create_album_payload(album):
    if not isinstance(album, dict):
        return None
    more = album.get("more_info") or {}
    artist_map = more.get("artistMap") or {}
    songs = album.get("list")
    return {
        "id": album.get("id"),
        "name": html.unescape(str(album.get("title") or "")),
        "description": html.unescape(str(album.get("header_desc") or "")),
        "type": album.get("type"),
        "year": _to_int(album.get("year")),
        "playCount": _to_int(album.get("play_count")),
        "language": album.get("language"),
        "explicitContent": album.get("explicit_content") == "1",
        "url": album.get("perma_url"),
        "songCount": _to_int(more.get("song_count")),
        "artists": {
            "primary": _artist_list(artist_map.get("primary_artists")),
            "featured": _artist_list(artist_map.get("featured_artists")),
            "all": _artist_list(artist_map.get("artists")),
        },
        "image": create_image_links(album.get("image") or ""),
        "songs": [p for p in (create_song_payload(s) for s in songs) if p] if songs else None,
    }


def create_playlist_payload(playlist):
    if not isinstance(playlist, dict):
        return None
    more = playlist.get("more_info") or {}
    songs = playlist.get("list")
    artists = more.get("artists")
    return {
        "id": playlist.get("id"),
        "name": html.unescape(str(playlist.get("title") or "")),
        "description": html.unescape(str(playlist.get("header_desc") or "")),
        "type": playlist.get("type"),
        "year": _to_int(playlist.get("year")),
        "playCount": _to_int(playlist.get("play_count")),
        "language": playlist.get("language"),
        "explicitContent": playlist.get("explicit_content") == "1",
        "url": playlist.get("perma_url"),
        "songCount": _to_int(playlist.get("list_count")),
        "artists": _artist_list(artists),
        "image": create_image_links(playlist.get("image") or ""),
        "songs": [p for p in (create_song_payload(s) for s in songs) if p] if songs else None,
    }


def create_artist_payload(artist):
    if not isinstance(artist, dict):
        return None
    bio = artist.get("bio")
    if isinstance(bio, str) and bio.strip():
        try:
            bio = json.loads(bio)
        except Exception:
            pass
    top_songs = artist.get("topSongs")
    top_albums = artist.get("topAlbums")
    singles = artist.get("singles")
    similar = artist.get("similarArtists")
    similar_payload = None
    if similar:
        similar_payload = []
        for s in similar:
            if not isinstance(s, dict):
                continue
            langs = s.get("languages")
            if isinstance(langs, str) and langs.strip():
                try:
                    langs = json.loads(langs)
                except Exception:
                    pass
            sim = s.get("similar")
            if isinstance(sim, str) and sim.strip():
                try:
                    sim = json.loads(sim)
                except Exception:
                    pass
            sbio = s.get("bio")
            if isinstance(sbio, str) and sbio.strip():
                try:
                    sbio = json.loads(sbio)
                except Exception:
                    pass
            similar_payload.append({
                "id": s.get("id"),
                "name": s.get("name"),
                "url": s.get("perma_url"),
                "image": create_image_links(s.get("image_url") or ""),
                "languages": langs,
                "wiki": s.get("wiki"),
                "dob": s.get("dob"),
                "fb": s.get("fb"),
                "twitter": s.get("twitter"),
                "isRadioPresent": s.get("isRadioPresent"),
                "type": s.get("type"),
                "dominantType": s.get("dominantType"),
                "aka": s.get("aka"),
                "bio": sbio,
                "similarArtists": sim,
            })
    return {
        "id": artist.get("artistId") or artist.get("id"),
        "name": artist.get("name"),
        "url": (artist.get("urls") or {}).get("overview") or artist.get("perma_url"),
        "type": artist.get("type"),
        "followerCount": _to_int(artist.get("follower_count")),
        "fanCount": artist.get("fan_count"),
        "isVerified": artist.get("isVerified"),
        "dominantLanguage": artist.get("dominantLanguage"),
        "dominantType": artist.get("dominantType"),
        "bio": bio,
        "dob": artist.get("dob"),
        "fb": artist.get("fb"),
        "twitter": artist.get("twitter"),
        "wiki": artist.get("wiki"),
        "availableLanguages": artist.get("availableLanguages"),
        "isRadioPresent": artist.get("isRadioPresent"),
        "image": create_image_links(artist.get("image") or ""),
        "topSongs": [p for p in (create_song_payload(s) for s in top_songs) if p] if top_songs else None,
        "topAlbums": [p for p in (create_album_payload(a) for a in top_albums) if p] if top_albums else None,
        "singles": [p for p in (create_song_payload(s) for s in singles) if p] if singles else None,
        "similarArtists": similar_payload,
    }


# ---------------------------------------------------------------------------
# Search (mirrors jiosaavn-api search use-cases)
# ---------------------------------------------------------------------------

def search_songs(query, page=0, limit=5):
    data = _api("search.getResults", {"q": query, "p": page, "n": limit})
    results = [p for p in (create_song_payload(s) for s in (data.get("results") or [])) if p]
    return {"total": data.get("total"), "start": data.get("start"),
            "results": results[:limit]}


def _search_album_payload(data):
    results = []
    for item in data.get("results") or []:
        if not isinstance(item, dict):
            continue
        more = item.get("more_info") or {}
        amap = more.get("artistMap") or {}
        results.append({
            "id": item.get("id"),
            "name": item.get("title"),
            "description": item.get("header_desc"),
            "url": item.get("perma_url"),
            "year": _to_int(item.get("year")),
            "type": item.get("type"),
            "playCount": _to_int(item.get("play_count")),
            "language": item.get("language"),
            "explicitContent": item.get("explicit_content") == "1",
            "artists": {
                "primary": _artist_list(amap.get("primary_artists")),
                "featured": _artist_list(amap.get("featured_artists")),
                "all": _artist_list(amap.get("artists")),
            },
            "image": create_image_links(item.get("image") or ""),
        })
    return {"total": _to_int(data.get("total")), "start": _to_int(data.get("start")),
            "results": results}


def search_albums(query, page=0, limit=6):
    return _search_album_payload(
        _api("search.getAlbumResults", {"q": query, "p": page, "n": limit}))


def search_artists(query, page=0, limit=6):
    data = _api("search.getArtistResults", {"q": query, "p": page, "n": limit})
    results = [p for p in (create_artist_map_payload(a) for a in (data.get("results") or [])) if p]
    return {"total": data.get("total"), "start": data.get("start"),
            "results": results[:limit]}


def _search_playlist_payload(data):
    results = []
    for item in data.get("results") or []:
        if not isinstance(item, dict):
            continue
        more = item.get("more_info") or {}
        results.append({
            "id": item.get("id"),
            "name": item.get("title"),
            "type": item.get("type"),
            "image": create_image_links(item.get("image") or ""),
            "url": item.get("perma_url"),
            "songCount": _to_int(more.get("song_count")),
            "language": more.get("language"),
            "explicitContent": item.get("explicit_content") == "1",
        })
    return {"total": _to_int(data.get("total")), "start": _to_int(data.get("start")),
            "results": results}


def search_playlists(query, page=0, limit=6):
    return _search_playlist_payload(
        _api("search.getPlaylistResults", {"q": query, "p": page, "n": limit}))


def _autocomplete_section(section):
    if not isinstance(section, dict):
        return {"results": [], "position": None}
    return {"results": section.get("data") or [], "position": section.get("position")}


def search_all(query):
    """Unified search — mirrors jiosaavn-api's createSearchPayload
    (autocomplete.get). Items keep the raw autocomplete shape
    (title, primaryArtists/singers strings); music_api.py parses them."""
    data = _api("autocomplete.get", {"query": query})
    if not data:
        raise ValueError(f"no results found for {query}")

    def _top(items):
        out = []
        for item in items or []:
            if not isinstance(item, dict):
                continue
            more = item.get("more_info") or {}
            out.append({
                "id": item.get("id"),
                "title": item.get("title"),
                "image": create_image_links(item.get("image") or ""),
                "album": more.get("album"),
                "url": item.get("perma_url"),
                "type": item.get("type"),
                "language": more.get("language"),
                "description": item.get("description"),
                "primaryArtists": more.get("primary_artists"),
                "singers": more.get("singers"),
            })
        return out

    def _albums(items):
        out = []
        for item in items or []:
            if not isinstance(item, dict):
                continue
            more = item.get("more_info") or {}
            out.append({
                "id": item.get("id"),
                "title": item.get("title"),
                "image": create_image_links(item.get("image") or ""),
                "artist": more.get("music"),
                "url": item.get("perma_url"),
                "type": item.get("type"),
                "description": item.get("description"),
                "year": more.get("year"),
                "songIds": more.get("song_pids"),
                "language": more.get("language"),
            })
        return out

    def _artists(items):
        out = []
        for item in items or []:
            if not isinstance(item, dict):
                continue
            out.append({
                "id": item.get("id"),
                "title": item.get("title"),
                "image": create_image_links(item.get("image") or ""),
                "type": item.get("type"),
                "description": item.get("description"),
                "position": item.get("position"),
            })
        return out

    def _playlists(items):
        out = []
        for item in items or []:
            if not isinstance(item, dict):
                continue
            more = item.get("more_info") or {}
            out.append({
                "id": item.get("id"),
                "title": item.get("title"),
                "image": create_image_links(item.get("image") or ""),
                "url": item.get("perma_url"),
                "type": item.get("type"),
                "language": more.get("language"),
                "description": item.get("description"),
            })
        return out

    top = _autocomplete_section(data.get("topquery"))
    songs = _autocomplete_section(data.get("songs"))
    albums = _autocomplete_section(data.get("albums"))
    artists = _autocomplete_section(data.get("artists"))
    playlists = _autocomplete_section(data.get("playlists"))
    return {
        "topQuery": {"results": _top(top["results"]), "position": top["position"]},
        "songs": {"results": _top(songs["results"]), "position": songs["position"]},
        "albums": {"results": _albums(albums["results"]), "position": albums["position"]},
        "artists": {"results": _artists(artists["results"]), "position": artists["position"]},
        "playlists": {"results": _playlists(playlists["results"]), "position": playlists["position"]},
    }


# ---------------------------------------------------------------------------
# Detail endpoints (mirrors jiosaavn-api detail use-cases)
# ---------------------------------------------------------------------------

def get_song_by_id(song_id):
    """Returns a LIST of song payloads (same as /songs/:id on that API)."""
    data = _api("song.getDetails", {"pids": song_id})
    songs = data.get("songs") or []
    return [p for p in (create_song_payload(s) for s in songs) if p]


def get_album_by_id(album_id):
    return create_album_payload(_api("content.getAlbumDetails", {"albumid": album_id}))


def get_playlist_by_id(playlist_id, limit=50, page=0):
    payload = create_playlist_payload(
        _api("playlist.getDetails", {"listid": playlist_id, "n": limit, "p": page}))
    if not payload:
        return None
    songs = payload.get("songs") or []
    return {**payload, "songCount": len(songs) or payload.get("songCount"),
            "songs": songs[:limit]}


def get_artist_by_id(artist_id, page=0, song_count=10, album_count=10,
                     sort_by="popularity", sort_order="desc"):
    return create_artist_payload(_api("artist.getArtistPageDetails", {
        "artistId": artist_id,
        "n_song": song_count,
        "n_album": album_count,
        "page": page,
        "sort_order": sort_order,
        "category": sort_by,
    }))


# ---------------------------------------------------------------------------
# Suggestions / radio (mirrors jiosaavn-api's station + suggestions flow)
# ---------------------------------------------------------------------------

def _create_song_station(song_id):
    data = _api("webradio.createEntityStation",
                {"entity_id": json.dumps([song_id]), "entity_type": "queue"},
                ctx="android")
    station_id = data.get("stationid") if isinstance(data, dict) else None
    if not station_id:
        raise ValueError("could not create station")
    return station_id


def get_song_suggestions(song_id, limit=20):
    """JioSaavn radio suggestions for a song. Returns [] when the radio
    endpoint has nothing (the caller falls back to search-based picks)."""
    try:
        station_id = _create_song_station(song_id)
        data = _api("webradio.getSong", {"stationid": station_id, "k": limit},
                    ctx="android")
    except Exception as e:
        print(f"Song suggestions unavailable: {e}")
        return []
    if not isinstance(data, dict):
        return []
    data = {k: v for k, v in data.items() if k != "stationid"}
    out = []
    for element in data.values():
        if isinstance(element, dict) and element.get("song"):
            payload = create_song_payload(element["song"])
            if payload:
                out.append(payload)
    return out[:limit]

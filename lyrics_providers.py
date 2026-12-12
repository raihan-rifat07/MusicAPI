"""Multi-provider synced-lyrics lookup for MusicAPI.

NOTICE / credit: the provider set, endpoints, matching rules and race
strategy in this module were reimplemented in Python from the lyrics
subsystem of Sargam (packages/core/src/lyrics/), a GPL-3.0 project by the
same owner as MusicAPI (AGPL-3.0). No TypeScript source was copied
verbatim; parsers and provider flows were rewritten for this codebase.

Providers (in priority order): lrc.red, BiniLyrics, BetterLyrics,
BetterLyrics Portato (QQ), PaxSenix (Apple Music), LyricsPlus, Unison,
KuGou, LRCLIB, Musixmatch, Genius (plain-text fallback).

Every provider has the same shape:

    provider(title, artist, duration=None, album=None) -> dict | None

and returns MusicAPI's lyrics dict::

    {
        "success": True,
        "synced": [{"t": 12.34, "text": "...",
                    "words": [{"text": "...", "t0": 12.34, "t1": 12.9}]}],
        "plain": "line one\\nline two",
        "provider": "BetterLyrics",      # display name
        "provider_id": "better_lyrics",  # stable id
        "syncLevel": "word" | "line" | "plain",
        "source": "sargam-providers",
    }

``words`` is only present on lines that carry word/syllable timings.
Providers never raise: any network/parse failure returns ``None``.

``race_lyrics()`` runs all providers concurrently, returns the first good
word-synced result after a short grace window (so a higher-priority
provider finishing moments later can still win), otherwise the best
line-synced result, otherwise plain text. Results are cached in memory.

Only ``requests`` + the standard library are used.

Known limitations
-----------------
* Musixmatch signs its mobile API with HMAC-SHA256. The signing secret is
  not hardcoded here: it is read from the ``MUSIXMATCH_SIGNING_SECRET``
  environment variable when set, otherwise extracted at runtime from
  Musixmatch's own web bundle (the secret is stored there reversed +
  base64-encoded). Musixmatch's current bundle format defeats that
  extraction, so without the env var this provider returns ``None``.
* PaxSenix needs an Apple Music track id, found via Apple's public web
  catalogue search using the anonymous web-player token scraped from
  music.apple.com at runtime (cached in memory). If Apple changes its
  bundle layout, this provider degrades to ``None``.
* Genius is plain text only (no timings) and depends on the public
  search API + lyrics-page HTML staying stable.
"""

from __future__ import annotations

import base64
import copy
import hashlib
import hmac
import html as html_lib
import json
import os
import re
import threading
import time
import unicodedata
import uuid
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from urllib.parse import quote, urljoin

import requests

__all__ = [
    "PROVIDERS",
    "race_lyrics",
    "lrc_red",
    "bini_lyrics",
    "better_lyrics",
    "better_lyrics_portato",
    "paxsenix",
    "lyrics_plus",
    "unison",
    "kugou",
    "lrclib",
    "musixmatch",
    "genius",
]

USER_AGENT = "MusicAPI (lyrics providers; +https://github.com/raihan-rifat07)"
# Per-provider budget inside a race; standalone calls get the same default.
PROVIDER_TIMEOUT = 6.0
# How long to wait, after the first good word-synced result, for a
# higher-priority provider to finish before answering.
WORD_GRACE_SECONDS = 0.8

_CACHE_TTL = 3600.0        # positive results
_CACHE_MISS_TTL = 300.0    # "nobody had it" results
_CACHE_MAX = 256
_cache: dict = {}
_cache_lock = threading.Lock()
_MISS = object()


# --------------------------------------------------------------------------
# Small HTTP / query helpers
# --------------------------------------------------------------------------

def _deadline(timeout: float | None) -> float:
    return time.monotonic() + (PROVIDER_TIMEOUT if timeout is None else timeout)


def _remaining(deadline: float) -> float:
    return deadline - time.monotonic()


_session = requests.Session()
_adapter = requests.adapters.HTTPAdapter(pool_connections=16, pool_maxsize=32)
_session.mount("https://", _adapter)
_session.mount("http://", _adapter)


def _get(url: str, deadline: float, headers: dict | None = None,
         params: dict | None = None) -> str | None:
    """GET returning body text, or None on any failure / budget exhaustion."""
    left = _remaining(deadline)
    if left <= 0.05:
        return None
    hdrs = {"User-Agent": USER_AGENT, "Accept": "application/json"}
    if headers:
        hdrs.update(headers)
    try:
        resp = _session.get(url, params=params, headers=hdrs,
                            timeout=min(left, PROVIDER_TIMEOUT + 2))
    except Exception:
        return None
    if resp.status_code != 200:
        return None
    resp.encoding = resp.encoding or "utf-8"
    return resp.text


def _get_json(url: str, deadline: float, headers: dict | None = None,
              params: dict | None = None):
    body = _get(url, deadline, headers=headers, params=params)
    if not body:
        return None
    try:
        return json.loads(body)
    except (ValueError, TypeError):
        return None


def _seconds(duration) -> int:
    try:
        return max(0, int(float(duration)))
    except (TypeError, ValueError):
        return 0


_CREDIT_NOISE = [
    re.compile(r"\s*[\(\[]\s*(feat|ft|featuring|with)\b[^)\]]*[)\]]", re.I),
    re.compile(r"\s+(feat|ft|featuring)\.?\s+.*$", re.I),
    re.compile(
        r"\s*[\(\[]\s*(official\s*)?(music\s*)?"
        r"(video|audio|visuali[sz]er|lyrics?\s*video|lyrics?|m/?v|hd|hq|4k|full\s*song)"
        r"\s*[)\]]", re.I),
    re.compile(r"\s*[\(\[]\s*official\s*[)\]]", re.I),
]


def _clean_title(title: str) -> str:
    """Strip feat./official-video noise that breaks provider matching."""
    name = title or ""
    for pattern in _CREDIT_NOISE:
        name = pattern.sub(" ", name)
    name = re.sub(r"\s+", " ", name).strip().rstrip(",-–—").strip()
    return name or (title or "").strip()


def _clean_artist(artist: str) -> str:
    name = re.sub(r"\s*-\s*Topic$", "", artist or "").strip()
    return name or (artist or "").strip()


def _query(title, artist, duration, album):
    return (_clean_title(title), _clean_artist(artist),
            _seconds(duration), (album or "").strip() or None)


# --------------------------------------------------------------------------
# Internal line model + conversion to the MusicAPI shape
# --------------------------------------------------------------------------
# A line is {"ms": int, "text": str, "words": [(text, start_ms, end_ms)],
# "unsynced": bool}. Parsers produce these; _result() converts.

def _line(ms, text, words=None, unsynced=False):
    return {"ms": int(ms), "text": text, "words": words or [],
            "unsynced": bool(unsynced)}


def _result(lines, provider_id: str, display_name: str) -> dict | None:
    lines = [l for l in (lines or []) if l["text"].strip()]
    if not lines:
        return None
    synced_lines = [l for l in lines if not l["unsynced"]]
    word_lines = [l for l in synced_lines if l["words"]]

    synced = []
    for l in sorted(synced_lines, key=lambda x: x["ms"]):
        item = {"t": round(l["ms"] / 1000.0, 3), "text": l["text"].strip()}
        if l["words"]:
            item["words"] = [
                {"text": w[0], "t0": round(w[1] / 1000.0, 3),
                 "t1": round(max(w[1], w[2]) / 1000.0, 3)}
                for w in l["words"] if w[0]
            ]
            if not item["words"]:
                del item["words"]
        synced.append(item)

    plain = "\n".join(l["text"].strip() for l in lines)
    if word_lines:
        level = "word"
    elif synced:
        level = "line"
    else:
        level = "plain"
    return {
        "success": True,
        "synced": synced,
        "plain": plain,
        "provider": display_name,
        "provider_id": provider_id,
        "syncLevel": level,
        "source": "sargam-providers",
    }


def _word_line_count(result: dict) -> int:
    return sum(1 for l in result.get("synced", []) if l.get("words"))


# --------------------------------------------------------------------------
# Parsers: word runs, LRC, enhanced LRC, karaoke (KRC/QRC), TTML, plain
# --------------------------------------------------------------------------

_UNSPACED = re.compile(r"[㐀-鿿぀-ヿ　-〿＀-￯฀-๿]")


def _words_from_runs(runs, spacing_is_explicit=False):
    """Merge timed syllable runs [(start_ms, end_ms, raw_text)] into words.

    A run joins the current word when it has no leading whitespace (and
    spacing is known to be explicit, or some run contains whitespace);
    CJK/Thai characters never glue together. Whitespace-only runs and
    trailing whitespace flush the current word.
    """
    glue = spacing_is_explicit or any(re.search(r"\s", r[2]) for r in runs)
    words, current, start, end = [], "", 0, 0

    def flush():
        nonlocal current
        if current:
            words.append((current, start, max(start, end)))
        current = ""

    for run_start, run_end, raw in runs:
        content = raw.strip()
        if not content:
            flush()
            continue
        joins = (
            glue and current and not raw[0].isspace()
            and not _UNSPACED.search(current[-1])
            and not _UNSPACED.search(content[0])
        )
        if not joins:
            flush()
        if not current:
            start, end = run_start, run_start
        current += content
        end = max(end, run_start, run_end)
        if not glue or raw[-1].isspace():
            flush()
    flush()
    return words


def _stamp_ms(minutes, seconds, fraction) -> int:
    frac = int(fraction) * (10 if len(fraction) == 2 else 1)
    return int(minutes) * 60000 + int(seconds) * 1000 + frac


_LRC_STAMP = re.compile(r"\[(\d{1,3}):(\d{2})[.:](\d{2,3})\]")
_LRC_WORD_STAMP = re.compile(r"<(\d{1,3}):(\d{2})[.:](\d{2,3})>")


def parse_lrc(text: str):
    """Parse LRC. Supports several stamps per line and <mm:ss.xx> word tags."""
    out = []
    for raw in (text or "").splitlines():
        stamps = list(_LRC_STAMP.finditer(raw))
        if not stamps:
            continue
        body = raw[stamps[-1].end():]
        if body.startswith("<R>"):  # right-channel duet marker
            body = body[3:]
        words = []
        marks = list(_LRC_WORD_STAMP.finditer(body))
        if marks:
            runs = []
            for i, mark in enumerate(marks):
                until = marks[i + 1].start() if i + 1 < len(marks) else len(body)
                runs.append((_stamp_ms(*mark.groups()), 0,
                             html_lib.unescape(body[mark.end():until])))
            for i, run in enumerate(runs):
                nxt = runs[i + 1][0] if i + 1 < len(runs) else run[0]
                runs[i] = (run[0], nxt, run[2])
            words = _words_from_runs(runs)
        clean = html_lib.unescape(_LRC_WORD_STAMP.sub("", body)).strip()
        for stamp in stamps:
            out.append(_line(_stamp_ms(*stamp.groups()), clean, list(words)))
    out.sort(key=lambda l: l["ms"])
    # Drop empty spacer lines unless they mark a long instrumental gap.
    kept = []
    for i, l in enumerate(out):
        if l["text"]:
            kept.append(l)
        elif i + 1 >= len(out) or out[i + 1]["ms"] - l["ms"] >= 4000:
            kept.append(l)
    return [l for l in kept if l["text"]]


def parse_enhanced_lrc(text: str):
    """Parse A2/enhanced LRC where every word carries a <mm:ss.xx> tag.

    Returns [] when no line has word tags, so callers can fall back to
    plain LRC parsing.
    """
    rows = []
    for raw in (text or "").splitlines():
        m = re.match(r"\[(\d{1,3}):(\d{2})[.:](\d{2,3})\](.*)$", raw.strip())
        if m:
            rows.append((_stamp_ms(m.group(1), m.group(2), m.group(3)),
                         m.group(4)))
    rows.sort(key=lambda r: r[0])
    if not any(_LRC_WORD_STAMP.search(body) for _, body in rows):
        return []
    out = []
    for i, (ms, body) in enumerate(rows):
        marks = list(_LRC_WORD_STAMP.finditer(body))
        if not marks:
            clean = html_lib.unescape(body).strip()
            if clean:
                out.append(_line(ms, clean))
            continue
        line_end = rows[i + 1][0] if i + 1 < len(rows) else \
            _stamp_ms(*marks[-1].groups()) + 800
        runs = []
        for j, mark in enumerate(marks):
            until = marks[j + 1].start() if j + 1 < len(marks) else len(body)
            word_end = (_stamp_ms(*marks[j + 1].groups())
                        if j + 1 < len(marks) else line_end)
            runs.append((_stamp_ms(*mark.groups()), word_end,
                         html_lib.unescape(body[mark.end():until])))
        words = _words_from_runs(runs)
        if words:
            out.append(_line(min(ms, words[0][1]),
                             " ".join(w[0] for w in words), words))
    return out


_K_LINE = re.compile(r"^\[(\d{1,8}),(\d{1,8})\](.*)$")
_K_PREFIX = re.compile(r"\((\d{1,8}),(\d{1,8})(?:,\d{1,8})?\)([^()]*)")
_K_SUFFIX = re.compile(r"([^()]*)\((\d{1,8}),(\d{1,8})(?:,\d{1,8})?\)")
_K_TIME = re.compile(r"\(\d{1,8},\d{1,8}(?:,\d{1,8})?\)")


def _karaoke_content(raw: str) -> str:
    m = re.search(r'LyricContent\s*=\s*"([^"]*)"', raw or "", re.I)
    return html_lib.unescape(m.group(1)) if m else (raw or "")


def _looks_like_karaoke(raw: str) -> bool:
    for src in _karaoke_content(raw).splitlines():
        m = _K_LINE.match(src.strip())
        if m and (_K_PREFIX.search(m.group(3)) or _K_SUFFIX.search(m.group(3))):
            return True
    return False


def parse_karaoke(raw: str):
    """Parse KRC/QRC-style karaoke: [start,dur](offset,dur)syllable..."""
    out = []
    for src in _karaoke_content(raw).splitlines():
        m = _K_LINE.match(src.strip())
        if not m:
            continue
        line_start, body = int(m.group(1)), m.group(3)
        prefixed = _words_from_runs([
            (int(w.group(1)), int(w.group(1)) + int(w.group(2)),
             html_lib.unescape(w.group(3)))
            for w in _K_PREFIX.finditer(body)])
        suffixed = _words_from_runs([
            (int(w.group(2)), int(w.group(2)) + int(w.group(3)),
             html_lib.unescape(w.group(1)))
            for w in _K_SUFFIX.finditer(body)])
        words = prefixed if sum(len(w[0]) for w in prefixed) >= \
            sum(len(w[0]) for w in suffixed) else suffixed
        text = html_lib.unescape(_K_TIME.sub("", body)).strip()
        if words and text:
            out.append(_line(min(line_start, words[0][1]), text, words))
    out.sort(key=lambda l: l["ms"])
    return out


def _ttml_time(value) -> int | None:
    raw = (value or "").strip()
    if not raw:
        return None
    try:
        if raw.endswith("ms"):
            return int(float(raw[:-2]))
        parts = [float(p) for p in raw.rstrip("s").split(":")]
    except ValueError:
        return None
    if len(parts) == 1:
        seconds = parts[0]
    elif len(parts) == 2:
        seconds = parts[0] * 60 + parts[1]
    elif len(parts) == 3:
        seconds = parts[0] * 3600 + parts[1] * 60 + parts[2]
    else:
        return None
    return int(seconds * 1000)


def _local(tag: str) -> str:
    return tag.rsplit("}", 1)[-1].rsplit(":", 1)[-1]


def _attr(el, name: str) -> str:
    for key, value in el.attrib.items():
        if key == name or _local(key) == _local(name):
            return value
    return ""


_SKIP_ROLES = {"x-translation", "x-roman"}


def _ttml_pieces(el, main: list, backing: list):
    """Collect (kind, text, start, end) pieces from a TTML <p> element.

    Timed leaf spans become 'timed' pieces; bare text stays 'text' so word
    boundaries survive. Background vocals (ttm:role="x-bg") go to their own
    list; translations/romanisations are dropped.
    """
    if el.text:
        main.append(("text", el.text, 0, 0))
    for child in el:
        role = _attr(child, "ttm:role")
        tail = child.tail
        if role not in _SKIP_ROLES:
            sink = backing if role == "x-bg" else main
            begin, end = _ttml_time(child.get("begin")), _ttml_time(child.get("end"))
            has_timed_child = any(
                isinstance(c.tag, str) and c.get("begin") for c in child.iter()
                if c is not child)
            if begin is not None and end is not None and not has_timed_child:
                sink.append(("timed", "".join(child.itertext()), begin, end))
            else:
                # Recurse into a scratch list so the child's own leading
                # text lands in the right sink, then merge.
                sub_main, sub_backing = [], []
                _ttml_pieces(child, sub_main, sub_backing)
                sink.extend(sub_main)
                backing.extend(sub_backing)
        if tail:
            main.append(("text", tail, 0, 0))


def _merge_pieces(pieces):
    words, current, start, end, timed = [], "", 0, 0, False

    def flush():
        nonlocal current, timed
        text = current.strip()
        current = ""
        if text and timed:
            words.append((text, start, max(start, end)))
        timed = False

    for kind, text, piece_start, piece_end in pieces:
        if kind == "text":
            if not text.strip():
                flush()
            elif timed:
                current += text
            continue
        if not text.strip():
            continue
        if text[0].isspace():
            flush()
        if not current:
            start = piece_start
        current += text.strip()
        end = piece_end
        timed = True
        if text[-1].isspace():
            flush()
    flush()
    return words


def parse_ttml(text: str):
    """Parse TTML (Apple Music style) into word-timed lines."""
    try:
        root = ET.fromstring((text or "").strip().encode("utf-8"))
    except Exception:
        return []
    out = []
    for p in root.iter():
        if not isinstance(p.tag, str) or _local(p.tag) != "p":
            continue
        main, backing = [], []
        _ttml_pieces(p, main, backing)
        words = _merge_pieces(main)
        bg_words = _merge_pieces(backing)
        begin = _ttml_time(p.get("begin"))
        if words:
            start = min(begin, words[0][1]) if begin is not None else words[0][1]
            out.append(_line(start, " ".join(w[0] for w in words), words))
        else:
            plain = "".join(p.itertext()).strip()
            # itertext includes skipped translation spans; only trust it
            # when there were no timed pieces at all.
            if begin is not None and plain and not main:
                out.append(_line(begin, plain))
            elif begin is not None:
                text_only = "".join(t for k, t, _, _ in main).strip()
                if text_only:
                    out.append(_line(begin, text_only))
        if bg_words:
            # No background-vocal field in the MusicAPI shape; keep them as
            # their own timed line so no lyrics are lost.
            out.append(_line(bg_words[0][1],
                             " ".join(w[0] for w in bg_words), bg_words))
    out.sort(key=lambda l: l["ms"])
    return out


def parse_plain(text: str):
    return [_line(0, s.strip(), unsynced=True)
            for s in (text or "").splitlines()
            if s.strip() and not re.match(r"\[[A-Za-z]+:.*\]$", s.strip())]


_CONTENT_KEYS = ("ttml", "ttmlContent", "lyrics", "lrc", "content", "text",
                 "plainLyrics", "syncedLyrics", "line", "lines", "lyric",
                 "data", "result", "response")


def _extract_text(node) -> str | None:
    """Dig the lyrics string out of a provider's JSON envelope."""
    if node is None:
        return None
    if isinstance(node, str):
        text = node.strip()
        try:
            nested = json.loads(text)
        except ValueError:
            return text or None
        if isinstance(nested, (dict, list)):
            return _extract_text(nested)
        return text or None
    if isinstance(node, list):
        joined = "\n".join(t for t in (_extract_text(x) for x in node) if t)
        return joined.strip() or None
    if isinstance(node, dict):
        if node.get("isError") is True or node.get("ok") is False:
            return None
        if node.get("error") not in (None, False, ""):
            return None
        for key in _CONTENT_KEYS:
            if key in node:
                found = _extract_text(node[key])
                if found:
                    return found
        if isinstance(node.get("metadata"), dict):
            found = _extract_text(node["metadata"])
            if found:
                return found
        if "words" in node:
            return _extract_text(node["words"])
    return None


def parse_provider_payload(raw: str | None):
    """Parse whatever a provider returned: TTML, karaoke, LRC or plain,
    possibly wrapped in JSON."""
    if not raw:
        return None
    value = raw.replace("﻿", "").strip()
    if value.startswith("```"):
        rows = value.splitlines()[1:]
        if rows and rows[-1].strip() == "```":
            rows = rows[:-1]
        value = "\n".join(rows).strip()
    if not value:
        return None
    try:
        content = _extract_text(json.loads(value))
    except ValueError:
        content = value
    if not content:
        return None
    if "&lt;tt" in content.lower():
        content = html_lib.unescape(content)
    if re.search(r"<tt[\s>]", content, re.I) or "www.w3.org/ns/ttml" in content:
        lines = parse_ttml(content)
    elif _looks_like_karaoke(content):
        lines = parse_karaoke(content)
    elif content.lstrip().startswith("<"):
        lines = []
    else:
        lines = parse_enhanced_lrc(content) or parse_lrc(content)
        if not lines and not re.search(
                r"\b(lyrics? (not found|unavailable)|error)\b", content, re.I):
            lines = parse_plain(content)
    return lines if any(l["text"].strip() for l in lines) else None


# --------------------------------------------------------------------------
# Title/artist matching helpers (shared by lrc.red / PaxSenix / Musixmatch)
# --------------------------------------------------------------------------

def _normalized(value: str) -> str:
    folded = unicodedata.normalize("NFD", value or "")
    folded = "".join(c for c in folded if unicodedata.category(c) != "Mn")
    folded = re.sub(r"[^\w\s]", " ", folded.lower(), flags=re.UNICODE)
    return re.sub(r"\s+", " ", folded).strip()


_BRACKETED = re.compile(r"[\(\[][^)\]]*[)\]]")
_VERSION_WORDS = {
    "live", "remix", "remixed", "mix", "acoustic", "unplugged",
    "instrumental", "karaoke", "cappella", "acapella", "demo", "edit",
    "version", "cover", "sped", "slowed", "reverb", "nightcore", "lofi",
    "orchestral", "extended",
}


def _core_title(title: str) -> str:
    stripped = _BRACKETED.sub(" ", title or "")
    head = stripped.split(" - ")[0]
    return _normalized(head) or _normalized(title)


def _version_words(title: str) -> set:
    extras = " ".join(_BRACKETED.findall(title or ""))
    if " - " in (title or ""):
        extras += " " + title.split(" - ", 1)[1]
    return {w for w in _normalized(extras).split() if w in _VERSION_WORDS}


_ARTIST_SPLIT = re.compile(
    r"\s*(?:,|&|;|/|\s+and\s+|\s+x\s+|\s+with\s+|\s+feat\.?\s+|\s+ft\.?\s+)\s*",
    re.I)


def _artist_set(artist: str) -> set:
    return {_normalized(a) for a in _ARTIST_SPLIT.split(artist or "") if a.strip()} - {""}


# --------------------------------------------------------------------------
# Providers
# --------------------------------------------------------------------------

_ISRC_RE = re.compile(r"^[A-Z]{2}[A-Z0-9]{3}\d{7}$")


def lrc_red(title, artist, duration=None, album=None, isrc=None,
            _timeout=None):
    """lrc.red — Apple syllable timings keyed by ISRC (TTML documents).

    With a known ISRC the document is fetched directly; otherwise the
    site's search index is queried and only a strict match (same core
    title, same version tags, overlapping artist, duration within 3s)
    is accepted, so a live/remix cut never wins by accident.
    """
    try:
        deadline = _deadline(_timeout)
        title, artist, seconds, _ = _query(title, artist, duration, album)

        def document(code):
            if not code or not _ISRC_RE.match(code.strip().upper()):
                return None
            body = _get(f"https://lrc.red/s/{code.strip().upper()}.ttml",
                        deadline)
            return parse_ttml(body) if body else None

        lines = document(isrc) if isrc else None
        if not lines:
            data = _get_json("https://lrc.red/search.json", deadline,
                             params={"q": f"{title} {artist}".strip()})
            hits = data.get("hits") if isinstance(data, dict) else None
            best, best_dist = None, None
            for hit in hits or []:
                if not isinstance(hit, dict) or not hit.get("isrc"):
                    continue
                if _core_title(hit.get("title") or "") != _core_title(title):
                    continue
                if _version_words(hit.get("title") or "") != _version_words(title):
                    continue
                wanted = _artist_set(artist)
                if wanted and not (_artist_set(hit.get("artist") or "") & wanted):
                    continue
                dist = abs(hit["duration"] - seconds) \
                    if seconds and isinstance(hit.get("duration"), (int, float)) else 0
                if dist > 3.0:
                    continue
                if best is None or dist < best_dist:
                    best, best_dist = hit, dist
            if best:
                lines = document(best["isrc"])
        return _result(lines, "lrc_red", "lrc.red")
    except Exception:
        return None


def bini_lyrics(title, artist, duration=None, album=None, isrc=None,
                _timeout=None):
    """BiniLyrics — identify the recording, then fetch its TTML document."""
    try:
        deadline = _deadline(_timeout)
        title, artist, seconds, album = _query(title, artist, duration, album)
        if isrc and isrc.strip():
            params = {"isrc": isrc.strip()}
        else:
            params = {"track": title, "artist": artist}
            if album:
                params["album"] = album
            if seconds:
                params["duration"] = seconds
        data = _get_json("https://lyrics-api.binimum.org/", deadline,
                         params=params)
        results = data.get("results") if isinstance(data, dict) else None
        if not results:
            return None
        doc_url = (results[0].get("lyricsUrl") or "").strip()
        if not doc_url:
            return None
        body = _get(urljoin("https://lyrics-api.binimum.org/", doc_url),
                    deadline)
        lines = parse_ttml(body) if body else None
        return _result(lines, "bini_lyrics", "BiniLyrics")
    except Exception:
        return None


def _better_lyrics_from(endpoint, provider_id, display, title, artist,
                        duration, album, _timeout):
    try:
        deadline = _deadline(_timeout)
        title, artist, seconds, album = _query(title, artist, duration, album)
        params = {"s": title, "a": artist}
        if seconds:
            params["d"] = seconds
        if album:
            params["al"] = album
        body = _get(endpoint, deadline, params=params)
        return _result(parse_provider_payload(body), provider_id, display)
    except Exception:
        return None


def better_lyrics(title, artist, duration=None, album=None, isrc=None,
                  _timeout=None):
    """BetterLyrics — Apple Music word timings via lyrics-api.boidu.dev."""
    return _better_lyrics_from("https://lyrics-api.boidu.dev/getLyrics",
                               "better_lyrics", "BetterLyrics",
                               title, artist, duration, album, _timeout)


def better_lyrics_portato(title, artist, duration=None, album=None,
                          isrc=None, _timeout=None):
    """BetterLyrics Portato — QQ Music karaoke timings, same API host."""
    return _better_lyrics_from("https://lyrics-api.boidu.dev/qq/getLyrics",
                               "better_lyrics_portato",
                               "BetterLyrics Portato",
                               title, artist, duration, album, _timeout)


_LYRICS_PLUS_MIRRORS = [
    "https://lyricsplus.prjktla.my.id",
    "https://lyricsplus.atomix.one",
    "https://lyricsplus.binimum.org",
    "https://lyricsplus.prjktla.workers.dev",
    "https://lyricsplus-seven.vercel.app",
    "https://lyrics-plus-backend.vercel.app",
]
_lyrics_plus_last_good = None
_lyrics_plus_lock = threading.Lock()


def _lyrics_plus_parse(data):
    out = []
    for entry in (data or {}).get("lyrics") or []:
        if not isinstance(entry, dict) or not isinstance(entry.get("time"), (int, float)):
            continue
        start = int(entry["time"])
        runs = [(int(s["time"]), int(s["time"]) + int(s.get("duration") or 0),
                 s["text"])
                for s in entry.get("syllabus") or []
                if isinstance(s, dict) and isinstance(s.get("text"), str)
                and isinstance(s.get("time"), (int, float))]
        words = _words_from_runs(runs, spacing_is_explicit=True)
        if words:
            out.append(_line(min(start, words[0][1]),
                             " ".join(w[0] for w in words), words))
        elif isinstance(entry.get("text"), str) and entry["text"].strip():
            out.append(_line(start, entry["text"].strip()))
    out.sort(key=lambda l: l["ms"])
    return out


def lyrics_plus(title, artist, duration=None, album=None, isrc=None,
                _timeout=None):
    """LyricsPlus — syllable timings from community mirrors, raced in
    parallel; the mirror that answered last time is tried first."""
    global _lyrics_plus_last_good
    try:
        deadline = _deadline(_timeout)
        title, artist, seconds, album = _query(title, artist, duration, album)
        params = {"title": title, "artist": artist}
        if seconds:
            params["duration"] = seconds
        if album:
            params["album"] = album
        if isrc and isrc.strip():
            params["isrc"] = isrc.strip()

        with _lyrics_plus_lock:
            last_good = _lyrics_plus_last_good
        hosts = ([last_good] + [h for h in _LYRICS_PLUS_MIRRORS if h != last_good]
                 if last_good else list(_LYRICS_PLUS_MIRRORS))

        def fetch(host):
            data = _get_json(f"{host}/v2/lyrics/get", deadline, params=params)
            lines = _lyrics_plus_parse(data) if data else []
            return host, lines

        result = None
        # Three mirrors at a time: racing all six at once just congests
        # the network for every other provider in the race.
        with ThreadPoolExecutor(max_workers=3) as pool:
            futures = [pool.submit(fetch, h) for h in hosts]
            try:
                for future in as_completed(futures,
                                           timeout=max(0.1, _remaining(deadline))):
                    host, lines = future.result()
                    if lines:
                        with _lyrics_plus_lock:
                            _lyrics_plus_last_good = host
                        result = _result(lines, "lyrics_plus", "LyricsPlus")
                        break
            except Exception:
                pass
            for future in futures:
                future.cancel()
        return result
    except Exception:
        return None


def unison(title, artist, duration=None, album=None, isrc=None,
           _timeout=None):
    """Unison — community-contributed lyrics (TTML / enhanced LRC / LRC)."""
    try:
        deadline = _deadline(_timeout)
        title, artist, seconds, album = _query(title, artist, duration, album)
        params = {"song": title, "artist": artist}
        if album:
            params["album"] = album
        if seconds:
            params["duration"] = seconds
        data = _get_json("https://unison.boidu.dev/lyrics", deadline,
                         params=params)
        if not isinstance(data, dict) or data.get("success") is not True:
            return None
        payload = data.get("data") or {}
        text = payload.get("lyrics")
        if not isinstance(text, str) or not text.strip():
            return None
        fmt = str(payload.get("format") or "").lower()
        sync_type = str(payload.get("syncType") or "").lower()
        if fmt == "ttml":
            lines = parse_ttml(text)
        elif sync_type == "plain":
            lines = parse_plain(text)
        else:
            lines = parse_enhanced_lrc(text) or parse_lrc(text)
        return _result(lines, "unison", "Unison")
    except Exception:
        return None


# --- PaxSenix -------------------------------------------------------------
# Apple Music timings via lyrics.paxsenix.org, keyed by Apple track id.
# The id comes from Apple's public catalogue search, authorised with the
# anonymous web-player JWT that music.apple.com ships in its JS bundle.

_apple_token = None
_apple_token_lock = threading.Lock()
_JWT_RE = re.compile(r"eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+")


def _get_apple_token(deadline):
    global _apple_token
    with _apple_token_lock:
        if _apple_token:
            return _apple_token
    page = _get("https://music.apple.com/us/new", deadline,
                headers={"Accept": "text/html"})
    if not page:
        return None
    script = re.search(r"/assets/index~[^\"]+\.js", page)
    if not script:
        return None
    bundle = _get(f"https://music.apple.com{script.group(0)}", deadline,
                  headers={"Accept": "*/*"})
    token = _JWT_RE.search(bundle or "")
    if not token:
        return None
    with _apple_token_lock:
        _apple_token = token.group(0)
    return _apple_token


def _apple_candidates(node, into):
    if isinstance(node, list):
        for item in node:
            _apple_candidates(item, into)
    elif isinstance(node, dict):
        details = node.get("attributes") if isinstance(
            node.get("attributes"), dict) else node

        def pick(source, keys):
            for key in keys:
                value = source.get(key)
                if isinstance(value, (str, int)) and str(value).strip():
                    return str(value).strip()
            return None

        track_id = pick(node, ("id", "trackId")) or pick(details, ("id",))
        name = pick(details, ("name", "title", "trackName"))
        if track_id and name:
            artist = pick(details, ("artistName",)) or ""
            raw_duration = details.get("durationInMillis") or \
                details.get("durationMs") or details.get("duration")
            duration_ms = 0
            if isinstance(raw_duration, (int, float)) and raw_duration > 0:
                duration_ms = raw_duration * 1000 if raw_duration < 10000 \
                    else raw_duration
            into.append((track_id, name, artist, duration_ms))
        for value in node.values():
            _apple_candidates(value, into)


def _text_score(candidate, wanted, exact, partial):
    if not candidate.strip() or not wanted.strip():
        return 0
    a, b = candidate.lower(), wanted.lower()
    if a == b:
        return exact
    return partial if a in b or b in a else 0


def _paxsenix_timed_lines(raw):
    """Parse PaxSenix's timed-JSON shape (content[] rows of word rows)."""
    try:
        root = json.loads(raw)
    except (ValueError, TypeError):
        return None

    def find_content(node):
        if isinstance(node, list):
            for item in node:
                found = find_content(item)
                if found:
                    return found
        elif isinstance(node, dict):
            content = node.get("content")
            if isinstance(content, list) and any(
                    isinstance(c, dict) and c.get("timestamp") is not None
                    for c in content):
                return content
            for value in node.values():
                found = find_content(value)
                if found:
                    return found
        return None

    content = find_content(root)
    if not content:
        return None
    rows = [r for r in content if isinstance(r, dict)]
    out = []
    for i, row in enumerate(rows):
        start = row.get("timestamp")
        word_rows = row.get("text")
        if not isinstance(start, (int, float)) or not isinstance(word_rows, list):
            continue
        texts = [w["text"] for w in word_rows
                 if isinstance(w, dict) and isinstance(w.get("text"), str)]
        if not texts:
            continue
        next_line = rows[i + 1].get("timestamp") if i + 1 < len(rows) else None
        runs = []
        for j, w in enumerate(word_rows):
            if not isinstance(w, dict):
                continue
            text = (w.get("text") or "").strip()
            if not text or not isinstance(w.get("timestamp"), (int, float)):
                continue
            if isinstance(w.get("endtime"), (int, float)):
                word_end = w["endtime"]
            elif j + 1 < len(word_rows) and isinstance(
                    word_rows[j + 1].get("timestamp"), (int, float)):
                word_end = word_rows[j + 1]["timestamp"]
            elif isinstance(next_line, (int, float)):
                word_end = next_line
            else:
                word_end = w["timestamp"] + 800
            # "part" rows are syllables of the next word: no trailing space.
            raw_text = text if w.get("part") is True else text + " "
            runs.append((int(w["timestamp"]), int(word_end), raw_text))
        words = _words_from_runs(runs, spacing_is_explicit=True)
        untimed = len(runs) != len([t for t in texts if t.strip()])
        if untimed or not words:
            out.append(_line(int(start), " ".join(t.strip() for t in texts)))
        else:
            out.append(_line(min(int(start), words[0][1]),
                             " ".join(w[0] for w in words), words))
    return out if any(l["text"].strip() for l in out) else None


def paxsenix(title, artist, duration=None, album=None, isrc=None,
             _timeout=None):
    """PaxSenix — Apple Music timings via the keyless paxsenix proxy."""
    try:
        deadline = _deadline(_timeout)
        title, artist, seconds, _ = _query(title, artist, duration, album)
        # The token scrape downloads two large bundles; it is a one-time
        # cache warm, so it gets its own budget. On a cold cache this
        # call may still miss the provider deadline and return None,
        # but the next call starts warm.
        token = _get_apple_token(max(deadline, time.monotonic() + 12))
        if not token:
            return None
        data = _get_json(
            "https://amp-api.music.apple.com/v1/catalog/us/search", deadline,
            headers={"Authorization": f"Bearer {token}",
                     "Origin": "https://music.apple.com",
                     "Referer": "https://music.apple.com/"},
            params={"term": f"{title} {artist}", "types": "songs",
                    "limit": 10, "l": "en-US"})
        if not data:
            return None
        candidates = []
        _apple_candidates(data, candidates)
        best, best_score = None, 9  # require a minimum match score of 10
        for track_id, name, cand_artist, duration_ms in candidates:
            score = _text_score(name, title, 20, 10) + \
                _text_score(cand_artist, artist, 15, 5)
            if seconds and duration_ms:
                diff = abs(duration_ms - seconds * 1000)
                score += 10 if diff < 3000 else 5 if diff < 10000 else 0
            if score > best_score:
                best, best_score = track_id, score
        if not best:
            return None
        body = _get("https://lyrics.paxsenix.org/apple-music/lyrics",
                    deadline, params={"id": best, "ttml": "true"})
        if not body:
            return None
        lines = _paxsenix_timed_lines(body) or parse_provider_payload(body)
        return _result(lines, "paxsenix", "PaxSenix")
    except Exception:
        return None


# --- KuGou ----------------------------------------------------------------

def _kugou_strip_credits(text: str) -> str:
    """KuGou LRCs carry credit lines (作词：...) at head and tail; drop them."""
    stamped = [l for l in text.splitlines()
               if re.match(r"\[\d{2}:\d{2}\.\d{2,3}\]", l)]
    if not stamped:
        return ""
    credit = re.compile(r"^.+][^\[]+[:：].+$")
    head_cut = 0
    for i in range(min(30, len(stamped) - 1), -1, -1):
        if credit.match(stamped[i]):
            head_cut = i + 1
            break
    body = stamped[head_cut:]
    tail_cut = 0
    for i in range(min(30, len(body) - 1) + 1):
        if body and credit.match(body[len(body) - 1 - i]):
            tail_cut = i + 1
    return "\n".join(body[:len(body) - tail_cut] if tail_cut else body)


def kugou(title, artist, duration=None, album=None, isrc=None, _timeout=None):
    """KuGou — line-synced LRC, strong outside the English catalogue."""
    try:
        deadline = _deadline(_timeout)
        title, artist, seconds, album = _query(title, artist, duration, album)
        strip = lambda s: re.sub(r"[(（].*?[)）]", "", s).strip() or s
        keyword = f"{strip(title)} - {strip(artist)}"
        if album:
            keyword += f" {album}"

        def lyric_candidates(params):
            data = _get_json("https://lyrics.kugou.com/search", deadline,
                             params={"ver": 1, "man": "yes", "client": "pc",
                                     **params})
            found = (data or {}).get("candidates")
            if not isinstance(found, list):
                return []
            return [(str(c["id"]), str(c["accesskey"])) for c in found
                    if isinstance(c, dict) and c.get("id") is not None
                    and c.get("accesskey") is not None]

        candidate = None
        search = _get_json(
            "https://mobileservice.kugou.com/api/v3/search/song", deadline,
            params={"version": 9108, "plat": 0, "pagesize": 8,
                    "showtype": 0, "keyword": keyword})
        info = ((search or {}).get("data") or {}).get("info")
        hashes = []
        if isinstance(info, list):
            rows = [(str(i.get("hash") or ""),
                     i.get("duration") if isinstance(i.get("duration"), (int, float)) else -1)
                    for i in info if isinstance(i, dict)]
            hashes = [h for h, d in sorted(rows, key=lambda r: abs(r[1] - seconds))
                      if h and (not seconds or abs(d - seconds) <= 8)]
        # Walk hash by hash, downloading as we go, until one candidate
        # has real lyrics: the first hit is sometimes an instrumental
        # cut whose LRC is a single placeholder line. Interleaving the
        # searches with downloads keeps this inside the time budget.
        candidate_groups = [{"hash": h} for h in hashes[:3]]
        keyword_params = {"keyword": keyword}
        if seconds:
            keyword_params["duration"] = seconds * 1000
        candidate_groups.append(keyword_params)
        best_lines = []
        seen = set()
        for group in candidate_groups:
            if len(best_lines) >= 5 or _remaining(deadline) <= 0.8:
                break
            for candidate in lyric_candidates(group):
                if candidate in seen or _remaining(deadline) <= 0.3:
                    continue
                seen.add(candidate)
                data = _get_json("https://lyrics.kugou.com/download", deadline,
                                 params={"fmt": "lrc", "charset": "utf8",
                                         "client": "pc", "ver": 1,
                                         "id": candidate[0],
                                         "accesskey": candidate[1]})
                content = (data or {}).get("content")
                if not isinstance(content, str) or not content:
                    continue
                lrc = _kugou_strip_credits(
                    base64.b64decode(content).decode("utf-8", "replace"))
                lines = parse_lrc(lrc)
                if len(lines) > len(best_lines):
                    best_lines = lines
                if len(best_lines) >= 5:
                    break
        if len(best_lines) < 2:
            return None
        return _result(best_lines, "kugou", "KuGou")
    except Exception:
        return None


# --- LRCLIB ---------------------------------------------------------------

_LRCLIB_NOISE = re.compile(
    r"\((?:from|feat\.?|official|lyrical|video|audio|remix)[^)]*\)"
    r"|\[[^\]]*\]|\b(?:official (?:video|audio|music video)|lyrical|"
    r"full song|4k video)\b", re.I)


def lrclib(title, artist, duration=None, album=None, isrc=None, _timeout=None):
    """LRCLIB — line-synced LRC; exact lookup first, then closest-duration
    search hit. Falls back to plain lyrics when no synced version exists."""
    try:
        deadline = _deadline(_timeout)
        title, artist, seconds, album = _query(title, artist, duration, album)
        clean = lambda s: re.sub(r"\s+", " ",
                                 _LRCLIB_NOISE.sub(" ", s)).split(" | ")[0].strip() or s
        title, artist = clean(title), clean(artist)
        headers = {"User-Agent": USER_AGENT}

        synced = plain = None
        params = {"track_name": title, "artist_name": artist}
        if album:
            params["album_name"] = album
        if seconds:
            params["duration"] = seconds
        exact = _get_json("https://lrclib.net/api/get", deadline,
                          headers=headers, params=params)
        if isinstance(exact, dict):
            if isinstance(exact.get("syncedLyrics"), str) and exact["syncedLyrics"]:
                synced = exact["syncedLyrics"]
            elif isinstance(exact.get("plainLyrics"), str) and exact["plainLyrics"]:
                plain = exact["plainLyrics"]
        if not synced:
            hits = _get_json("https://lrclib.net/api/search", deadline,
                             headers=headers,
                             params={"track_name": title,
                                     "artist_name": artist})
            best_dist = None
            for hit in hits if isinstance(hits, list) else []:
                if not isinstance(hit, dict):
                    continue
                if isinstance(hit.get("syncedLyrics"), str) and hit["syncedLyrics"].strip():
                    dist = abs((hit.get("duration") or 0) - seconds)
                    if best_dist is None or dist < best_dist:
                        best_dist, synced = dist, hit["syncedLyrics"]
                elif plain is None and isinstance(hit.get("plainLyrics"), str) \
                        and hit["plainLyrics"].strip():
                    plain = hit["plainLyrics"]
        if synced:
            return _result(parse_lrc(synced), "lrclib", "LRCLIB")
        if plain:
            return _result(parse_plain(plain), "lrclib", "LRCLIB")
        return None
    except Exception:
        return None


# --- Musixmatch -----------------------------------------------------------
# The mobile API (apic.musixmatch.com) wants an anonymous user token plus
# an HMAC-SHA256 signature over "url + UTC date". The signing secret is
# never hardcoded: MUSIXMATCH_SIGNING_SECRET env var first, otherwise it is
# extracted from Musixmatch's web bundle, where it historically sat as a
# reversed base64 string. Their current bundle defeats extraction, so
# without the env var this provider returns None (best-effort).

_MXM_BASE = "https://apic.musixmatch.com/ws/1.1"
_MXM_BROWSER_UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                   "AppleWebKit/537.36 (KHTML, like Gecko) "
                   "Chrome/131.0.0.0 Safari/537.36")
_mxm_state = {"secret": None, "token": None, "secret_checked_at": 0.0}
_mxm_lock = threading.Lock()
_mxm_guid = str(uuid.uuid4())


def _mxm_headers(accept="application/json, text/plain, */*"):
    return {"User-Agent": _MXM_BROWSER_UA, "Accept": accept,
            "Accept-Language": "en-US,en;q=0.9"}


def _mxm_sign(url, secret):
    normalized = url.replace("%20", "+").replace(" ", "+")
    stamp = datetime.now(timezone.utc).strftime("%Y%m%d")
    digest = hmac.new(secret.encode(), (normalized + stamp).encode(),
                      hashlib.sha256).digest()
    signature = quote(base64.b64encode(digest).decode(), safe="")
    return f"{normalized}&signature={signature}&signature_protocol=sha256"


def _mxm_secret_candidates(bundle):
    found = []
    for encoded in re.findall(r"""["']([A-Za-z0-9+/=]{20,})["']""", bundle):
        try:
            decoded = base64.b64decode(
                encoded[::-1] + "=" * (-len(encoded) % 4)).decode()
        except Exception:
            continue
        if decoded.isprintable() and " " not in decoded \
                and 12 <= len(decoded) <= 80:
            found.append(decoded)
    return found


def _mxm_get_secret(deadline):
    with _mxm_lock:
        if _mxm_state["secret"]:
            return _mxm_state["secret"]
    secret = os.environ.get("MUSIXMATCH_SIGNING_SECRET") or None
    if not secret and time.time() - _mxm_state["secret_checked_at"] < 600:
        return None  # bundle extraction already failed recently; don't refetch
    if not secret:
        page = _get("https://www.musixmatch.com/search", deadline,
                    headers=_mxm_headers("text/html,application/xhtml+xml"))
        script = re.search(
            r"""src=["']([^"']*/_next/static/chunks/pages/_app-[^"']+\.js)["']""",
            page or "", re.I)
        if script:
            bundle = _get(urljoin("https://www.musixmatch.com/search",
                                  script.group(1)),
                          deadline, headers=_mxm_headers("*/*"))
            candidates = _mxm_secret_candidates(bundle or "")
            secret = candidates[0] if candidates else None
        if not secret:
            _mxm_state["secret_checked_at"] = time.time()
    if secret:
        with _mxm_lock:
            _mxm_state["secret"] = secret
    return secret


def _mxm_token_for(secret, deadline):
    with _mxm_lock:
        if _mxm_state["token"]:
            return _mxm_state["token"]
    url = (f"{_MXM_BASE}/token.get?app_id=mobile-app-v1.0"
           f"&guid={_mxm_guid}&format=json")
    data = _get_json(_mxm_sign(url, secret), deadline, headers=_mxm_headers())
    token = (((data or {}).get("message") or {}).get("body") or {}).get("user_token")
    if isinstance(token, str) and token:
        with _mxm_lock:
            _mxm_state["token"] = token
        return token
    return None


def _mxm_call(method, params, deadline):
    """Signed API call returning message.body, with one token refresh."""
    for attempt in range(2):
        secret = _mxm_get_secret(deadline)
        if not secret:
            return None
        token = _mxm_token_for(secret, deadline)
        if not token:
            return None
        query = "&".join(
            f"{quote(str(k), safe='')}={quote(str(v), safe='')}"
            for k, v in params.items())
        url = (f"{_MXM_BASE}/{method}?app_id=mobile-app-v1.0&format=json"
               f"&usertoken={quote(token, safe='')}&{query}")
        data = _get_json(_mxm_sign(url, secret), deadline,
                         headers=_mxm_headers())
        message = (data or {}).get("message") or {}
        code = (message.get("header") or {}).get("status_code")
        if code in (401, 402) and attempt == 0:
            with _mxm_lock:
                _mxm_state["token"] = None
                # Only drop the secret if it came from the bundle; an env
                # secret is the operator's responsibility to rotate.
                if not os.environ.get("MUSIXMATCH_SIGNING_SECRET"):
                    _mxm_state["secret"] = None
            continue
        return message.get("body")
    return None


def _mxm_richsync_lines(body):
    try:
        entries = json.loads(body)
    except (ValueError, TypeError):
        return []
    if not isinstance(entries, list):
        return []
    out = []
    for entry in entries:
        if not isinstance(entry, dict):
            continue
        ts, te = entry.get("ts"), entry.get("te")
        if not isinstance(ts, (int, float)) or not isinstance(te, (int, float)):
            continue
        line_start = int(ts * 1000)
        line_end = max(line_start, int(te * 1000))
        frags = entry.get("l") if isinstance(entry.get("l"), list) else []
        runs, previous = [], line_start
        for i, frag in enumerate(frags):
            if not isinstance(frag, dict) or not frag.get("c"):
                continue
            start = max(line_start, previous,
                        int((ts + (frag.get("o") or 0)) * 1000))
            nxt = frags[i + 1] if i + 1 < len(frags) else None
            nxt_start = int((ts + (nxt.get("o") or 0)) * 1000) \
                if isinstance(nxt, dict) else line_end
            previous = start
            runs.append((start, max(start, min(line_end, nxt_start)),
                         frag["c"]))
        words = _words_from_runs(runs, spacing_is_explicit=True)
        text = (entry.get("x") or "").strip() or " ".join(w[0] for w in words)
        if text:
            start = min(line_start, words[0][1]) if words else line_start
            out.append(_line(start, text, words))
    out.sort(key=lambda l: l["ms"])
    return out


def musixmatch(title, artist, duration=None, album=None, isrc=None,
               _timeout=None):
    """Musixmatch — richsync (word) when available, else line subtitles.
    Needs a signing secret (see module docstring); otherwise None."""
    try:
        deadline = _deadline(_timeout)
        title, artist, seconds, _ = _query(title, artist, duration, album)
        body = _mxm_call("track.search", {
            "q_track": title, "q_artist": artist, "f_has_lyrics": 1,
            "s_track_rating": "desc", "quorum_factor": 1,
            "page_size": 10, "page": 1,
        }, deadline)
        tracks = [w.get("track") for w in (body or {}).get("track_list") or []
                  if isinstance(w, dict) and isinstance(w.get("track"), dict)
                  and w["track"].get("track_id") is not None]
        if not tracks:
            return None

        def score(track):
            name = (track.get("track_name") or "").strip().lower()
            target = title.lower()
            value = 80 if name == target else \
                40 if name and (name in target or target in name) else 0
            if artist.lower() in (track.get("artist_name") or "").lower():
                value += 40
            if isinstance(track.get("track_length"), (int, float)) and seconds:
                diff = abs(track["track_length"] - seconds)
                value += 30 if diff <= 2 else 15 if diff <= 5 else \
                    5 if diff <= 10 else -20
            return value

        track = max(tracks, key=score)
        if track.get("has_richsync"):
            rich = _mxm_call("track.richsync.get",
                             {"track_id": track["track_id"]}, deadline)
            rich_body = ((rich or {}).get("richsync") or {}).get("richsync_body")
            if isinstance(rich_body, str):
                lines = _mxm_richsync_lines(rich_body)
                if any(l["words"] for l in lines):
                    return _result(lines, "musixmatch", "Musixmatch")
        if not track.get("has_subtitles"):
            return None
        sub = _mxm_call("track.subtitle.get",
                        {"track_id": track["track_id"],
                         "subtitle_format": "mxm"}, deadline)
        sub_body = ((sub or {}).get("subtitle") or {}).get("subtitle_body")
        if not isinstance(sub_body, str):
            return None
        try:
            rows = json.loads(sub_body)
        except ValueError:
            return None
        lines = [_line(int(r["time"]["total"] * 1000), r["text"].strip())
                 for r in rows if isinstance(r, dict)
                 and isinstance(r.get("text"), str) and r["text"].strip()
                 and isinstance((r.get("time") or {}).get("total"), (int, float))]
        return _result(lines, "musixmatch", "Musixmatch")
    except Exception:
        return None


# --- Genius ---------------------------------------------------------------

_GENIUS_NOISE = re.compile(
    r"\s*[\(\[]\s*(?:from|feat\.?|ft\.?|featuring|with|prod\.?|produced by|"
    r"official|lyrical|video|audio|remix|music video|visualizer|mv|hd|4k|hq|"
    r"full song)[^)\]]*[)\]]"
    r"|\s*\b(?:official\s+(?:music\s+)?(?:video|audio)|lyrical(?:\s+video)?|"
    r"full\s+song|4k\s+video|hd\s+video|music\s+video)\b", re.I)
# Decorative glyphs sometimes wrapped around YouTube titles.
_GENIUS_DECOR = re.compile(
    "[\u266a\u266b\u2605\u2606\u3010\u3011\u300a\u300b\u300c\u300d~_]")


def _genius_clean(text):
    cleaned = _GENIUS_DECOR.sub(" ", text or "")
    cleaned = _GENIUS_NOISE.sub(" ", cleaned)
    cleaned = re.sub(r"\b(?:prod(?:uced)?\.?(?:\s+by)?)\s+.*$", " ",
                     cleaned, flags=re.I)
    cleaned = cleaned.split(" | ")[0]
    return re.sub(r"\s+", " ", cleaned).strip() or (text or "").strip()


def _genius_best_url(candidates, title, artist):
    nt, na = title.lower(), artist.lower()
    best, best_score = None, 0
    for item in candidates:
        t = str(item.get("title") or "").lower()
        a = str(item.get("artist_names") or "").lower()
        title_match = bool(nt) and (t == nt or nt in t or t in nt)
        artist_match = bool(na) and (a == na or na in a or a in na)
        if not title_match and not artist_match:
            continue
        score = (50 if t == nt else 25 if title_match else 0) + \
            (40 if a == na else 20 if artist_match else 0)
        path = str(item.get("path") or "").lower()
        if "translation" in path and "translation" not in nt:
            score -= 30
        if "türkçe" in path or "turkce" in path \
                or "polskie-tlumaczenie" in path:
            score -= 40
        if "tracklist" in path or "album-art" in path:
            score -= 50
        if score > best_score:
            best, best_score = item, score
    if best and isinstance(best.get("url"), str):
        return best["url"]
    return None


def _genius_containers(page):
    """Inner HTML of every data-lyrics-container div (depth-aware)."""
    out = []
    opening = re.compile(
        r"""<div\b[^>]*data-lyrics-container\s*=\s*["']true["'][^>]*>""", re.I)
    pos = 0
    while True:
        match = opening.search(page, pos)
        if not match:
            return out
        depth, end = 1, len(page)
        for tag in re.finditer(r"<(/?)div\b[^>]*>", page[match.end():], re.I):
            depth += -1 if tag.group(1) else 1
            if depth == 0:
                end = match.end() + tag.start()
                break
        out.append(page[match.end():end])
        pos = end


def _remove_elements(fragment, opening_pattern):
    result = fragment
    for _ in range(200):
        match = re.search(opening_pattern, result, re.I)
        if not match:
            return result
        name = re.match(r"<([\w-]+)", match.group(0)).group(1)
        if match.group(0).endswith("/>"):
            result = result[:match.start()] + result[match.end():]
            continue
        depth, end = 1, len(result)
        for tag in re.finditer(rf"<(/?){re.escape(name)}\b[^>]*>",
                               result[match.end():], re.I):
            if tag.group(0).endswith("/>"):
                continue
            depth += -1 if tag.group(1) else 1
            if depth == 0:
                end = match.end() + tag.end()
                break
        result = result[:match.start()] + result[end:]
    return result


def _genius_parse_page(page):
    chunks = []
    for container in _genius_containers(page):
        container = _remove_elements(
            container,
            r"""<[\w-]+\b[^>]*data-exclude-from-selection\s*=\s*["']true["'][^>]*>""")
        container = _remove_elements(
            container,
            r"""<[\w-]+\b[^>]*class\s*=\s*["'][^"']*(?:LyricsHeader__Container|"""
            r"""SongBioPreview__Container|InreadAd__Container)[^"']*["'][^>]*>""")
        container = re.sub(r"<(script|style|button)\b[\s\S]*?</\1>", "",
                           container, flags=re.I)
        container = re.sub(r"<br\s*/?>", "\n", container, flags=re.I)
        container = re.sub(r"<p\b[^>]*>", "\n", container, flags=re.I)
        text = html_lib.unescape(re.sub(r"<[^>]+>", "", container))
        if text.strip():
            chunks.append(text)
    if not chunks:
        return []
    full = re.sub(r"[\u00a0\u200b\ufeff]", " ", "\n".join(chunks))
    full = re.sub(r"\d*You might also like", "", full, flags=re.I).strip()
    full = re.sub(r"\d*Embed\s*$", "", full, flags=re.I).strip()
    lines = []
    for row in full.splitlines():
        row = re.sub(r"\d*Embed\s*$", "", row.strip(), flags=re.I).strip()
        if row:
            lines.append(_line(0, row, unsynced=True))
    return lines


def genius(title, artist, duration=None, album=None, isrc=None, _timeout=None):
    """Genius — plain-text fallback via the public search API + page HTML."""
    try:
        deadline = _deadline(_timeout)
        headers = {"User-Agent": "Groovix",
                   "Accept": "text/html,application/xhtml+xml,application/xml;"
                             "q=0.9,application/json,*/*;q=0.8",
                   "Accept-Language": "en-US,en;q=0.9"}
        clean_title = _genius_clean(title)
        clean_artist = _genius_clean(artist)
        # "Artist - Title" style titles: keep whichever side is not the artist.
        parts = re.split(r"\s*[-–—:]\s*", clean_title, maxsplit=1)
        title_text, artist_text = clean_title, clean_artist
        if len(parts) == 2 and all(p.strip() for p in parts):
            if parts[0].strip().lower() == clean_artist.lower():
                title_text = parts[1].strip()
            elif parts[1].strip().lower() == clean_artist.lower():
                title_text = parts[0].strip()
            else:
                title_text = parts[1].strip()
                if not clean_artist:
                    artist_text = parts[0].strip()
        bare = re.sub(r"\s+", " ", re.sub(
            r"[^\w\s]", " ",
            re.sub(r"\s*[\(\[].*?[)\]]", " ", title_text),
            flags=re.UNICODE)).strip()

        attempts = []
        if artist_text and title_text:
            attempts.append((f"{artist_text} {title_text}",
                             title_text, artist_text))
        if artist_text and bare and bare != title_text:
            attempts.append((f"{artist_text} {bare}", bare, artist_text))
        if clean_title != title_text:
            attempts.append((f"{clean_artist} {clean_title}".strip(),
                             clean_title, clean_artist))
            attempts.append((clean_title, title_text, artist_text))
        attempts.append((bare or title_text, bare or title_text, artist_text))

        song_url, seen = None, set()
        for query, want_title, want_artist in attempts:
            if not query or query in seen or _remaining(deadline) <= 0.3:
                continue
            seen.add(query)
            data = _get_json("https://genius.com/api/search/multi", deadline,
                             headers=headers, params={"q": query})
            sections = ((data or {}).get("response") or {}).get("sections")
            if not isinstance(sections, list):
                continue
            song_section = next(
                (s for s in sections
                 if isinstance(s, dict) and s.get("type") == "song"), None)
            candidates = [h.get("result") for h in
                          (song_section or {}).get("hits") or []
                          if isinstance(h, dict)
                          and isinstance(h.get("result"), dict)]
            song_url = _genius_best_url(candidates, want_title, want_artist)
            if song_url:
                break
        if not song_url:
            return None
        page = _get(song_url, deadline, headers=headers)
        if not page:
            return None
        return _result(_genius_parse_page(page), "genius", "Genius")
    except Exception:
        return None


# --------------------------------------------------------------------------
# Registry + race
# --------------------------------------------------------------------------

# Priority order: word-synced Apple/QQ/community sources first, then
# line-synced, Genius plain text last.
PROVIDERS = [
    ("lrc_red", "lrc.red", lrc_red),
    ("bini_lyrics", "BiniLyrics", bini_lyrics),
    ("better_lyrics", "BetterLyrics", better_lyrics),
    ("better_lyrics_portato", "BetterLyrics Portato", better_lyrics_portato),
    ("paxsenix", "PaxSenix", paxsenix),
    ("lyrics_plus", "LyricsPlus", lyrics_plus),
    ("unison", "Unison", unison),
    ("kugou", "KuGou", kugou),
    ("lrclib", "LRCLIB", lrclib),
    ("musixmatch", "Musixmatch", musixmatch),
    ("genius", "Genius", genius),
]
_PRIORITY = {pid: i for i, (pid, _, _) in enumerate(PROVIDERS)}


def _cache_get(key):
    with _cache_lock:
        entry = _cache.get(key)
        if not entry:
            return None
        stored_at, value = entry
        ttl = _CACHE_MISS_TTL if value is _MISS else _CACHE_TTL
        if time.time() - stored_at >= ttl:
            _cache.pop(key, None)
            return None
        return value


def _cache_put(key, value):
    with _cache_lock:
        if len(_cache) >= _CACHE_MAX and key not in _cache:
            _cache.pop(next(iter(_cache)), None)
        _cache[key] = (time.time(), value)


def _is_good_word_result(result):
    return bool(result) and result.get("syncLevel") == "word" \
        and _word_line_count(result) >= 3 \
        and len(result.get("synced", [])) >= 4


def _pick_best(results):
    """Best of {provider_id: result}: word > line > plain, then priority."""
    usable = [r for r in results.values() if r]
    if not usable:
        return None
    for level in ("word", "line", "plain"):
        tier = [r for r in usable if r.get("syncLevel") == level]
        if tier:
            return min(tier,
                       key=lambda r: _PRIORITY.get(r["provider_id"], 99))
    return None


def _collect(done, futures, results):
    for future in done:
        try:
            results[futures[future]] = future.result()
        except Exception:
            results[futures[future]] = None


def race_lyrics(title, artist, duration=None, album=None, timeout=12,
                isrc=None, providers=None):
    """Race all providers concurrently and return the best lyrics dict.

    The first good word-synced result wins after a short grace window
    (``WORD_GRACE_SECONDS``) in which a higher-priority provider can still
    finish and take precedence. If no word-synced result arrives, the
    best line-synced result by priority is returned, else plain text,
    else ``None``. Each provider gets a ~6s budget; the whole race is
    bounded by ``timeout``. Results are cached in memory (1h, misses 5m).
    Never raises.

    ``providers`` optionally restricts the race to provider ids, e.g.
    ``providers=["lrclib", "genius"]``.
    """
    try:
        title = (title or "").strip()
        artist = (artist or "").strip()
        if not title:
            return None
        selected = [p for p in PROVIDERS
                    if not providers or p[0] in providers]
        if not selected:
            return None
        key = (title.lower(), artist.lower(), _seconds(duration),
               (album or "").strip().lower(), (isrc or "").strip().upper(),
               tuple(p[0] for p in selected))
        cached = _cache_get(key)
        if cached is not None:
            return None if cached is _MISS else copy.deepcopy(cached)

        overall_deadline = time.monotonic() + max(1.0, float(timeout or 12))

        def run_batch(batch, results):
            """Run one batch concurrently; stop early on a good word hit."""
            from concurrent.futures import FIRST_COMPLETED, wait

            per_provider = min(
                PROVIDER_TIMEOUT,
                max(1.0, overall_deadline - time.monotonic()))
            # Four at a time in priority order: firing all eleven (plus
            # LyricsPlus mirrors) at once congests the network and every
            # provider misses its budget.
            pool = ThreadPoolExecutor(max_workers=4,
                                      thread_name_prefix="lyrics")
            futures = {
                pool.submit(fn, title, artist, duration, album,
                            isrc=isrc, _timeout=per_provider): pid
                for pid, _, fn in batch
            }
            pending = set(futures)
            try:
                while pending:
                    wait_for = overall_deadline - time.monotonic()
                    if wait_for <= 0:
                        break
                    done, pending = wait(pending, timeout=wait_for,
                                         return_when=FIRST_COMPLETED)
                    _collect(done, futures, results)
                    if any(_is_good_word_result(r)
                           for r in results.values()):
                        # Grace window: higher-priority providers can land.
                        grace_deadline = min(
                            overall_deadline,
                            time.monotonic() + WORD_GRACE_SECONDS)
                        while pending and time.monotonic() < grace_deadline:
                            done, pending = wait(
                                pending,
                                timeout=grace_deadline - time.monotonic(),
                                return_when=FIRST_COMPLETED)
                            _collect(done, futures, results)
                        break
            finally:
                for future in pending:
                    future.cancel()
                pool.shutdown(wait=False, cancel_futures=True)

        results = {}
        # Genius is plain-text only and slow, so like Sargam it only runs
        # when nothing synced turned up.
        main_batch = [p for p in selected if p[0] != "genius"]
        genius_batch = [p for p in selected if p[0] == "genius"]
        if main_batch:
            run_batch(main_batch, results)
        best_so_far = _pick_best(results)
        if genius_batch and (best_so_far is None
                             or best_so_far.get("syncLevel") == "plain") \
                and time.monotonic() < overall_deadline:
            run_batch(genius_batch, results)

        best = _pick_best(results)
        _cache_put(key, copy.deepcopy(best) if best else _MISS)
        return best
    except Exception:
        return None

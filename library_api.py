"""Cloud library, import, scrobbling, notifications, admin.

Sargam feature merge: liked/playlists/history/ratings sync per account,
localStorage migration on first login, playlist import (CSV / Spotify /
YouTube / Apple URLs), Last.fm + ListenBrainz scrobbling with the user's
own keys, personalised shelves + radio queue seeds, basic admin console.
"""
import csv
import hashlib
import io
import json
import os
import re

import requests
from flask import Blueprint, jsonify, request

import db as dbmod
from auth import current_user, is_admin, require_user
from db import (FeaturedContent, HistoryEntry, LikedTrack, Notification,
                Playlist, PlaylistTrack, Rating, User, UserSettings,
                track_dict)

bp = Blueprint("library", __name__, url_prefix="/api")


def _track_payload(data):
    track = data.get("track") or {}
    tid = str(data.get("trackId") or track.get("id") or "")
    return tid, track


def _playlist_json(s, pl):
    tracks = (s.query(PlaylistTrack).filter_by(playlist_id=pl.id)
              .order_by(PlaylistTrack.position).all())
    return {"id": f"cloud:{pl.id}", "name": pl.name,
            "songs": [track_dict(t.track_json) for t in tracks]}


@bp.route("/library/sync")
def sync():
    user, err = require_user()
    if err:
        return err
    s = dbmod.db_session()
    liked = (s.query(LikedTrack).filter_by(user_id=user.id)
             .order_by(LikedTrack.created_at.desc()).all())
    playlists = (s.query(Playlist).filter_by(user_id=user.id)
                 .order_by(Playlist.created_at).all())
    history = (s.query(HistoryEntry).filter_by(user_id=user.id)
               .order_by(HistoryEntry.played_at.desc()).limit(200).all())
    ratings = s.query(Rating).filter_by(user_id=user.id).all()
    return jsonify({
        "liked": [track_dict(t.track_json) for t in liked],
        "playlists": [_playlist_json(s, p) for p in playlists],
        "history": [{"track": track_dict(h.track_json), "at": h.played_at * 1000}
                    for h in history],
        "ratings": {r.track_id: r.stars for r in ratings},
    })


@bp.route("/library/migrate", methods=["POST"])
def migrate():
    """Merge browser localStorage library into the account (first login)."""
    user, err = require_user()
    if err:
        return err
    data = request.get_json(silent=True) or {}
    s = dbmod.db_session()
    added = {"liked": 0, "playlists": 0, "history": 0}
    existing = {t.track_id for t in
                s.query(LikedTrack).filter_by(user_id=user.id)}
    for track in (data.get("liked") or [])[:500]:
        tid = str(track.get("id") or "")
        if tid and tid not in existing:
            s.add(LikedTrack(user_id=user.id, track_id=tid,
                             track_json=json.dumps(track)))
            existing.add(tid)
            added["liked"] += 1
    names = {p.name for p in s.query(Playlist).filter_by(user_id=user.id)}
    for pl in (data.get("playlists") or [])[:100]:
        name = str(pl.get("name") or "Imported")[:160]
        if name in names:
            continue
        row = Playlist(user_id=user.id, name=name)
        s.add(row)
        s.flush()
        for i, track in enumerate((pl.get("songs") or [])[:1000]):
            s.add(PlaylistTrack(playlist_id=row.id,
                                track_id=str(track.get("id") or ""),
                                track_json=json.dumps(track), position=i))
        names.add(name)
        added["playlists"] += 1
    seen = {h.track_id for h in s.query(HistoryEntry).filter_by(user_id=user.id)}
    for entry in (data.get("history") or [])[:200]:
        track = entry.get("track") or entry
        tid = str(track.get("id") or "")
        if tid and tid not in seen:
            s.add(HistoryEntry(user_id=user.id, track_id=tid,
                               track_json=json.dumps(track)))
            seen.add(tid)
            added["history"] += 1
    s.commit()
    return jsonify({"ok": True, "added": added})


@bp.route("/library/liked", methods=["POST", "DELETE"])
def liked():
    user, err = require_user()
    if err:
        return err
    data = request.get_json(silent=True) or {}
    tid, track = _track_payload(data)
    if not tid:
        return jsonify({"error": "trackId required"}), 400
    s = dbmod.db_session()
    row = s.query(LikedTrack).filter_by(user_id=user.id, track_id=tid).first()
    if request.method == "POST":
        if not row:
            s.add(LikedTrack(user_id=user.id, track_id=tid,
                             track_json=json.dumps(track)))
    elif row:
        s.delete(row)
    s.commit()
    return jsonify({"ok": True, "liked": request.method == "POST"})


@bp.route("/library/playlists", methods=["POST"])
def create_playlist():
    user, err = require_user()
    if err:
        return err
    data = request.get_json(silent=True) or {}
    s = dbmod.db_session()
    pl = Playlist(user_id=user.id,
                  name=str(data.get("name") or "Untitled")[:160])
    s.add(pl)
    s.flush()
    for i, track in enumerate((data.get("songs") or [])[:1000]):
        s.add(PlaylistTrack(playlist_id=pl.id,
                            track_id=str(track.get("id") or ""),
                            track_json=json.dumps(track), position=i))
    s.commit()
    return jsonify({"playlist": _playlist_json(s, pl)}), 201


@bp.route("/library/playlists/<int:pl_id>", methods=["PUT", "DELETE"])
def update_playlist(pl_id):
    user, err = require_user()
    if err:
        return err
    s = dbmod.db_session()
    pl = s.query(Playlist).filter_by(id=pl_id, user_id=user.id).first()
    if not pl:
        return jsonify({"error": "Playlist not found"}), 404
    if request.method == "DELETE":
        s.query(PlaylistTrack).filter_by(playlist_id=pl.id).delete()
        s.delete(pl)
        s.commit()
        return jsonify({"ok": True})
    data = request.get_json(silent=True) or {}
    if "name" in data:
        pl.name = str(data["name"])[:160]
    if "songs" in data:
        s.query(PlaylistTrack).filter_by(playlist_id=pl.id).delete()
        for i, track in enumerate((data.get("songs") or [])[:1000]):
            s.add(PlaylistTrack(playlist_id=pl.id,
                                track_id=str(track.get("id") or ""),
                                track_json=json.dumps(track), position=i))
    pl.updated_at = dbmod.now()
    s.commit()
    return jsonify({"playlist": _playlist_json(s, pl)})


@bp.route("/library/history", methods=["POST"])
def add_history():
    user, err = require_user()
    if err:
        return err
    data = request.get_json(silent=True) or {}
    tid, track = _track_payload(data)
    if not tid:
        return jsonify({"error": "trackId required"}), 400
    s = dbmod.db_session()
    s.query(HistoryEntry).filter_by(user_id=user.id, track_id=tid).delete()
    s.add(HistoryEntry(user_id=user.id, track_id=tid,
                       track_json=json.dumps(track)))
    s.commit()
    return jsonify({"ok": True})


@bp.route("/library/ratings", methods=["POST"])
def rate():
    user, err = require_user()
    if err:
        return err
    data = request.get_json(silent=True) or {}
    tid = str(data.get("trackId") or "")
    stars = max(0, min(5, int(data.get("stars") or 0)))
    if not tid:
        return jsonify({"error": "trackId required"}), 400
    s = dbmod.db_session()
    row = s.query(Rating).filter_by(user_id=user.id, track_id=tid).first()
    if stars == 0:
        if row:
            s.delete(row)
    elif row:
        row.stars = stars
    else:
        s.add(Rating(user_id=user.id, track_id=tid, stars=stars))
    s.commit()
    return jsonify({"ok": True, "stars": stars})


@bp.route("/library/shelves")
def shelves():
    """Personalised shelves from listening history (top artists)."""
    user = current_user()
    if not user:
        return jsonify({"shelves": []})
    s = dbmod.db_session()
    history = (s.query(HistoryEntry).filter_by(user_id=user.id)
               .order_by(HistoryEntry.played_at.desc()).limit(100).all())
    counts = {}
    for h in history:
        artist = (track_dict(h.track_json).get("artist") or "").split(",")[0].strip()
        if artist:
            counts[artist] = counts.get(artist, 0) + 1
    top = sorted(counts, key=counts.get, reverse=True)[:5]
    return jsonify({"shelves": [{"title": f"More from {a}", "artist": a}
                                for a in top],
                    "recentArtists": top})


@bp.route("/notifications")
def notifications():
    user, err = require_user()
    if err:
        return err
    s = dbmod.db_session()
    rows = (s.query(Notification).filter_by(user_id=user.id)
            .order_by(Notification.created_at.desc()).limit(50).all())
    return jsonify({"notifications": [
        {"id": n.id, "title": n.title, "body": n.body,
         "read": bool(n.read), "at": n.created_at} for n in rows]})


@bp.route("/notifications/read", methods=["POST"])
def notifications_read():
    user, err = require_user()
    if err:
        return err
    s = dbmod.db_session()
    s.query(Notification).filter_by(user_id=user.id).update({"read": 1})
    s.commit()
    return jsonify({"ok": True})


@bp.route("/featured")
def featured():
    s = dbmod.db_session()
    rows = (s.query(FeaturedContent)
            .order_by(FeaturedContent.created_at.desc()).limit(24).all())
    return jsonify({"featured": [
        {"id": f.id, "title": f.title, "kind": f.kind, "refId": f.ref_id,
         "image": f.image} for f in rows]})


# --- user settings (scrobble keys etc.) -------------------------------------
def _settings(user):
    s = dbmod.db_session()
    row = s.get(UserSettings, user.id)
    return json.loads(row.settings_json) if row else {}


@bp.route("/settings", methods=["GET", "PUT"])
def settings():
    user, err = require_user()
    if err:
        return err
    if request.method == "GET":
        data = _settings(user)
        # Never echo secrets back in full; report presence only.
        return jsonify({"settings": {
            "lastfmConfigured": bool(data.get("lastfmSessionKey")),
            "listenbrainzConfigured": bool(data.get("listenbrainzToken")),
            "prefs": data.get("prefs", {})}})
    data = request.get_json(silent=True) or {}
    s = dbmod.db_session()
    row = s.get(UserSettings, user.id)
    current = json.loads(row.settings_json) if row else {}
    for key in ("lastfmApiKey", "lastfmSecret", "lastfmSessionKey",
                "listenbrainzToken"):
        if key in data:
            current[key] = str(data[key] or "")[:200]
    if "prefs" in data:
        current["prefs"] = data["prefs"]
    if row:
        row.settings_json = json.dumps(current)
    else:
        s.add(UserSettings(user_id=user.id, settings_json=json.dumps(current)))
    s.commit()
    return jsonify({"ok": True})


# --- scrobbling ---------------------------------------------------------------
@bp.route("/scrobble", methods=["POST"])
def scrobble():
    user, err = require_user()
    if err:
        return err
    data = request.get_json(silent=True) or {}
    artist = (data.get("artist") or "").strip()
    track = (data.get("track") or "").strip()
    if not artist or not track:
        return jsonify({"error": "artist and track required"}), 400
    cfg = _settings(user)
    results = {}
    if cfg.get("listenbrainzToken"):
        try:
            r = requests.post(
                "https://api.listenbrainz.org/1/submit-listens",
                headers={"Authorization": f"Token {cfg['listenbrainzToken']}"},
                json={"listen_type": "single", "payload": [{
                    "listened_at": dbmod.now(),
                    "track_metadata": {"artist_name": artist,
                                       "track_name": track,
                                       "release_name": data.get("album") or ""}}]},
                timeout=10)
            results["listenbrainz"] = r.status_code
        except Exception as e:
            results["listenbrainz"] = str(e)
    if cfg.get("lastfmApiKey") and cfg.get("lastfmSecret") \
            and cfg.get("lastfmSessionKey"):
        params = {"method": "track.scrobble", "artist": artist,
                  "track": track, "timestamp": str(dbmod.now()),
                  "api_key": cfg["lastfmApiKey"],
                  "sk": cfg["lastfmSessionKey"]}
        sig_base = "".join(f"{k}{params[k]}" for k in sorted(params))
        params["api_sig"] = hashlib.md5(
            (sig_base + cfg["lastfmSecret"]).encode()).hexdigest()
        params["format"] = "json"
        try:
            r = requests.post("https://ws.audioscrobbler.com/2.0/",
                              data=params, timeout=10)
            results["lastfm"] = r.status_code
        except Exception as e:
            results["lastfm"] = str(e)
    if not results:
        return jsonify({"ok": False,
                        "error": "Connect Last.fm or ListenBrainz in Settings first"}), 400
    return jsonify({"ok": True, "results": results})


# --- playlist import ------------------------------------------------------------
def _parse_csv(text):
    rows = []
    reader = csv.DictReader(io.StringIO(text))
    fields = {f.lower(): f for f in (reader.fieldnames or [])}
    title_key = next((fields[k] for k in fields
                      if "title" in k or "track" in k or "name" in k), None)
    artist_key = next((fields[k] for k in fields if "artist" in k), None)
    if title_key:
        for row in reader:
            title = (row.get(title_key) or "").strip()
            if title:
                rows.append({"title": title,
                             "artist": (row.get(artist_key) or "").strip()
                             if artist_key else ""})
    else:  # headerless: "Title, Artist" or "Artist - Title"
        for line in text.splitlines():
            line = line.strip()
            if not line:
                continue
            if " - " in line:
                artist, title = line.split(" - ", 1)
                rows.append({"title": title.strip(), "artist": artist.strip()})
            else:
                rows.append({"title": line, "artist": ""})
    return rows[:500]


@bp.route("/import/playlist", methods=["POST"])
def import_playlist():
    """Parse an external playlist into {title, artist} rows for matching.

    Body: {url} for Spotify/YouTube/Apple playlist links, or {csv} text.
    The frontend matches rows against /api/search and saves the playlist.
    """
    data = request.get_json(silent=True) or {}
    if data.get("csv"):
        return jsonify({"source": "csv", "tracks": _parse_csv(data["csv"])})
    url = (data.get("url") or "").strip()
    if not url:
        return jsonify({"error": "url or csv required"}), 400
    try:
        if "spotify.com" in url:
            import spotify as spotify_api
            m = re.search(r"playlist/([A-Za-z0-9]+)", url)
            if not m:
                return jsonify({"error": "Not a Spotify playlist URL"}), 400
            pl = spotify_api.get_playlist("sp:" + m.group(1)) or {}
            tracks = [{"title": t.get("name") or "",
                       "artist": t.get("artist") or ""}
                      for t in (pl.get("songs") or pl.get("tracks") or [])]
            return jsonify({"source": "spotify",
                            "name": pl.get("name") or "Spotify import",
                            "tracks": tracks})
        if "youtube.com" in url or "youtu.be" in url:
            import yt_dlp
            with yt_dlp.YoutubeDL({"quiet": True, "extract_flat": True,
                                   "skip_download": True}) as ydl:
                info = ydl.extract_info(url, download=False)
            tracks = [{"title": e.get("title") or "",
                       "artist": e.get("uploader") or e.get("channel") or ""}
                      for e in (info.get("entries") or []) if e]
            return jsonify({"source": "youtube",
                            "name": info.get("title") or "YouTube import",
                            "tracks": tracks[:500]})
        if "music.apple.com" in url:
            return jsonify({"error": "Apple Music import: export the playlist "
                                     "as CSV (e.g. via TuneMyMusic) and use "
                                     "CSV import"}), 422
    except Exception as e:
        return jsonify({"error": f"Import failed: {e}"}), 502
    return jsonify({"error": "Unsupported URL — use Spotify, YouTube, or CSV"}), 400


# --- admin ----------------------------------------------------------------------
def _require_admin():
    user = current_user()
    if not is_admin(user):
        return None, (jsonify({"error": "Admin only"}), 403)
    return user, None


@bp.route("/admin/users")
def admin_users():
    user, err = _require_admin()
    if err:
        return err
    s = dbmod.db_session()
    users = s.query(User).order_by(User.created_at.desc()).limit(200).all()
    return jsonify({"users": [u.public() for u in users],
                    "total": s.query(User).count()})


@bp.route("/admin/featured", methods=["POST", "DELETE"])
def admin_featured():
    user, err = _require_admin()
    if err:
        return err
    s = dbmod.db_session()
    data = request.get_json(silent=True) or {}
    if request.method == "DELETE":
        row = s.get(FeaturedContent, int(data.get("id") or 0))
        if row:
            s.delete(row)
            s.commit()
        return jsonify({"ok": True})
    row = FeaturedContent(title=str(data.get("title") or "")[:200],
                          kind=str(data.get("kind") or "playlist")[:40],
                          ref_id=str(data.get("refId") or "")[:300],
                          image=str(data.get("image") or "")[:500])
    s.add(row)
    s.commit()
    return jsonify({"ok": True, "id": row.id}), 201


@bp.route("/admin/notify", methods=["POST"])
def admin_notify():
    user, err = _require_admin()
    if err:
        return err
    data = request.get_json(silent=True) or {}
    s = dbmod.db_session()
    for u in s.query(User).all():
        s.add(Notification(user_id=u.id,
                           title=str(data.get("title") or "")[:200],
                           body=str(data.get("body") or "")[:1000]))
    s.commit()
    return jsonify({"ok": True})

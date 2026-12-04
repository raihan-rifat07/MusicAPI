"""MusicAPI — Apple Music-style web player. Flask + direct JioSaavn backend.

Same Apple Music-style shell (48px title bar, 256px acrylic sidebar,
floating liquid-glass player dock, full-screen Now Playing with fluid
mesh + live lyrics), served as a Flask web app.

Music comes from JioSaavn directly (see jiosaavn.py / music_api.py —
the merged MusicAPI v2.0.0 backend, no third-party API). Lyrics from
LRCLib (plain + synced LRC). No API key, no account.
"""
from flask import Flask, render_template, jsonify, request, Response
import requests
import re

import music_api
import jiosaavn

app = Flask(__name__)
app.config["TEMPLATES_AUTO_RELOAD"] = True

from stats_logger import init_stats_logging

init_stats_logging(app, "music")


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/health")
def health():
    return jsonify({"ok": True, "app": "MusicAPI", "version": "3.3.1"})


@app.route("/api/discover")
def discover():
    try:
        language = request.args.get("language", "")
        return jsonify(music_api.get_discover_data(language))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/search")
def search_all():
    query = request.args.get("query", "")
    if not query:
        return jsonify({"error": "Query parameter is required"}), 400
    try:
        return jsonify(music_api.search_all(query))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/search/songs")
def search_songs():
    query = request.args.get("query", "")
    if not query:
        return jsonify({"error": "Query parameter is required"}), 400
    try:
        limit = min(int(request.args.get("limit", 10)), 20)
        return jsonify(music_api.search_tracks(query, limit=limit))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/suggest")
def suggest():
    """Autocomplete suggestions for the sidebar search popover."""
    query = request.args.get("query", "")
    if not query:
        return jsonify([])
    try:
        data = jiosaavn.search_all(query)
        out = []
        for item in (data.get("topQuery", {}) or {}).get("results", []) or []:
            title = item.get("title") or ""
            if title and title not in out:
                out.append(title)
        for item in (data.get("songs", {}) or {}).get("results", []) or []:
            title = item.get("title") or ""
            if title and title not in out:
                out.append(title)
        return jsonify(out[:8])
    except Exception:
        return jsonify([])


@app.route("/api/songs/<song_id>")
def song_details(song_id):
    try:
        data = music_api.get_song_details(song_id)
        if data:
            return jsonify(data)
        return jsonify({"error": "Song not found"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/albums/<album_id>")
def album_tracks(album_id):
    try:
        return jsonify(music_api.get_album_tracks(album_id))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/playlists/<playlist_id>")
def playlist_tracks(playlist_id):
    try:
        return jsonify(music_api.get_playlist_tracks(playlist_id))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/artists/<artist_id>")
def artist_details(artist_id):
    try:
        data = music_api.get_artist_details(artist_id)
        if data:
            return jsonify(data)
        return jsonify({"error": "Artist not found"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/recommendations/<track_id>")
def recommendations(track_id):
    try:
        return jsonify(music_api.get_recommendations(track_id))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/lyrics")
def lyrics():
    """Plain + synced (LRC) lyrics from LRCLib, same as MusicAPI."""
    artist = request.args.get("artist", "")
    title = request.args.get("title", "")
    if not artist or not title:
        return jsonify({"error": "Artist and title parameters are required"}), 400
    clean_artist = re.sub(r"\(feat\..*?\)", "", artist, flags=re.IGNORECASE)
    clean_artist = re.sub(r"\[.*?\]", "", clean_artist)
    clean_artist = re.sub(r"\(.*?\)", "", clean_artist)
    clean_artist = re.sub(r"\s+", " ", clean_artist).strip() or artist
    clean_title = re.sub(r"\(feat\..*?\)", "", title, flags=re.IGNORECASE)
    clean_title = re.sub(r"\[.*?\]", "", clean_title)
    clean_title = re.sub(r"\(.*?\)", "", clean_title)
    clean_title = re.sub(r"\s+", " ", clean_title).strip() or title
    headers = {"User-Agent": "MusicAPI/3.3.1"}
    try:
        resp = requests.get("https://lrclib.net/api/search",
                            params={"track_name": clean_title, "artist_name": clean_artist},
                            headers=headers, timeout=8)
        if resp.status_code == 200:
            for res in resp.json() or []:
                synced = res.get("syncedLyrics") or ""
                plain = res.get("plainLyrics") or ""
                if synced:
                    lines = []
                    for line in synced.split("\n"):
                        m = re.match(r"\[(\d+):(\d+(?:\.\d+)?)\](.*)", line)
                        if m:
                            t = int(m.group(1)) * 60 + float(m.group(2))
                            lines.append({"t": round(t, 2), "text": m.group(3).strip()})
                    if lines:
                        return jsonify({"success": True, "synced": lines, "plain": plain})
                if plain:
                    return jsonify({"success": True, "synced": [], "plain": plain})
    except Exception as e:
        print(f"LRCLib error: {e}")
    return jsonify({"success": False, "error": "Lyrics not found"}), 404


@app.route("/api/download/<track_id>")
def download_track(track_id):
    try:
        track_data = music_api.get_song_details(track_id)
        if not track_data:
            return jsonify({"error": "Track not found"}), 404
        download_url = None
        requested_quality = request.args.get("quality", "320kbps")
        quality_map = {"320kbps": 320, "160kbps": 160, "96kbps": 96, "48kbps": 48, "12kbps": 12}
        target = quality_map.get(requested_quality, 320)
        urls = track_data.get("downloadUrls", []) or []

        def _br(u):
            try:
                return int(u.get("quality", "0").replace("kbps", ""))
            except Exception:
                return 0

        urls = sorted(urls, key=_br)
        chosen = next((u for u in urls if str(target) in u.get("quality", "")), None) or (urls[-1] if urls else None)
        if chosen:
            download_url = chosen.get("url")
        if not download_url:
            return jsonify({"error": "Download URL not available"}), 404
        artist = re.sub(r"[^\w\s-]", "", track_data.get("artist", "Unknown"))
        name = re.sub(r"[^\w\s-]", "", track_data.get("name", "Unknown"))
        filename = f"{artist} - {name}.mp3"

        def generate():
            try:
                r = requests.get(download_url, stream=True, timeout=60)
                r.raise_for_status()
                for chunk in r.iter_content(chunk_size=8192):
                    if chunk:
                        yield chunk
            except Exception as e:
                print(f"Error streaming file: {e}")

        return Response(generate(), mimetype="audio/mpeg",
                        headers={"Content-Disposition": f'attachment; filename="{filename}"',
                                 "Content-Type": "audio/mpeg"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


if __name__ == "__main__":
    app.run(debug=True, threaded=True)

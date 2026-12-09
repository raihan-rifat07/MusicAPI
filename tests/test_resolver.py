"""MusicAPI link-resolver tests (resolver.py) — live Apple Music (iTunes),
SoundCloud (api-v2) and Spotify link-resolve, no mocks.

Live-verified fixtures (2026-12-07, all real):
- Apple: Starboy track 1440870375 / album 1440870373 (18 tracks),
  artist The Weeknd 479756766.
- SoundCloud: Alan Walker "Faded" 256119829
  (soundcloud.com/alanwalker/faded-1), set "World of Walker, Season One"
  2212625234 (17 tracks), user Alan Walker 18693253.
- Spotify: Starboy track 7MXVkk9YMctZqd1Srtv4MB, album
  2ODvWsOgouMbaA5xf0RkJe (18 tracks), playlist Today's Top Hits
  37i9dQZF1DXcBWIGoYBM5M (50 tracks).

Honest limits baked into the tests: Apple = preview-only (no full
audio exists without a MusicKit token); SoundCloud stream resolution
depends on the /media/... endpoint, which hangs/403s from this VM, so
the stream test accepts 302 OR 404 and only asserts the endpoint
answers instead of hanging.
"""
import unittest

import resolver
from app import app


class ParseUrlTest(unittest.TestCase):
    def test_spotify_urls(self):
        self.assertEqual(
            resolver.parse_url("https://open.spotify.com/track/7MXVkk9YMctZqd1Srtv4MB"),
            {"source": "spotify", "kind": "track", "id": "7MXVkk9YMctZqd1Srtv4MB"})
        self.assertEqual(
            resolver.parse_url("https://open.spotify.com/album/2ODvWsOgouMbaA5xf0RkJe?si=x"),
            {"source": "spotify", "kind": "album", "id": "2ODvWsOgouMbaA5xf0RkJe"})
        self.assertEqual(
            resolver.parse_url("https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M"),
            {"source": "spotify", "kind": "playlist", "id": "37i9dQZF1DXcBWIGoYBM5M"})
        self.assertEqual(
            resolver.parse_url("spotify:artist:1Xyo4u8uXC1ZmMpatF05PJ"),
            {"source": "spotify", "kind": "artist", "id": "1Xyo4u8uXC1ZmMpatF05PJ"})
        self.assertIsNone(resolver.parse_url("https://open.spotify.com/track/short"))

    def test_apple_urls(self):
        self.assertEqual(
            resolver.parse_url("https://music.apple.com/us/album/starboy-feat-daft-punk/1440870373?i=1440870375"),
            {"source": "apple", "kind": "track", "id": "1440870375"})
        self.assertEqual(
            resolver.parse_url("https://music.apple.com/us/album/starboy-feat-daft-punk/1440870373"),
            {"source": "apple", "kind": "album", "id": "1440870373"})
        self.assertEqual(
            resolver.parse_url("https://music.apple.com/us/artist/the-weeknd/479756766"),
            {"source": "apple", "kind": "artist", "id": "479756766"})
        self.assertEqual(
            resolver.parse_url("https://music.apple.com/us/playlist/top-100-global/pl.abc123DEF"),
            {"source": "apple", "kind": "playlist", "id": "pl.abc123DEF"})

    def test_soundcloud_urls(self):
        self.assertEqual(
            resolver.parse_url("https://soundcloud.com/alanwalker/faded-1"),
            {"source": "soundcloud", "kind": "track",
             "id": "https://soundcloud.com/alanwalker/faded-1"})
        self.assertEqual(
            resolver.parse_url("https://soundcloud.com/alanwalker/sets/world-of-walker-season-one"),
            {"source": "soundcloud", "kind": "playlist",
             "id": "https://soundcloud.com/alanwalker/sets/world-of-walker-season-one"})
        self.assertEqual(
            resolver.parse_url("https://soundcloud.com/alanwalker"),
            {"source": "soundcloud", "kind": "artist",
             "id": "https://soundcloud.com/alanwalker"})

    def test_invalid_urls(self):
        self.assertIsNone(resolver.parse_url(""))
        self.assertIsNone(resolver.parse_url("https://www.youtube.com/watch?v=x"))
        self.assertIsNone(resolver.parse_url("https://music.apple.com/us/album/x/notanid"))
        self.assertIsNone(resolver.parse_url("not a url"))


class NormOfflineTest(unittest.TestCase):
    def test_norm_apple_track(self):
        t = resolver._norm_apple_track({
            "trackId": 1440870375, "trackName": "Starboy (feat. Daft Punk)",
            "artistName": "The Weeknd", "artistId": 479756766,
            "collectionName": "Starboy", "collectionId": 1440870373,
            "previewUrl": "https://audio-ssl.itunes.apple.com/x.m4a",
            "artworkUrl100": "https://is1-ssl.mzstatic.com/image/x/100x100bb.jpg",
            "trackTimeMillis": 230461, "releaseDate": "2016-09-21T12:00:00Z",
            "trackViewUrl": "https://music.apple.com/us/album/x/1440870373?i=1440870375"})
        self.assertEqual(t["id"], "am:1440870375")
        self.assertEqual(t["name"], "Starboy (feat. Daft Punk)")
        self.assertEqual(t["duration"], "230")
        self.assertEqual(t["year"], "2016")
        self.assertEqual(t["play_url"], "")  # preview-only, honestly
        self.assertTrue(t["preview_url"].startswith("https://audio-ssl.itunes.apple.com/"))
        self.assertIn("600x600bb.jpg", t["image"])
        self.assertEqual(t["audio_source"], "apple-preview")

    def test_norm_sc_track(self):
        t = resolver._norm_sc_track({
            "id": 256119829, "title": "Faded", "duration": 212673,
            "permalink_url": "https://soundcloud.com/alanwalker/faded-1",
            "streamable": True, "playback_count": 123,
            "artwork_url": "https://i1.sndcdn.com/artworks-x-large.jpg",
            "created_at": "2015/12/03 10:00:00 +0000",
            "user": {"id": 18693253, "username": "Alan Walker"}})
        self.assertEqual(t["id"], "sc:256119829")
        self.assertEqual(t["artist"], "Alan Walker")
        self.assertEqual(t["duration"], "212")
        self.assertEqual(t["play_url"], "/api/soundcloud/stream/sc:256119829")
        self.assertEqual(t["audio_source"], "soundcloud-hls")
        self.assertIn("t500x500", t["image"])

    def test_norm_sc_playlist_item_nesting(self):
        t = resolver._norm_sc_track({"track": {
            "id": 1, "title": "Nested", "duration": 60000,
            "streamable": True, "user": {"username": "X"}}})
        self.assertEqual(t["name"], "Nested")

    def test_extract_client_id_offline(self):
        html = ('<script>window.__sc_hydration = ['
                '{"hydratable":"features","data":{}},'
                '{"hydratable":"apiClient","data":{"id":"QhVEWrrJKvW4uSU5u5EoI0FTXYUGzy5k","isExpiring":true}}];</script>')
        self.assertEqual(resolver._extract_client_id(html),
                         "QhVEWrrJKvW4uSU5u5EoI0FTXYUGzy5k")
        self.assertEqual(resolver._extract_client_id("<html>no hydration</html>"), "")


class ResolveLiveTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.c = app.test_client()

    # -- Spotify link-resolve (preview) -----------------------------------
    def test_resolve_spotify_track(self):
        r = self.c.get("/api/resolve", query_string={
            "url": "https://open.spotify.com/track/7MXVkk9YMctZqd1Srtv4MB"})
        self.assertEqual(r.status_code, 200, r.get_data(as_text=True)[:300])
        d = r.get_json()
        self.assertEqual((d["source"], d["type"]), ("spotify", "track"))
        self.assertEqual(d["title"], "Starboy")
        self.assertIn("The Weeknd", d["artist"])
        self.assertEqual(d["audio_kind"], "preview")
        self.assertTrue(d["preview_url"].startswith("https://p.scdn.co/mp3-preview/"))
        self.assertEqual(len(d["tracks"]), 1)

    def test_resolve_spotify_album(self):
        r = self.c.get("/api/resolve", query_string={
            "url": "https://open.spotify.com/album/2ODvWsOgouMbaA5xf0RkJe"})
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertEqual((d["source"], d["type"]), ("spotify", "album"))
        self.assertEqual(len(d["tracks"]), 18)
        self.assertEqual(d["tracks"][0]["name"], "Starboy")

    def test_resolve_spotify_playlist(self):
        r = self.c.get("/api/resolve", query_string={
            "url": "https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M"})
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertEqual((d["source"], d["type"]), ("spotify", "playlist"))
        self.assertEqual(len(d["tracks"]), 50)

    # -- Apple Music link-resolve (preview-only) ---------------------------
    def test_resolve_apple_track(self):
        r = self.c.get("/api/resolve", query_string={
            "url": "https://music.apple.com/us/album/starboy-feat-daft-punk/1440870373?i=1440870375"})
        self.assertEqual(r.status_code, 200, r.get_data(as_text=True)[:300])
        d = r.get_json()
        self.assertEqual((d["source"], d["type"]), ("apple", "track"))
        self.assertEqual(d["title"], "Starboy (feat. Daft Punk)")
        self.assertEqual(d["artist"], "The Weeknd")
        self.assertEqual(d["audio_kind"], "preview")
        self.assertEqual(d["play_url"], "")
        self.assertTrue(d["preview_url"].startswith("https://audio-ssl.itunes.apple.com/"))
        self.assertIn("m4a", d["preview_url"])

    def test_resolve_apple_album(self):
        r = self.c.get("/api/resolve", query_string={
            "url": "https://music.apple.com/us/album/starboy-feat-daft-punk/1440870373"})
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertEqual((d["source"], d["type"]), ("apple", "album"))
        self.assertEqual(len(d["tracks"]), 18)
        self.assertEqual(d["tracks"][0]["name"], "Starboy (feat. Daft Punk)")

    def test_apple_search_and_detail_routes(self):
        r = self.c.get("/api/apple/search", query_string={"query": "Starboy"})
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertTrue(d)
        # Grouped search (2026-12-09): {songs, albums, artists, topQuery}.
        self.assertEqual(d["songs"][0]["name"], "Starboy (feat. Daft Punk)")
        self.assertTrue(d["songs"][0]["id"].startswith("am:"))
        self.assertIn("albums", d)
        self.assertIn("artists", d)
        r = self.c.get("/api/songs/am:1440870375")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.get_json()["name"], "Starboy (feat. Daft Punk)")
        r = self.c.get("/api/search", query_string={"query": "Starboy", "source": "apple"})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.get_json()["songs"][0]["name"], "Starboy (feat. Daft Punk)")

    def test_apple_playlist_is_501(self):
        r = self.c.get("/api/resolve", query_string={
            "url": "https://music.apple.com/us/playlist/top-100-global/pl.abc123DEF"})
        self.assertEqual(r.status_code, 501)
        self.assertIn("MusicKit", r.get_json()["error"])

    # -- SoundCloud link-resolve (full audio via HLS) ----------------------
    def test_resolve_soundcloud_track(self):
        r = self.c.get("/api/resolve", query_string={
            "url": "https://soundcloud.com/alanwalker/faded-1"})
        self.assertEqual(r.status_code, 200, r.get_data(as_text=True)[:300])
        d = r.get_json()
        self.assertEqual((d["source"], d["type"]), ("soundcloud", "track"))
        self.assertEqual(d["title"], "Faded")
        self.assertEqual(d["artist"], "Alan Walker")
        self.assertEqual(d["audio_kind"], "full")
        self.assertEqual(d["play_url"], "/api/soundcloud/stream/sc:256119829")
        # stream_available is reported honestly — the /media endpoint
        # hangs/403s from this VM, so it may be False here; the key must
        # exist and be a bool either way.
        self.assertIsInstance(d.get("stream_available"), bool)

    def test_resolve_soundcloud_playlist(self):
        r = self.c.get("/api/resolve", query_string={
            "url": "https://soundcloud.com/alanwalker/sets/world-of-walker-season-one"})
        self.assertEqual(r.status_code, 200, r.get_data(as_text=True)[:300])
        d = r.get_json()
        self.assertEqual((d["source"], d["type"]), ("soundcloud", "playlist"))
        self.assertEqual(len(d["tracks"]), 17)
        self.assertTrue(all(t["id"].startswith("sc:") for t in d["tracks"]))

    def test_resolve_soundcloud_artist(self):
        r = self.c.get("/api/resolve", query_string={
            "url": "https://soundcloud.com/alanwalker"})
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertEqual((d["source"], d["type"]), ("soundcloud", "artist"))
        self.assertEqual(d["title"], "Alan Walker")
        self.assertTrue(d["tracks"])

    def test_soundcloud_search_and_detail_routes(self):
        r = self.c.get("/api/soundcloud/search", query_string={"query": "faded alan walker"})
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertTrue(d)
        self.assertEqual(d[0]["name"], "Faded")
        self.assertEqual(d[0]["id"], "sc:256119829")
        r = self.c.get("/api/songs/sc:256119829")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.get_json()["name"], "Faded")
        r = self.c.get("/api/search", query_string={"query": "faded alan walker", "source": "soundcloud"})
        self.assertEqual(r.status_code, 200)
        self.assertTrue(r.get_json()["songs"])

    def test_soundcloud_stream_endpoint_answers(self):
        # 302 to a signed m3u8 when the media endpoint cooperates, 404
        # when it does not (it hangs/403s from this VM) — either way the
        # endpoint must answer, not hang the request.
        r = self.c.get("/api/soundcloud/stream/sc:256119829")
        self.assertIn(r.status_code, (302, 404))
        if r.status_code == 302:
            self.assertTrue(r.headers["Location"].startswith("https://"))

    # -- errors -------------------------------------------------------------
    def test_resolve_errors(self):
        r = self.c.get("/api/resolve")
        self.assertEqual(r.status_code, 400)
        r = self.c.get("/api/resolve", query_string={"url": "https://www.youtube.com/watch?v=x"})
        self.assertEqual(r.status_code, 400)
        r = self.c.get("/api/resolve", query_string={
            "url": "https://open.spotify.com/track/AAAAAAAAAAAAAAAAAAAAAA"})
        self.assertEqual(r.status_code, 404)

    def test_health_resolver_flags(self):
        r = self.c.get("/api/health")
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertTrue(d["apple"])
        self.assertTrue(d["soundcloud"])


if __name__ == "__main__":
    unittest.main(verbosity=2)

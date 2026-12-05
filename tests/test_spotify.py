"""MusicAPI Spotify-source smoke tests — live Spotify, no mocks.

Covers the Starboy case (the reason Spotify was added): search must return
the real The Weeknd track first. JioSaavn behaviour is covered by
tests/test_api.py — this file must not break any of those tests.
"""
import os
import unittest

from app import app


class SpotifyApiTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.c = app.test_client()

    def test_health_spotify_flag(self):
        r = self.c.get("/api/health")
        self.assertEqual(r.status_code, 200)
        self.assertTrue(r.get_json()["spotify"])

    def test_search_starboy_spotify(self):
        r = self.c.get("/api/search", query_string={"query": "Starboy", "source": "spotify"})
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertTrue(d["songs"])
        first = d["songs"][0]
        self.assertEqual(first["name"], "Starboy")
        self.assertIn("The Weeknd", first["artist"])
        self.assertTrue(first["id"].startswith("sp:"))
        self.assertTrue(first.get("preview_url", "").startswith("https://p.scdn.co/mp3-preview/"))
        self.assertEqual(first.get("audio_source"), "spotify-preview")

    def test_search_starboy_both_puts_spotify_first(self):
        r = self.c.get("/api/search", query_string={"query": "Starboy", "source": "both"})
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertTrue(d["songs"])
        self.assertEqual(d["songs"][0]["name"], "Starboy")
        self.assertTrue(d["songs"][0]["id"].startswith("sp:"))

    def test_spotify_album_starboy_18_tracks(self):
        r = self.c.get("/api/spotify/albums/2ODvWsOgouMbaA5xf0RkJe")
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertEqual(len(d), 18)
        self.assertEqual(d[0]["name"], "Starboy")

    def test_spotify_artist_weeknd(self):
        r = self.c.get("/api/spotify/artists/1Xyo4u8uXC1ZmMpatF05PJ")
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertEqual(d["name"], "The Weeknd")
        self.assertTrue(d["top_songs"])
        self.assertEqual(d["top_songs"][0]["name"], "One Of The Girls (with JENNIE, Lily Rose Depp)")
        self.assertTrue(d.get("related_artists"))

    def test_spotify_playlist_todays_top_hits(self):
        r = self.c.get("/api/spotify/playlists/37i9dQZF1DXcBWIGoYBM5M")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(len(r.get_json()), 50)

    def test_spotify_charts(self):
        r = self.c.get("/api/spotify/charts")
        self.assertEqual(r.status_code, 200)
        keys = [c["key"] for c in r.get_json()]
        self.assertEqual(keys, ["top-50-global", "top-50-usa", "top-songs-global", "todays-top-hits"])

    def test_spotify_recommendations(self):
        r = self.c.get("/api/spotify/recommendations/sp:7MXVkk9YMctZqd1Srtv4MB")
        self.assertEqual(r.status_code, 200)
        self.assertTrue(r.get_json())

    def test_spotify_track_route(self):
        r = self.c.get("/api/songs/sp:7MXVkk9YMctZqd1Srtv4MB")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.get_json()["name"], "Starboy")

    def test_spotify_track_route_two_more(self):
        for sid, name in (("2LBqCSwhJGcFQeTHMVGwy3", "Die For You"),
                          ("4EDijkJdHBZZ0GwJ12iTAj", "Stargirl Interlude")):
            r = self.c.get(f"/api/songs/sp:{sid}")
            self.assertEqual(r.status_code, 200, sid)
            d = r.get_json()
            self.assertEqual(d["name"], name)
            self.assertIn("The Weeknd", d["artist"])
            self.assertTrue(d.get("preview_url", "").startswith("https://p.scdn.co/mp3-preview/"))

    def test_album_id_as_track_is_404(self):
        # 2026-12-05 diagnosis: 2ODvWsOgouMbaA5xf0RkJe is the Starboy ALBUM
        # id — a track lookup for it correctly reports "entity unavailable"
        # (and the embed shell page must not leak a raw KeyError 'state').
        r = self.c.get("/api/songs/sp:2ODvWsOgouMbaA5xf0RkJe")
        self.assertEqual(r.status_code, 404)
        self.assertEqual(r.get_json().get("error"), "Song not found")

    def test_embed_fallback_norm_track_artists_list(self):
        # Embed track entities carry artists as a list, not "subtitle" —
        # the fallback must still return full artist info (offline dict).
        import spotify as sp
        t = sp._norm_track({
            "uri": "spotify:track:7MXVkk9YMctZqd1Srtv4MB", "title": "Starboy",
            "artists": [{"name": "The Weeknd", "uri": "spotify:artist:1Xyo4u8uXC1ZmMpatF05PJ"},
                        {"name": "Daft Punk", "uri": "spotify:artist:4tZwfgrHOc3mvqYlEYSvVi"}],
            "audioPreview": {"url": "https://p.scdn.co/mp3-preview/x"},
            "duration": 230453, "releaseDate": {"isoString": "2016-11-25T00:00:00Z"},
            "visualIdentity": {"image": [{"url": "https://i.scdn.co/image/x", "maxWidth": 640}]}})
        self.assertEqual(t["artist"], "The Weeknd, Daft Punk")
        self.assertEqual(t["artistId"], "sp:1Xyo4u8uXC1ZmMpatF05PJ")
        self.assertEqual(t["preview_url"], "https://p.scdn.co/mp3-preview/x")

    def test_spotify_download_rejected(self):
        r = self.c.get("/api/download/sp:7MXVkk9YMctZqd1Srtv4MB")
        self.assertEqual(r.status_code, 404)

    def test_full_audio_disabled_returns_501(self):
        os.environ["SPOTIFY_FULL_AUDIO"] = "0"
        try:
            r = self.c.get("/api/spotify/full-audio/7MXVkk9YMctZqd1Srtv4MB")
            self.assertEqual(r.status_code, 501)
        finally:
            del os.environ["SPOTIFY_FULL_AUDIO"]


if __name__ == "__main__":
    unittest.main(verbosity=2)

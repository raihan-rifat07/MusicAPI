"""Apple Music full-reverse tests (resolver.py + /api/apple/*) — live,
no mocks. Verified live 2026-12-09 from this VM:

- iTunes Search API (free, no key): Starboy track 1440870375.
- iTunes RSS charts (free, no key): US topsongs/topalbums/topmusicvideos;
  IN topsongs works; BD storefront returns an empty feed (honest note).
- Genre list (free): .../ws/genres?id=34 — Pop=14, Rock=21, Country=6.
- Radio: the 6 live stations via TuneIn's public OPML (no key) —
  Tune.ashx?id=<s-id>&partnerId=RadioTime&formats=mp3,aac,hls&render=json
  returns a real Apple HLS master playlist (itsliveradio.apple.com,
  verified 200 + #EXTM3U for every station). amp-api without a developer
  token is 401 (paid only) — asserted here, no token used anywhere.
"""
import unittest

import requests

import resolver
from app import app


class AppleChartsTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.c = app.test_client()

    def test_charts_songs_us(self):
        r = self.c.get("/api/apple/charts",
                       query_string={"kind": "songs", "country": "us", "limit": 10})
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertEqual((d["kind"], d["country"]), ("songs", "us"))
        self.assertEqual(len(d["entries"]), 10)
        first = d["entries"][0]
        self.assertEqual(first["rank"], 1)
        self.assertTrue(first["name"])
        self.assertTrue(first["artist"])
        self.assertTrue(first["id"].startswith("am:"))
        # Songs carry a real 30s preview from the batched iTunes lookup.
        self.assertTrue(first["preview_url"].startswith(
            "https://audio-ssl.itunes.apple.com/"))
        self.assertTrue(first["image"].startswith("https://"))
        # No two ranks the same, no fake entries.
        self.assertEqual(len({e["rank"] for e in d["entries"]}), 10)

    def test_charts_albums_and_videos(self):
        for kind in ("albums", "videos"):
            r = self.c.get("/api/apple/charts",
                           query_string={"kind": kind, "country": "us", "limit": 10})
            self.assertEqual(r.status_code, 200, kind)
            d = r.get_json()
            self.assertEqual(len(d["entries"]), 10, kind)
            self.assertTrue(d["entries"][0]["name"], kind)
            self.assertTrue(d["entries"][0]["image"].startswith("https://"), kind)

    def test_charts_limit_25(self):
        r = self.c.get("/api/apple/charts",
                       query_string={"kind": "songs", "country": "us", "limit": 25})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(len(r.get_json()["entries"]), 25)

    def test_charts_bad_kind_is_400(self):
        r = self.c.get("/api/apple/charts", query_string={"kind": "playlists"})
        self.assertEqual(r.status_code, 400)

    def test_charts_india_works_bangladesh_empty(self):
        r = self.c.get("/api/apple/charts",
                       query_string={"kind": "songs", "country": "in", "limit": 5})
        self.assertEqual(r.status_code, 200)
        self.assertTrue(len(r.get_json()["entries"]) > 0)
        r = self.c.get("/api/apple/charts",
                       query_string={"kind": "songs", "country": "bd", "limit": 5})
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertEqual(d["entries"], [])
        self.assertIn("No iTunes chart", d["note"])


class AppleBrowseTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.c = app.test_client()

    def test_browse_genres_live_ids(self):
        r = self.c.get("/api/apple/browse")
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        by_name = {g["name"]: g["id"] for g in d["genres"]}
        # Ids from the live genres endpoint — never guessed.
        self.assertEqual(by_name["Pop"], "14")
        self.assertEqual(by_name["Rock"], "21")
        self.assertEqual(by_name["Country"], "6")
        self.assertTrue(len(d["genres"]) >= 40)
        self.assertTrue(len(d["top_songs"]) > 0)
        self.assertTrue(len(d["top_albums"]) > 0)
        # Curated playlists are MusicKit-only — honestly unavailable.
        self.assertFalse(d["playlists_available"])

    def test_browse_genre_pop(self):
        r = self.c.get("/api/apple/browse/genre/14", query_string={"limit": 10})
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertEqual(d["genre"], {"id": "14", "name": "Pop"})
        self.assertEqual(len(d["songs"]), 10)
        self.assertTrue(d["songs"][0]["preview_url"].startswith(
            "https://audio-ssl.itunes.apple.com/"))
        self.assertTrue(len(d["albums"]) > 0)

    def test_browse_genre_unknown_is_404(self):
        r = self.c.get("/api/apple/browse/genre/999999")
        self.assertEqual(r.status_code, 404)


class AppleSearchGroupedTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.c = app.test_client()

    def test_grouped_search(self):
        r = self.c.get("/api/apple/search", query_string={"query": "Weeknd"})
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertTrue(d["songs"])
        self.assertTrue(any("Weeknd" in (t.get("artist") or "")
                            for t in d["songs"]))
        self.assertTrue(d["albums"])
        self.assertTrue(d["artists"])
        self.assertTrue(any(a["name"] == "The Weeknd" for a in d["artists"]))
        self.assertTrue(d["topQuery"])

    def test_search_missing_query_is_400(self):
        self.assertEqual(self.c.get("/api/apple/search").status_code, 400)


class AppleRadioTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.c = app.test_client()

    def test_radio_list_six_stations(self):
        r = self.c.get("/api/apple/radio")
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertEqual(len(d), 6)
        names = [s["name"] for s in d]
        for want in ("Apple Music 1", "Apple Music Hits", "Apple Music Country",
                     "Apple Música Uno", "Apple Music Club", "Apple Music Chill"):
            self.assertIn(want, names)
        for s in d:
            self.assertTrue(s["live"])
            self.assertTrue(s["apple_station_id"].startswith("ra."))
            self.assertTrue(s["tunein_id"].startswith("s"))
            self.assertTrue(s["stream_endpoint"].endswith("/stream"))
            self.assertTrue(s["url"].startswith("https://music.apple.com/"))
            # No stream URL stored — resolved fresh per play.
            self.assertNotIn("stream_url", s)
            self.assertNotIn("accessKey", str(s))

    def test_radio_one_and_stream_all_stations(self):
        # Every station: metadata 200 + stream endpoint 302s to a real
        # Apple HLS master playlist (200 + #EXTM3U). Signed accessKey is
        # resolved fresh per call — assert shape, never the value.
        for slug in ("apple-music-1", "apple-music-hits", "apple-music-country",
                     "apple-musica-uno", "apple-music-club", "apple-music-chill"):
            r = self.c.get(f"/api/apple/radio/{slug}")
            self.assertEqual(r.status_code, 200, slug)
            self.assertEqual(r.get_json()["id"], slug)
            r = self.c.get(f"/api/apple/radio/{slug}/stream",
                           follow_redirects=False)
            self.assertEqual(r.status_code, 302, slug)
            loc = r.headers.get("Location", "")
            self.assertIn("itsliveradio.apple.com", loc, slug)
            self.assertIn(".m3u8", loc, slug)
            m = requests.get(loc, timeout=20)
            self.assertEqual(m.status_code, 200, slug)
            self.assertTrue(m.text.startswith("#EXTM3U"), slug)

    def test_radio_unknown_is_404(self):
        self.assertEqual(self.c.get("/api/apple/radio/nope").status_code, 404)
        self.assertEqual(
            self.c.get("/api/apple/radio/nope/stream").status_code, 404)

    def test_amp_api_anonymous_is_401(self):
        # Proves the paid path really needs a developer token (which we
        # do not have, collect, or invent): no-token amp-api -> 401.
        r = requests.get(
            "https://amp-api.music.apple.com/v1/catalog/us/stations/ra.978194965",
            timeout=20)
        self.assertEqual(r.status_code, 401)

    def test_resolver_radio_helpers(self):
        self.assertEqual(len(resolver.APPLE_RADIO_STATIONS), 6)
        st = resolver.apple_radio_station("apple-music-1")
        self.assertEqual(st["tunein_id"], "s345732")
        self.assertIsNone(resolver.apple_radio_station("nope"))


if __name__ == "__main__":
    unittest.main()

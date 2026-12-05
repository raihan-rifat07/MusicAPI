"""MusicAPI LiriQo lyrics tests — live LiriQo, no mocks.

LiriQo is the FIRST lyrics source; LRCLib is the fallback. Verified live
2026-12-05: Starboy -> lrclib provider, line-synced, 64 lines; Tum Hi Ho
-> Apple Music provider, WORD-synced (karaoke timing), 36 lines; Dynamite
-> Apple Music word-synced, 67 lines + an lrclib line candidate.
"""
import unittest
from unittest import mock

import lyrics as lyrics_api
from app import app


class LiriqoLyricsTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.c = app.test_client()

    def test_liriqo_health(self):
        h = lyrics_api.ping()
        self.assertIsNotNone(h)
        self.assertEqual(h.get("status"), "ok")

    def test_headers_are_stable_and_truthful(self):
        # User-Agent must be truthful MusicAPI/<version>; X-Client-ID must
        # be stable (same value on every call, never generated per request).
        self.assertEqual(lyrics_api.headers()["User-Agent"],
                         "MusicAPI/" + lyrics_api.APP_VERSION)
        self.assertEqual(lyrics_api.headers()["X-Client-ID"],
                         lyrics_api.headers()["X-Client-ID"])
        self.assertTrue(lyrics_api.client_id())

    def test_starboy_synced_via_api(self):
        r = self.c.get("/api/lyrics", query_string={
            "artist": "The Weeknd", "title": "Starboy", "duration": 230})
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertTrue(d["success"])
        self.assertEqual(d["source"], "liriqo")
        self.assertTrue(d["provider"])
        self.assertGreaterEqual(len(d["synced"]), 30)
        # Real Starboy lyrics, not a placeholder: the opening line is in
        # the synced set (exact first-line order may vary by provider).
        self.assertTrue(any("worst mood" in (ln.get("text") or "")
                            for ln in d["synced"]))
        self.assertTrue(all(isinstance(ln["t"], (int, float))
                            for ln in d["synced"]))

    def test_tum_hi_ho_word_timing(self):
        # Hindi hit: LiriQo returns Apple Music WORD timing (karaoke).
        r = self.c.get("/api/lyrics", query_string={
            "artist": "Arijit Singh", "title": "Tum Hi Ho", "duration": 253})
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertTrue(d["success"])
        self.assertEqual(d["source"], "liriqo")
        self.assertEqual(d["syncLevel"], "word")
        self.assertGreaterEqual(len(d["synced"]), 20)
        with_words = [ln for ln in d["synced"] if ln.get("words")]
        self.assertTrue(with_words)
        self.assertTrue(with_words[0]["words"][0].get("t0") is not None)

    def test_dynamite_synced(self):
        r = self.c.get("/api/lyrics", query_string={
            "artist": "BTS", "title": "Dynamite", "duration": 199})
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertTrue(d["success"])
        self.assertEqual(d["source"], "liriqo")
        self.assertGreaterEqual(len(d["synced"]), 30)

    def test_fallback_to_lrclib_when_liriqo_misses(self):
        # Force the LiriQo branch off: LRCLib must still serve Starboy.
        # (Only the branch switch is stubbed — LRCLib itself is live.)
        with mock.patch.object(lyrics_api, "get_lyrics", return_value=None):
            r = self.c.get("/api/lyrics", query_string={
                "artist": "The Weeknd", "title": "Starboy"})
            self.assertEqual(r.status_code, 200)
            d = r.get_json()
            self.assertTrue(d["success"])
            self.assertEqual(d["source"], "lrclib")
            self.assertTrue(d["synced"])

    def test_miss_returns_404(self):
        # Gibberish with no real words: LRCLib's fuzzy search matches
        # on substrings, so a "No Such Song ..." query can false-positive
        # on the word "Song" (seen once in the full-suite run).
        r = self.c.get("/api/lyrics", query_string={
            "artist": "Zqxj Kplm Wvzx", "title": "Zqxj Kplm Wvzx Qqq"})
        self.assertEqual(r.status_code, 404)
        self.assertFalse(r.get_json()["success"])

    def test_missing_params_400(self):
        r = self.c.get("/api/lyrics", query_string={"title": "Starboy"})
        self.assertEqual(r.status_code, 400)


if __name__ == "__main__":
    unittest.main()

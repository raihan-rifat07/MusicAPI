"""Live integration tests for the merged backend (jiosaavn.py + music_api.py).

These hit the real JioSaavn API — no mocks. Run with:
    python -m pytest test/test_jiosaavn.py -v
(or: python -m unittest discover -s test)
"""
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

import jiosaavn
import music_api


class TestDirectJioSaavn(unittest.TestCase):
    def test_search_songs_returns_real_results(self):
        data = jiosaavn.search_songs("tum hi ho", limit=3)
        self.assertGreater(len(data["results"]), 0)
        first = data["results"][0]
        self.assertEqual(first["id"], "aRZbUYD7")
        self.assertEqual(first["name"], "Tum Hi Ho")
        self.assertEqual(len(first["downloadUrl"]), 5)  # 12..320kbps
        self.assertTrue(first["downloadUrl"][-1]["url"].endswith("_320.mp4"))

    def test_decrypted_320_url_serves_audio(self):
        import requests
        songs = jiosaavn.get_song_by_id("aRZbUYD7")
        url = songs[0]["downloadUrl"][-1]["url"]
        head = requests.head(url, timeout=20)
        self.assertEqual(head.status_code, 200)
        self.assertIn("audio", head.headers.get("content-type", ""))

    def test_song_details_parsed_shape(self):
        track = music_api.get_song_details("aRZbUYD7")
        self.assertEqual(track["name"], "Tum Hi Ho")
        self.assertIn("Arijit Singh", track["artist"])
        self.assertTrue(track["play_url"].startswith("https://aac.saavncdn.com/"))

    def test_search_tracks_ui_shape(self):
        tracks = music_api.search_tracks("arijit singh", limit=3)
        self.assertEqual(len(tracks), 3)
        for t in tracks:
            self.assertTrue(t["name"] and t["artist"] and t["play_url"])

    def test_album_playlist_artist(self):
        album = music_api.get_album_tracks("38682222")  # Bhediya
        self.assertEqual(len(album), 6)
        playlist = music_api.get_playlist_tracks("154546814")
        self.assertGreater(len(playlist), 0)
        artist = music_api.get_artist_details("459320")  # Arijit Singh
        self.assertEqual(artist["name"], "Arijit Singh")
        self.assertGreater(len(artist["top_songs"]), 0)
        self.assertTrue(artist["bio"])

    def test_search_all_sections(self):
        data = music_api.search_all("arijit singh")
        self.assertGreater(len(data["songs"]), 0)
        self.assertGreater(len(data["artists"]), 0)
        self.assertIn("topQuery", data["sectionsOrder"])

    def test_recommendations_fallback_fills_queue(self):
        # Radio station may return [] from some IPs; the mood/search
        # fallback must still produce a queue.
        recs = music_api.get_recommendations("aRZbUYD7", limit=10)
        self.assertGreater(len(recs), 0)
        for r in recs:
            self.assertTrue(r["play_url"])


if __name__ == "__main__":
    unittest.main()

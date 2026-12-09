
import time
import unittest

from app import app


class GaanaApiTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.c = app.test_client()

    def test_health_gaana_flag(self):
        r = self.c.get("/api/health")
        self.assertEqual(r.status_code, 200)
        self.assertTrue(r.get_json()["gaana"])

    def test_search_tum_hi_ho_gaana(self):
        r = self.c.get("/api/search", query_string={"query": "tum hi ho", "source": "gaana"})
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertTrue(d["songs"])
        first = d["songs"][0]
        self.assertIn("Tum Hi Ho", first["name"])
        self.assertIn("Arijit", first["artist"])
        self.assertTrue(first["id"].startswith("ga:"))

    def test_search_alone_gaana(self):





        d = None
        for _ in range(5):
            r = self.c.get("/api/search", query_string={"query": "Alone", "source": "gaana"})
            self.assertEqual(r.status_code, 200)
            d = r.get_json()
            if d.get("songs"):
                break
            time.sleep(30)
        self.assertTrue(d["songs"])







        self.assertEqual(d["songs"][0]["name"], "Alone")
        self.assertTrue(d["songs"][0]["id"].startswith("ga:"))
        self.assertTrue(any(t["name"] == "Alone" for t in d["songs"]))

    def test_search_tum_hi_ho_both_stays_jiosaavn_first(self):
        r = self.c.get("/api/search", query_string={"query": "tum hi ho", "source": "both"})
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertTrue(d["songs"])
        first = d["songs"][0]
        self.assertIn("Tum Hi Ho", first["name"])
        self.assertFalse(first["id"].startswith(("sp:", "ga:")))

    def test_search_starboy_both_stays_spotify_first(self):
        r = self.c.get("/api/search", query_string={"query": "Starboy", "source": "both"})
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertTrue(d["songs"])
        self.assertEqual(d["songs"][0]["name"], "Starboy")
        self.assertTrue(d["songs"][0]["id"].startswith("sp:"))

    def test_gaana_track_alone_has_hls_stream(self):
        r = self.c.get("/api/songs/ga:alone-1435")
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertEqual(d["name"], "Alone")
        self.assertIn("Alan Walker", d["artist"])
        self.assertIn(".m3u8", d.get("play_url", ""))
        self.assertTrue(d["play_url"].startswith("https://"))
        self.assertEqual(d.get("audio_source"), "gaana-hls")


        self.assertEqual(d.get("preview_url", ""), "")

    def test_gaana_stream_route(self):
        r = self.c.get("/api/gaana/stream/alone-1435")
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertTrue(d["available"])
        self.assertIn(".m3u8", d.get("link", ""))
        self.assertEqual(d.get("format"), "hls")

    def test_gaana_album_tracks(self):
        r = self.c.get("/api/gaana/albums/arijit-singh-tum-hi-ho")
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertGreaterEqual(len(d), 10)
        self.assertTrue(all(t["id"].startswith("ga:") for t in d))

    def test_gaana_artist_arijit(self):







        d = None
        for _ in range(5):
            r = self.c.get("/api/gaana/artists/arijit-singh")
            self.assertEqual(r.status_code, 200)
            d = r.get_json()
            if d.get("top_songs"):
                break
            time.sleep(30)
        self.assertEqual(d["name"], "Arijit Singh")
        self.assertTrue(d["top_songs"])
        self.assertTrue(d["top_albums"])

    def test_gaana_playlist_tracks(self):
        r = self.c.get("/api/gaana/playlists/gaana-dj-romantic-arijit1")
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertGreaterEqual(len(d), 20)
        self.assertTrue(all(t["id"].startswith("ga:") for t in d))

    def test_gaana_recommendations(self):


        d = None
        for _ in range(5):
            r = self.c.get("/api/gaana/recommendations/ga:alone-1435")
            self.assertEqual(r.status_code, 200)
            d = r.get_json()
            if d:
                break
            time.sleep(30)
        self.assertTrue(d)

    def test_gaana_download_rejected(self):
        r = self.c.get("/api/download/ga:alone-1435")
        self.assertEqual(r.status_code, 404)


if __name__ == "__main__":
    unittest.main(verbosity=2)

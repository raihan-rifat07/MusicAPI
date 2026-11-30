"""WaveformWeb API smoke tests — live JioSaavn, no mocks."""
import json
import unittest

from app import app


class ApiTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.c = app.test_client()

    def test_health(self):
        r = self.c.get("/api/health")
        self.assertEqual(r.status_code, 200)
        self.assertTrue(r.get_json()["ok"])

    def test_discover(self):
        r = self.c.get("/api/discover")
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertEqual(len(d["trending_songs"]), 8)
        self.assertTrue(d["trending_songs"][0].get("play_url"))

    def test_search(self):
        r = self.c.get("/api/search", query_string={"query": "tum hi ho"})
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertTrue(d["songs"])
        self.assertEqual(d["songs"][0]["name"], "Tum Hi Ho")
        self.assertTrue(d["songs"][0].get("play_url"))
    def test_search_entities_unescaped(self):
        # "Tu Mil Jaaye (From "KING")" arrives from JioSaavn with &quot; entities
        r = self.c.get("/api/search", query_string={"query": "tu mil jaaye"})
        self.assertEqual(r.status_code, 200)
        name = r.get_json()["songs"][0]["name"]
        self.assertIn('"KING"', name)
        self.assertNotIn("&quot;", name)

    def test_suggest(self):
        r = self.c.get("/api/suggest", query_string={"query": "arijit"})
        self.assertEqual(r.status_code, 200)
        self.assertTrue(r.get_json())

    def test_lyrics(self):
        r = self.c.get("/api/lyrics", query_string={"title": "Tum Hi Ho", "artist": "Arijit Singh"})
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertTrue(d.get("success"))
        self.assertGreater(len(d.get("synced") or []), 20)

    def test_album(self):
        r = self.c.get("/api/albums/38682222")
        self.assertEqual(r.status_code, 200)
        self.assertTrue(r.get_json())

    def test_artist(self):
        r = self.c.get("/api/artists/459320")
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertEqual(len(d["top_songs"]), 10)

    def test_artist_empty_topsongs(self):
        # 579842 (Tom Hull) has null topSongs upstream — used to 404 with TypeError
        r = self.c.get("/api/artists/579842")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.get_json()["name"], "Tom Hull")


if __name__ == "__main__":
    unittest.main(verbosity=2)

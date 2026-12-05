"""MusicAPI custom video player tests — live yt-dlp, no mocks.

The player resolves a YouTube video's DIRECT streams (no embed): a
video-only mp4 + an audio-only m4a, played in sync by the custom
player. Verified live 2026-12-05: YouTube serves NO combined
video+audio format for Starboy / Tum Hi Ho, so the resolve payload
carries separate video[] + audio entries.
"""
import unittest

from app import app


class VideoApiTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.c = app.test_client()

    def test_resolve_starboy(self):
        r = self.c.get("/api/video/resolve", query_string={
            "title": "Starboy", "artist": "The Weeknd"})
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertTrue(d["video_id"])
        self.assertIn("Starboy", d["title"])
        self.assertTrue(d["video"])
        heights = [f["height"] for f in d["video"]]
        self.assertIn(720, heights)
        self.assertTrue(all(f["ext"] == "mp4" for f in d["video"]))
        self.assertTrue(d["audio"]["url"].startswith("https://"))
        self.assertIn("googlevideo.com", d["audio"]["url"])
        self.assertIn("googlevideo.com", d["best_video_url"])
        self.assertEqual(d["default_quality"], 720)

    def test_resolve_tum_hi_ho(self):
        r = self.c.get("/api/video/resolve", query_string={
            "title": "Tum Hi Ho", "artist": "Arijit Singh"})
        self.assertEqual(r.status_code, 200)
        d = r.get_json()
        self.assertTrue(d["video_id"])
        self.assertTrue(d["video"])
        self.assertTrue(d["audio"]["url"])

    def test_stream_redirect_video(self):
        r = self.c.get("/api/video/stream", query_string={
            "id": "34Na4j8AVgA", "quality": 720})
        self.assertEqual(r.status_code, 302)
        self.assertIn("googlevideo.com", r.headers["Location"])

    def test_stream_redirect_audio(self):
        r = self.c.get("/api/video/stream", query_string={
            "id": "34Na4j8AVgA", "kind": "audio"})
        self.assertEqual(r.status_code, 302)
        self.assertIn("googlevideo.com", r.headers["Location"])

    def test_resolve_missing_title_400(self):
        r = self.c.get("/api/video/resolve", query_string={"artist": "BTS"})
        self.assertEqual(r.status_code, 400)

    def test_stream_bad_id_404(self):
        r = self.c.get("/api/video/stream", query_string={"id": "xxxxxxxxxxx"})
        self.assertEqual(r.status_code, 404)


if __name__ == "__main__":
    unittest.main()

"""Vercel serverless entry for MusicAPI.

Thin adapter only — no business logic here. The whole app lives in
``app.py`` (``app = Flask(__name__)``); Vercel's Python runtime looks for an
``app`` variable in this file and serves the Flask WSGI app through it.

No ``rewrites`` in vercel.json on purpose: Vercel's current Python runtime
passes the rewritten destination path to the app, so a catch-all rewrite
``/(.*)`` -> ``/api/index.py`` would make every request reach the app as
``/api/index.py`` and 404 (same failure CdnAPI hit, fixed by dropping the
rewrite — commit a444af1). With functions only, the runtime passes the
real URL path.

Known limits (unchanged, not fixed here): yt-dlp/spotDL full-audio
resolution is slow and can exceed the 10s Hobby function timeout on cold
starts; uploads/streaming state is in-memory and resets per instance.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app import app  # noqa: E402,F401  (Vercel looks for ``app`` here)

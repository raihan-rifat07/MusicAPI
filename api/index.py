import sys
from pathlib import Path
from urllib.parse import parse_qsl, urlencode

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app import app as flask_app


class _RestorePath:
    """Vercel rewrites every request to /api/index.py, so Flask would
    see that path for all routes and 404 everything. The rewrite passes
    the original path as ?__path=...; restore it before routing."""

    def __init__(self, wsgi_app):
        self.wsgi_app = wsgi_app

    def __call__(self, environ, start_response):
        params = parse_qsl(environ.get("QUERY_STRING", ""), keep_blank_values=True)
        rest = []
        for key, value in params:
            if key == "__path" and value.startswith("/"):
                environ["PATH_INFO"] = value
            else:
                rest.append((key, value))
        environ["QUERY_STRING"] = urlencode(rest)
        if environ.get("PATH_INFO") == "/api/index.py" or "__debug=1" in environ.get("QUERY_STRING", ""):
            import json
            body = json.dumps({
                "path_info": environ.get("PATH_INFO"),
                "query": environ.get("QUERY_STRING"),
                "headers": {k: v for k, v in environ.items() if k.startswith("HTTP_")},
            }).encode()
            start_response("200 OK", [("Content-Type", "application/json")])
            return [body]
        return self.wsgi_app(environ, start_response)


app = _RestorePath(flask_app)

"""Cell Counter static server.

Serves a fixed set of files from ``static/`` (loaded into memory at start, so
no request can reach any other path) with strict security headers. It stores
nothing: profiles, counts and results live in each browser's localStorage.

Reached two ways: Home Assistant ingress (the sidebar panel) and the
Cloudflared tunnel (public hostname), which connects to this container directly.
"""
from __future__ import annotations

import hashlib
import json
import logging
import os
import signal
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

LOG = logging.getLogger("cellcounter")
STATIC = os.path.join(os.path.dirname(os.path.abspath(__file__)), "static")
OPTIONS = "/data/options.json"

TYPES = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".svg": "image/svg+xml",
    ".webmanifest": "application/manifest+json",
    ".png": "image/png",
}

CSP = (
    "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; "
    "connect-src 'self'; manifest-src 'self'; worker-src 'self'; "
    "frame-ancestors 'self'; base-uri 'none'; form-action 'none'"
)

HEADERS = {
    "Content-Security-Policy": CSP,
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Resource-Policy": "same-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), hid=(), "
    "bluetooth=(), screen-wake-lock=(self)",
    "X-Robots-Tag": "noindex, nofollow",
}


def load_files(root: str = STATIC) -> dict[str, tuple[bytes, str, str]]:
    """Map URL path -> (body, content type, etag) for every allowed file."""
    files: dict[str, tuple[bytes, str, str]] = {}
    for name in sorted(os.listdir(root)):
        ext = os.path.splitext(name)[1]
        path = os.path.join(root, name)
        if ext not in TYPES or not os.path.isfile(path):
            continue
        with open(path, "rb") as handle:
            body = handle.read()
        etag = '"' + hashlib.sha256(body).hexdigest()[:20] + '"'
        files["/" + name] = (body, TYPES[ext], etag)
    files["/"] = files["/index.html"]
    return files


class Handler(BaseHTTPRequestHandler):
    server_version = "CellCounter"
    sys_version = ""
    protocol_version = "HTTP/1.1"
    files: dict[str, tuple[bytes, str, str]] = {}

    def handle(self):
        try:
            super().handle()
        except (ConnectionResetError, BrokenPipeError, TimeoutError):
            pass

    def log_message(self, fmt, *args):  # noqa: D401 - quieter, routed to logging
        LOG.debug("%s %s", self.address_string(), fmt % args)

    def _send(self, status: int, body: bytes, ctype: str, extra: dict[str, str] | None = None, head=False):
        self.send_response(status)
        for k, v in HEADERS.items():
            self.send_header(k, v)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        if not head and body:
            self.wfile.write(body)

    def _get(self, head: bool):
        path = urlsplit(self.path).path
        if path == "/health":
            self._send(200, b"ok\n", "text/plain; charset=utf-8", {"Cache-Control": "no-store"}, head)
            return
        entry = self.files.get(path)
        if entry is None:
            self._send(404, b"Not found\n", "text/plain; charset=utf-8", {"Cache-Control": "no-store"}, head)
            return
        body, ctype, etag = entry
        extra = {"ETag": etag, "Cache-Control": "no-cache"}
        if path == "/sw.js":
            extra["Service-Worker-Allowed"] = "./"
        if etag in [t.strip() for t in self.headers.get("If-None-Match", "").split(",")]:
            self.send_response(304)
            for k, v in HEADERS.items():
                self.send_header(k, v)
            for k, v in extra.items():
                self.send_header(k, v)
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        self._send(200, body, ctype, extra, head)

    def do_GET(self):  # noqa: N802
        self._get(head=False)

    def do_HEAD(self):  # noqa: N802
        self._get(head=True)

    def _refuse(self):
        self._send(405, b"Method not allowed\n", "text/plain; charset=utf-8", {"Allow": "GET, HEAD"})

    do_POST = do_PUT = do_DELETE = do_PATCH = do_OPTIONS = _refuse  # noqa: N815


def read_options(path: str = OPTIONS) -> dict:
    try:
        with open(path, encoding="utf-8") as handle:
            data = json.load(handle)
        return data if isinstance(data, dict) else {}
    except (OSError, ValueError):
        return {}


def make_server(host: str, port: int) -> ThreadingHTTPServer:
    Handler.files = load_files()
    server = ThreadingHTTPServer((host, port), Handler)
    server.daemon_threads = True
    return server


def main() -> None:
    opts = read_options()
    level = str(opts.get("log_level", "info")).upper()
    logging.basicConfig(level=getattr(logging, level, logging.INFO), format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    port = int(os.environ.get("PORT", "8099"))
    server = make_server("0.0.0.0", port)
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(0))  # Supervisor stops apps with SIGTERM
    LOG.info("Cell Counter serving %d files on port %d", len(Handler.files) - 1, port)
    try:
        server.serve_forever()
    except (KeyboardInterrupt, SystemExit):
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()

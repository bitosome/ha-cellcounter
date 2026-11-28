"""Cell Counter server.

Two audiences on one port:

* Lab users reach the app through the Cloudflared tunnel (public hostname).
  They create an account (username + password) and their keyboard mapping,
  profiles and settings are saved under ``/data``. Counting itself happens in
  the browser; results stay in the browser.
* Home Assistant administrators reach the admin console through ingress (the
  sidebar panel). Ingress requests come from the Supervisor gateway
  ``172.30.32.2`` with ``X-Remote-User-Id``; the user must be an HA admin,
  checked with Home Assistant itself (non-admins can open ingress sessions too).
"""
from __future__ import annotations

import hashlib
import hmac
import ipaddress
import json
import logging
import os
import re
import signal
import sys
from http.cookies import CookieError, SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from accounts import AccountError, Accounts  # noqa: E402
from feedback import FeedbackStore  # noqa: E402
from hass import AdminChecker, HassError  # noqa: E402

LOG = logging.getLogger("cellcounter")
STATIC = os.path.join(os.path.dirname(os.path.abspath(__file__)), "static")
OPTIONS = "/data/options.json"
INGRESS_GATEWAY = "172.30.32.2"
COOKIE = "cc_session"
MAX_BODY = 1_100_000
ADMIN_FILES = {"/admin.html", "/admin.js"}
USER_PATH = re.compile(r"^/admin/api/users/([0-9a-f]{32})(/password|/sessions)?$")
FEEDBACK_PATH = re.compile(r"^/admin/api/feedback/([0-9a-f]{32})$")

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

DEFAULT_OPTIONS = {
    "allow_signup": True,
    "signup_code": "",
    "max_users": 100,
    "session_days": 30,
    "public_url": "https://cellcounter.bitosome.eu",
    "log_level": "info",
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
    return files


class ApiError(Exception):
    def __init__(self, message: str, status: int = 400):
        super().__init__(message)
        self.status = status


class Handler(BaseHTTPRequestHandler):
    server_version = "CellCounter"
    sys_version = ""
    protocol_version = "HTTP/1.1"
    files: dict[str, tuple[bytes, str, str]] = {}
    accounts: Accounts = None  # set in make_server
    feedback: FeedbackStore = None
    admin: AdminChecker = None
    options: dict = dict(DEFAULT_OPTIONS)
    gateway = INGRESS_GATEWAY

    # ------------------------------------------------------------ plumbing

    def handle(self):
        try:
            super().handle()
        except (ConnectionResetError, BrokenPipeError, TimeoutError):
            pass

    def log_message(self, fmt, *args):
        LOG.debug("%s %s", self.client_address[0], fmt % args)

    @property
    def via_ingress(self) -> bool:
        return self.client_address[0] == self.gateway

    def client_ip(self) -> str:
        if not self.via_ingress:
            cf = (self.headers.get("CF-Connecting-IP") or "").strip()
            try:
                return str(ipaddress.ip_address(cf))
            except ValueError:
                pass
        return self.client_address[0]

    def _headers(self, status: int, ctype: str, length: int, extra: dict[str, str] | None = None):
        self.send_response(status)
        for k, v in HEADERS.items():
            self.send_header(k, v)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(length))
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()

    def _send(self, status: int, body: bytes, ctype: str, extra: dict[str, str] | None = None, head=False):
        self._headers(status, ctype, len(body), extra)
        if not head and body:
            self.wfile.write(body)

    def _json(self, status: int, obj: object, cookie: str | None = None, head=False):
        extra = {"Cache-Control": "no-store"}
        if cookie is not None:
            extra["Set-Cookie"] = cookie
        self._send(status, json.dumps(obj).encode(), "application/json; charset=utf-8", extra, head)

    def _body(self) -> dict:
        try:
            length = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            raise ApiError("Bad length.")
        if length > MAX_BODY:
            raise ApiError("Request too large.", 413)
        raw = self.rfile.read(length) if length else b""
        try:
            data = json.loads(raw or b"{}")
        except ValueError:
            raise ApiError("Invalid JSON.")
        if not isinstance(data, dict):
            raise ApiError("Expected an object.")
        return data

    def _require_app_request(self):
        """CSRF guard for changes: a custom header cannot be sent cross-site without CORS, which is never allowed."""
        if self.headers.get("X-Requested-With") != "cellcounter":
            raise ApiError("Missing request header.", 403)
        ctype = (self.headers.get("Content-Type") or "").split(";")[0].strip()
        if self.command in ("POST", "PUT") and ctype != "application/json":
            raise ApiError("Expected JSON.", 415)

    def _token(self) -> str | None:
        raw = self.headers.get("Cookie")
        if not raw:
            return None
        try:
            jar = SimpleCookie(raw)
        except CookieError:
            return None
        morsel = jar.get(COOKIE)
        return morsel.value if morsel else None

    def _cookie(self, token: str, max_age: int) -> str:
        secure = "; Secure" if (self.headers.get("X-Forwarded-Proto") or "").lower() == "https" else ""
        return f"{COOKIE}={token}; Path=/; Max-Age={max_age}; HttpOnly; SameSite=Strict{secure}"

    def _user(self) -> dict:
        user = self.accounts.session_user(self._token())
        if not user:
            raise ApiError("Not signed in.", 401)
        return user

    def _require_admin(self) -> str:
        if not self.via_ingress:
            raise ApiError("Not found.", 404)
        uid = self.headers.get("X-Remote-User-Id") or ""
        try:
            ok = self.admin.is_admin(uid)
        except (HassError, OSError, ValueError) as err:
            LOG.warning("Admin check failed: %s", err)
            raise ApiError("Could not confirm administrator rights with Home Assistant. Try again shortly.", 503)
        if not ok:
            raise ApiError("Only Home Assistant administrators can manage Cell Counter users.", 403)
        return self.headers.get("X-Remote-User-Display-Name") or self.headers.get("X-Remote-User-Name") or "admin"

    # ------------------------------------------------------------ routing

    def _dispatch(self, head: bool = False):
        path = urlsplit(self.path).path
        try:
            if path.startswith("/api/"):
                self._api(path)
            elif path.startswith("/admin/api/"):
                self._admin_api(path)
            elif self.command in ("GET", "HEAD"):
                self._static(path, head)
            else:
                raise ApiError("Method not allowed.", 405)
        except ApiError as err:
            self._json(err.status, {"error": str(err)}, head=head)
        except AccountError as err:
            self._json(err.status, {"error": str(err)}, head=head)
        except Exception:  # noqa: BLE001 - never leak a traceback to the client
            LOG.exception("Request failed: %s %s", self.command, path)
            self._json(500, {"error": "Server error."}, head=head)

    def _static(self, path: str, head: bool):
        if path == "/health":
            self._send(200, b"ok\n", "text/plain; charset=utf-8", {"Cache-Control": "no-store"}, head)
            return
        if path == "/":
            path = "/admin.html" if self.via_ingress else "/index.html"
        if path in ADMIN_FILES and not self.via_ingress:
            path = "/404"
        entry = self.files.get(path)
        if entry is None:
            self._send(404, b"Not found\n", "text/plain; charset=utf-8", {"Cache-Control": "no-store"}, head)
            return
        body, ctype, etag = entry
        extra = {"ETag": etag, "Cache-Control": "no-cache"}
        if etag in [t.strip() for t in self.headers.get("If-None-Match", "").split(",")]:
            self._headers(304, ctype, 0, extra)
            return
        self._send(200, body, ctype, extra, head)

    def _api(self, path: str):
        o = self.options
        method = self.command
        if method == "GET" and path == "/api/config":
            self._json(200, {"signup": bool(o["allow_signup"]), "codeRequired": bool(o["signup_code"])})
            return
        if method == "GET" and path == "/api/me":
            user = self._user()
            self._json(200, {"username": user["username"], "created": user["created"]})
            return
        if method == "GET" and path == "/api/data":
            data, updated = self.accounts.get_data(self._user()["id"])
            self._json(200, {"data": data, "updated": updated})
            return
        if method not in ("POST", "PUT"):
            raise ApiError("Not found.", 404)
        self._require_app_request()
        body = self._body()
        ip = self.client_ip()
        if path == "/api/register" and method == "POST":
            if not o["allow_signup"]:
                raise ApiError("Creating accounts is turned off. Ask the administrator.", 403)
            wait = self.accounts.register_ip.blocked(ip)
            if wait:
                raise ApiError(f"Too many new accounts from this address. Try again in {max(1, wait // 60)} min.", 429)
            if o["signup_code"] and not hmac.compare_digest(str(body.get("code") or "").encode(), str(o["signup_code"]).encode()):
                self.accounts.register_ip.add(ip)
                raise ApiError("Wrong lab code.", 403)
            user = self.accounts.register(body.get("username"), body.get("password"))
            self.accounts.register_ip.add(ip)
            LOG.info("Account created: %s", user["username"])
            token = self.accounts.create_session(user["id"], self.headers.get("User-Agent", ""))
            self._json(201, {"username": user["username"]}, self._cookie(token, self.accounts.session_seconds))
        elif path == "/api/login" and method == "POST":
            user = self.accounts.authenticate(body.get("username"), body.get("password"), ip)
            token = self.accounts.create_session(user["id"], self.headers.get("User-Agent", ""))
            self._json(200, {"username": user["username"]}, self._cookie(token, self.accounts.session_seconds))
        elif path == "/api/logout" and method == "POST":
            self.accounts.revoke(self._token())
            self._json(200, {"ok": True}, self._cookie("", 0))
        elif path == "/api/password" and method == "POST":
            user = self._user()
            self.accounts.change_password(user["id"], body.get("current"), body.get("password"))
            self.accounts.revoke_all(user["id"])
            token = self.accounts.create_session(user["id"], self.headers.get("User-Agent", ""))
            self._json(200, {"ok": True}, self._cookie(token, self.accounts.session_seconds))
        elif path == "/api/feedback" and method == "POST":
            item = self.feedback.add(self._user(), body.get("message"), body.get("context"))
            LOG.info("Feedback from %s (%d characters)", item["user"], len(item["message"]))
            self._json(201, {"ok": True})
        elif path == "/api/data" and method == "PUT":
            updated = self.accounts.put_data(self._user()["id"], body)
            self._json(200, {"updated": updated})
        else:
            raise ApiError("Not found.", 404)

    def _admin_api(self, path: str):
        admin_name = self._require_admin()
        method = self.command
        if method == "GET" and path == "/admin/api/overview":
            o = self.options
            self._json(200, {
                "admin": admin_name, "users": self.accounts.list_summaries(), "feedbackOpen": self.feedback.open_count(),
                "options": {"allowSignup": bool(o["allow_signup"]), "codeRequired": bool(o["signup_code"]),
                            "maxUsers": o["max_users"], "sessionDays": o["session_days"], "publicUrl": o["public_url"]},
            })
            return
        if method == "GET" and path == "/admin/api/feedback":
            self._json(200, {"items": self.feedback.list()})
            return
        fm = FEEDBACK_PATH.match(path)
        if fm:
            self._require_app_request()
            if method == "POST":
                self._json(200, self.feedback.set_status(fm.group(1), self._body().get("status")))
            elif method == "DELETE":
                self.feedback.delete(fm.group(1))
                self._json(200, {"ok": True})
            else:
                raise ApiError("Not found.", 404)
            return
        m = USER_PATH.match(path)
        if not m:
            raise ApiError("Not found.", 404)
        uid, sub = m.group(1), m.group(2)
        if method == "GET" and not sub:
            self._json(200, self.accounts.detail(uid))
            return
        self._require_app_request()
        if method == "DELETE" and not sub:
            name = self.accounts.users.get(uid, {}).get("username")
            self.accounts.delete(uid)
            LOG.info("Account %s deleted by %s", name, admin_name)
            self._json(200, {"ok": True})
        elif method == "POST" and sub == "/password":
            self.accounts.set_password(uid, self._body().get("password"))
            LOG.info("Password of %s reset by %s", self.accounts.users[uid]["username"], admin_name)
            self._json(200, {"ok": True})
        elif method == "DELETE" and sub == "/sessions":
            n = self.accounts.revoke_all(uid)
            self._json(200, {"revoked": n})
        else:
            raise ApiError("Not found.", 404)

    def do_GET(self):  # noqa: N802
        self._dispatch()

    def do_HEAD(self):  # noqa: N802
        self._dispatch(head=True)

    def do_POST(self):  # noqa: N802
        self._dispatch()

    def do_PUT(self):  # noqa: N802
        self._dispatch()

    def do_DELETE(self):  # noqa: N802
        self._dispatch()


def read_options(path: str = OPTIONS) -> dict:
    opts = dict(DEFAULT_OPTIONS)
    try:
        with open(path, encoding="utf-8") as handle:
            data = json.load(handle)
        if isinstance(data, dict):
            opts.update({k: v for k, v in data.items() if k in DEFAULT_OPTIONS and v is not None})
    except (OSError, ValueError):
        pass
    opts["signup_code"] = str(opts.get("signup_code") or "")
    return opts


def make_server(host: str, port: int, data_dir: str, options: dict | None = None, admin: AdminChecker | None = None,
                gateway: str = INGRESS_GATEWAY, accounts: Accounts | None = None,
                feedback: FeedbackStore | None = None) -> ThreadingHTTPServer:
    opts = {**DEFAULT_OPTIONS, **(options or {})}

    class Bound(Handler):
        pass

    Bound.files = load_files()
    Bound.options = opts
    Bound.accounts = accounts or Accounts(data_dir, session_days=int(opts["session_days"]), max_users=int(opts["max_users"]))
    Bound.feedback = feedback or FeedbackStore(data_dir)
    Bound.admin = admin or AdminChecker()
    Bound.gateway = gateway
    server = ThreadingHTTPServer((host, port), Bound)
    server.daemon_threads = True
    return server


def main() -> None:
    opts = read_options()
    level = str(opts.get("log_level", "info")).upper()
    logging.basicConfig(level=getattr(logging, level, logging.INFO), format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    port = int(os.environ.get("PORT", "8099"))
    data_dir = os.environ.get("CELLCOUNTER_DATA", "/data")
    server = make_server("0.0.0.0", port, data_dir, opts)
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(0))  # Supervisor stops apps with SIGTERM
    LOG.info("Cell Counter on port %d: %d accounts, sign-up %s%s", port, len(server.RequestHandlerClass.accounts.users),
             "on" if opts["allow_signup"] else "off", " (lab code required)" if opts["signup_code"] else "")
    if opts["allow_signup"] and not opts["signup_code"]:
        LOG.warning("Anyone who can reach the public address can create an account. Set signup_code to restrict it.")
    try:
        server.serve_forever()
    except (KeyboardInterrupt, SystemExit):
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()

"""User accounts, sessions and per-user saved data.

Storage is plain JSON under ``/data``: one file per user plus one sessions
file. Every write goes to a temporary file that is then renamed over the old
one, so a file is always complete, including while Home Assistant takes a hot
backup. Passwords are hashed with scrypt; session tokens are stored only as
SHA-256 hashes.
"""
from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import threading
import time
import uuid

USERNAME_RE = re.compile(r"^[a-z0-9][a-z0-9._-]{2,31}$")
PASSWORD_MIN = 8
PASSWORD_MAX = 128
DATA_MAX_BYTES = 512 * 1024
SCRYPT = {"n": 2 ** 14, "r": 8, "p": 1}


class AccountError(Exception):
    def __init__(self, message: str, status: int = 400):
        super().__init__(message)
        self.status = status


def now() -> int:
    return int(time.time())


def hash_password(password: str) -> str:
    salt = os.urandom(16)
    digest = hashlib.scrypt(password.encode(), salt=salt, n=SCRYPT["n"], r=SCRYPT["r"], p=SCRYPT["p"], dklen=32)
    b64 = lambda b: base64.b64encode(b).decode()  # noqa: E731
    return f"scrypt${SCRYPT['n']}${SCRYPT['r']}${SCRYPT['p']}${b64(salt)}${b64(digest)}"


def verify_password(password: str, stored: str) -> bool:
    try:
        kind, n, r, p, salt, digest = stored.split("$")
        if kind != "scrypt":
            return False
        got = hashlib.scrypt(password.encode(), salt=base64.b64decode(salt), n=int(n), r=int(r), p=int(p), dklen=32)
        return hmac.compare_digest(got, base64.b64decode(digest))
    except (ValueError, TypeError):
        return False


# Used to spend the same time on unknown usernames as on wrong passwords.
_DUMMY_HASH = hash_password(secrets.token_urlsafe(16))


def normalize_username(name: object) -> str:
    return str(name or "").strip().lower()


def check_new_password(password: object) -> str:
    if not isinstance(password, str) or not (PASSWORD_MIN <= len(password) <= PASSWORD_MAX):
        raise AccountError(f"The password must be {PASSWORD_MIN} to {PASSWORD_MAX} characters long.")
    return password


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def _write_json(path: str, obj: object) -> None:
    tmp = f"{path}.{os.getpid()}.{threading.get_ident()}.tmp"
    with open(tmp, "w", encoding="utf-8") as handle:
        json.dump(obj, handle, separators=(",", ":"))
        handle.flush()
        os.fsync(handle.fileno())
    os.replace(tmp, path)
    try:
        os.chmod(path, 0o600)
    except OSError:
        pass


class Throttle:
    """Counts failures per key in a sliding window."""

    def __init__(self, limit: int, window: float):
        self.limit = limit
        self.window = window
        self.hits: dict[str, list[float]] = {}
        self.lock = threading.Lock()

    def _recent(self, key: str, t: float) -> list[float]:
        hits = [h for h in self.hits.get(key, []) if t - h < self.window]
        if hits:
            self.hits[key] = hits
        else:
            self.hits.pop(key, None)
        return hits

    def blocked(self, key: str) -> int:
        """Seconds until the key may try again, or 0."""
        with self.lock:
            t = time.monotonic()
            hits = self._recent(key, t)
            if len(hits) < self.limit:
                return 0
            return max(1, int(self.window - (t - hits[0])))

    def add(self, key: str) -> None:
        with self.lock:
            t = time.monotonic()
            self.hits[key] = self._recent(key, t) + [t]
            if len(self.hits) > 10000:  # bound memory under a flood
                for k in list(self.hits)[:5000]:
                    self.hits.pop(k, None)

    def clear(self, key: str) -> None:
        with self.lock:
            self.hits.pop(key, None)


class Accounts:
    def __init__(self, root: str, session_days: int = 30, max_users: int = 100):
        self.root = root
        self.users_dir = os.path.join(root, "users")
        self.sessions_path = os.path.join(root, "sessions.json")
        os.makedirs(self.users_dir, mode=0o700, exist_ok=True)
        self.session_seconds = session_days * 86400
        self.max_users = max_users
        self.lock = threading.RLock()
        self.users: dict[str, dict] = {}
        self.sessions: dict[str, dict] = {}
        self.login_fail_ip = Throttle(20, 900)
        self.login_fail_user = Throttle(8, 900)
        self.register_ip = Throttle(5, 3600)
        self._load()

    # ------------------------------------------------------------ persistence

    def _load(self) -> None:
        for name in os.listdir(self.users_dir):
            if not name.endswith(".json"):
                continue
            try:
                with open(os.path.join(self.users_dir, name), encoding="utf-8") as handle:
                    user = json.load(handle)
                if isinstance(user, dict) and user.get("id") and user.get("username"):
                    self.users[user["id"]] = user
            except (OSError, ValueError):
                continue
        try:
            with open(self.sessions_path, encoding="utf-8") as handle:
                data = json.load(handle)
            if isinstance(data, dict):
                self.sessions = {k: v for k, v in data.items() if isinstance(v, dict) and v.get("user") in self.users}
        except (OSError, ValueError):
            self.sessions = {}
        self._prune_sessions()

    def _save_user(self, user: dict) -> None:
        _write_json(os.path.join(self.users_dir, f"{user['id']}.json"), user)

    def _save_sessions(self) -> None:
        _write_json(self.sessions_path, self.sessions)

    def _prune_sessions(self) -> None:
        t = now()
        stale = [k for k, s in self.sessions.items() if s.get("expires", 0) < t or s.get("user") not in self.users]
        for k in stale:
            del self.sessions[k]
        if stale:
            self._save_sessions()

    # ------------------------------------------------------------ users

    def find(self, username: str) -> dict | None:
        username = normalize_username(username)
        return next((u for u in self.users.values() if u["username"] == username), None)

    def register(self, username: object, password: object) -> dict:
        name = normalize_username(username)
        if not USERNAME_RE.match(name):
            raise AccountError("Usernames are 3–32 characters: letters, digits, dot, dash or underscore, starting with a letter or digit.")
        pw = check_new_password(password)
        pw_hash = hash_password(pw)
        with self.lock:
            if self.find(name):
                raise AccountError("That username is taken.", 409)
            if len(self.users) >= self.max_users:
                raise AccountError("No more accounts can be created. Ask the administrator.", 403)
            user = {
                "id": uuid.uuid4().hex, "username": name, "password": pw_hash,
                "created": now(), "lastLogin": None, "data": None, "dataUpdated": None,
            }
            self.users[user["id"]] = user
            self._save_user(user)
            return user

    def authenticate(self, username: object, password: object, ip: str) -> dict:
        name = normalize_username(username)
        wait = max(self.login_fail_ip.blocked(ip), self.login_fail_user.blocked(name))
        if wait:
            raise AccountError(f"Too many failed sign-ins. Try again in {max(1, wait // 60)} min.", 429)
        user = self.find(name)
        ok = verify_password(str(password or ""), user["password"] if user else _DUMMY_HASH)
        if not (user and ok):
            self.login_fail_ip.add(ip)
            self.login_fail_user.add(name)
            raise AccountError("Wrong username or password.", 401)
        self.login_fail_user.clear(name)
        with self.lock:
            user["lastLogin"] = now()
            self._save_user(user)
        return user

    def change_password(self, user_id: str, current: object, new: object) -> None:
        with self.lock:
            user = self.users.get(user_id)
            if not user:
                raise AccountError("Not signed in.", 401)
            if not verify_password(str(current or ""), user["password"]):
                raise AccountError("The current password is wrong.", 403)
            user["password"] = hash_password(check_new_password(new))
            self._save_user(user)

    def set_password(self, user_id: str, new: object) -> None:
        """Administrator reset; signs the user out everywhere."""
        with self.lock:
            user = self.users.get(user_id)
            if not user:
                raise AccountError("No such user.", 404)
            user["password"] = hash_password(check_new_password(new))
            self._save_user(user)
            self.revoke_all(user_id)

    def delete(self, user_id: str) -> None:
        with self.lock:
            user = self.users.pop(user_id, None)
            if not user:
                raise AccountError("No such user.", 404)
            try:
                os.remove(os.path.join(self.users_dir, f"{user_id}.json"))
            except FileNotFoundError:
                pass
            self.revoke_all(user_id)

    def get_data(self, user_id: str) -> tuple[object, int | None]:
        user = self.users.get(user_id)
        if not user:
            raise AccountError("Not signed in.", 401)
        return user.get("data"), user.get("dataUpdated")

    def put_data(self, user_id: str, data: object) -> int:
        if not isinstance(data, dict) or not isinstance(data.get("profiles"), list) or not isinstance(data.get("settings"), dict):
            raise AccountError("Expected profiles and settings.")
        size = len(json.dumps(data, separators=(",", ":")))
        if size > DATA_MAX_BYTES:
            raise AccountError(f"Saved settings are too large ({size // 1024} KB, limit {DATA_MAX_BYTES // 1024} KB).", 413)
        with self.lock:
            user = self.users.get(user_id)
            if not user:
                raise AccountError("Not signed in.", 401)
            user["data"] = {"profiles": data["profiles"], "settings": data["settings"]}
            user["dataUpdated"] = now()
            self._save_user(user)
            return user["dataUpdated"]

    # ------------------------------------------------------------ sessions

    def create_session(self, user_id: str, user_agent: str = "") -> str:
        token = secrets.token_urlsafe(32)
        t = now()
        with self.lock:
            self._prune_sessions()
            self.sessions[token_hash(token)] = {
                "user": user_id, "created": t, "seen": t, "expires": t + self.session_seconds,
                "agent": (user_agent or "")[:160],
            }
            self._save_sessions()
        return token

    def session_user(self, token: str | None) -> dict | None:
        if not token or len(token) > 200:
            return None
        key = token_hash(token)
        with self.lock:
            s = self.sessions.get(key)
            if not s:
                return None
            t = now()
            if s["expires"] < t or s["user"] not in self.users:
                del self.sessions[key]
                self._save_sessions()
                return None
            if t - s["seen"] > 3600:  # sliding expiry, written at most hourly
                s["seen"] = t
                s["expires"] = t + self.session_seconds
                self._save_sessions()
            return self.users[s["user"]]

    def revoke(self, token: str | None) -> None:
        if not token:
            return
        with self.lock:
            if self.sessions.pop(token_hash(token), None):
                self._save_sessions()

    def revoke_all(self, user_id: str) -> int:
        with self.lock:
            keys = [k for k, s in self.sessions.items() if s.get("user") == user_id]
            for k in keys:
                del self.sessions[k]
            if keys:
                self._save_sessions()
            return len(keys)

    # ------------------------------------------------------------ admin views

    def summary(self, user: dict) -> dict:
        data = user.get("data") or {}
        profiles = data.get("profiles") if isinstance(data, dict) else None
        t = now()
        return {
            "id": user["id"], "username": user["username"], "created": user["created"],
            "lastLogin": user.get("lastLogin"), "dataUpdated": user.get("dataUpdated"),
            "profiles": len(profiles) if isinstance(profiles, list) else 0,
            "sessions": sum(1 for s in self.sessions.values() if s.get("user") == user["id"] and s.get("expires", 0) > t),
            "dataBytes": len(json.dumps(user.get("data"), separators=(",", ":"))) if user.get("data") else 0,
        }

    def list_summaries(self) -> list[dict]:
        with self.lock:
            return sorted((self.summary(u) for u in self.users.values()), key=lambda s: s["username"])

    def detail(self, user_id: str) -> dict:
        with self.lock:
            user = self.users.get(user_id)
            if not user:
                raise AccountError("No such user.", 404)
            return {**self.summary(user), "data": user.get("data")}

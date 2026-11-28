"""Minimal Home Assistant WebSocket client (standard library only).

Used for one thing: checking that the Home Assistant user behind an ingress
request is an administrator, so the admin console is not open to every HA user
(non-admin users can open ingress sessions too). Requires ``homeassistant_api``.
"""
from __future__ import annotations

import base64
import json
import os
import socket
import struct
import threading
import time

HOST = "supervisor"
PATH = "/core/websocket"


class HassError(Exception):
    pass


class _Conn:
    def __init__(self, sock: socket.socket, buffered: bytes):
        self.sock = sock
        self.buf = buffered

    def _read(self, n: int) -> bytes:
        while len(self.buf) < n:
            chunk = self.sock.recv(65536)
            if not chunk:
                raise HassError("connection closed")
            self.buf += chunk
        out, self.buf = self.buf[:n], self.buf[n:]
        return out

    def _frame(self) -> tuple[int, bool, bytes]:
        b1, b2 = self._read(2)
        fin, opcode = bool(b1 & 0x80), b1 & 0x0F
        length = b2 & 0x7F
        if length == 126:
            length = struct.unpack("!H", self._read(2))[0]
        elif length == 127:
            length = struct.unpack("!Q", self._read(8))[0]
        if length > 32 * 1024 * 1024:
            raise HassError("frame too large")
        mask = self._read(4) if b2 & 0x80 else None
        data = self._read(length)
        if mask:
            data = bytes(c ^ mask[i % 4] for i, c in enumerate(data))
        return opcode, fin, data

    def send_raw(self, opcode: int, payload: bytes) -> None:
        head = bytes([0x80 | opcode])
        n = len(payload)
        if n < 126:
            head += bytes([0x80 | n])
        elif n < 65536:
            head += bytes([0x80 | 126]) + struct.pack("!H", n)
        else:
            head += bytes([0x80 | 127]) + struct.pack("!Q", n)
        mask = os.urandom(4)
        self.sock.sendall(head + mask + bytes(c ^ mask[i % 4] for i, c in enumerate(payload)))

    def send(self, obj: dict) -> None:
        self.send_raw(0x1, json.dumps(obj).encode())

    def recv(self) -> dict:
        parts: list[bytes] = []
        while True:
            opcode, fin, data = self._frame()
            if opcode == 0x9:  # ping
                self.send_raw(0xA, data)
                continue
            if opcode == 0x8:
                raise HassError("closed by server")
            if opcode in (0x1, 0x0):
                parts.append(data)
                if fin:
                    return json.loads(b"".join(parts))


def call(msg_type: str, token: str | None = None, host: str = HOST, port: int = 80, timeout: float = 10.0, **fields) -> object:
    """Open a connection, authenticate, run one command and return its result."""
    token = token or os.environ.get("SUPERVISOR_TOKEN")
    if not token:
        raise HassError("no SUPERVISOR_TOKEN")
    sock = socket.create_connection((host, port), timeout=timeout)
    try:
        key = base64.b64encode(os.urandom(16)).decode()
        sock.sendall((f"GET {PATH} HTTP/1.1\r\nHost: {host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
                      f"Sec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n").encode())
        resp = b""
        while b"\r\n\r\n" not in resp:
            chunk = sock.recv(4096)
            if not chunk:
                raise HassError("no handshake response")
            resp += chunk
            if len(resp) > 65536:
                raise HassError("bad handshake")
        head, rest = resp.split(b"\r\n\r\n", 1)
        if b" 101 " not in head.split(b"\r\n", 1)[0]:
            raise HassError("websocket upgrade refused")
        conn = _Conn(sock, rest)
        if conn.recv().get("type") != "auth_required":
            raise HassError("unexpected greeting")
        conn.send({"type": "auth", "access_token": token})
        if conn.recv().get("type") != "auth_ok":
            raise HassError("authentication failed")
        conn.send({"id": 1, "type": msg_type, **fields})
        while True:
            msg = conn.recv()
            if msg.get("id") == 1 and msg.get("type") == "result":
                if not msg.get("success"):
                    raise HassError(str(msg.get("error")))
                return msg.get("result")
    finally:
        try:
            sock.close()
        except OSError:
            pass


def is_admin_user(u: dict) -> bool:
    """Active, non-system user that is an administrator (field names vary between Core versions)."""
    if not u.get("is_active", True) or u.get("system_generated"):
        return False
    return bool(u.get("is_admin") or u.get("is_owner") or "system-admin" in (u.get("group_ids") or []))


class AdminChecker:
    """Caches the set of active Home Assistant administrator user ids."""

    def __init__(self, ttl: float = 60.0, fetch=None):
        self.ttl = ttl
        self.fetch = fetch or (lambda: call("config/auth/list"))
        self._ids: set[str] = set()
        self._at = 0.0
        self._lock = threading.Lock()

    def is_admin(self, user_id: str) -> bool:
        if not user_id:
            return False
        with self._lock:
            now = time.monotonic()
            if now - self._at > self.ttl or (user_id not in self._ids and now - self._at > 5):
                users = self.fetch()
                self._ids = {u["id"] for u in users if is_admin_user(u)}
                self._at = now
            return user_id in self._ids

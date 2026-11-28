"""Feedback messages from lab users, read by the administrator in the admin console.

Stored in one JSON file under ``/data``, written atomically (see accounts._write_json).
"""
from __future__ import annotations

import json
import os
import threading
import uuid

from accounts import AccountError, Throttle, _write_json, now

MESSAGE_MIN = 3
MESSAGE_MAX = 4000
KEEP_MAX = 1000
STATUSES = ("open", "done")


class FeedbackStore:
    def __init__(self, root: str):
        self.path = os.path.join(root, "feedback.json")
        self.lock = threading.Lock()
        self.items: list[dict] = []
        self.per_user = Throttle(10, 3600)
        try:
            with open(self.path, encoding="utf-8") as handle:
                data = json.load(handle)
            if isinstance(data, list):
                self.items = [x for x in data if isinstance(x, dict) and x.get("id")]
        except (OSError, ValueError):
            self.items = []

    def _save(self) -> None:
        _write_json(self.path, self.items)

    def add(self, user: dict, message: object, context: object = None) -> dict:
        text = str(message or "").strip()
        if not (MESSAGE_MIN <= len(text) <= MESSAGE_MAX):
            raise AccountError(f"Feedback must be {MESSAGE_MIN} to {MESSAGE_MAX} characters.")
        wait = self.per_user.blocked(user["id"])
        if wait:
            raise AccountError(f"Thanks — that is a lot of feedback. Try again in {max(1, wait // 60)} min.", 429)
        ctx = context if isinstance(context, dict) else {}
        clean_ctx = {k: str(ctx[k])[:80] for k in ("view", "profile", "lang", "version") if k in ctx and ctx[k] is not None}
        item = {
            "id": uuid.uuid4().hex, "userId": user["id"], "user": user["username"], "created": now(),
            "message": text, "context": clean_ctx, "status": "open",
        }
        with self.lock:
            self.items.append(item)
            if len(self.items) > KEEP_MAX:
                done = [x for x in self.items if x.get("status") == "done"]
                drop = {x["id"] for x in done[: len(self.items) - KEEP_MAX]}
                self.items = [x for x in self.items if x["id"] not in drop][-KEEP_MAX:]
            self._save()
        self.per_user.add(user["id"])
        return item

    def list(self) -> list[dict]:
        with self.lock:
            return sorted(self.items, key=lambda x: x.get("created", 0), reverse=True)

    def open_count(self) -> int:
        with self.lock:
            return sum(1 for x in self.items if x.get("status") == "open")

    def set_status(self, item_id: str, status: object) -> dict:
        if status not in STATUSES:
            raise AccountError("Status must be open or done.")
        with self.lock:
            item = next((x for x in self.items if x["id"] == item_id), None)
            if not item:
                raise AccountError("No such feedback.", 404)
            item["status"] = status
            self._save()
            return item

    def delete(self, item_id: str) -> None:
        with self.lock:
            before = len(self.items)
            self.items = [x for x in self.items if x["id"] != item_id]
            if len(self.items) == before:
                raise AccountError("No such feedback.", 404)
            self._save()

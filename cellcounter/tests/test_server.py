import json
import os
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "app"))
import accounts  # noqa: E402
import server  # noqa: E402
from hass import AdminChecker, HassError, is_admin_user  # noqa: E402

# Faster hashing for tests only.
accounts.SCRYPT = {"n": 2 ** 10, "r": 8, "p": 1}

APP = {"X-Requested-With": "cellcounter", "Content-Type": "application/json"}


class Client:
    def __init__(self, base):
        self.base = base
        self.cookie = None

    def req(self, path, method="GET", body=None, headers=None):
        h = dict(headers if headers is not None else (APP if method != "GET" else {}))
        if self.cookie:
            h["Cookie"] = self.cookie
        data = json.dumps(body).encode() if body is not None else None
        r = urllib.request.Request(self.base + path, data=data, method=method, headers=h)
        try:
            with urllib.request.urlopen(r) as resp:
                status, hdrs, raw = resp.status, resp.headers, resp.read()
        except urllib.error.HTTPError as e:
            status, hdrs, raw = e.code, e.headers, e.read()
        sc = hdrs.get("Set-Cookie")
        if sc:
            val = sc.split(";")[0]
            self.cookie = None if val.endswith("=") else val
        try:
            payload = json.loads(raw) if raw else None
        except ValueError:
            payload = raw
        return status, hdrs, payload


def start(data_dir, gateway, options=None, admin=None, store=None, fb=None):
    httpd = server.make_server("127.0.0.1", 0, data_dir, options or {}, admin, gateway, store, fb)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f"http://127.0.0.1:{httpd.server_address[1]}"


class ServerTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.admin_ok = True
        self.ha_down = False

        def fetch():
            if self.ha_down:
                raise HassError("down")
            return [{"id": "haadmin", "is_active": True, "group_ids": ["system-admin"] if self.admin_ok else ["system-users"]},
                    {"id": "plain", "is_active": True, "group_ids": ["system-users"]}]

        self.checker = AdminChecker(ttl=0, fetch=fetch)
        self.pub, self.pub_url = start(self.tmp.name, "10.255.255.1")  # never matches: public side
        self.ing, self.ing_url = start(self.tmp.name, "127.0.0.1", admin=self.checker, store=self.pub.RequestHandlerClass.accounts, fb=self.pub.RequestHandlerClass.feedback)

    def tearDown(self):
        for s in (self.pub, self.ing):
            s.shutdown()
            s.server_close()
        self.tmp.cleanup()

    def admin(self, uid="haadmin"):
        c = Client(self.ing_url)
        orig = c.req

        def req(path, method="GET", body=None, headers=None):
            h = dict(headers if headers is not None else (APP if method != "GET" else {}))
            h["X-Remote-User-Id"] = uid
            return orig(path, method, body, h)
        c.req = req
        return c

    def test_static_and_headers(self):
        status, headers, body = Client(self.pub_url).req("/")
        self.assertEqual(status, 200)
        self.assertIn(b"Cell Counter", body)
        self.assertIn("default-src 'none'", headers["Content-Security-Policy"])
        self.assertEqual(Client(self.pub_url).req("/admin.html")[0], 404)
        self.assertEqual(Client(self.pub_url).req("/../server.py")[0], 404)
        self.assertEqual(Client(self.pub_url).req("/health")[2], b"ok\n")
        _, h, _ = Client(self.pub_url).req("/core.js")
        self.assertEqual(Client(self.pub_url).req("/core.js", headers={"If-None-Match": h["ETag"]})[0], 304)
        status, _, body = Client(self.ing_url).req("/")
        self.assertIn(b"admin.js", body)

    def test_register_login_data_logout(self):
        c = Client(self.pub_url)
        self.assertEqual(c.req("/api/register", "POST", {"username": "anna", "password": "secret123"}, headers={"Content-Type": "application/json"})[0], 403)
        status, hdrs, body = c.req("/api/register", "POST", {"username": "Anna", "password": "secret123"})
        self.assertEqual((status, body["username"]), (201, "anna"))
        self.assertIn("HttpOnly", hdrs["Set-Cookie"])
        self.assertIn("SameSite=Strict", hdrs["Set-Cookie"])
        self.assertEqual(c.req("/api/me")[2]["username"], "anna")
        self.assertEqual(c.req("/api/data")[2]["data"], None)
        data = {"profiles": [{"id": "p", "name": "Mine", "cells": []}], "settings": {"volume": 0.5}}
        self.assertEqual(c.req("/api/data", "PUT", data)[0], 200)
        self.assertEqual(c.req("/api/data")[2]["data"], data)
        self.assertEqual(c.req("/api/data", "PUT", {"profiles": "x"})[0], 400)
        self.assertEqual(c.req("/api/data", "PUT", {"profiles": [], "settings": {"x": "a" * 600_000}})[0], 413)
        self.assertEqual(Client(self.pub_url).req("/api/register", "POST", {"username": "anna", "password": "other1234"})[0], 409)
        self.assertEqual(c.req("/api/logout", "POST", {})[0], 200)
        self.assertEqual(c.req("/api/me")[0], 401)
        self.assertEqual(c.req("/api/login", "POST", {"username": "anna", "password": "wrong-pass"})[0], 401)
        self.assertEqual(c.req("/api/login", "POST", {"username": "ANNA", "password": "secret123"})[0], 200)
        self.assertEqual(c.req("/api/data")[2]["data"], data)
        self.assertNotIn("secret123", open(os.path.join(self.tmp.name, "users", os.listdir(os.path.join(self.tmp.name, "users"))[0])).read())

    def test_validation_and_throttling(self):
        c = Client(self.pub_url)
        self.assertEqual(c.req("/api/register", "POST", {"username": "a", "password": "secret123"})[0], 400)
        self.assertEqual(c.req("/api/register", "POST", {"username": "bob", "password": "short"})[0], 400)
        c.req("/api/register", "POST", {"username": "bob", "password": "secret123"})
        codes = [Client(self.pub_url).req("/api/login", "POST", {"username": "bob", "password": f"bad{i}xxxx"})[0] for i in range(9)]
        self.assertEqual(codes[:8], [401] * 8)
        self.assertEqual(codes[8], 429)
        self.assertEqual(Client(self.pub_url).req("/api/login", "POST", {"username": "bob", "password": "secret123"})[0], 429)

    def test_change_password_revokes_other_sessions(self):
        a = Client(self.pub_url)
        a.req("/api/register", "POST", {"username": "carl", "password": "secret123"})
        b = Client(self.pub_url)
        b.req("/api/login", "POST", {"username": "carl", "password": "secret123"})
        self.assertEqual(a.req("/api/password", "POST", {"current": "nope", "password": "newsecret1"})[0], 403)
        self.assertEqual(a.req("/api/password", "POST", {"current": "secret123", "password": "newsecret1"})[0], 200)
        self.assertEqual(a.req("/api/me")[0], 200)
        self.assertEqual(b.req("/api/me")[0], 401)

    def test_admin_console(self):
        u = Client(self.pub_url)
        u.req("/api/register", "POST", {"username": "dora", "password": "secret123"})
        u.req("/api/data", "PUT", {"profiles": [{"name": "WBC"}], "settings": {"volume": 1}})
        # Public side cannot reach the admin API, even with forged ingress headers.
        self.assertEqual(Client(self.pub_url).req("/admin/api/overview", headers={"X-Remote-User-Id": "haadmin"})[0], 404)
        self.assertEqual(self.admin("plain").req("/admin/api/overview")[0], 403)
        self.assertEqual(self.admin("").req("/admin/api/overview")[0], 403)
        st, _, ov = self.admin().req("/admin/api/overview")
        self.assertEqual(st, 200)
        self.assertEqual([x["username"] for x in ov["users"]], ["dora"])
        uid = ov["users"][0]["id"]
        self.assertEqual(ov["users"][0]["sessions"], 1)
        st, _, det = self.admin().req(f"/admin/api/users/{uid}")
        self.assertEqual(det["data"]["settings"], {"volume": 1})
        self.assertNotIn("password", json.dumps(det))
        self.assertEqual(self.admin().req(f"/admin/api/users/{uid}", "DELETE", headers={"X-Remote-User-Id": "haadmin"})[0], 403)
        self.assertEqual(self.admin().req(f"/admin/api/users/{uid}/password", "POST", {"password": "reset12345"})[0], 200)
        self.assertEqual(u.req("/api/me")[0], 401)
        self.assertEqual(Client(self.pub_url).req("/api/login", "POST", {"username": "dora", "password": "reset12345"})[0], 200)
        self.assertEqual(self.admin().req(f"/admin/api/users/{uid}", "DELETE")[0], 200)
        self.assertEqual(self.admin().req("/admin/api/overview")[2]["users"], [])
        self.assertEqual(Client(self.pub_url).req("/api/login", "POST", {"username": "dora", "password": "reset12345"})[0], 401)
        self.ha_down = True
        self.assertEqual(self.admin().req("/admin/api/overview")[0], 503)

    def test_signup_code_and_closed_signup(self):
        tmp = tempfile.TemporaryDirectory()
        s, url = start(tmp.name, "10.255.255.1", {"signup_code": "lab-42"})
        try:
            self.assertTrue(Client(url).req("/api/config")[2]["codeRequired"])
            self.assertEqual(Client(url).req("/api/register", "POST", {"username": "eve", "password": "secret123", "code": "x"})[0], 403)
            self.assertEqual(Client(url).req("/api/register", "POST", {"username": "eve", "password": "secret123", "code": "lab-42"})[0], 201)
        finally:
            s.shutdown(); s.server_close()
        s, url = start(tmp.name, "10.255.255.1", {"allow_signup": False})
        try:
            self.assertEqual(Client(url).req("/api/register", "POST", {"username": "fay", "password": "secret123"})[0], 403)
            self.assertEqual(Client(url).req("/api/login", "POST", {"username": "eve", "password": "secret123"})[0], 200)
        finally:
            s.shutdown(); s.server_close()
            tmp.cleanup()

    def test_persistence_across_restart(self):
        c = Client(self.pub_url)
        c.req("/api/register", "POST", {"username": "gus", "password": "secret123"})
        s, url = start(self.tmp.name, "10.255.255.1")
        try:
            c2 = Client(url)
            c2.cookie = c.cookie
            self.assertEqual(c2.req("/api/me")[2]["username"], "gus")
        finally:
            s.shutdown(); s.server_close()

    def test_feedback(self):
        u = Client(self.pub_url)
        self.assertEqual(u.req("/api/feedback", "POST", {"message": "hello there"})[0], 401)
        u.req("/api/register", "POST", {"username": "hana", "password": "secret123"})
        self.assertEqual(u.req("/api/feedback", "POST", {"message": "x"})[0], 400)
        self.assertEqual(u.req("/api/feedback", "POST", {"message": "Please add every-10 beeps", "context": {"view": "count", "profile": "WBC", "evil": "x"}})[0], 201)
        self.assertEqual(Client(self.pub_url).req("/admin/api/feedback", headers={"X-Remote-User-Id": "haadmin"})[0], 404)
        st, _, data = self.admin().req("/admin/api/feedback")
        self.assertEqual(st, 200)
        item = data["items"][0]
        self.assertEqual((item["user"], item["status"], item["context"]), ("hana", "open", {"view": "count", "profile": "WBC"}))
        self.assertEqual(self.admin().req("/admin/api/overview")[2]["feedbackOpen"], 1)
        self.assertEqual(self.admin().req(f"/admin/api/feedback/{item['id']}", "POST", {"status": "done"})[2]["status"], "done")
        self.assertEqual(self.admin().req("/admin/api/overview")[2]["feedbackOpen"], 0)
        self.assertEqual(self.admin().req(f"/admin/api/feedback/{item['id']}", "POST", {"status": "weird"})[0], 400)
        self.assertEqual(self.admin("plain").req("/admin/api/feedback")[0], 403)
        self.assertEqual(self.admin().req(f"/admin/api/feedback/{item['id']}", "DELETE")[0], 200)
        self.assertEqual(self.admin().req("/admin/api/feedback")[2]["items"], [])
        codes = [u.req("/api/feedback", "POST", {"message": f"note {i}"})[0] for i in range(11)]
        self.assertEqual(codes[-1], 429)

    def test_is_admin_user_variants(self):
        self.assertTrue(is_admin_user({"is_admin": True}))
        self.assertTrue(is_admin_user({"group_ids": ["system-admin"]}))
        self.assertFalse(is_admin_user({"group_ids": ["system-admin"], "system_generated": True}))
        self.assertFalse(is_admin_user({"group_ids": ["system-admin"], "is_active": False}))
        self.assertFalse(is_admin_user({"group_ids": ["system-users"]}))


if __name__ == "__main__":
    unittest.main()

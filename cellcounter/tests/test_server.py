import os
import sys
import threading
import unittest
import urllib.error
import urllib.request

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "app"))
import server  # noqa: E402


class ServerTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.httpd = server.make_server("127.0.0.1", 0)
        cls.base = f"http://127.0.0.1:{cls.httpd.server_address[1]}"
        threading.Thread(target=cls.httpd.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown()
        cls.httpd.server_close()

    def get(self, path, method="GET", headers=None):
        req = urllib.request.Request(self.base + path, method=method, headers=headers or {})
        try:
            with urllib.request.urlopen(req) as r:
                return r.status, dict(r.headers), r.read()
        except urllib.error.HTTPError as e:
            return e.code, dict(e.headers), e.read()

    def test_index_and_headers(self):
        status, headers, body = self.get("/")
        self.assertEqual(status, 200)
        self.assertIn(b"Cell Counter", body)
        self.assertIn("default-src 'none'", headers["Content-Security-Policy"])
        self.assertEqual(headers["X-Content-Type-Options"], "nosniff")
        self.assertEqual(headers["Server"].strip(), "CellCounter")

    def test_assets_types(self):
        for path, ctype in [("/app.js", "text/javascript"), ("/styles.css", "text/css"), ("/manifest.webmanifest", "application/manifest+json")]:
            status, headers, _ = self.get(path)
            self.assertEqual(status, 200, path)
            self.assertTrue(headers["Content-Type"].startswith(ctype), path)

    def test_etag_revalidation(self):
        _, headers, _ = self.get("/core.js")
        status, _, body = self.get("/core.js", headers={"If-None-Match": headers["ETag"]})
        self.assertEqual(status, 304)
        self.assertEqual(body, b"")

    def test_only_known_files(self):
        for path in ["/../server.py", "/%2e%2e/server.py", "/server.py", "/static/app.js", "/nope"]:
            self.assertEqual(self.get(path)[0], 404, path)

    def test_health_head_and_methods(self):
        self.assertEqual(self.get("/health")[2], b"ok\n")
        status, headers, body = self.get("/", method="HEAD")
        self.assertEqual((status, body), (200, b""))
        self.assertGreater(int(headers["Content-Length"]), 0)
        self.assertEqual(self.get("/", method="POST")[0], 405)

    def test_options_missing_file(self):
        self.assertEqual(server.read_options("/nonexistent/options.json"), {})


if __name__ == "__main__":
    unittest.main()

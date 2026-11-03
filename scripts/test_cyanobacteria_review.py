import json
from http.server import ThreadingHTTPServer
from pathlib import Path
import tempfile
import threading
import unittest
from urllib.error import HTTPError
from urllib.request import Request, urlopen

import cyanobacteria_review as review


class ReviewHttpTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.paths = {}
        for key in ("original", "groups", "proposal_a", "proposal_b", "scene", "scope"):
            path = self.root / f"{key}.jpg"
            path.write_bytes(f"asset:{key}".encode())
            self.paths[key] = path
        card = self.root / "card.jpg"
        card.write_bytes(b"asset:card")
        self.paths["cards"] = [card]
        self.item = {
            "job_id": 5, "revision": 2, "image": "sample.jpg", "split": "train",
            "verdict": "suspect", "issues": [{"groups": ["B"], "reason": "边界不确定"}],
            "producer": {"assignments": {"A": 0, "B": 1, "C": 2}, "note": "方案 A"},
            "reviewer": {"assignments": {"A": 0, "B": 2, "C": 2}, "glare_background_groups": ["A"], "note": "方案 B"},
            "assets": self.paths,
        }
        self.calls = []
        self.originals = {
            "human_status": review.pipeline.human_status,
            "human_next": review.pipeline.human_next,
            "human_decide": review.pipeline.human_decide,
            "configure_workers": review.pipeline.configure_workers,
        }
        review.pipeline.human_status = lambda run: {
            "counts": {"pending": 1, "accepted": 2, "re_evaluate": 3},
            "machine_counts": {"pending": 4},
            "settings": {"producer_workers": 0, "reviewer_workers": 2, "max_inflight": 2},
            "total": 6, "reevaluation_consumer_enabled": False, "runner_active": True,
        }
        review.pipeline.human_next = lambda run: self.item

        def decide(run, job_id, choice, note="", revision=0):
            self.calls.append(("decide", job_id, choice, note, revision))
            return {"job_id": job_id, "status": "accepted", "choice": choice, "revision": revision, "export_ready": True}

        def configure(run, **kwargs):
            self.calls.append(("configure", kwargs))
            return {"producer_workers": kwargs.get("producer_workers", 0),
                    "reviewer_workers": kwargs.get("reviewer_workers", 2), "max_inflight": 2}

        review.pipeline.human_decide = decide
        review.pipeline.configure_workers = configure
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), review.make_handler(self.root))
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.base = f"http://127.0.0.1:{self.server.server_port}"

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join(timeout=2)
        for name, value in self.originals.items():
            setattr(review.pipeline, name, value)
        self.temp.cleanup()

    def request(self, path, method="GET", payload=None):
        data = None if payload is None else json.dumps(payload).encode()
        request = Request(self.base + path, data=data, method=method,
                          headers={"Content-Type": "application/json"} if data else {})
        try:
            with urlopen(request) as response:
                return response.status, response.headers, response.read()
        except HTTPError as error:
            result = error.code, error.headers, error.read()
            error.close()
            return result

    def test_static_page_and_status(self):
        status, headers, body = self.request("/")
        self.assertEqual(status, 200)
        self.assertIn("text/html", headers["Content-Type"])
        self.assertIn(b"GPT-6 Luna | Codex CLI", body)
        self.assertNotIn(b"localStorage", body)
        status, _, body = self.request("/api/status")
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(body)["settings"]["producer_workers"], 0)

    def test_next_sanitizes_paths_and_assets_are_whitelisted(self):
        status, _, body = self.request("/api/review/next")
        item = json.loads(body)["item"]
        self.assertEqual(status, 200)
        self.assertNotIn(str(self.root), body.decode())
        self.assertEqual(item["assets"]["cards"], ["/assets/5/cards/0"])
        for key in ("scene", "proposal_a", "proposal_b", "original", "scope", "groups"):
            status, _, body = self.request(item["assets"][key])
            self.assertEqual(status, 200, key)
            self.assertEqual(body, f"asset:{key}".encode())
        self.assertEqual(self.request(item["assets"]["cards"][0])[0], 200)
        self.assertEqual(self.request("/assets/5/../../run.json")[0], 404)
        self.assertEqual(self.request("/assets/6/scene")[0], 404)

    def test_decisions_map_to_pipeline_choices_with_revision(self):
        status, _, _ = self.request("/api/review/5", "POST", {"decision": "adopt_b", "note": "", "revision": 2})
        self.assertEqual(status, 200)
        status, _, _ = self.request("/api/review/5", "POST", {"decision": "re_evaluate", "note": "边界需重看", "revision": 2})
        self.assertEqual(status, 200)
        self.assertEqual(self.calls, [
            ("decide", 5, "reviewer", "", 2),
            ("decide", 5, "re_evaluate", "边界需重看", 2),
        ])

    def test_worker_settings_are_independent_and_allow_pause(self):
        for key, value in (("producer_workers", 0), ("reviewer_workers", 3)):
            status, _, body = self.request(f"/api/settings/{key}", "PUT", {"value": value})
            self.assertEqual(status, 200)
            self.assertIn("settings", json.loads(body))
        self.assertEqual(self.calls, [
            ("configure", {"producer_workers": 0}),
            ("configure", {"reviewer_workers": 3}),
        ])
        self.assertEqual(self.request("/api/settings/producer_workers", "PUT", {"value": 17})[0], 422)


if __name__ == "__main__":
    unittest.main()

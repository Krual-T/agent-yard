import hashlib
import json
from datetime import date
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import archive_daily
from test_daily_storage import MemoryS3


class ArchiveLifecycleTests(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.addCleanup(self.directory.cleanup)
        self.root = Path(self.directory.name)
        self.target = date(2026, 10, 17)
        self.day = self.root / archive_daily.storage.LOCAL_ROOT / "2026/10/17"
        self.prefix = archive_daily.storage.OBJECT_ROOT + "/2026/10/17"
        self.run = self.day / "runs/20261018T102430+0800"
        self.run.mkdir(parents=True)
        self.source = self.run / "draft.md"
        self.source.write_bytes(b"evidence\n")
        manifest = {"run_id": self.run.name, "date": self.target.isoformat(), "status": "complete",
                    "completed_at": "2026-10-18T12:00:00+08:00",
                    "draft_sources": [], "files": [{"path": "draft.md", "size": 9,
                        "sha256": hashlib.sha256(self.source.read_bytes()).hexdigest()}]}
        self.manifest_bytes = json.dumps(manifest).encode()
        (self.run / "manifest.json").write_bytes(self.manifest_bytes)
        (self.day / "latest.json").write_text(json.dumps({"run_id": self.run.name,
            "manifest": self.prefix + "/runs/" + self.run.name + "/manifest.json"}))
        self.s3 = MemoryS3()
        self.client = patch.object(archive_daily.storage, "storage_client", return_value=(self.s3, "test"))
        self.client.start()
        self.addCleanup(self.client.stop)

    def archive(self):
        return archive_daily.archive(self.root, self.root, self.target, Path("unused"))

    def test_s3_encoded_run_is_selected_once(self):
        facts = self.root / "wiki/logs/days/2026/10/2026-10-17/facts.md"
        facts.parent.mkdir(parents=True)
        facts.write_text("---\ntype: Note\nx-lifekernel:\n  evidence_run: 20261018T102430+0800\n---\n"
                         f"[source](s3://test/{self.prefix}/runs/20261018T102430%2B0800/draft.md)\n")
        self.assertEqual(archive_daily.selected_runs(self.root, self.target)[1], [self.run.name])

    def test_receipt_and_latest_precede_release_including_manifest(self):
        result = self.archive()
        self.assertEqual(result["released_local_files"], 3)
        self.assertFalse(self.day.exists())
        self.assertFalse((self.root / "data").exists())
        self.assertEqual(self.s3.writes[-2:], [self.prefix + "/archive.json", self.prefix + "/latest.json"])
        self.assertEqual(self.s3.versions[self.prefix + "/runs/" + self.run.name + "/manifest.json"][-1], self.manifest_bytes)
        self.assertEqual(self.archive()["released_local_files"], 0)
        self.assertFalse(self.day.exists())

    def test_receipted_retry_preserves_changed_and_unlisted_files(self):
        extra = self.run / "unpublished.txt"
        extra.write_text("preserve this")
        with patch.object(archive_daily, "release_run", side_effect=OSError("interrupted")):
            with self.assertRaisesRegex(OSError, "interrupted"):
                self.archive()
        self.source.write_text("changed")
        with self.assertRaisesRegex(ValueError, "local evidence changed"):
            self.archive()
        self.assertEqual(self.source.read_text(), "changed")
        self.assertTrue((self.run / "manifest.json").is_file())
        self.source.write_bytes(b"evidence\n")
        self.archive()
        self.assertFalse(self.source.exists())
        self.assertFalse((self.run / "manifest.json").exists())
        self.assertEqual(extra.read_text(), "preserve this")

    def test_upload_or_latest_failure_preserves_inputs(self):
        self.s3.fail_key = self.prefix + "/runs/" + self.run.name + "/draft.md"
        with self.assertRaisesRegex(OSError, "offline"):
            self.archive()
        self.assertTrue(self.source.is_file())
        self.assertNotIn(self.prefix + "/archive.json", self.s3.versions)
        self.s3.fail_key = self.prefix + "/latest.json"
        with self.assertRaises(archive_daily.storage.StorageError):
            self.archive()
        self.assertTrue(self.source.is_file())
        self.assertTrue((self.run / "manifest.json").is_file())
        self.assertTrue((self.day / "latest.json").is_file())
        self.s3.fail_key = None
        self.archive()
        self.assertFalse(self.day.exists())

    def test_old_pending_run_is_archived_without_regressing_remote_latest(self):
        self.archive()
        original_run = self.run.name
        older = self.day / "runs/older"
        older.mkdir(parents=True)
        (older / "draft.md").write_bytes(b"evidence\n")
        manifest = json.loads(self.manifest_bytes)
        manifest.update(run_id="older", completed_at="2026-10-18T10:00:00+08:00")
        (older / "manifest.json").write_text(json.dumps(manifest))
        (self.day / "latest.json").write_text(json.dumps({"run_id": "older",
            "manifest": self.prefix + "/runs/older/manifest.json"}))
        self.archive()
        self.assertEqual(json.loads(self.s3.versions[self.prefix + "/latest.json"][-1])["run_id"], original_run)
        self.assertIn(self.prefix + "/runs/older/manifest.json", self.s3.versions)
        self.assertFalse(self.day.exists())


class ConfiguredArchiveLifecycleTests(ArchiveLifecycleTests):
    def setUp(self):
        configuration = patch.multiple(archive_daily.storage,
            TMP_ROOT="tmp/custom/nested/reviews", LOCAL_ROOT="tmp/custom/nested/reviews/daily_log",
            OBJECT_ROOT="private/review/evidence/daily")
        configuration.start()
        self.addCleanup(configuration.stop)
        super().setUp()


if __name__ == "__main__":
    unittest.main()

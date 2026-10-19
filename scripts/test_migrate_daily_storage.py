import hashlib
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import migrate_daily_storage as migration
from test_daily_storage import MemoryS3


class MigrationTests(unittest.TestCase):
    def test_publish_before_integration_then_cleanup_without_local_manifests(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            old = root / "data/daily_log/2026/10/18"
            run = old / "runs/run"
            run.mkdir(parents=True)
            (run / "raw.txt").write_bytes(b"raw")
            value = {"run_id": "run", "date": "2026-10-18", "status": "partial", "draft_sources": [],
                     "files": [{"path": "raw.txt", "size": 3, "sha256": hashlib.sha256(b"raw").hexdigest()}]}
            manifest_bytes = json.dumps(value).encode()
            (run / "manifest.json").write_bytes(manifest_bytes)
            (old / "latest.json").write_text(json.dumps({"run_id": "run",
                "manifest": "data/daily_log/2026/10/18/runs/run/manifest.json"}))
            note = old / "review/synthesis-notes.md"
            note.parent.mkdir()
            note.write_text("unfinished")
            s3 = MemoryS3()
            with patch.object(migration.storage, "storage_client", return_value=(s3, "test")):
                migration.publish_day(root, old, Path("unused"))
                self.assertTrue((run / "raw.txt").is_file())
                (run / "manifest.json").unlink()  # Integration removes tracked metadata.
                (old / "latest.json").unlink()
                migration.cleanup_day(root, old)
            self.assertFalse(old.exists())
            self.assertEqual((root / migration.storage.LOCAL_ROOT / "2026/10/18/review/synthesis-notes.md").read_text(), "unfinished")
            self.assertEqual(s3.versions["data/daily_log/2026/10/18/runs/run/manifest.json"][-1], manifest_bytes)

    def test_prepared_move_preserves_frozen_input_and_original_path(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            old = root / "feishu/logs/evidence/daily/2026/10/2026-10-18/.incomplete-run"
            old.mkdir(parents=True)
            original = json.dumps({"staging": str(old), "budget": {"input_bytes": 123}}).encode()
            (old / "work_context.json").write_bytes(original)
            self.assertEqual(migration.move_prepared(root), 1)
            self.assertTrue(old.is_symlink())
            self.assertTrue(old.resolve().is_relative_to(root / migration.storage.LOCAL_ROOT))
            self.assertEqual((old / "work_context.json").read_bytes(), original)
            self.assertEqual(migration.move_prepared(root), 0)


if __name__ == "__main__":
    unittest.main()

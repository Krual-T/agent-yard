import hashlib
import json
from datetime import date
from pathlib import Path
import tempfile
import unittest
from unittest.mock import Mock, patch

import archive_daily


class ArchiveLifecycleTests(unittest.TestCase):
    def fixture(self, root):
        target = date(2026, 10, 17)
        day = root / "data/daily_log/2026/10/17"
        run = day / "runs/20261018T102430+0800"
        run.mkdir(parents=True)
        source = run / "draft.md"
        source.write_bytes(b"evidence\n")
        manifest = {"run_id": run.name, "date": target.isoformat(), "status": "complete",
                    "draft_sources": [], "files": [{"path": "draft.md", "size": source.stat().st_size,
                        "sha256": hashlib.sha256(source.read_bytes()).hexdigest()}]}
        (run / "manifest.json").write_text(json.dumps(manifest))
        (day / "latest.json").write_text(json.dumps({"run_id": run.name}))
        return target, day, run, source

    def test_s3_encoded_run_is_selected_once(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            target, _, run, _ = self.fixture(root)
            facts = root / "wiki/logs/days/2026/10/2026-10-17/facts.md"
            facts.parent.mkdir(parents=True)
            facts.write_text("---\ntype: Note\nx-lifekernel:\n  evidence_run: 20261018T102430+0800\n---\n"
                             "[source](s3://lifekernel/data/daily_log/2026/10/17/runs/20261018T102430%2B0800/draft.md)\n")
            self.assertEqual(archive_daily.selected_runs(root, target)[1], [run.name])

    def test_receipt_precedes_release_and_manifest_is_kept(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            target, day, run, source = self.fixture(root)
            def upload(s3, bucket, path, key, immutable):
                self.assertTrue(source.exists())
                self.assertFalse((day / "archive.json").exists())
                return {"uri": "s3://lifekernel/" + key + "?versionId=v1"}
            manifest_bytes = (run / "manifest.json").read_bytes()
            def read(s3, bucket, key, output, version):
                output.write(manifest_bytes)
            remote = [{"Key": "data/daily_log/2026/10/17/runs/" + run.name + "/draft.md", "Size": source.stat().st_size}]
            with patch.object(archive_daily.object_store, "client", return_value=(Mock(), "lifekernel")), \
                 patch.object(archive_daily.object_store, "put", side_effect=upload), \
                 patch.object(archive_daily.object_store, "read", side_effect=read), \
                 patch.object(archive_daily.object_store, "objects", return_value=remote):
                result = archive_daily.archive(root, root, target, Path("unused"))
            self.assertEqual(result["released_local_files"], 1)
            self.assertTrue((day / "archive.json").is_file())
            self.assertTrue((run / "manifest.json").is_file())
            self.assertFalse(source.exists())

    def test_receipted_retry_releases_only_unchanged_inventory_files(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            target, day, run, source = self.fixture(root)
            prefix = run.relative_to(root).as_posix()
            receipt = {"day": target.isoformat(), "bucket": "lifekernel", "supplements": [],
                       "runs": [{"run_id": run.name, "prefix": prefix, "files": 2, "bytes": 100,
                                 "manifest": "s3://lifekernel/" + prefix + "/manifest.json?versionId=v1"}]}
            (day / "archive.json").write_text(json.dumps(receipt))
            extra = run / "unpublished.txt"
            extra.write_text("preserve this")
            source.write_text("changed")
            with patch.object(archive_daily.object_store, "client", return_value=(Mock(), "lifekernel")):
                with self.assertRaisesRegex(ValueError, "local evidence changed"):
                    archive_daily.archive(root, root, target, Path("unused"))
            self.assertEqual(source.read_text(), "changed")
            source.write_bytes(b"evidence\n")
            def read(s3, bucket, key, output, version):
                output.write((run / "manifest.json").read_bytes())
            with patch.object(archive_daily.object_store, "client", return_value=(Mock(), "lifekernel")), \
                 patch.object(archive_daily.object_store, "put") as upload, \
                 patch.object(archive_daily.object_store, "read", side_effect=read), \
                 patch.object(archive_daily.object_store, "objects", return_value=[{"Key": prefix + "/draft.md", "Size": 9}]):
                result = archive_daily.archive(root, root, target, Path("unused"))
            upload.assert_not_called()
            self.assertEqual(result["released_local_files"], 1)
            self.assertFalse(source.exists())
            self.assertTrue(extra.is_file())

    def test_upload_failure_preserves_staging_files(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            target, day, _, source = self.fixture(root)
            with patch.object(archive_daily.object_store, "client", return_value=(Mock(), "lifekernel")), \
                 patch.object(archive_daily.object_store, "put", side_effect=RuntimeError("upload failed")):
                with self.assertRaisesRegex(RuntimeError, "upload failed"):
                    archive_daily.archive(root, root, target, Path("unused"))
            self.assertTrue(source.is_file())
            self.assertFalse((day / "archive.json").exists())


if __name__ == "__main__":
    unittest.main()

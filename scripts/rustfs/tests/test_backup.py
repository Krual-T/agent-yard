import hashlib
import importlib.util
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch


ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("rustfs_backup", ROOT / "backup.py")
backup = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(backup)


class _Body:
    def __init__(self, data: bytes):
        self._stream = io.BytesIO(data)

    def iter_chunks(self, size: int):
        while True:
            chunk = self._stream.read(size)
            if not chunk:
                break
            yield chunk

    def close(self):
        self._stream.close()


class _FakePaginator:
    def __init__(self, s3):
        self.s3 = s3

    def paginate(self, Bucket: str, Prefix: str = ""):
        assert Bucket == self.s3.bucket
        yield {
            "Versions": [v for v in self.s3.versions if v["Key"].startswith(Prefix)],
            "DeleteMarkers": [d for d in self.s3.markers if d["Key"].startswith(Prefix)],
        }


class _FakeS3:
    def __init__(self, bucket: str):
        self.bucket = bucket
        self.versions = []
        self.markers = []
        self.blobs = {}
        self.get_calls = 0

    def put_version(self, key: str, vid: str, data: bytes, is_latest: bool = True):
        for v in self.versions:
            if v["Key"] == key:
                v["IsLatest"] = False
        self.versions.append({
            "Key": key,
            "VersionId": vid,
            "IsLatest": is_latest,
            "Size": len(data),
            "ETag": f'"{hashlib.md5(data).hexdigest()}"',
            "LastModified": "2026-12-09T23:00:00+08:00",
        })
        self.blobs[(key, vid)] = data

    def get_paginator(self, name: str):
        assert name == "list_object_versions"
        return _FakePaginator(self)

    def get_object(self, Bucket: str, Key: str, VersionId: str):
        self.get_calls += 1
        data = self.blobs[(Key, VersionId)]
        return {"Body": _Body(data), "ContentLength": len(data)}


class _FakeStorage:
    def __init__(self, s3, bucket):
        self._s3 = s3
        self._bucket = bucket

    def client(self, config):
        return self._s3, self._bucket


class RustFSBackupTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(prefix="rustfs-backup-test-")
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.dest = self.root / "backup"
        self.out = self.root / "restored"
        self.s3 = _FakeS3("lifekernel")
        self.s3.put_version("data/wiki/a.md", "v1", b"first version\n", is_latest=False)
        self.s3.put_version("data/wiki/a.md", "v2", b"second version\n", is_latest=True)
        self.s3.put_version("data/daily_log/2026/12/09/summary.md", "v3", b"daily summary\n", is_latest=True)

    def test_incremental_sync_verify_and_versioned_restore(self):
        fake = _FakeStorage(self.s3, "lifekernel")
        with patch.object(backup, "load_storage", return_value=fake):
            first = backup.sync_backup(Path("/unused"), self.dest)
            self.assertEqual(first["versions"], 3)
            self.assertEqual(first["downloaded"], 3)
            self.assertEqual(first["reused"], 0)
            self.assertEqual(self.s3.get_calls, 3)

            second = backup.sync_backup(Path("/unused"), self.dest)
            self.assertEqual(second["downloaded"], 0)
            self.assertEqual(second["reused"], 3)
            self.assertEqual(self.s3.get_calls, 3)

        verified = backup.verify_backup(self.dest)
        self.assertTrue(verified["ok"])
        self.assertEqual(verified["unique_blobs"], 3)

        res_old = backup.restore_backup(
            self.dest,
            self.out,
            target="s3://lifekernel/data/wiki/a.md?versionId=v1",
        )
        self.assertEqual(res_old["files"], 1)
        self.assertEqual((self.out / "data/wiki/a.md").read_bytes(), b"first version\n")

        out_latest = self.root / "restored-latest"
        res_prefix = backup.restore_backup(self.dest, out_latest, prefix="data/wiki/")
        self.assertEqual(res_prefix["files"], 1)
        self.assertEqual((out_latest / "data/wiki/a.md").read_bytes(), b"second version\n")

        # Tampering with a backed-up blob fails verification.
        manifest = json.loads((self.dest / "manifest.json").read_text())
        blob = backup.blob_path(self.dest, manifest["versions"][0]["sha256"])
        blob.write_bytes(b"corrupted")
        bad = backup.verify_backup(self.dest)
        self.assertFalse(bad["ok"])
        self.assertEqual(len(bad["errors"]), 1)


if __name__ == "__main__":
    unittest.main()

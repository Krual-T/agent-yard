import io
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

from botocore.exceptions import ClientError
from botocore.response import StreamingBody

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / ".agents/skills/periodic-review/scripts"))
import daily_storage


class MemoryS3:
    """Versioned in-memory S3 for lifecycle tests; no network or business bucket."""
    def __init__(self):
        self.versions = {}
        self.writes = []
        self.fail_key = None
        self.lose_response = False

    def put_object(self, Bucket, Key, Body, **options):
        if Key == self.fail_key:
            raise OSError("offline")
        values = self.versions.setdefault(Key, [])
        if options.get("IfNoneMatch") == "*" and values and values[-1] is not None:
            raise ClientError({"Error": {"Code": "PreconditionFailed"}}, "PutObject")
        values.append(Body.read() if hasattr(Body, "read") else bytes(Body))
        self.writes.append(Key)
        if self.lose_response:
            raise OSError("response lost")
        return {"VersionId": str(len(values))}

    def get_object(self, Bucket, Key, VersionId=None):
        values = self.versions.get(Key, [])
        data = values[int(VersionId) - 1] if VersionId and int(VersionId) <= len(values) else (values[-1] if values else None)
        if data is None:
            raise ClientError({"Error": {"Code": "NoSuchKey"}}, "GetObject")
        return {"Body": StreamingBody(io.BytesIO(data), len(data)), "ContentLength": len(data),
                "VersionId": VersionId or str(len(values))}

    def head_object(self, **kwargs):
        response = self.get_object(**kwargs)
        response["Body"].close()
        return response

    def delete_object(self, Bucket, Key):
        self.versions.setdefault(Key, []).append(None)
        return {}

    def get_paginator(self, operation):
        return self

    def paginate(self, Bucket, Prefix, Delimiter=None):
        contents, prefixes = [], set()
        for key, values in self.versions.items():
            if not key.startswith(Prefix) or not values or values[-1] is None:
                continue
            suffix = key[len(Prefix):]
            if Delimiter and Delimiter in suffix:
                prefixes.add(Prefix + suffix.split(Delimiter)[0] + Delimiter)
            else:
                contents.append({"Key": key, "Size": len(values[-1])})
        yield {"Contents": contents, "CommonPrefixes": [{"Prefix": p} for p in sorted(prefixes)]}


class DailyMetadataTests(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.addCleanup(self.directory.cleanup)
        self.root = Path(self.directory.name)
        self.day = self.root / daily_storage.LOCAL_ROOT / "2026/10/19"
        self.s3 = MemoryS3()
        self.client = patch.object(daily_storage, "storage_client", return_value=(self.s3, "test"))
        self.client.start()
        self.addCleanup(self.client.stop)

    def test_metadata_is_durable_without_a_local_day_and_versions_remain_readable(self):
        path = self.day / "review/manifest.json"
        daily_storage.save_metadata(path, {"state": "awaiting_user"})
        daily_storage.save_metadata(path, {"state": "ready_to_write"})
        self.assertFalse(self.day.exists())
        self.assertEqual(daily_storage.read_metadata(path)["state"], "ready_to_write")
        self.assertEqual(daily_storage.read_metadata(path, version="1")["state"], "awaiting_user")
        self.assertEqual([d.isoformat() for d in daily_storage.stored_dates(self.root / daily_storage.LOCAL_ROOT)], ["2026-10-19"])

    def test_missing_optional_is_distinct_from_offline_or_corrupt(self):
        path = self.day / "latest.json"
        self.assertIsNone(daily_storage.read_metadata(path, required=False))
        with patch.object(self.s3, "get_object", side_effect=OSError("offline")):
            with self.assertRaises(daily_storage.StorageError):
                daily_storage.read_metadata(path, required=False)
        self.s3.put_object(Bucket="test", Key=daily_storage.metadata_key(path), Body=b"bad json")
        with self.assertRaises(daily_storage.StorageError):
            daily_storage.read_metadata(path, required=False)

    def test_lost_response_is_confirmed_and_failed_write_is_not(self):
        path = self.day / "review/brief.md"
        self.s3.fail_key = daily_storage.metadata_key(path)
        with self.assertRaises(daily_storage.StorageError):
            daily_storage.save_bytes(path, b"ready to discuss")
        self.s3.fail_key = None
        self.s3.lose_response = True
        uri = daily_storage.save_bytes(path, b"ready to discuss")
        self.assertIn("versionId=1", uri)
        self.assertFalse(path.exists())
        self.assertEqual(daily_storage.read_bytes(path), b"ready to discuss")

    def test_scratch_optional_reads_remain_local(self):
        path = self.root / "scratch/latest.json"
        daily_storage.save_metadata(path, {"run_id": "run"})
        self.assertEqual(daily_storage.read_metadata(path, required=False, local=False), {"run_id": "run"})
        self.assertFalse(self.s3.writes)


if __name__ == "__main__":
    unittest.main()

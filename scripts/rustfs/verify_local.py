#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["boto3>=1.40,<2"]
# ///
"""Exercise local RustFS writes, historical versions, restart and atomic recovery."""

import importlib.util
import json
import os
from pathlib import Path
import subprocess
import tempfile
import time
from uuid import uuid4

from botocore.exceptions import ClientError

spec = importlib.util.spec_from_file_location("object_store", Path(__file__).parents[1] / "object_store.py")
storage = importlib.util.module_from_spec(spec)
spec.loader.exec_module(storage)
s3, bucket = storage.client(Path("~/.config/lifekernel/object-storage.json"))
prefix = "validation/" + uuid4().hex + "/"
versions = []
checks = []
try:
    with tempfile.TemporaryDirectory(prefix="lifekernel-storage-check-") as directory:
        root = Path(directory)
        source, dest = root / "source.txt", root / "restored.txt"
        source.write_text("original evidence\n")
        first = storage.put(s3, bucket, source, prefix + "version.txt")
        versions.append(first)
        assert first["version_id"], "server did not assign a version"
        source.write_text("new observation\n")
        second = storage.put(s3, bucket, source, prefix + "version.txt")
        versions.append(second)
        assert first["version_id"] != second["version_id"]
        storage.get(s3, bucket, prefix + "version.txt", dest, first["version_id"])
        assert dest.read_text() == "original evidence\n"
        checks.append("overwrite retains original version")
        fixed = storage.put(s3, bucket, source, prefix + "immutable.txt", immutable=True)
        versions.append(fixed)
        assert storage.put(s3, bucket, source, prefix + "immutable.txt", immutable=True)["unchanged"]
        source.write_text("changed evidence\n")
        try:
            storage.put(s3, bucket, source, prefix + "immutable.txt", immutable=True)
        except ValueError:
            pass
        else:
            raise AssertionError("immutable evidence was overwritten")
        checks.append("immutable evidence rejects changed contents")
        try:
            storage.get(s3, bucket, prefix + "missing", dest)
        except ClientError:
            pass
        else:
            raise AssertionError("missing object unexpectedly exists")
        assert dest.read_text() == "original evidence\n"
        checks.append("failed download preserves existing file")
        env = dict(os.environ, XDG_RUNTIME_DIR=f"/run/user/{os.getuid()}",
                   DBUS_SESSION_BUS_ADDRESS=f"unix:path=/run/user/{os.getuid()}/bus")
        subprocess.run(["systemctl", "--user", "restart", "lifekernel-rustfs.service"], env=env, check=True)
        for attempt in range(20):
            try:
                storage.get(s3, bucket, prefix + "version.txt", dest, first["version_id"])
                break
            except Exception:
                if attempt == 19:
                    raise
                time.sleep(1)
        assert dest.read_text() == "original evidence\n"
        storage.get(s3, bucket, prefix + "version.txt", dest)
        assert dest.read_text() == "new observation\n"
        checks.append("restart preserves current and historical object versions")
        print(json.dumps({"ok": True, "checks": checks}, ensure_ascii=False))
finally:
    # Only this invocation's three known validation versions; no user data is removed.
    for obj in versions:
        s3.delete_object(Bucket=bucket, Key=obj["key"], VersionId=obj["version_id"])

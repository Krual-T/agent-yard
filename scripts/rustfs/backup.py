#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["boto3>=1.40,<2"]
# ///
"""Incremental, version-aware backup, verify, and restore for the local RustFS bucket."""

from __future__ import annotations

import argparse
from datetime import datetime, timezone
import hashlib
import importlib.util
import json
import os
from pathlib import Path, PurePosixPath
import tempfile
from urllib.parse import parse_qs, unquote, urlsplit


DEFAULT_CONFIG = Path("~/.config/lifekernel/object-storage.json")


def load_storage():
    spec = importlib.util.spec_from_file_location("object_store", Path(__file__).parents[1] / "object_store.py")
    storage = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(storage)
    return storage


def blob_path(dest: Path, sha256: str) -> Path:
    return dest / "blobs" / sha256[:2] / sha256


def atomic_write_bytes(target: Path, chunks) -> tuple[int, str]:
    target.parent.mkdir(parents=True, exist_ok=True)
    digest = hashlib.sha256()
    total = 0
    tmp = None
    try:
        with tempfile.NamedTemporaryFile(dir=target.parent, prefix=".blob-", delete=False) as fh:
            tmp = Path(fh.name)
            for chunk in chunks:
                fh.write(chunk)
                digest.update(chunk)
                total += len(chunk)
            fh.flush()
            os.fsync(fh.fileno())
        sha = digest.hexdigest()
        tmp.replace(target)
        return total, sha
    finally:
        if tmp is not None:
            tmp.unlink(missing_ok=True)


def atomic_write_json(target: Path, payload: dict) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    data = (json.dumps(payload, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
    tmp = None
    try:
        with tempfile.NamedTemporaryFile(dir=target.parent, prefix=".manifest-", delete=False) as fh:
            tmp = Path(fh.name)
            fh.write(data)
            fh.flush()
            os.fsync(fh.fileno())
        tmp.replace(target)
    finally:
        if tmp is not None:
            tmp.unlink(missing_ok=True)


def sha256_file(path: Path) -> tuple[int, str]:
    digest = hashlib.sha256()
    total = 0
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 1024), b""):
            digest.update(chunk)
            total += len(chunk)
    return total, digest.hexdigest()


def safe_relative_key(key: str) -> PurePosixPath:
    rel = PurePosixPath(key)
    if not key or rel.is_absolute() or ".." in rel.parts:
        raise ValueError(f"unsafe object key: {key}")
    return rel


def iter_bucket_versions(s3, bucket: str, prefix: str = ""):
    paginator = s3.get_paginator("list_object_versions")
    params = {"Bucket": bucket, **({"Prefix": prefix} if prefix else {})}
    for page in paginator.paginate(**params):
        for ver in page.get("Versions", []):
            yield "version", ver
        for marker in page.get("DeleteMarkers", []):
            yield "delete_marker", marker


def sync_backup(config: Path, dest: Path, *, prefix: str = "", verify_existing: bool = False) -> dict:
    storage = load_storage()
    s3, bucket = storage.client(config)
    dest = dest.expanduser().resolve()
    dest.mkdir(parents=True, exist_ok=True)
    manifest_file = dest / "manifest.json"

    previous: dict[tuple[str, str], dict] = {}
    if manifest_file.is_file():
        old = json.loads(manifest_file.read_text(encoding="utf-8"))
        for item in old.get("versions", []):
            previous[(item["key"], item["version_id"])] = item

    versions, delete_markers = [], []
    downloaded = 0
    reused = 0
    total_bytes = 0

    for kind, item in iter_bucket_versions(s3, bucket, prefix=prefix):
        key = item["Key"]
        vid = item["VersionId"]
        last_modified = item.get("LastModified")
        lm_str = last_modified.isoformat() if hasattr(last_modified, "isoformat") else str(last_modified or "")
        if kind == "delete_marker":
            delete_markers.append({
                "key": key,
                "version_id": vid,
                "is_latest": bool(item.get("IsLatest")),
                "last_modified": lm_str,
            })
            continue

        size = int(item["Size"])
        etag = str(item.get("ETag", "")).strip('"')
        prev = previous.get((key, vid))
        sha = None
        if prev and int(prev.get("size", -1)) == size and prev.get("etag", "") == etag and prev.get("sha256"):
            candidate = blob_path(dest, prev["sha256"])
            if candidate.is_file() and candidate.stat().st_size == size:
                if not verify_existing or sha256_file(candidate) == (size, prev["sha256"]):
                    sha = prev["sha256"]
                    reused += 1

        if sha is None:
            resp = s3.get_object(Bucket=bucket, Key=key, VersionId=vid)
            tmp_dir = dest / "blobs"
            tmp_dir.mkdir(parents=True, exist_ok=True)
            tmp_file = None
            try:
                digest = hashlib.sha256()
                actual = 0
                with tempfile.NamedTemporaryFile(dir=tmp_dir, prefix=".fetch-", delete=False) as fh:
                    tmp_file = Path(fh.name)
                    for chunk in resp["Body"].iter_chunks(1024 * 1024):
                        fh.write(chunk)
                        digest.update(chunk)
                        actual += len(chunk)
                    fh.flush()
                    os.fsync(fh.fileno())
                if actual != int(resp["ContentLength"]):
                    raise IOError(f"incomplete read for {key}?versionId={vid}")
                sha = digest.hexdigest()
                target = blob_path(dest, sha)
                target.parent.mkdir(parents=True, exist_ok=True)
                if target.exists():
                    tmp_file.unlink(missing_ok=True)
                else:
                    tmp_file.replace(target)
                downloaded += 1
            finally:
                resp["Body"].close()
                if tmp_file is not None:
                    tmp_file.unlink(missing_ok=True)

        total_bytes += size
        versions.append({
            "key": key,
            "version_id": vid,
            "is_latest": bool(item.get("IsLatest")),
            "size": size,
            "etag": etag,
            "sha256": sha,
            "last_modified": lm_str,
        })

    manifest = {
        "schema_version": 1,
        "bucket": bucket,
        "prefix": prefix,
        "synced_at": datetime.now(timezone.utc).astimezone().isoformat(),
        "versions": versions,
        "delete_markers": delete_markers,
    }
    atomic_write_json(manifest_file, manifest)
    return {
        "ok": True,
        "bucket": bucket,
        "prefix": prefix,
        "dest": str(dest),
        "versions": len(versions),
        "delete_markers": len(delete_markers),
        "downloaded": downloaded,
        "reused": reused,
        "bytes": total_bytes,
    }


def verify_backup(dest: Path) -> dict:
    dest = dest.expanduser().resolve()
    manifest_file = dest / "manifest.json"
    if not manifest_file.is_file():
        raise FileNotFoundError(f"manifest not found: {manifest_file}")
    manifest = json.loads(manifest_file.read_text(encoding="utf-8"))
    checked_blobs: set[str] = set()
    errors: list[str] = []
    for item in manifest.get("versions", []):
        sha = item["sha256"]
        if sha in checked_blobs:
            continue
        checked_blobs.add(sha)
        path = blob_path(dest, sha)
        if not path.is_file():
            errors.append(f"missing blob {sha} for {item['key']}?versionId={item['version_id']}")
            continue
        actual_size, actual_sha = sha256_file(path)
        if actual_size != int(item["size"]) or actual_sha != sha:
            errors.append(f"corrupt blob {sha} for {item['key']}?versionId={item['version_id']}")
    return {
        "ok": not errors,
        "dest": str(dest),
        "versions": len(manifest.get("versions", [])),
        "unique_blobs": len(checked_blobs),
        "errors": errors,
    }


def parse_target_uri(value: str, bucket: str) -> tuple[str, str | None]:
    if value.startswith("s3://"):
        parsed = urlsplit(value)
        if parsed.netloc != bucket:
            raise ValueError(f"URI bucket must be {bucket}, got {parsed.netloc}")
        key = unquote(parsed.path.lstrip("/"))
        version = parse_qs(parsed.query).get("versionId", [None])[0]
        return key, version
    return value, None


def restore_backup(
    dest: Path,
    out: Path,
    *,
    target: str | None = None,
    prefix: str = "",
    version_id: str | None = None,
) -> dict:
    dest = dest.expanduser().resolve()
    out_root = out.expanduser().resolve()
    manifest_file = dest / "manifest.json"
    manifest = json.loads(manifest_file.read_text(encoding="utf-8"))
    bucket = manifest["bucket"]
    items = manifest.get("versions", [])

    if target:
        key, uri_vid = parse_target_uri(target, bucket)
        want_vid = version_id or uri_vid
        matched = [
            it for it in items
            if it["key"] == key and (it["version_id"] == want_vid if want_vid else it["is_latest"])
        ]
        if not matched:
            raise KeyError(f"object not found in backup manifest: {target}")
    else:
        matched = [
            it for it in items
            if it["is_latest"] and (not prefix or it["key"].startswith(prefix))
        ]

    restored = 0
    total_bytes = 0
    for it in matched:
        rel = safe_relative_key(it["key"])
        target_path = (out_root / rel).resolve()
        if not target_path.is_relative_to(out_root):
            raise ValueError(f"restore path escapes output dir: {it['key']}")
        src_blob = blob_path(dest, it["sha256"])
        actual_size, actual_sha = sha256_file(src_blob)
        if actual_size != int(it["size"]) or actual_sha != it["sha256"]:
            raise IOError(f"backup blob integrity failure for {it['key']}?versionId={it['version_id']}")
        with src_blob.open("rb") as fh:
            written, _ = atomic_write_bytes(target_path, iter(lambda: fh.read(1024 * 1024), b""))
        restored += 1
        total_bytes += written

    return {"ok": True, "out": str(out_root), "files": restored, "bytes": total_bytes}


def main(argv=None) -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", type=Path, default=DEFAULT_CONFIG)
    sub = parser.add_subparsers(dest="command", required=True)

    p_sync = sub.add_parser("sync", help="mirror all S3 versions and delete markers incrementally")
    p_sync.add_argument("--dest", type=Path, required=True)
    p_sync.add_argument("--prefix", default="")
    p_sync.add_argument("--verify-existing", action="store_true")

    p_verify = sub.add_parser("verify", help="verify all blobs against manifest SHA-256")
    p_verify.add_argument("--dest", type=Path, required=True)

    p_restore = sub.add_parser("restore", help="restore latest objects or a specific versionId from backup")
    p_restore.add_argument("--dest", type=Path, required=True)
    p_restore.add_argument("--out", type=Path, required=True)
    p_restore.add_argument("--target", help="object key or s3://bucket/key?versionId=... URI")
    p_restore.add_argument("--prefix", default="")
    p_restore.add_argument("--version-id")

    args = parser.parse_args(argv)
    if args.command == "sync":
        result = sync_backup(args.config, args.dest, prefix=args.prefix, verify_existing=args.verify_existing)
    elif args.command == "verify":
        result = verify_backup(args.dest)
        if not result["ok"]:
            print(json.dumps(result, ensure_ascii=False))
            raise SystemExit(1)
    else:
        result = restore_backup(
            args.dest, args.out, target=args.target, prefix=args.prefix, version_id=args.version_id
        )
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    main()

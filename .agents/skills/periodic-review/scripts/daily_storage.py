"""Daily metadata lives in S3; local paths identify unfinished work under tmp."""
from __future__ import annotations

from contextlib import contextmanager
from datetime import date
from functools import lru_cache
import fcntl
import io
import json
import os
from pathlib import Path
import shlex
import subprocess
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[4] / "scripts"))
import object_store
from botocore.exceptions import ClientError


ENV_FILE = Path(__file__).resolve().parents[1] / ".env"


def path_setting(name: str, default: str) -> str:
    """Read this Skill's optional .env; process environment takes precedence."""
    value = None
    if name in os.environ:
        value = os.environ[name]
    elif ENV_FILE.is_file():
        for line in ENV_FILE.read_text(encoding="utf-8").splitlines():
            key, separator, raw = line.strip().removeprefix("export ").partition("=")
            if separator and key.strip() == name:
                words = shlex.split(raw, comments=True)
                if len(words) > 1:
                    raise ValueError(f"{name}: quote paths containing spaces in {ENV_FILE}")
                value = words[0] if words else ""
    return value or default


def relative_directory(value: str, name: str) -> str:
    path = Path(value)
    if path.is_absolute() or ".." in path.parts or not path.parts or "://" in value:
        raise ValueError(f"{name} must be a nonempty relative directory without '..'")
    return path.as_posix()


TMP_ROOT = relative_directory(path_setting("PERIODIC_REVIEW_TMP_ROOT", "tmp/periodic-review"),
                              "PERIODIC_REVIEW_TMP_ROOT")
LOCAL_ROOT = TMP_ROOT + "/daily_log"
OBJECT_ROOT = relative_directory(path_setting("PERIODIC_REVIEW_OBJECT_PREFIX", "data/daily_log"),
                                 "PERIODIC_REVIEW_OBJECT_PREFIX")
CONFIG = Path(path_setting("PERIODIC_REVIEW_OBJECT_CONFIG", "~/.config/lifekernel/object-storage.json")).expanduser()
if not CONFIG.is_absolute():
    CONFIG = Path(__file__).resolve().parents[4] / CONFIG


class StorageError(RuntimeError):
    """Storage failure must stop a workflow, never look like an empty day."""


@lru_cache(maxsize=4)
def _client(config: Path):
    return object_store.client(config)


def storage_client():
    try:
        return _client(CONFIG.expanduser())
    except Exception as exc:
        raise StorageError("daily object storage configuration is unavailable") from exc


def metadata_key(path: Path) -> str | None:
    parts = path.absolute().parts
    marker = Path(LOCAL_ROOT).parts
    for index in range(len(parts) - len(marker)):
        if parts[index:index + len(marker)] != marker:
            continue
        suffix = parts[index + len(marker):]
        if len(suffix) < 4 or ".." in suffix:
            raise ValueError("daily object path requires a date and a file")
        date.fromisoformat("-".join(suffix[:3]))
        return OBJECT_ROOT + "/" + "/".join(suffix)
    return None


def metadata_uri(path: Path) -> str:
    key = metadata_key(path)
    if key is None:
        return str(path)
    _, bucket = storage_client()
    return object_store.object_uri(bucket, key)


def read_bytes(path: Path, *, required: bool = True, local: bool = True,
               version: str | None = None) -> bytes | None:
    key = metadata_key(path)
    if (key is None or (local and version is None)) and path.is_file():
        return path.read_bytes()
    if key is None:
        if required:
            return path.read_bytes()
        return None
    s3, bucket = storage_client()
    output = io.BytesIO()
    try:
        object_store.read(s3, bucket, key, output, version)
    except ClientError as exc:
        if exc.response["Error"]["Code"] in {"NoSuchKey", "404"}:
            if not required:
                return None
            raise StorageError(f"required daily object is missing: {key}") from exc
        raise StorageError(f"cannot read daily object: {key}") from exc
    except Exception as exc:
        raise StorageError(f"cannot read daily object: {key}") from exc
    return output.getvalue()


def read_metadata(path: Path, *, required: bool = True, local: bool = True,
                  version: str | None = None) -> dict | None:
    content = read_bytes(path, required=required, local=local, version=version)
    if content is None:
        return None
    try:
        value = json.loads(content)
        if not isinstance(value, dict):
            raise ValueError("metadata must be an object")
    except (ValueError, UnicodeError) as exc:
        error = StorageError if metadata_key(path) is not None else ValueError
        raise error(f"invalid daily metadata: {path}") from exc
    return value


def save_bytes(path: Path, content: bytes) -> str:
    key = metadata_key(path)
    if key is None:
        path.parent.mkdir(parents=True, exist_ok=True)
        temporary = path.with_name("." + path.name + ".tmp")
        temporary.write_bytes(content)
        temporary.replace(path)
        return str(path)
    s3, bucket = storage_client()
    response = None
    try:
        response = s3.put_object(Bucket=bucket, Key=key, Body=content)
    except Exception:
        # A lost response can follow a successful PUT. Confirm before deleting input.
        pass
    output = io.BytesIO()
    try:
        result = object_store.read(s3, bucket, key, output, response.get("VersionId") if response else None)
    except Exception as exc:
        raise StorageError(f"daily object write is not confirmed: {key}") from exc
    if output.getvalue() != content or not result.get("version_id"):
        raise StorageError(f"daily object write is not confirmed: {key}")
    return object_store.object_uri(bucket, key, result["version_id"])


def save_metadata(path: Path, value: dict) -> str:
    return save_bytes(path, (json.dumps(value, ensure_ascii=False, indent=2) + "\n").encode())


def delete_brief(path: Path) -> None:
    if path.parts[-2:] != ("review", "brief.md"):
        raise ValueError("only the completed review brief can be removed here")
    key = metadata_key(path)
    if key is not None:
        s3, bucket = storage_client()
        try:
            s3.delete_object(Bucket=bucket, Key=key)
        except Exception as exc:
            raise StorageError(f"cannot remove completed review brief: {key}") from exc
    path.unlink(missing_ok=True)


@lru_cache(maxsize=8)
def _main_project(project: Path) -> Path:
    result = subprocess.run(["git", "rev-parse", "--path-format=absolute", "--git-common-dir"],
                            cwd=project, capture_output=True, text=True)
    return Path(result.stdout.strip()).parent if result.returncode == 0 else project


@contextmanager
def day_lock(day: Path):
    """All worktrees on this device share one lock per daily object prefix."""
    key = metadata_key(day / "latest.json")
    if key is None:
        directory = day
        name = ".state.lock"
    else:
        project = day.parents[len(Path(LOCAL_ROOT).parts) + 2]
        # Keep one lock even when worktrees use different material staging roots.
        directory = _main_project(project) / "tmp/periodic-review/locks"
        name = "-".join(key.removeprefix(OBJECT_ROOT + "/").split("/")[:3]) + ".lock"
    directory.mkdir(parents=True, exist_ok=True)
    with (directory / name).open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        yield


def stored_dates(root: Path) -> list[date]:
    marker = Path(LOCAL_ROOT).parts
    if root.parts[-len(marker):] != marker:
        return []
    s3, bucket = storage_client()
    def children(prefix):
        for page in s3.get_paginator("list_objects_v2").paginate(Bucket=bucket, Prefix=prefix, Delimiter="/"):
            yield from (item["Prefix"] for item in page.get("CommonPrefixes", []))
    try:
        return sorted(date.fromisoformat("-".join(day.rstrip("/").split("/")[-3:]))
                      for year in children(OBJECT_ROOT + "/")
                      for month in children(year) for day in children(month))
    except Exception as exc:
        raise StorageError("cannot list stored daily records") from exc

#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["boto3>=1.40,<2", "PyYAML>=6.0.2"]
# ///
"""Publish the old local daily metadata, then retire confirmed copies after code integration."""
import argparse
from datetime import date
import io
import json
from pathlib import Path
import subprocess

import archive_daily
import object_store
from archive_daily import storage
from report_common import daily_evidence_dir, reflection_path


def import_bytes(path, content):
    existing = storage.read_bytes(path, required=False, local=False)
    if existing is not None:
        if existing != content:
            raise ValueError(f"remote metadata already differs; migration stopped: {path}")
        return
    storage.save_bytes(path, content)


def normalized_review(value):
    result = dict(value)
    if result.get("state") == "completed":
        result.pop("brief", None)
    return result


def publish_day(project, old_day, config):
    target = date.fromisoformat("-".join(old_day.parts[-3:]))
    day = daily_evidence_dir(project / "wiki/journal", target)
    s3, bucket = storage.storage_client()
    with storage.day_lock(day):
        receipt_path = day / "archive.json"
        old_receipt = old_day / "archive.json"
        existing = storage.read_metadata(receipt_path, required=False, local=False)
        if old_receipt.exists():
            old = json.loads(old_receipt.read_bytes())
            if existing is None:
                storage.save_bytes(receipt_path, old_receipt.read_bytes())
            else:
                for field in ("runs", "supplements"):
                    if any(item not in existing.get(field, []) for item in old.get(field, [])):
                        raise ValueError(f"archive receipt conflict: {old_day}")
    runs = [p.parent.name for p in old_day.glob("runs/*/manifest.json")]
    if runs:
        # Archiving may acquire the same day lock, so it runs outside the import lock.
        archive_daily.archive(project, project, target, config, extra_runs=runs, release=False)
    with storage.day_lock(day):
        receipt = storage.read_metadata(receipt_path, required=False, local=False)
        if receipt:
            for source in sorted((old_day / "supplements").glob("*")):
                if not source.is_file():
                    continue
                key = f"data/daily_log/{target:%Y/%m/%d}/supplements/{source.name}"
                result = object_store.put(s3, bucket, source, key, immutable=True)
                if not any(item["key"] == key for item in receipt["supplements"]):
                    receipt["supplements"].append({"key": key, "uri": result["uri"]})
            storage.save_metadata(receipt_path, receipt)
        latest = old_day / "latest.json"
        if latest.exists():
            value = json.loads(latest.read_bytes())
            if value["run_id"] not in {r["run_id"] for r in (receipt or {}).get("runs", [])}:
                raise ValueError(f"latest run is not archived: {old_day}")
            import_bytes(day / "latest.json", latest.read_bytes())
        review = old_day / "review/manifest.json"
        if review.exists():
            value = normalized_review(json.loads(review.read_bytes()))
            if value["state"] == "completed":
                if not reflection_path(project / "wiki/journal", target).is_file():
                    raise ValueError(f"completed reflection is missing: {old_day}")
            else:
                brief = old_day / "review/brief.md"
                if brief.exists():
                    import_bytes(day / "review/brief.md", brief.read_bytes())
            content = (json.dumps(value, ensure_ascii=False, indent=2) + "\n").encode()
            import_bytes(day / "review/manifest.json", content)
    return {"date": str(target), "runs": len(runs), "published": True}


def remove_empty(root):
    if not root.exists():
        return
    for directory in sorted((p for p in root.rglob("*") if p.is_dir() and not p.is_symlink()),
                            key=lambda p: len(p.parts), reverse=True):
        if not any(directory.iterdir()):
            directory.rmdir()
    if not any(root.iterdir()):
        root.rmdir()


def cleanup_day(project, old_day):
    target = date.fromisoformat("-".join(old_day.parts[-3:]))
    day = daily_evidence_dir(project / "wiki/journal", target)
    s3, bucket = storage.storage_client()
    released = moved = trashed = 0
    with storage.day_lock(day):
        receipt = storage.read_metadata(day / "archive.json", required=False, local=False)
        if receipt:
            for run in receipt["runs"]:
                released += archive_daily.release_run(s3, bucket, old_day / "runs" / run["run_id"], run)
            for item in receipt["supplements"]:
                prefix = f"data/daily_log/{target:%Y/%m/%d}/"
                if not item["key"].startswith(prefix):
                    raise ValueError("supplement receipt is outside its day")
                source = old_day / item["key"][len(prefix):]
                if source.is_file():
                    key, version = object_store.key_path(item["uri"], bucket)
                    if key != item["key"] or source.is_symlink():
                        raise ValueError("invalid supplement receipt")
                    output = io.BytesIO()
                    object_store.read(s3, bucket, key, output, version)
                    if source.read_bytes() != output.getvalue():
                        raise ValueError(f"supplement changed; retained: {source}")
                    source.unlink()
                    released += 1
        review = storage.read_metadata(day / "review/manifest.json", required=False, local=False)
        for name in ("archive.json", "latest.json", "review/manifest.json"):
            source = old_day / name
            if not source.is_file():
                continue
            value = json.loads(source.read_bytes())
            remote = storage.read_metadata(day / name, local=False)
            if name == "archive.json":
                matches = all(item in remote.get(field, []) for field in ("runs", "supplements") for item in value.get(field, []))
            else:
                matches = (normalized_review(value) if name.startswith("review/") else value) == remote
            if not matches:
                raise ValueError(f"metadata changed; retained: {source}")
            source.unlink()
            released += 1
        if review and review["state"] == "completed":
            if not reflection_path(project / "wiki/journal", target).is_file():
                raise ValueError("completed reflection is missing")
            for name in ("brief.md", "dialogue.md", "preparation-notes.md", "preparation-checkpoint.md"):
                source = old_day / "review" / name
                if source.is_file():
                    subprocess.run(["gio", "trash", str(source)], check=True)
                    trashed += 1
        for name in (".archive.lock", "review/.lock"):
            (old_day / name).unlink(missing_ok=True)
        for source in sorted(old_day.rglob("*")):
            if not source.is_file():
                continue
            destination = day / source.relative_to(old_day)
            if destination.exists():
                raise ValueError(f"temporary destination already exists: {destination}")
            destination.parent.mkdir(parents=True, exist_ok=True)
            source.rename(destination)
            moved += 1
        remove_empty(old_day)
    return {"date": str(target), "released": released, "trashed": trashed, "retained_tmp": moved}


def move_prepared(project):
    legacy = project / "feishu/logs/evidence/daily"
    moved = 0
    for source in sorted(legacy.glob("*/*/*/.incomplete*")):
        if source.is_symlink():
            continue
        target = date.fromisoformat(source.parent.name)
        destination = daily_evidence_dir(project / "wiki/journal", target) / source.name
        with storage.day_lock(destination.parent):
            if destination.exists():
                raise ValueError(f"prepared destination already exists: {destination}")
            destination.parent.mkdir(parents=True, exist_ok=True)
            source.rename(destination)
            source.symlink_to(destination, target_is_directory=True)
            moved += 1
    return moved


def move_legacy_workareas(project):
    """Keep unreviewed old work in tmp; frozen backfill paths retain one link."""
    moved = []
    for name in ("backfills", "aggregation", "automation-logs", "visualizations"):
        source = project / "feishu/logs/evidence" / name
        if not source.exists() or source.is_symlink():
            continue
        destination = project / "tmp/periodic-review" / name
        if destination.exists():
            raise ValueError(f"legacy work destination already exists: {destination}")
        destination.parent.mkdir(parents=True, exist_ok=True)
        source.rename(destination)
        if name == "backfills":
            source.symlink_to(destination, target_is_directory=True)
        moved.append(name)
    return moved


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("phase", choices=("publish", "cleanup"))
    parser.add_argument("--project-root", type=Path, default=archive_daily.PROJECT)
    parser.add_argument("--config", type=Path, default=storage.CONFIG)
    args = parser.parse_args()
    project = args.project_root.resolve()
    storage.CONFIG = args.config
    old_root = project / "data/daily_log"
    for day in sorted(p for p in old_root.glob("*/*/*") if p.is_dir()):
        result = publish_day(project, day, args.config) if args.phase == "publish" else cleanup_day(project, day)
        print(json.dumps(result), flush=True)
    if args.phase == "cleanup":
        print(json.dumps({"prepared_moved": move_prepared(project),
                          "legacy_tmp_moved": move_legacy_workareas(project)}))
        remove_empty(old_root)


if __name__ == "__main__":
    main()

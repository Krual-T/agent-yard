#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["boto3>=1.40,<2", "PyYAML>=6.0.2"]
# ///
"""Archive the sealed evidence actually referenced by a report, review or latest pointer."""

import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import date
import fcntl
import io
import json
from pathlib import Path
import re
import sys
from urllib.parse import unquote

import object_store

PROJECT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT / ".agents/skills/periodic-review/scripts"))
from report_common import (daily_evidence_dir, day_output_paths, now_local, parse_frontmatter,
                           resolve_stored_path, sha256_file, verify_sealed_inventory, write_json)


def selected_runs(project, target):
    day = daily_evidence_dir(project / "wiki/logs", target)
    selected = set()
    for file, field in ((day / "latest.json", "run_id"), (day / "review/manifest.json", "evidence_run")):
        if file.is_file():
            value = json.loads(file.read_text()).get(field)
            if value:
                selected.add(value)
    facts = day_output_paths(project / "wiki/logs", target)[0]
    if facts.is_file():
        metadata, body = parse_frontmatter(facts)
        value = metadata.get("x-lifekernel", {}).get("evidence_run")
        if value:
            selected.add(value)
        # A few historical reports cite more than one run from their own day.
        day_pattern = rf"(?:{target:%Y/%m/%d}|{target:%Y/%m}/{target.isoformat()})/runs/([^/\s)#]+)"
        selected.update(unquote(value) for value in re.findall(day_pattern, facts.read_text()))
    for run in selected:
        if run in {".", ".."} or "/" in run or "\\" in run:
            raise ValueError(f"invalid referenced run id: {run}")
    return day, sorted(selected)


def source_run(source_root, target, run_id):
    modern = daily_evidence_dir(source_root / "wiki/logs", target) / "runs" / run_id
    legacy = source_root / "feishu/logs/evidence/daily" / f"{target:%Y/%m}" / target.isoformat() / "runs" / run_id
    for candidate in (modern, legacy):
        if (candidate / "manifest.json").is_file():
            return candidate
    raise FileNotFoundError(f"referenced run has no local manifest: {run_id}")


def release_run(s3, bucket, run_dir, receipt):
    """Release only unchanged inventoried originals after confirming their archive."""
    manifest_file = run_dir / "manifest.json"
    manifest = json.loads(manifest_file.read_text())
    candidates = []
    for item in manifest["files"]:
        path = run_dir / item["path"]
        if path == manifest_file or not path.resolve().is_relative_to(run_dir.resolve()):
            raise ValueError("invalid file in sealed inventory")
        if not path.exists():
            continue
        if (path.is_symlink() or not path.is_file() or path.stat().st_size != item["size"]
                or sha256_file(path) != item["sha256"]):
            raise ValueError(f"local evidence changed; retained: {path}")
        candidates.append((path, item))
    if not candidates:
        return 0
    key, version = object_store.key_path(receipt["manifest"], bucket)
    if key != receipt["prefix"] + "/manifest.json":
        raise ValueError("archive manifest does not match its run prefix")
    remote_manifest = io.BytesIO()
    object_store.read(s3, bucket, key, remote_manifest, version)
    if remote_manifest.getvalue() != manifest_file.read_bytes():
        raise ValueError("archived manifest differs; local evidence retained")
    remote = {item["Key"]: item["Size"] for item in object_store.objects(s3, bucket, receipt["prefix"] + "/")}
    if any(remote.get(receipt["prefix"] + "/" + item["path"]) != item["size"] for _, item in candidates):
        raise ValueError("archive is incomplete; local evidence retained")
    for path, _ in candidates:
        path.unlink()
    parents = {parent for path, _ in candidates for parent in path.parents
               if parent != run_dir and parent.is_relative_to(run_dir)}
    for parent in sorted(parents, key=lambda path: len(path.parts), reverse=True):
        if parent.is_dir() and not any(parent.iterdir()):
            parent.rmdir()
    return len(candidates)


def archive(project, source_root, target, config):
    day, run_ids = selected_runs(project, target)
    if not run_ids:
        raise ValueError(f"{target}: no report, review or latest pointer selects a sealed run")
    day.mkdir(parents=True, exist_ok=True)
    receipt_path = day / "archive.json"
    s3, bucket = object_store.client(config)
    with (day / ".archive.lock").open("w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        receipt = json.loads(receipt_path.read_text()) if receipt_path.exists() else {
            "day": target.isoformat(), "bucket": bucket, "runs": [], "supplements": []}
        if receipt["bucket"] != bucket or receipt["day"] != target.isoformat():
            raise ValueError("existing archive receipt belongs to another bucket or day")
        done = {item["run_id"]: item for item in receipt["runs"]}
        released = 0
        for run_id in run_ids:
            if run_id in done:
                if source_root == project:
                    released += release_run(s3, bucket, day / "runs" / run_id, done[run_id])
                continue
            run_dir = source_run(source_root, target, run_id)
            manifest_file = run_dir / "manifest.json"
            manifest = json.loads(manifest_file.read_text())
            if manifest.get("date") != target.isoformat() or manifest.get("run_id") != run_id:
                raise ValueError(f"manifest identity differs: {run_id}")
            if manifest.get("status") not in {"complete", "partial"}:
                raise ValueError(f"only sealed runs may be archived: {run_id}")
            inventory = verify_sealed_inventory(run_dir, manifest)
            prefix = f"data/daily_log/{target:%Y/%m/%d}/runs/{run_id}"
            files = [record["path"] for record in manifest["files"]]
            with ThreadPoolExecutor(max_workers=8) as pool:
                list(pool.map(lambda name: object_store.put(s3, bucket, run_dir / name,
                     f"{prefix}/{name}", immutable=True), files))
            # Publish the original manifest only after every inventoried object exists.
            uploaded = object_store.put(s3, bucket, manifest_file, prefix + "/manifest.json", immutable=True)
            for draft in manifest.get("draft_sources", []):
                current = resolve_stored_path(project, draft["path"])
                if "/supplements/" not in current.as_posix():
                    continue
                key = current.relative_to(project).as_posix()
                local = source_root / key
                if not local.exists():
                    local = source_root / draft["path"]
                result = object_store.put(s3, bucket, local, key, immutable=True)
                if not any(item["key"] == key for item in receipt["supplements"]):
                    receipt["supplements"].append({"key": key, "uri": result["uri"]})
            item = {"run_id": run_id, "prefix": prefix, "files": inventory["files"] + 1,
                    "bytes": inventory["bytes"] + manifest_file.stat().st_size,
                    "manifest": uploaded["uri"], "archived_at": now_local().isoformat()}
            done[run_id] = item
            receipt["runs"] = list(done.values())
            receipt["archived_at"] = now_local().isoformat()
            temporary = receipt_path.with_suffix(".pending")
            write_json(temporary, receipt)
            temporary.replace(receipt_path)
            if source_root == project:
                released += release_run(s3, bucket, run_dir, item)
        if source_root == project:
            for item in receipt["supplements"]:
                local = project / item["key"]
                if not local.resolve().is_relative_to(day.resolve()):
                    raise ValueError("supplement is outside its archive day")
                if not local.exists():
                    continue
                key, version = object_store.key_path(item["uri"], bucket)
                if key != item["key"] or local.is_symlink():
                    raise ValueError("invalid supplement receipt")
                remote = io.BytesIO()
                object_store.read(s3, bucket, key, remote, version)
                if local.read_bytes() != remote.getvalue():
                    raise ValueError("supplement changed; local file retained")
                local.unlink()
                released += 1
        return {"day": target.isoformat(), "selected_runs": run_ids,
                "archived_runs": len(done), "files": sum(i["files"] for i in done.values()),
                "bytes": sum(i["bytes"] for i in done.values()), "released_local_files": released}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("date", type=date.fromisoformat)
    parser.add_argument("--project-root", type=Path, default=PROJECT)
    parser.add_argument("--source-root", type=Path, help="migration only: read original evidence from this checkout")
    parser.add_argument("--config", type=Path, default=Path("~/.config/lifekernel/object-storage.json"))
    args = parser.parse_args()
    project = args.project_root.resolve()
    result = archive(project, (args.source_root or project).resolve(), args.date, args.config)
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    main()

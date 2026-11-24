#!/usr/bin/env python3
"""Shared date, path, and OKF helpers for periodic reports."""

from __future__ import annotations

import hashlib
import json
import os
import re
import subprocess
from dataclasses import dataclass
from datetime import date, datetime, time, timedelta
from pathlib import Path
from typing import Any, Iterable
from urllib.parse import parse_qs, quote, unquote, urlsplit
from zoneinfo import ZoneInfo

import yaml


TIMEZONE = ZoneInfo("Asia/Shanghai")
REPORT_BOUNDARY_TIME = time(8, 5)
DAILY_REVIEW_START_DATE = date(2026, 10, 2)
REVIEW_BOUNDARY_TIME = time(23, 30)
WINDOW_CONTRACT_EFFECTIVE_AT = datetime(2026, 8, 15, 8, 5, tzinfo=TIMEZONE)
RESERVED_MARKDOWN = {"AGENTS.md", "index.md", "log.md"}
RESERVED_DIRECTORIES = {"evidence"}


@dataclass(frozen=True)
class PeriodSpec:
    kind: str
    period_id: str
    start: datetime
    end: datetime
    input_paths: tuple[Path, ...]
    baseline_path: Path
    facts_output: Path
    analysis_output: Path


def now_local() -> datetime:
    return datetime.now(TIMEZONE)


def normalize_now(value: date | datetime) -> datetime:
    if isinstance(value, datetime):
        if value.tzinfo is None:
            return value.replace(tzinfo=TIMEZONE)
        return value.astimezone(TIMEZONE)
    return datetime.combine(value, time.max, TIMEZONE)


def parse_timestamp(value: str) -> datetime:
    parsed = datetime.fromisoformat(value)
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=TIMEZONE)
    return parsed.astimezone(TIMEZONE)


def report_boundary(value: date) -> datetime:
    """Return the historical 08:05 boundary, including for newer dates."""
    return datetime.combine(value, REPORT_BOUNDARY_TIME, TIMEZONE)


def day_window(target: date) -> tuple[datetime, datetime]:
    if target < DAILY_REVIEW_START_DATE:
        start = report_boundary(target)
        return start, start + timedelta(days=1)
    if target == DAILY_REVIEW_START_DATE:
        return report_boundary(target), datetime.combine(target, REVIEW_BOUNDARY_TIME, TIMEZONE)
    end = datetime.combine(target, REVIEW_BOUNDARY_TIME, TIMEZONE)
    return end - timedelta(days=1), end


def parse_date(value: str) -> date:
    return date.fromisoformat(value)


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def file_inventory(root: Path) -> list[dict[str, Any]]:
    records = []
    for path in sorted(item for item in root.rglob("*") if item.is_file()):
        records.append(
            {
                "path": path.relative_to(root).as_posix(),
                "size": path.stat().st_size,
                "sha256": sha256_file(path),
            }
        )
    return records


def verify_sealed_inventory(run_dir: Path, manifest: dict) -> dict[str, int]:
    """Verify an archive/restore against the inventory already saved at collection."""
    records = manifest.get("files")
    if not isinstance(records, list) or not records:
        raise ValueError("sealed run has no saved file inventory")
    root = run_dir.resolve()
    seen = set()
    total = 0
    for record in records:
        relative = Path(record["path"])
        path = run_dir / relative
        if (relative.is_absolute() or ".." in relative.parts or relative.as_posix() in seen
                or not path.resolve().is_relative_to(root) or not path.is_file()):
            raise ValueError(f"missing or invalid sealed file: {relative}")
        seen.add(relative.as_posix())
        if path.stat().st_size != record["size"] or sha256_file(path) != record["sha256"]:
            raise ValueError(f"sealed inventory mismatch: {relative}")
        total += record["size"]
    return {"files": len(seen), "bytes": total}


def write_json(path: Path, value: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def load_json(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return slug or "source"


def relative_resource(source: Path, concept: Path) -> str:
    return Path(os.path.relpath(source, concept.parent)).as_posix()


def parse_frontmatter(path: Path) -> tuple[dict[str, Any], str]:
    text = path.read_text(encoding="utf-8")
    match = re.match(r"^---\s*\n(.*?)\n---\s*\n?", text, re.DOTALL)
    if not match:
        raise ValueError(f"missing YAML frontmatter: {path}")
    data = yaml.safe_load(match.group(1)) or {}
    if not isinstance(data, dict):
        raise ValueError(f"frontmatter must be a mapping: {path}")
    return data, text[match.end() :]


def day_output_paths(report_root: Path, target: date) -> tuple[Path, Path]:
    parent = report_root / "days" / f"{target:%Y}" / f"{target:%m}" / f"{target:%d}"
    return parent / "facts.md", parent / "analysis.md"


def daily_evidence_root(report_root: Path) -> Path:
    """Keep the real Wiki free of raw evidence; scratch bundles remain isolated."""
    if report_root.name in {"journal", "logs"} and report_root.parent.name == "wiki":
        from daily_storage import LOCAL_ROOT
        return report_root.parent.parent / LOCAL_ROOT
    return report_root / "evidence/daily"


def daily_evidence_dir(report_root: Path, target: date) -> Path:
    root = daily_evidence_root(report_root)
    if report_root.name in {"journal", "logs"} and report_root.parent.name == "wiki":
        return root / f"{target:%Y/%m/%d}"
    return root / f"{target:%Y/%m}" / target.isoformat()


def reflection_path(report_root: Path, target: date) -> Path:
    return day_output_paths(report_root, target)[0].with_name("reflection.md")


def resolve_stored_path(project: Path, value: str | Path) -> Path:
    """Relocate known archived paths without changing a sealed manifest's bytes."""
    raw = str(value)
    if raw.startswith("s3://"):
        return archived_source_path(project, raw)
    if re.match(r"^[a-z][a-z0-9+.-]*://", raw, re.I):
        raise ValueError("a resource URI is not a local evidence path")
    from daily_storage import LOCAL_ROOT, OBJECT_ROOT
    daily_prefixes = (LOCAL_ROOT + "/", "tmp/periodic-review/daily_log/", OBJECT_ROOT + "/", "data/daily_log/")
    for prefix in (*daily_prefixes, "feishu/logs/", "wiki/logs/", "wiki/journal/"):
        marker = "/" + prefix
        if raw.startswith(prefix):
            relative = raw
        elif marker in raw:
            relative = prefix + raw.split(marker, 1)[1]
        else:
            continue
        if relative.startswith("feishu/logs/evidence/daily/"):
            tail = relative.removeprefix("feishu/logs/evidence/daily/").split("/")
            if len(tail) >= 3:
                target = date.fromisoformat(tail[2])
                suffix = "/".join(tail[3:])
                if suffix == "review/reflection.md":
                    return reflection_path(project / "wiki/journal", target)
                return project / LOCAL_ROOT / f"{target:%Y/%m/%d}" / suffix
        elif relative.startswith("feishu/logs/") and not relative.startswith("feishu/logs/evidence/"):
            relative = "wiki/logs/" + relative.removeprefix("feishu/logs/")
        for daily_prefix in daily_prefixes:
            if relative.startswith(daily_prefix):
                return project / LOCAL_ROOT / relative.removeprefix(daily_prefix)
        if relative.startswith(("wiki/logs/", "wiki/journal/")):
            relative = re.sub(r"^wiki/(?:logs|journal)/", "wiki/journal/", relative)
            match = re.match(r"wiki/journal/days/(\d{4})/(\d{2})/(\d{4}-\d{2}-\d{2})(/.*)?$", relative)
            if match:
                target = date.fromisoformat(match[3])
                if (target.year, target.month) != (int(match[1]), int(match[2])):
                    raise ValueError("stored Wiki day path does not match its date")
                relative = f"wiki/journal/days/{target:%Y/%m/%d}" + (match[4] or "")
        return project / relative
    return project / value


def _object_reference(resource: str) -> tuple[str, str, str | None]:
    uri = urlsplit(resource)
    key = unquote(uri.path.lstrip("/"))
    query = parse_qs(uri.query, keep_blank_values=True)
    if (uri.scheme != "s3" or not uri.netloc or not key or uri.fragment
            or ".." in Path(key).parts or key.startswith("/")
            or set(query) - {"versionId"} or len(query.get("versionId", [])) > 1):
        raise ValueError(f"invalid evidence object URI: {resource}")
    return uri.netloc, key, query.get("versionId", [None])[0]


def archived_resource(project: Path, path: Path) -> str | None:
    """Map only successfully archived inventory entries or supplements to S3."""
    project = project.resolve()
    path = resolve_stored_path(project, path).resolve()
    from daily_storage import LOCAL_ROOT, metadata_key, metadata_uri, read_metadata
    root = project / LOCAL_ROOT
    if not path.is_relative_to(root):
        return None
    parts = path.relative_to(root).parts
    if len(parts) < 5:
        return None
    try:
        day = date.fromisoformat("-".join(parts[:3]))
    except ValueError:
        return None
    day_root = root.joinpath(*parts[:3])
    receipt_path = day_root / "archive.json"
    receipt = read_metadata(receipt_path, required=False, local=False)
    if receipt is None:
        return None
    if receipt.get("day") != day.isoformat():
        raise ValueError(f"archive receipt date mismatch: {receipt_path}")
    key = metadata_key(path)
    if parts[3] == "supplements":
        record = next((item for item in receipt.get("supplements", []) if item.get("key") == key), None)
        resource = record.get("uri") if record else None
    elif parts[3] == "runs" and len(parts) >= 6:
        prefix = metadata_key(day_root / "runs" / parts[4] / "manifest.json").removesuffix("/manifest.json")
        record = next((item for item in receipt.get("runs", [])
                       if item.get("run_id") == parts[4] and item.get("prefix") == prefix), None)
        if not record or not record.get("archived_at"):
            return None
        bucket, manifest_key, version = _object_reference(record["manifest"])
        if bucket != receipt.get("bucket") or manifest_key != prefix + "/manifest.json" or not version:
            raise ValueError(f"archive receipt manifest mismatch: {receipt_path}")
        if parts[5:] == ("manifest.json",):
            resource = record["manifest"]
        else:
            manifest = read_metadata(day_root / "runs" / parts[4] / "manifest.json", local=False, version=version)
            if (manifest.get("run_id") != parts[4] or manifest.get("date") != day.isoformat()
                    or manifest.get("status") not in {"complete", "partial"}):
                raise ValueError(f"archive run does not match sealed evidence: {prefix}")
            relative = "/".join(parts[5:])
            if not any(item.get("path") == relative for item in manifest.get("files", [])):
                return None
            resource = f"s3://{bucket}/{quote(key, safe='/')}"
    else:
        return None
    if not resource:
        return None
    bucket, saved_key, version = _object_reference(resource)
    if bucket != receipt.get("bucket") or saved_key != key or (parts[3] == "supplements" and not version):
        raise ValueError(f"archive receipt object mismatch: {receipt_path}")
    if bucket != _object_reference(metadata_uri(path))[0]:
        raise ValueError(f"archive receipt bucket differs from configured storage: {receipt_path}")
    return f"s3://{bucket}/{quote(key, safe='/')}" + (f"?versionId={quote(version, safe='')}" if version else "")


def archived_source_path(project: Path, resource: str) -> Path:
    """Validate an S3 reference against its remote receipt and sealed inventory."""
    reference = _object_reference(resource)
    path = resolve_stored_path(project.resolve(), reference[1])
    expected = archived_resource(project, path)
    if expected is None or _object_reference(expected) != reference:
        raise ValueError(f"source is not a recorded archive object: {resource}")
    return path


def load_evidence_manifest(project: Path, path: Path) -> dict:
    """Read archived manifests at their recorded version, or an unfinished local run."""
    from daily_storage import read_metadata
    path = resolve_stored_path(project, path)
    resource = archived_resource(project, path)
    version = _object_reference(resource)[2] if resource else None
    return read_metadata(path, local=resource is None, version=version)


def select_latest(project: Path, day: Path) -> dict | None:
    """Choose the newest sealed run across pending local work and persisted state."""
    from daily_storage import metadata_key, read_metadata
    pointer = day / "latest.json"
    if metadata_key(pointer) is None:
        return read_metadata(pointer, required=False)
    remote = read_metadata(pointer, required=False, local=False)
    local = read_metadata(pointer) if pointer.is_file() else None
    if local is None or remote is None:
        return remote or local
    local_path = resolve_stored_path(project, local["manifest"]).resolve()
    remote_path = resolve_stored_path(project, remote["manifest"]).resolve()
    if local_path == remote_path:
        return remote
    def order(path: Path):
        evidence = load_evidence_manifest(project, path)
        if (path.parent.parent != (day / "runs").resolve()
                or evidence.get("run_id") != path.parent.name
                or evidence.get("date") != "-".join(day.parts[-3:])
                or evidence.get("status") not in {"complete", "partial"}):
            raise ValueError("latest pointer does not identify a sealed run in this day")
        return parse_timestamp(str(evidence["completed_at"])), evidence["run_id"]
    return local if order(local_path) > order(remote_path) else remote


def stat_archived_resources(project: Path, resources: dict[str, int | None]) -> None:
    """Check referenced object metadata in one process, without downloading originals."""
    if not resources:
        return
    from daily_storage import CONFIG
    uris = list(resources)
    result = subprocess.run(["uv", "run", str(project / "scripts/object_store.py"), "--config", str(CONFIG), "stat", *uris],
                            cwd=project, capture_output=True, text=True)
    if result.returncode:
        from daily_storage import StorageError
        raise StorageError(f"archived evidence unavailable: {result.stderr.strip() or 'object stat failed'}")
    records = json.loads(result.stdout)
    records = records if isinstance(records, list) else [records]
    if len(records) != len(uris):
        raise ValueError("object stat returned an incomplete response")
    for uri, record in zip(uris, records):
        _, key, version = _object_reference(uri)
        if (record.get("key") != key or (version and record.get("version_id") != version)
                or (resources[uri] is not None and record.get("bytes") != resources[uri])):
            raise ValueError(f"archived evidence metadata mismatch: {uri}")


def relocated_evidence(manifest: dict, project: Path, report: Path) -> dict:
    """Return a read context in the current layout, leaving the saved record intact."""
    target = date.fromisoformat(manifest["date"])
    facts, analysis = day_output_paths(report, target)
    result = {**manifest, "facts_output": project_relative(facts, project),
              "analysis_output": project_relative(analysis, project)}
    result["draft_sources"] = []
    for source in manifest.get("draft_sources", []):
        path = resolve_stored_path(project, source["path"])
        resource = archived_resource(project, path)
        result["draft_sources"].append({**source, "path": resource or project_relative(path, project),
                                         "resource": resource or relative_resource(path, facts)})
    if manifest.get("baseline"):
        baseline = dict(manifest["baseline"])
        if baseline.get("path"):
            path = resolve_stored_path(project, baseline["path"])
            baseline.update(path=project_relative(path, project), resource=relative_resource(path, facts))
        result["baseline"] = baseline
    return result


def week_dates(anchor: date) -> tuple[date, date, list[date]]:
    monday = anchor - timedelta(days=anchor.weekday())
    end = monday + timedelta(days=5)
    start = end - timedelta(days=7)
    return start, end, [start + timedelta(days=offset) for offset in range(7)]


def week_window(anchor: date) -> tuple[datetime, datetime, list[date]]:
    _, _, days = week_dates(anchor)
    return day_window(days[0])[0], day_window(days[-1])[1], days


def latest_completed_day(current: date | datetime) -> date:
    now = normalize_now(current)
    target = now.date()
    while day_window(target)[1] > now:
        target -= timedelta(days=1)
    return target


def latest_completed_week(current: date | datetime) -> date:
    now = normalize_now(current)
    anchor = now.date() - timedelta(days=now.weekday())
    while week_window(anchor)[1] > now:
        anchor -= timedelta(days=7)
    return anchor


def month_bounds(target: date) -> tuple[date, date]:
    start = target.replace(day=1)
    end = date(start.year + (start.month == 12), 1 if start.month == 12 else start.month + 1, 1)
    return start, end


def month_dates(target: date) -> tuple[date, date, list[date]]:
    start, end = month_bounds(target)
    count = (end - start).days
    return start, end, [start + timedelta(days=offset) for offset in range(count)]


def month_window(target: date) -> tuple[datetime, datetime, list[date]]:
    _, _, days = month_dates(target)
    return day_window(days[0])[0], day_window(days[-1])[1], days


def previous_month(current: date | datetime) -> date:
    """Return the last day label of the latest month whose window has closed."""
    now = normalize_now(current)
    _, next_month = month_bounds(now.date())
    target = next_month - timedelta(days=1)
    while month_window(target)[1] > now:
        target = target.replace(day=1) - timedelta(days=1)
    return target


def year_window(year: int) -> tuple[datetime, datetime]:
    return day_window(date(year, 1, 1))[0], day_window(date(year, 12, 31))[1]


def period_window_for_id(kind: str, period_id: str) -> tuple[datetime, datetime]:
    if kind == "day":
        return day_window(date.fromisoformat(period_id))
    if kind == "week":
        match = re.fullmatch(r"(\d{4})-W(\d{2})", period_id)
        if not match:
            raise ValueError("week period id must be YYYY-WNN")
        anchor = date.fromisocalendar(int(match.group(1)), int(match.group(2)), 1)
        start, end, _ = week_window(anchor)
        return start, end
    if kind == "month":
        start, end, _ = month_window(date.fromisoformat(f"{period_id}-01"))
        return start, end
    if kind == "year":
        return year_window(int(period_id))
    raise ValueError(f"unsupported period: {kind}")


def latest_completed_year(current: date | datetime) -> int:
    now = normalize_now(current)
    year = now.year
    while year_window(year)[1] > now:
        year -= 1
    return year


def resolve_week_target(value: str | None, current: date | datetime) -> date:
    if not value:
        return latest_completed_week(current)
    match = re.fullmatch(r"(\d{4})-W(\d{2})", value)
    if match:
        return date.fromisocalendar(int(match.group(1)), int(match.group(2)), 1)
    return parse_date(value)


def resolve_month_target(value: str | None, current: date | datetime) -> date:
    if not value:
        return previous_month(current)
    if not re.fullmatch(r"\d{4}-\d{2}", value):
        raise ValueError("month target must be YYYY-MM")
    return date.fromisoformat(f"{value}-01")


def resolve_year_target(value: str | None, current: date | datetime) -> int:
    if not value:
        return latest_completed_year(current)
    if not re.fullmatch(r"\d{4}", value):
        raise ValueError("year target must be YYYY")
    return int(value)


def build_period_spec(
    report_root: Path,
    kind: str,
    target: str | None,
    current: date | datetime,
) -> PeriodSpec:
    knowledge = report_root
    if kind == "week":
        anchor = resolve_week_target(target, current)
        start, end, days = week_window(anchor)
        iso_year, iso_week, _ = anchor.isocalendar()
        period_id = f"{iso_year}-W{iso_week:02d}"
        inputs = tuple(day_output_paths(report_root, item)[0] for item in days)
        parent = knowledge / "weeks" / str(iso_year) / period_id
        previous_start = anchor - timedelta(days=7)
        previous_year, previous_week, _ = previous_start.isocalendar()
        baseline = (
            knowledge
            / "weeks"
            / str(previous_year)
            / f"{previous_year}-W{previous_week:02d}"
            / "facts.md"
        )
    elif kind == "month":
        anchor = resolve_month_target(target, current)
        start, end, days = month_window(anchor)
        period_id = f"{anchor:%Y-%m}"
        inputs = tuple(day_output_paths(report_root, item)[0] for item in days)
        parent = knowledge / "months" / str(anchor.year) / period_id
        previous = anchor - timedelta(days=1)
        baseline = (
            knowledge
            / "months"
            / str(previous.year)
            / f"{previous:%Y-%m}"
            / "facts.md"
        )
    elif kind == "year":
        year = resolve_year_target(target, current)
        start, end = year_window(year)
        period_id = str(year)
        inputs = tuple(
            knowledge / "months" / str(year) / f"{year}-{month:02d}" / "facts.md"
            for month in range(1, 13)
        )
        parent = knowledge / "years" / period_id
        baseline = knowledge / "years" / str(year - 1) / "facts.md"
    else:
        raise ValueError(f"unsupported period: {kind}")
    return PeriodSpec(
        kind=kind,
        period_id=period_id,
        start=start,
        end=end,
        input_paths=inputs,
        baseline_path=baseline,
        facts_output=parent / "facts.md",
        analysis_output=parent / "analysis.md",
    )


def project_relative(path: Path, project_root: Path) -> str:
    try:
        return path.resolve().relative_to(project_root.resolve()).as_posix()
    except ValueError:
        return str(path.resolve())


def unique_source_ids(paths: Iterable[Path]) -> list[tuple[str, Path]]:
    result = []
    used: set[str] = set()
    for path in paths:
        base = slugify(path.stem)
        source_id = base
        suffix = 2
        while source_id in used:
            source_id = f"{base}-{suffix}"
            suffix += 1
        used.add(source_id)
        result.append((source_id, path))
    return result

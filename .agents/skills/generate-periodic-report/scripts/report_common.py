#!/usr/bin/env python3
"""Shared date, path, and OKF helpers for periodic reports."""

from __future__ import annotations

import hashlib
import json
import os
import re
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Any, Iterable
from zoneinfo import ZoneInfo

import yaml


TIMEZONE = ZoneInfo("Asia/Shanghai")
RESERVED_MARKDOWN = {"AGENTS.md", "index.md", "log.md"}
RESERVED_DIRECTORIES = {"evidence"}


@dataclass(frozen=True)
class PeriodSpec:
    kind: str
    period_id: str
    start: date
    end: date
    input_paths: tuple[Path, ...]
    baseline_path: Path
    facts_output: Path
    analysis_output: Path


def now_local() -> datetime:
    return datetime.now(TIMEZONE)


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
    parent = report_root / "days" / f"{target:%Y}" / f"{target:%m}" / target.isoformat()
    return parent / "facts.md", parent / "analysis.md"


def week_dates(anchor: date) -> tuple[date, date, list[date]]:
    monday = anchor - timedelta(days=anchor.weekday())
    saturday = monday + timedelta(days=5)
    return monday, saturday, [monday + timedelta(days=offset) for offset in range(5)]


def latest_completed_week(today: date) -> date:
    monday = today - timedelta(days=today.weekday())
    return monday if today.weekday() >= 5 else monday - timedelta(days=7)


def month_bounds(target: date) -> tuple[date, date]:
    start = target.replace(day=1)
    end = date(start.year + (start.month == 12), 1 if start.month == 12 else start.month + 1, 1)
    return start, end


def month_dates(target: date) -> tuple[date, date, list[date]]:
    start, end = month_bounds(target)
    count = (end - start).days
    return start, end, [start + timedelta(days=offset) for offset in range(count)]


def previous_month(today: date) -> date:
    return today.replace(day=1) - timedelta(days=1)


def resolve_week_target(value: str | None, today: date) -> date:
    if not value:
        return latest_completed_week(today)
    match = re.fullmatch(r"(\d{4})-W(\d{2})", value)
    if match:
        return date.fromisocalendar(int(match.group(1)), int(match.group(2)), 1)
    return parse_date(value)


def resolve_month_target(value: str | None, today: date) -> date:
    if not value:
        return previous_month(today)
    if not re.fullmatch(r"\d{4}-\d{2}", value):
        raise ValueError("month target must be YYYY-MM")
    return date.fromisoformat(f"{value}-01")


def resolve_year_target(value: str | None, today: date) -> int:
    if not value:
        return today.year - 1
    if not re.fullmatch(r"\d{4}", value):
        raise ValueError("year target must be YYYY")
    return int(value)


def build_period_spec(report_root: Path, kind: str, target: str | None, today: date) -> PeriodSpec:
    knowledge = report_root
    if kind == "week":
        anchor = resolve_week_target(target, today)
        start, end, days = week_dates(anchor)
        iso_year, iso_week, _ = start.isocalendar()
        period_id = f"{iso_year}-W{iso_week:02d}"
        inputs = tuple(day_output_paths(report_root, item)[0] for item in days)
        parent = knowledge / "weeks" / str(iso_year) / period_id
        previous_start = start - timedelta(days=7)
        previous_year, previous_week, _ = previous_start.isocalendar()
        baseline = (
            knowledge
            / "weeks"
            / str(previous_year)
            / f"{previous_year}-W{previous_week:02d}"
            / "facts.md"
        )
    elif kind == "month":
        anchor = resolve_month_target(target, today)
        start, end, days = month_dates(anchor)
        period_id = f"{start:%Y-%m}"
        inputs = tuple(day_output_paths(report_root, item)[0] for item in days)
        parent = knowledge / "months" / str(start.year) / period_id
        previous = start - timedelta(days=1)
        baseline = (
            knowledge
            / "months"
            / str(previous.year)
            / f"{previous:%Y-%m}"
            / "facts.md"
        )
    elif kind == "year":
        year = resolve_year_target(target, today)
        start, end = date(year, 1, 1), date(year + 1, 1, 1)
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

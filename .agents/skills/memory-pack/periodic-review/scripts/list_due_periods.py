#!/usr/bin/env python3
"""List completed report periods that still need stable output."""

from __future__ import annotations

import argparse
import json
import re
from datetime import date, datetime, time, timedelta
from pathlib import Path
from typing import Iterable

from daily_storage import stored_dates

from report_common import (
    build_period_spec,
    day_output_paths,
    daily_evidence_dir,
    daily_evidence_root,
    latest_completed_week,
    latest_completed_day,
    latest_completed_year,
    load_evidence_manifest,
    month_dates,
    now_local,
    normalize_now,
    parse_frontmatter,
    parse_timestamp,
    period_window_for_id,
    previous_month,
    TIMEZONE,
    WINDOW_CONTRACT_EFFECTIVE_AT,
)


PERIOD_TYPES = {
    "day": "Daily Fact Record",
    "week": "Weekly Fact Record",
    "month": "Monthly Fact Record",
    "year": "Yearly Fact Record",
}


def is_complete_fact(path: Path, period: str) -> bool:
    if not path.is_file():
        return False
    try:
        frontmatter, _ = parse_frontmatter(path)
    except (OSError, ValueError):
        return False
    profile = frontmatter.get("x-lifekernel")
    if period == "day" and isinstance(profile, dict):
        from daily_review import read_review
        from report_common import DAILY_REVIEW_START_DATE
        from project_dialogues import coverage_matches, source_config
        try:
            target = date.fromisoformat("-".join(path.parent.parts[-3:]))
            if target >= DAILY_REVIEW_START_DATE:
                review = read_review(path.parents[4], target)
                if not review or review.get("state") != "completed":
                    return False
            required = source_config(target)
            if required:
                day_root = daily_evidence_dir(path.parents[4], target)
                run_id = profile.get("evidence_run", "")
                if not run_id or Path(str(run_id)).name != run_id:
                    return False
                bundle = path.parents[4]
                project = bundle.parent.parent if bundle.name in {"journal", "logs"} and bundle.parent.name == "wiki" else bundle.parent
                manifest = load_evidence_manifest(project, day_root / "runs" / run_id / "manifest.json")
                if manifest.get("status") != "complete" or any(
                    not coverage_matches(manifest.get("source_status", {}).get(s["id"], {}), s, complete=True)
                    for s in required
                ):
                    return False
        except (ValueError, OSError, KeyError, IndexError, TypeError):
            return False
    return bool(
        frontmatter.get("type") == PERIOD_TYPES[period]
        and frontmatter.get("status") == "stable"
        and isinstance(profile, dict)
        and profile.get("period") == period
        and profile.get("coverage") == "complete"
    )


def iter_days(start: date, end: date) -> Iterable[date]:
    current = start
    while current <= end:
        yield current
        current += timedelta(days=1)


def month_start(value: date) -> date:
    return value.replace(day=1)


def next_month(value: date) -> date:
    return (value.replace(day=28) + timedelta(days=4)).replace(day=1)


def complete_day_dates(report_root: Path) -> list[date]:
    result = []
    for path in report_root.glob("days/*/*/*/facts.md"):
        try:
            target = date.fromisoformat("-".join(path.parent.parts[-3:]))
        except ValueError:
            continue
        if is_complete_fact(path, "day"):
            result.append(target)
    return sorted(result)


def parse_week_id(value: str) -> date | None:
    match = re.fullmatch(r"(\d{4})-W(\d{2})", value)
    if not match:
        return None
    try:
        return date.fromisocalendar(int(match.group(1)), int(match.group(2)), 1)
    except ValueError:
        return None


def complete_period_starts(report_root: Path, period: str) -> list[date]:
    patterns = {
        "week": "weeks/*/*/facts.md",
        "month": "months/*/*/facts.md",
        "year": "years/*/facts.md",
    }
    result = []
    for path in report_root.glob(patterns[period]):
        value = path.parent.name
        try:
            if period == "week":
                target = parse_week_id(value)
                if target is None:
                    continue
            elif period == "month":
                target = date.fromisoformat(f"{value}-01")
            else:
                target = date(int(value), 1, 1)
        except ValueError:
            continue
        if is_complete_fact(path, period):
            result.append(target)
    return sorted(result)


def expected_fact_window(path: Path, period: str) -> tuple[datetime, datetime] | None:
    try:
        period_id = "-".join(path.parent.parts[-3:]) if period == "day" else path.parent.name
        return period_window_for_id(period, period_id)
    except ValueError:
        return None


def fact_window_is_compatible(path: Path, period: str) -> bool:
    expected = expected_fact_window(path, period)
    if expected is None or expected[0] < WINDOW_CONTRACT_EFFECTIVE_AT:
        return True
    try:
        frontmatter, _ = parse_frontmatter(path)
        profile = frontmatter.get("x-lifekernel") or {}
        actual = (parse_timestamp(str(profile["start"])), parse_timestamp(str(profile["end"])))
    except (KeyError, TypeError, ValueError):
        return False
    return actual == expected


def due_days(report_root: Path, current: date | datetime) -> dict[str, object]:
    end = latest_completed_day(current)
    # Existing output or evidence establishes the started range, even if no
    # complete fact survived. Do not backfill before initial activation.
    started = stored_dates(daily_evidence_root(report_root))
    for root, pattern in ((report_root / "days", "*/*/*"), (daily_evidence_root(report_root), "*/*/*")):
        for path in root.glob(pattern):
            if not path.is_dir():
                continue
            try:
                label = path.name if len(path.name) == 10 else "-".join(path.parts[-3:])
                started.append(date.fromisoformat(label))
            except ValueError:
                continue
    start = min(started) if started else end
    targets = [
        target.isoformat()
        for target in iter_days(start, end)
        if not is_complete_fact(day_output_paths(report_root, target)[0], "day")
    ]
    return {"targets": targets, "blocked": [], "skipped_initial_incomplete": []}


def period_inputs_complete(paths: Iterable[Path], input_period: str) -> bool:
    return all(
        is_complete_fact(path, input_period) and fact_window_is_compatible(path, input_period)
        for path in paths
    )


def crosses_window_migration(start: datetime, end: datetime) -> bool:
    return start < WINDOW_CONTRACT_EFFECTIVE_AT <= end


def due_weeks(report_root: Path, current: date | datetime) -> dict[str, object]:
    end = latest_completed_week(current)
    completed = complete_period_starts(report_root, "week")
    start = completed[-1] + timedelta(days=7) if completed else end
    targets: list[str] = []
    blocked: list[str] = []
    skipped: list[str] = []
    current = start
    while current <= end:
        period_id = f"{current.isocalendar().year}-W{current.isocalendar().week:02d}"
        spec = build_period_spec(report_root, "week", period_id, current)
        if is_complete_fact(spec.facts_output, "week"):
            current += timedelta(days=7)
            continue
        if crosses_window_migration(spec.start, spec.end):
            skipped.append(period_id)
            current += timedelta(days=7)
            continue
        if not period_inputs_complete(spec.input_paths, "day"):
            blocked.append(period_id)
            break
        targets.append(period_id)
        current += timedelta(days=7)
    return {"targets": targets, "blocked": blocked, "skipped_initial_incomplete": skipped}


def due_months(report_root: Path, current: date | datetime) -> dict[str, object]:
    completed = complete_period_starts(report_root, "month")
    days = complete_day_dates(report_root)
    if completed:
        start = next_month(completed[-1])
        chain_started = True
    elif days:
        start = month_start(days[0])
        chain_started = False
    else:
        return {"targets": [], "blocked": [], "skipped_initial_incomplete": []}

    end = month_start(previous_month(current))
    targets: list[str] = []
    blocked: list[str] = []
    skipped: list[str] = []
    current = start
    while current <= end:
        period_id = current.strftime("%Y-%m")
        spec = build_period_spec(report_root, "month", period_id, current)
        if is_complete_fact(spec.facts_output, "month"):
            chain_started = True
        elif crosses_window_migration(spec.start, spec.end):
            skipped.append(period_id)
            chain_started = True
        elif period_inputs_complete(spec.input_paths, "day"):
            targets.append(period_id)
            chain_started = True
        elif chain_started:
            blocked.append(period_id)
            break
        else:
            skipped.append(period_id)
        current = next_month(current)
    return {"targets": targets, "blocked": blocked, "skipped_initial_incomplete": skipped}


def due_years(report_root: Path, current: date | datetime) -> dict[str, object]:
    completed = complete_period_starts(report_root, "year")
    months = complete_period_starts(report_root, "month")
    if completed:
        start_year = completed[-1].year + 1
        chain_started = True
    elif months:
        start_year = months[0].year
        chain_started = False
    else:
        return {"targets": [], "blocked": [], "skipped_initial_incomplete": []}

    targets: list[str] = []
    blocked: list[str] = []
    skipped: list[str] = []
    for year in range(start_year, latest_completed_year(current) + 1):
        period_id = str(year)
        spec = build_period_spec(report_root, "year", period_id, current)
        if is_complete_fact(spec.facts_output, "year"):
            chain_started = True
        elif crosses_window_migration(spec.start, spec.end):
            skipped.append(period_id)
            chain_started = True
        elif period_inputs_complete(spec.input_paths, "month"):
            targets.append(period_id)
            chain_started = True
        elif chain_started:
            blocked.append(period_id)
            break
        else:
            skipped.append(period_id)
    return {"targets": targets, "blocked": blocked, "skipped_initial_incomplete": skipped}


def list_due_periods(
    report_root: Path,
    period: str,
    current: date | datetime,
) -> dict[str, object]:
    handlers = {
        "day": due_days,
        "week": due_weeks,
        "month": due_months,
        "year": due_years,
    }
    now = normalize_now(current)
    result = handlers[period](report_root, now)
    return {
        "period": period,
        "now": now.isoformat(),
        "timezone": str(TIMEZONE),
        "window_contract_effective_at": WINDOW_CONTRACT_EFFECTIVE_AT.isoformat(),
        **result,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--period", required=True, choices=("day", "week", "month", "year"))
    parser.add_argument("--report-root", default="wiki/journal")
    parser.add_argument("--now", help="Override the Asia/Shanghai current time (ISO 8601)")
    parser.add_argument("--today", help="Legacy date override; interpreted at 23:59:59")
    args = parser.parse_args()

    if args.now:
        current = parse_timestamp(args.now)
    elif args.today:
        current = datetime.combine(date.fromisoformat(args.today), time.max, TIMEZONE)
    else:
        current = now_local()
    print(
        json.dumps(
            list_due_periods(Path(args.report_root).resolve(), args.period, current),
            ensure_ascii=False,
            indent=2,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

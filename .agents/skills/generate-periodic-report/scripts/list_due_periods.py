#!/usr/bin/env python3
"""List completed report periods that still need stable output."""

from __future__ import annotations

import argparse
import json
import re
from datetime import date, timedelta
from pathlib import Path
from typing import Iterable

from report_common import (
    build_period_spec,
    day_output_paths,
    latest_completed_week,
    month_dates,
    now_local,
    parse_frontmatter,
    previous_month,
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
            target = date.fromisoformat(path.parent.name)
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


def due_days(report_root: Path, today: date) -> dict[str, object]:
    end = today - timedelta(days=1)
    completed = complete_day_dates(report_root)
    start = completed[-1] + timedelta(days=1) if completed else end
    targets = [
        target.isoformat()
        for target in iter_days(start, end)
        if not is_complete_fact(day_output_paths(report_root, target)[0], "day")
    ]
    return {"targets": targets, "blocked": [], "skipped_initial_incomplete": []}


def period_inputs_complete(paths: Iterable[Path], input_period: str) -> bool:
    return all(is_complete_fact(path, input_period) for path in paths)


def due_weeks(report_root: Path, today: date) -> dict[str, object]:
    end = latest_completed_week(today)
    completed = complete_period_starts(report_root, "week")
    start = completed[-1] + timedelta(days=7) if completed else end
    targets: list[str] = []
    blocked: list[str] = []
    current = start
    while current <= end:
        period_id = f"{current.isocalendar().year}-W{current.isocalendar().week:02d}"
        spec = build_period_spec(report_root, "week", period_id, today)
        if is_complete_fact(spec.facts_output, "week"):
            current += timedelta(days=7)
            continue
        if not period_inputs_complete(spec.input_paths, "day"):
            blocked.append(period_id)
            break
        targets.append(period_id)
        current += timedelta(days=7)
    return {"targets": targets, "blocked": blocked, "skipped_initial_incomplete": []}


def due_months(report_root: Path, today: date) -> dict[str, object]:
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

    end = month_start(previous_month(today))
    targets: list[str] = []
    blocked: list[str] = []
    skipped: list[str] = []
    current = start
    while current <= end:
        period_id = current.strftime("%Y-%m")
        spec = build_period_spec(report_root, "month", period_id, today)
        if is_complete_fact(spec.facts_output, "month"):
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


def due_years(report_root: Path, today: date) -> dict[str, object]:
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
    for year in range(start_year, today.year):
        period_id = str(year)
        spec = build_period_spec(report_root, "year", period_id, today)
        if is_complete_fact(spec.facts_output, "year"):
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


def list_due_periods(report_root: Path, period: str, today: date) -> dict[str, object]:
    handlers = {
        "day": due_days,
        "week": due_weeks,
        "month": due_months,
        "year": due_years,
    }
    result = handlers[period](report_root, today)
    return {"period": period, "today": today.isoformat(), **result}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--period", required=True, choices=("day", "week", "month", "year"))
    parser.add_argument("--report-root", default="feishu/logs")
    parser.add_argument("--today", help="Override the Asia/Shanghai current date (YYYY-MM-DD)")
    args = parser.parse_args()

    today = date.fromisoformat(args.today) if args.today else now_local().date()
    print(
        json.dumps(
            list_due_periods(Path(args.report_root).resolve(), args.period, today),
            ensure_ascii=False,
            indent=2,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

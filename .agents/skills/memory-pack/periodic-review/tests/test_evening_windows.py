from __future__ import annotations

import sys
import unittest
from datetime import date, datetime, time, timedelta, timezone
from pathlib import Path


SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"
sys.path.insert(0, str(SCRIPTS))

from report_common import (  # noqa: E402
    DAILY_REVIEW_START_DATE,
    REVIEW_BOUNDARY_TIME,
    TIMEZONE,
    build_period_spec,
    day_window,
    latest_completed_day,
    latest_completed_week,
    latest_completed_year,
    month_window,
    normalize_now,
    period_window_for_id,
    previous_month,
    report_boundary,
    week_window,
    year_window,
)


class EveningWindowTests(unittest.TestCase):
    def test_migration_windows_and_legacy_boundary(self) -> None:
        self.assertEqual(DAILY_REVIEW_START_DATE, date(2026, 10, 2))
        self.assertEqual(REVIEW_BOUNDARY_TIME, time(23, 30))
        cases = [
            ("2026-10-01", "2026-10-01T08:05:00+08:00", "2026-10-02T08:05:00+08:00"),
            ("2026-10-02", "2026-10-02T08:05:00+08:00", "2026-10-02T23:30:00+08:00"),
            ("2026-10-03", "2026-10-02T23:30:00+08:00", "2026-10-03T23:30:00+08:00"),
        ]
        for label, start, end in cases:
            with self.subTest(label=label):
                target = date.fromisoformat(label)
                self.assertEqual(tuple(t.isoformat() for t in day_window(target)), (start, end))
                self.assertEqual(report_boundary(target).isoformat(), f"{label}T08:05:00+08:00")

    def test_adjacent_days_have_no_gaps_or_overlap(self) -> None:
        target = date(2026, 9, 25)
        while target < date(2027, 1, 3):
            with self.subTest(target=target):
                start, end = day_window(target)
                duration = timedelta(hours=15, minutes=25) if target == date(2026, 10, 2) else timedelta(days=1)
                self.assertEqual(end - start, duration)
                self.assertEqual(end, day_window(target + timedelta(days=1))[0])
            target += timedelta(days=1)

    def test_aggregate_window_examples(self) -> None:
        cases = [
            ("week", "2026-W40", "2026-09-26T08:05:00+08:00", "2026-10-02T23:30:00+08:00"),
            ("week", "2026-W41", "2026-10-02T23:30:00+08:00", "2026-10-09T23:30:00+08:00"),
            ("month", "2026-09", "2026-09-01T08:05:00+08:00", "2026-10-01T08:05:00+08:00"),
            ("month", "2026-10", "2026-10-01T08:05:00+08:00", "2026-10-31T23:30:00+08:00"),
            ("month", "2026-11", "2026-10-31T23:30:00+08:00", "2026-11-30T23:30:00+08:00"),
            ("year", "2025", "2025-01-01T08:05:00+08:00", "2026-01-01T08:05:00+08:00"),
            ("year", "2026", "2026-01-01T08:05:00+08:00", "2026-12-31T23:30:00+08:00"),
            ("year", "2027", "2026-12-31T23:30:00+08:00", "2027-12-31T23:30:00+08:00"),
        ]
        for kind, label, start, end in cases:
            with self.subTest(kind=kind, label=label):
                self.assertEqual(tuple(t.isoformat() for t in period_window_for_id(kind, label)), (start, end))

    def assert_joined(self, parent, children) -> None:
        self.assertEqual(parent, (children[0][0], children[-1][1]))
        for left, right in zip(children, children[1:]):
            self.assertEqual(left[1], right[0])

    def test_weeks_keep_saturday_to_friday_labels_and_join_days(self) -> None:
        windows = []
        for anchor in [date(2026, 9, 21) + timedelta(weeks=i) for i in range(5)]:
            with self.subTest(anchor=anchor):
                start, end, days = week_window(anchor)
                self.assertEqual(days, [anchor - timedelta(days=2) + timedelta(days=i) for i in range(7)])
                self.assertEqual((days[0].weekday(), days[-1].weekday()), (5, 4))
                self.assert_joined((start, end), [day_window(day) for day in days])
                windows.append((start, end))
        self.assert_joined((windows[0][0], windows[-1][1]), windows)

    def test_months_and_years_join_lower_windows_including_leap_year(self) -> None:
        years = []
        for year in (2025, 2026, 2027, 2028):
            months = []
            for month in range(1, 13):
                with self.subTest(year=year, month=month):
                    start, end, days = month_window(date(year, month, 1))
                    self.assert_joined((start, end), [day_window(day) for day in days])
                    months.append((start, end))
            self.assert_joined(year_window(year), months)
            years.append(year_window(year))
        self.assert_joined((years[0][0], years[-1][1]), years)

    def test_latest_completed_at_exact_old_and_new_boundaries(self) -> None:
        cases = [
            (latest_completed_day, "2026-09-30T08:05:00+08:00", date(2026, 9, 28), date(2026, 9, 29)),
            (latest_completed_day, "2026-10-02T08:05:00+08:00", date(2026, 9, 30), date(2026, 10, 1)),
            (latest_completed_day, "2026-10-02T23:30:00+08:00", date(2026, 10, 1), date(2026, 10, 2)),
            (latest_completed_day, "2026-10-03T23:30:00+08:00", date(2026, 10, 2), date(2026, 10, 3)),
            (latest_completed_week, "2026-09-26T08:05:00+08:00", date(2026, 9, 14), date(2026, 9, 21)),
            (latest_completed_week, "2026-10-02T23:30:00+08:00", date(2026, 9, 21), date(2026, 9, 28)),
            (latest_completed_week, "2026-10-09T23:30:00+08:00", date(2026, 9, 28), date(2026, 10, 5)),
            (latest_completed_week, "2027-01-01T23:30:00+08:00", date(2026, 12, 21), date(2026, 12, 28)),
            (previous_month, "2026-10-01T08:05:00+08:00", date(2026, 8, 31), date(2026, 9, 30)),
            (previous_month, "2026-10-31T23:30:00+08:00", date(2026, 9, 30), date(2026, 10, 31)),
            (previous_month, "2026-12-31T23:30:00+08:00", date(2026, 11, 30), date(2026, 12, 31)),
            (previous_month, "2028-02-29T23:30:00+08:00", date(2028, 1, 31), date(2028, 2, 29)),
            (latest_completed_year, "2026-01-01T08:05:00+08:00", 2024, 2025),
            (latest_completed_year, "2026-12-31T23:30:00+08:00", 2025, 2026),
            (latest_completed_year, "2027-12-31T23:30:00+08:00", 2026, 2027),
        ]
        for resolver, timestamp, before, closed in cases:
            boundary = datetime.fromisoformat(timestamp)
            for offset, expected in [(-1, before), (0, closed), (1, closed)]:
                with self.subTest(resolver=resolver.__name__, timestamp=timestamp, offset=offset):
                    self.assertEqual(resolver(boundary + timedelta(microseconds=offset)), expected)

    def test_date_naive_and_utc_now_keep_normalization_semantics(self) -> None:
        cases = [
            (date(2026, 9, 30), (date(2026, 9, 29), date(2026, 9, 21), date(2026, 8, 31), 2025)),
            (date(2026, 10, 2), (date(2026, 10, 2), date(2026, 9, 28), date(2026, 9, 30), 2025)),
            (date(2026, 10, 3), (date(2026, 10, 3), date(2026, 9, 28), date(2026, 9, 30), 2025)),
            (date(2026, 12, 31), (date(2026, 12, 31), date(2026, 12, 21), date(2026, 12, 31), 2026)),
            (date(2027, 1, 1), (date(2027, 1, 1), date(2026, 12, 28), date(2026, 12, 31), 2026)),
        ]
        resolvers = (latest_completed_day, latest_completed_week, previous_month, latest_completed_year)
        for target, expected in cases:
            normalized = datetime.combine(target, time.max, TIMEZONE)
            self.assertEqual(normalize_now(target), normalized)
            for current in (target, normalized, normalized.replace(tzinfo=None), normalized.astimezone(timezone.utc)):
                with self.subTest(current=current):
                    self.assertEqual(tuple(resolver(current) for resolver in resolvers), expected)

    def test_default_specs_select_just_closed_periods_and_keep_input_labels(self) -> None:
        root = Path("/tmp/reports")
        cases = [
            ("week", "2026-10-02T23:30:00+08:00", "2026-W40", "2026-09-26", "2026-10-02", 7),
            ("week", "2026-10-09T23:30:00+08:00", "2026-W41", "2026-10-03", "2026-10-09", 7),
            ("month", "2026-10-31T23:30:00+08:00", "2026-10", "2026-10-01", "2026-10-31", 31),
            ("year", "2026-12-31T23:30:00+08:00", "2026", "2026-01", "2026-12", 12),
        ]
        for kind, timestamp, label, first, last, count in cases:
            with self.subTest(kind=kind, label=label):
                now = datetime.fromisoformat(timestamp)
                spec = build_period_spec(root, kind, None, now)
                self.assertEqual(spec.period_id, label)
                self.assertEqual(spec.end, now)
                self.assertEqual((spec.start, spec.end), period_window_for_id(kind, label))
                self.assertEqual(len(spec.input_paths), count)
                self.assertEqual("-".join(spec.input_paths[0].parent.parts[-3:]) if kind != "year" else spec.input_paths[0].parent.name, first)
                self.assertEqual("-".join(spec.input_paths[-1].parent.parts[-3:]) if kind != "year" else spec.input_paths[-1].parent.name, last)


if __name__ == "__main__":
    unittest.main()

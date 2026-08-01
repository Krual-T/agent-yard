from __future__ import annotations

import json
import sys
import tempfile
import unittest
from subprocess import CompletedProcess
from datetime import date
from pathlib import Path
from unittest.mock import patch


SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"
sys.path.insert(0, str(SCRIPTS))

from finalize_period import rebuild_indexes  # noqa: E402
from collect_day import verify_lark_identity  # noqa: E402
from export_raw import fetch_tasks  # noqa: E402
from report_common import (  # noqa: E402
    build_period_spec,
    latest_completed_week,
    month_dates,
    week_dates,
)
from validate_bundle import validate_bundle  # noqa: E402


class PeriodTests(unittest.TestCase):
    def test_week_is_monday_through_friday(self) -> None:
        start, end, days = week_dates(date(2026, 7, 29))
        self.assertEqual(start, date(2026, 7, 27))
        self.assertEqual(end, date(2026, 8, 1))
        self.assertEqual(days, [date(2026, 7, day) for day in range(27, 32)])

    def test_latest_completed_week(self) -> None:
        self.assertEqual(latest_completed_week(date(2026, 8, 1)), date(2026, 7, 27))
        self.assertEqual(latest_completed_week(date(2026, 7, 29)), date(2026, 7, 20))

    def test_month_handles_leap_year(self) -> None:
        start, end, days = month_dates(date(2024, 2, 15))
        self.assertEqual(start, date(2024, 2, 1))
        self.assertEqual(end, date(2024, 3, 1))
        self.assertEqual(len(days), 29)

    def test_month_spec_reads_daily_facts(self) -> None:
        root = Path("/tmp/reports")
        spec = build_period_spec(root, "month", "2026-07", date(2026, 8, 1))
        self.assertEqual(spec.period_id, "2026-07")
        self.assertEqual(len(spec.input_paths), 31)
        self.assertTrue(str(spec.input_paths[0]).endswith("2026-07-01-facts.md"))
        self.assertTrue(str(spec.facts_output).endswith("months/2026/2026-07-facts.md"))

    def test_year_spec_reads_monthly_facts(self) -> None:
        root = Path("/tmp/reports")
        spec = build_period_spec(root, "year", "2025", date(2026, 1, 2))
        self.assertEqual(len(spec.input_paths), 12)
        self.assertTrue(str(spec.input_paths[0]).endswith("months/2025/2025-01-facts.md"))
        self.assertTrue(str(spec.input_paths[-1]).endswith("months/2025/2025-12-facts.md"))


class IdentityTests(unittest.TestCase):
    def test_verified_refreshable_identity_is_accepted(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            accounts = Path(tmp) / "accounts.yaml"
            accounts.write_text(
                """accounts:
  work:
    display_name: 汤少坤
    lark_profile: work-report
    app_id: cli_work
    open_id: ou_work
""",
                encoding="utf-8",
            )
            response = {
                "appId": "cli_work",
                "verified": True,
                "identities": {
                    "user": {
                        "status": "needs_refresh",
                        "available": True,
                        "verified": True,
                        "openId": "ou_work",
                    }
                },
            }
            completed = CompletedProcess([], 0, stdout=json.dumps(response), stderr="")
            with patch("collect_day.subprocess.run", return_value=completed):
                identity = verify_lark_identity(accounts, "work-report")

            self.assertEqual(identity["app_id"], "cli_work")
            self.assertEqual(identity["open_id"], "ou_work")

    def test_unverified_refreshable_identity_is_rejected(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            accounts = Path(tmp) / "accounts.yaml"
            accounts.write_text(
                """accounts:
  work:
    display_name: 汤少坤
    lark_profile: work-report
    app_id: cli_work
    open_id: ou_work
""",
                encoding="utf-8",
            )
            response = {
                "appId": "cli_work",
                "verified": False,
                "identities": {
                    "user": {
                        "status": "needs_refresh",
                        "available": True,
                        "verified": False,
                        "openId": "ou_work",
                    }
                },
            }
            completed = CompletedProcess([], 0, stdout=json.dumps(response), stderr="")
            with patch("collect_day.subprocess.run", return_value=completed):
                with self.assertRaisesRegex(RuntimeError, "status='needs_refresh'"):
                    verify_lark_identity(accounts, "work-report")

    def test_lark_identity_mismatch_stops_collection(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            accounts = Path(tmp) / "accounts.yaml"
            accounts.write_text(
                """accounts:
  work:
    display_name: 汤少坤
    lark_profile: work-report
    app_id: cli_work
    open_id: ou_work
""",
                encoding="utf-8",
            )
            response = {
                "appId": "cli_other",
                "identities": {"user": {"status": "ready", "openId": "ou_other"}},
            }
            completed = CompletedProcess([], 0, stdout=json.dumps(response), stderr="")
            with patch("collect_day.subprocess.run", return_value=completed):
                with self.assertRaisesRegex(RuntimeError, "identity mismatch"):
                    verify_lark_identity(accounts, "work-report")


class CollectionTests(unittest.TestCase):
    def test_null_task_items_are_treated_as_empty(self) -> None:
        response = {"ok": True, "data": {"items": None}}
        with patch("export_raw.run_lark_cli", side_effect=[response, response]):
            result = fetch_tasks("2026-07-30", "2026-07-31")

        self.assertEqual(result["tasks"], [])
        self.assertEqual(result["meta"]["total"], 0)


class AutomationContractTests(unittest.TestCase):
    def test_all_prompts_require_scoped_local_commit(self) -> None:
        prompts = SCRIPTS.parent / "references" / "prompts"
        expected_subjects = {
            "day.md": "report(day): add <date> activity log",
            "week.md": "report(week): add <period_id> summary",
            "month.md": "report(month): add <period_id> summary",
            "year.md": "report(year): add <period_id> summary",
        }
        for filename, subject in expected_subjects.items():
            with self.subTest(filename=filename):
                text = (prompts / filename).read_text(encoding="utf-8")
                self.assertIn("git add -- feishu/logs", text)
                self.assertIn("git diff --cached --check", text)
                self.assertIn(subject, text)
                self.assertIn("Do not push", text)

    def test_runner_serializes_and_requires_clean_report_scope(self) -> None:
        runner = (SCRIPTS / "run_codex_automation.sh").read_text(encoding="utf-8")
        self.assertIn("lifekernel-report.lock", runner)
        self.assertIn("flock 9", runner)
        self.assertIn("git status --porcelain=v1 --untracked-files=all -- feishu/logs", runner)
        self.assertIn("report Agent did not create a Git commit", runner)
        self.assertIn("report Agent left uncommitted files", runner)

    def test_systemd_service_allows_git_metadata_writes(self) -> None:
        service = (
            SCRIPTS.parent / "assets" / "systemd" / "lifekernel-report@.service"
        ).read_text(encoding="utf-8")
        self.assertIn("%h/projects/LifeKernel/.git", service)


class OkfTests(unittest.TestCase):
    def test_valid_bundle_and_generated_index(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            bundle = Path(tmp) / "logs"
            concept = bundle / "days" / "2026" / "07" / "2026-07-26-facts.md"
            source = bundle / "evidence" / "source.md"
            concept.parent.mkdir(parents=True)
            source.parent.mkdir(parents=True)
            source.write_text("evidence\n", encoding="utf-8")
            concept.write_text(
                """---
type: Daily Fact Record
title: 2026-07-26 当日事实记录
description: test
status: stable
generated: {by: lifekernel-report/1, at: 2026-07-27T03:00:00+08:00}
sources:
  - id: source
    resource: ../../../evidence/source.md
x-lifekernel:
  period: day
  period_id: 2026-07-26
  start: 2026-07-26
  end: 2026-07-27
  coverage: complete
---
# Facts

Claim.[^source]

[^source]: source
""",
                encoding="utf-8",
            )
            errors, warnings = validate_bundle(bundle)
            self.assertEqual(errors, [])
            self.assertEqual(warnings, [])
            rebuild_indexes(bundle)
            root_index = (bundle / "index.md").read_text(encoding="utf-8")
            leaf_index = (concept.parent / "index.md").read_text(encoding="utf-8")
            self.assertIn('okf_version: "0.2"', root_index)
            self.assertIn("2026-07-26 当日事实记录", leaf_index)

    def test_evidence_markdown_is_not_an_okf_concept(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            bundle = Path(tmp) / "logs"
            evidence = bundle / "evidence" / "draft.md"
            evidence.parent.mkdir(parents=True)
            evidence.write_text("raw-derived draft without frontmatter\n", encoding="utf-8")

            errors, warnings = validate_bundle(bundle)
            self.assertEqual(errors, [])
            self.assertEqual(warnings, [])
            rebuild_indexes(bundle)
            self.assertFalse((evidence.parent / "index.md").exists())

    def test_agents_rules_are_not_an_okf_concept(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            bundle = Path(tmp) / "logs"
            bundle.mkdir()
            (bundle / "AGENTS.md").write_text("# Local rules\n", encoding="utf-8")

            errors, warnings = validate_bundle(bundle)
            self.assertEqual(errors, [])
            self.assertEqual(warnings, [])
            rebuild_indexes(bundle)

    def test_missing_source_is_error(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            bundle = Path(tmp)
            concept = bundle / "fact.md"
            concept.write_text(
                """---
type: Daily Fact Record
sources:
  - id: missing
    resource: missing.md
---
Claim.[^missing]
""",
                encoding="utf-8",
            )
            errors, _ = validate_bundle(bundle)
            self.assertTrue(any("missing local source" in error for error in errors))

    def test_weekly_facts_reject_raw_source(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            bundle = Path(tmp) / "knowledge"
            raw = Path(tmp) / "evidence" / "raw.md"
            concept = bundle / "weeks" / "2026" / "2026-W30-facts.md"
            raw.parent.mkdir(parents=True)
            concept.parent.mkdir(parents=True)
            raw.write_text("raw\n", encoding="utf-8")
            concept.write_text(
                f"""---
type: Weekly Fact Record
sources:
  - id: raw
    resource: {raw.as_posix()}
x-lifekernel:
  period: week
  period_id: 2026-W30
  start: 2026-07-20
  end: 2026-07-25
  coverage: complete
---
Claim.[^raw]
""",
                encoding="utf-8",
            )
            errors, _ = validate_bundle(bundle)
            self.assertTrue(any("wrong layer" in error for error in errors))

    def test_valid_weekly_hierarchy(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            bundle = Path(tmp) / "knowledge"
            source_lines = []
            citation_lines = []
            for day in range(20, 25):
                period_id = f"2026-07-{day:02d}"
                daily = bundle / "days" / "2026" / "07" / f"{period_id}-facts.md"
                daily.parent.mkdir(parents=True, exist_ok=True)
                daily.write_text(
                    f"""---
type: Daily Fact Record
x-lifekernel:
  period: day
  period_id: {period_id}
  start: {period_id}
  end: 2026-07-{day + 1:02d}
  coverage: complete
---
# Facts
""",
                    encoding="utf-8",
                )
                source_id = f"day-{day}"
                source_lines.extend(
                    [f"  - id: {source_id}", f"    resource: /days/2026/07/{period_id}-facts.md"]
                )
                citation_lines.append(f"Claim {day}.[^{source_id}]")

            weekly = bundle / "weeks" / "2026" / "2026-W30-facts.md"
            weekly.parent.mkdir(parents=True)
            weekly.write_text(
                "\n".join(
                    [
                        "---",
                        "type: Weekly Fact Record",
                        "sources:",
                        *source_lines,
                        "x-lifekernel:",
                        "  period: week",
                        "  period_id: 2026-W30",
                        "  start: 2026-07-20",
                        "  end: 2026-07-25",
                        "  coverage: complete",
                        "---",
                        *citation_lines,
                    ]
                )
                + "\n",
                encoding="utf-8",
            )
            errors, warnings = validate_bundle(bundle)
            self.assertEqual(errors, [])
            self.assertEqual(warnings, [])


if __name__ == "__main__":
    unittest.main()

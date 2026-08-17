from __future__ import annotations

import json
import sys
import tempfile
import unittest
from subprocess import CompletedProcess
from datetime import date, datetime
from pathlib import Path
from unittest.mock import patch


SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"
sys.path.insert(0, str(SCRIPTS))

from finalize_period import rebuild_indexes  # noqa: E402
from collect_day import (  # noqa: E402
    raw_failures,
    resumable_context,
    supplemental_drafts,
    verify_lark_identity,
    weekly_context_gaps,
)
from export_raw import fetch_tasks  # noqa: E402
from extract_drafts import process_weekly_context  # noqa: E402
from render_reports import render_report  # noqa: E402
from list_due_periods import list_due_periods  # noqa: E402
from report_common import (  # noqa: E402
    build_period_spec,
    day_window,
    latest_completed_week,
    month_dates,
    period_window_for_id,
    TIMEZONE,
    week_dates,
)
from validate_bundle import validate_bundle  # noqa: E402


def write_complete_fact(path: Path, period: str, period_id: str) -> None:
    record_types = {
        "day": "Daily Fact Record",
        "week": "Weekly Fact Record",
        "month": "Monthly Fact Record",
        "year": "Yearly Fact Record",
    }
    start, end = period_window_for_id(period, period_id)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        f"""---
type: {record_types[period]}
status: stable
x-lifekernel:
  period: {period}
  period_id: {period_id}
  start: {start.isoformat()}
  end: {end.isoformat()}
  coverage: complete
---
# Facts
""",
        encoding="utf-8",
    )


def write_v2_week_bundle(
    bundle: Path,
    missing_dimension: str = "",
    include_baseline: bool = False,
) -> None:
    source_lines = []
    fact_claims = []
    for day in range(20, 25):
        period_id = f"2026-07-{day:02d}"
        daily = bundle / "days" / "2026" / "07" / period_id / "facts.md"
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
            [
                f"  - id: {source_id}",
                f"    resource: ../../../days/2026/07/{period_id}/facts.md",
            ]
        )
        fact_claims.append(
            f"- **07-{day:02d}** 状态发生变化。"
            f"[{source_id}](../../../days/2026/07/{period_id}/facts.md)"
        )

    if include_baseline:
        baseline = bundle / "weeks" / "2026" / "2026-W29" / "facts.md"
        baseline.parent.mkdir(parents=True, exist_ok=True)
        baseline.write_text("---\ntype: Weekly Fact Record\n---\n# Previous\n", encoding="utf-8")
        source_lines.extend(
            ["  - id: period-baseline", "    resource: ../2026-W29/facts.md"]
        )
        fact_claims.append("- 上周遗留事项已完成。[period-baseline](../2026-W29/facts.md)")

    facts = bundle / "weeks" / "2026" / "2026-W30" / "facts.md"
    facts.parent.mkdir(parents=True, exist_ok=True)
    facts.write_text(
        "\n".join(
            [
                "---",
                "type: Weekly Fact Record",
                "status: stable",
                "sources:",
                *source_lines,
                "x-lifekernel:",
                "  period: week",
                "  period_id: 2026-W30",
                "  start: 2026-07-20",
                "  end: 2026-07-25",
                "  coverage: complete",
                "  profile: periodic-review/v2",
                "---",
                "# 2026-W30 周事实记录",
                "",
                "## 主题: 报告改造",
                "",
                "### 时间线",
                *fact_claims,
                "",
                "### 当前状态",
                "- 状态: 已完成",
                "- 结果或产出: 新结构",
                "- 待跟进: 无明确待跟进",
                "",
                "## 遗留事项状态",
                "- 无。",
                "",
                "## 数据覆盖与缺口",
                "- 已读取五份日事实。",
            ]
        )
        + "\n",
        encoding="utf-8",
    )

    dimensions = [
        "相关人物与角色: 汤少坤负责改造。",
        "事实依据: 五个工作日都有状态记录。",
        "行动过程: 从诊断到修正。",
        "产出与影响: 形成新结构。",
        "当前状态: 已完成。",
        "风险与阻塞: 需要实际运行验证。",
        "下一周期行动: 检查首份新报告。",
    ]
    if missing_dimension:
        dimensions = [item for item in dimensions if not item.startswith(missing_dimension)]
    analysis = bundle / "weeks" / "2026" / "2026-W30" / "analysis.md"
    analysis.write_text(
        "\n".join(
            [
                "---",
                "type: Weekly Analysis",
                "status: stable",
                "sources:",
                "  - id: period-facts",
                "    resource: facts.md",
                "x-lifekernel:",
                "  period: week",
                "  period_id: 2026-W30",
                "  start: 2026-07-20",
                "  end: 2026-07-25",
                "  coverage: complete",
                "  profile: periodic-review/v2",
                "---",
                "# 2026-W30 周分析",
                "",
                "## 总览",
                "报告改造完成。[period-facts](facts.md)",
                "",
                "## 主题分析",
                "",
                "### 报告改造",
                *dimensions,
                "",
                "## 个人投入与关键判断",
                "完成结构选择。",
                "",
                "## 协作与沟通观察",
                "责任边界清晰。",
                "",
                "## 跨主题风险与优先级",
                "等待实际运行。",
                "",
                "## 下一周计划",
                "验证新报告。",
                "",
                "## 数据覆盖与限制",
                "仅包含飞书可见事实。",
            ]
        )
        + "\n",
        encoding="utf-8",
    )


class PeriodTests(unittest.TestCase):
    def test_week_is_seven_daily_windows_ending_saturday(self) -> None:
        start, end, days = week_dates(date(2026, 7, 29))
        self.assertEqual(start, date(2026, 7, 25))
        self.assertEqual(end, date(2026, 8, 1))
        self.assertEqual(days, [date(2026, 7, day) for day in range(25, 32)])

    def test_day_window_is_precise_and_half_open(self) -> None:
        start, end = day_window(date(2026, 8, 15))
        self.assertEqual(start.isoformat(), "2026-08-15T08:05:00+08:00")
        self.assertEqual(end.isoformat(), "2026-08-16T08:05:00+08:00")

    def test_latest_completed_week(self) -> None:
        self.assertEqual(latest_completed_week(date(2026, 8, 1)), date(2026, 7, 27))
        self.assertEqual(latest_completed_week(date(2026, 7, 29)), date(2026, 7, 20))
        self.assertEqual(
            latest_completed_week(datetime(2026, 8, 1, 8, 4, tzinfo=TIMEZONE)),
            date(2026, 7, 20),
        )

        spec = build_period_spec(Path("/tmp/reports"), "week", "2026-W31", date(2026, 8, 1))
        self.assertTrue(str(spec.baseline_path).endswith("weeks/2026/2026-W30/facts.md"))
        self.assertEqual(spec.start.isoformat(), "2026-07-25T08:05:00+08:00")
        self.assertEqual(spec.end.isoformat(), "2026-08-01T08:05:00+08:00")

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
        self.assertTrue(str(spec.input_paths[0]).endswith("2026-07-01/facts.md"))
        self.assertTrue(str(spec.facts_output).endswith("months/2026/2026-07/facts.md"))
        self.assertTrue(str(spec.baseline_path).endswith("months/2026/2026-06/facts.md"))
        self.assertEqual(spec.start.isoformat(), "2026-07-01T08:05:00+08:00")
        self.assertEqual(spec.end.isoformat(), "2026-08-01T08:05:00+08:00")

    def test_year_spec_reads_monthly_facts(self) -> None:
        root = Path("/tmp/reports")
        spec = build_period_spec(root, "year", "2025", date(2026, 1, 2))
        self.assertEqual(len(spec.input_paths), 12)
        self.assertTrue(str(spec.input_paths[0]).endswith("months/2025/2025-01/facts.md"))
        self.assertTrue(str(spec.input_paths[-1]).endswith("months/2025/2025-12/facts.md"))
        self.assertTrue(str(spec.baseline_path).endswith("years/2024/facts.md"))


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
    def test_precise_complete_evidence_can_resume_without_recollection(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            project_root = Path(tmp)
            target = date(2026, 8, 15)
            start, end = day_window(target)
            day_root = (
                project_root
                / "feishu/logs/evidence/daily/2026/08/2026-08-15"
            )
            manifest = day_root / "runs/run-1/manifest.json"
            manifest.parent.mkdir(parents=True)
            manifest.write_text(
                json.dumps(
                    {
                        "status": "complete",
                        "date": target.isoformat(),
                        "period": {"start": start.isoformat(), "end": end.isoformat()},
                        "facts_output": "feishu/logs/days/2026/08/2026-08-15/facts.md",
                        "analysis_output": "feishu/logs/days/2026/08/2026-08-15/analysis.md",
                        "draft_sources": [],
                    }
                ),
                encoding="utf-8",
            )
            (day_root / "latest.json").write_text(
                json.dumps(
                    {
                        "manifest": manifest.relative_to(project_root).as_posix(),
                        "status": "complete",
                    }
                ),
                encoding="utf-8",
            )

            result = resumable_context(day_root, project_root, target, start, end)

            self.assertIsNotNone(result)
            self.assertTrue(result["resumed"])
            self.assertEqual(result["period"]["start"], start.isoformat())

    def test_supplemental_drafts_include_only_markdown_in_stable_order(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            day_root = Path(tmp)
            supplements = day_root / "supplements"
            nested = supplements / "nested"
            nested.mkdir(parents=True)
            (supplements / "b.md").write_text("b", encoding="utf-8")
            (nested / "a.md").write_text("a", encoding="utf-8")
            (supplements / "ignored.txt").write_text("x", encoding="utf-8")

            result = supplemental_drafts(day_root)

            self.assertEqual(
                [path.relative_to(day_root).as_posix() for path in result],
                ["supplements/b.md", "supplements/nested/a.md"],
            )

    def test_null_task_items_are_treated_as_empty(self) -> None:
        response = {"ok": True, "data": {"items": None}}
        with patch("export_raw.run_lark_cli", side_effect=[response, response]):
            result = fetch_tasks("2026-07-30T08:05:00+08:00", "2026-07-31T08:05:00+08:00")

        self.assertEqual(result["tasks"], [])
        self.assertEqual(result["meta"]["total"], 0)

    def test_tasks_are_filtered_by_full_timestamp(self) -> None:
        response = {
            "ok": True,
            "data": {
                "items": [
                    {"guid": "before", "created_at": "2026-08-15T08:04:59+08:00"},
                    {"guid": "inside", "created_at": "2026-08-15T08:05:00+08:00"},
                    {"guid": "end", "created_at": "2026-08-16T08:05:00+08:00"},
                ]
            },
        }
        with patch("export_raw.run_lark_cli", side_effect=[response, response]):
            result = fetch_tasks(
                "2026-08-15T08:05:00+08:00",
                "2026-08-16T08:05:00+08:00",
            )

        self.assertEqual([item["guid"] for item in result["tasks"]], ["inside"])

    def test_weekly_context_release_becomes_full_draft(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            raw_dir = root / "raw"
            output_dir = root / "drafts"
            raw_dir.mkdir()
            output_dir.mkdir()
            payload = {
                "weekly_report": {
                    "url": "https://example.test/report",
                    "fetch": {"ok": True},
                    "document": {"document_id": "weekly", "revision_id": 1, "content": "# Release"},
                },
                "release": {
                    "selected_title": "【Release/0731】",
                    "selected_url": "https://example.test/release",
                    "selected": {"result_meta": {"owner_name": "陈泽", "update_time_iso": "2026-07-31T19:26:33+08:00"}},
                    "fetch": {"ok": True},
                    "document": {
                        "document_id": "release",
                        "revision_id": 387,
                        "content": "<title>【Release/0731】</title><h1>DeepAgent</h1><p>修复独立问题 A</p><p>验证独立结果 B</p>",
                    },
                },
                "warnings": [],
            }
            (raw_dir / "raw_weekly_context.json").write_text(
                json.dumps(payload, ensure_ascii=False), encoding="utf-8"
            )

            process_weekly_context(raw_dir, output_dir)

            release = (output_dir / "release.md").read_text(encoding="utf-8")
            self.assertIn("修复独立问题 A", release)
            self.assertIn("验证独立结果 B", release)
            self.assertTrue((output_dir / "weekly_report.md").exists())
            self.assertEqual(raw_failures(raw_dir), [])
            self.assertIn("只有标题", weekly_context_gaps(raw_dir)[0])


class AutomationContractTests(unittest.TestCase):
    def test_due_days_resume_after_latest_stable_output(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            bundle = Path(tmp) / "logs"
            first = bundle / "days" / "2026" / "08" / "2026-08-10" / "facts.md"
            write_complete_fact(first, "day", "2026-08-10")

            result = list_due_periods(
                bundle,
                "day",
                datetime(2026, 8, 13, 8, 6, tzinfo=TIMEZONE),
            )

            self.assertEqual(result["targets"], ["2026-08-11", "2026-08-12"])

    def test_due_week_waits_for_complete_daily_inputs(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            bundle = Path(tmp) / "logs"
            previous = bundle / "weeks" / "2026" / "2026-W30" / "facts.md"
            write_complete_fact(previous, "week", "2026-W30")
            for target in [date(2026, 7, day) for day in range(25, 31)]:
                day_path = bundle / "days" / "2026" / "07" / target.isoformat() / "facts.md"
                write_complete_fact(day_path, "day", target.isoformat())

            result = list_due_periods(
                bundle,
                "week",
                datetime(2026, 8, 1, 10, 0, tzinfo=TIMEZONE),
            )
            self.assertEqual(result["targets"], [])
            self.assertEqual(result["blocked"], ["2026-W31"])

            friday = bundle / "days" / "2026" / "07" / "2026-07-31" / "facts.md"
            write_complete_fact(friday, "day", "2026-07-31")
            result = list_due_periods(
                bundle,
                "week",
                datetime(2026, 8, 1, 10, 0, tzinfo=TIMEZONE),
            )
            self.assertEqual(result["targets"], ["2026-W31"])
            self.assertEqual(result["blocked"], [])

    def test_due_month_skips_partial_history_before_first_complete_month(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            bundle = Path(tmp) / "logs"
            july = bundle / "days" / "2026" / "07" / "2026-07-26" / "facts.md"
            write_complete_fact(july, "day", "2026-07-26")
            _, _, august_days = month_dates(date(2026, 8, 1))
            for target in august_days:
                path = bundle / "days" / "2026" / "08" / target.isoformat() / "facts.md"
                write_complete_fact(path, "day", target.isoformat())

            result = list_due_periods(
                bundle,
                "month",
                datetime(2026, 9, 1, 11, 0, tzinfo=TIMEZONE),
            )

            self.assertEqual(result["targets"], [])
            self.assertEqual(
                result["skipped_initial_incomplete"],
                ["2026-07", "2026-08"],
            )

    def test_due_month_uses_precise_post_migration_daily_windows(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            bundle = Path(tmp) / "logs"
            _, _, september_days = month_dates(date(2026, 9, 1))
            for target in september_days:
                path = bundle / "days" / "2026" / "09" / target.isoformat() / "facts.md"
                write_complete_fact(path, "day", target.isoformat())

            result = list_due_periods(
                bundle,
                "month",
                datetime(2026, 10, 1, 11, 0, tzinfo=TIMEZONE),
            )

            self.assertEqual(result["targets"], ["2026-09"])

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

    def test_each_prompt_routes_to_its_period_profile(self) -> None:
        references = SCRIPTS.parent / "references"
        for period in ("day", "week", "month", "year"):
            with self.subTest(period=period):
                profile = references / f"{period}-report.md"
                prompt = references / "prompts" / f"{period}.md"
                self.assertTrue(profile.exists())
                self.assertIn(f"references/{period}-report.md", prompt.read_text(encoding="utf-8"))

        weekly_profile = (references / "week-report.md").read_text(encoding="utf-8")
        self.assertIn("正文自由组织", weekly_profile)
        self.assertIn("不要求固定标题", weekly_profile)

        daily_profile = (references / "day-report.md").read_text(encoding="utf-8")
        self.assertIn("个人一天的编辑式复盘", daily_profile)
        self.assertIn("不是必答问题", daily_profile)
        self.assertIn("个人 Note", daily_profile)
        self.assertIn("不设信息量上限", daily_profile)

        daily_prompt = (references / "prompts" / "day.md").read_text(encoding="utf-8")
        self.assertIn("editorial review of Tang Shaokun's personal day", daily_prompt)
        self.assertIn("not required questions", daily_prompt)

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
        self.assertIn("%h/Projects/LifeKernel/.git", service)


class OkfTests(unittest.TestCase):
    def test_valid_bundle_and_generated_index(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            bundle = Path(tmp) / "logs"
            concept = bundle / "days" / "2026" / "07" / "2026-07-26" / "facts.md"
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
    resource: ../../../../evidence/source.md
x-lifekernel:
  period: day
  period_id: 2026-07-26
  start: 2026-07-26
  end: 2026-07-27
  coverage: complete
---
# Facts

Claim.[source](../../../../evidence/source.md)
""",
                encoding="utf-8",
            )
            errors, warnings = validate_bundle(bundle)
            self.assertEqual(errors, [])
            self.assertEqual(warnings, [])
            rebuild_indexes(bundle)
            root_index = (bundle / "index.md").read_text(encoding="utf-8")
            month_index = (concept.parent.parent / "index.md").read_text(encoding="utf-8")
            self.assertIn('okf_version: "0.2"', root_index)
            self.assertIn("2026-07-26", month_index)
            self.assertFalse((concept.parent / "index.md").exists())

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
Claim.[missing](missing.md)
""",
                encoding="utf-8",
            )
            errors, _ = validate_bundle(bundle)
            self.assertTrue(any("missing local source" in error for error in errors))

    def test_footnote_extension_is_rejected(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            bundle = Path(tmp)
            source = bundle / "source.md"
            concept = bundle / "fact.md"
            source.write_text("source\n", encoding="utf-8")
            concept.write_text(
                """---
type: Daily Fact Record
sources:
  - id: source
    resource: source.md
---
Claim.[^source]

[^source]: source
""",
                encoding="utf-8",
            )

            errors, _ = validate_bundle(bundle)

            self.assertTrue(any("not CommonMark" in error for error in errors))

    def test_period_concept_outside_period_directory_is_rejected(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            bundle = Path(tmp)
            concept = bundle / "days" / "2026" / "07" / "2026-07-26-facts.md"
            concept.parent.mkdir(parents=True)
            concept.write_text(
                """---
type: Daily Fact Record
x-lifekernel:
  period: day
  period_id: 2026-07-26
  start: 2026-07-26
  end: 2026-07-27
  coverage: complete
---
# Facts
""",
                encoding="utf-8",
            )

            errors, _ = validate_bundle(bundle)

            self.assertTrue(any("outside its period directory" in error for error in errors))

    def test_weekly_facts_reject_raw_source(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            bundle = Path(tmp) / "knowledge"
            raw = Path(tmp) / "evidence" / "raw.md"
            concept = bundle / "weeks" / "2026" / "2026-W30" / "facts.md"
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
Claim.[raw]({raw.as_posix()})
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
                daily = bundle / "days" / "2026" / "07" / period_id / "facts.md"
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
                    [
                        f"  - id: {source_id}",
                        f"    resource: ../../../days/2026/07/{period_id}/facts.md",
                    ]
                )
                citation_lines.append(
                    f"Claim {day}.[{source_id}]"
                    f"(../../../days/2026/07/{period_id}/facts.md)"
                )

            weekly = bundle / "weeks" / "2026" / "2026-W30" / "facts.md"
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

    def test_legacy_week_import_without_daily_facts(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            bundle = Path(tmp) / "knowledge"
            week_dir = bundle / "weeks" / "2026" / "2026-W22"
            week_dir.mkdir(parents=True)
            common_profile = """  period: week
  period_id: 2026-W22
  start: 2026-05-25
  end: 2026-05-30
  coverage: legacy
  profile: legacy-import/v1
"""
            facts = week_dir / "facts.md"
            facts.write_text(
                f"""---
type: Weekly Fact Record
sources:
  - id: legacy-origin
    resource: legacy://weekly-report/2026-W22/facts
x-lifekernel:
{common_profile}  migrated_from: 周报/2026-W22/本周事实记录.md
---
Archived facts.[legacy-origin](legacy://weekly-report/2026-W22/facts)
""",
                encoding="utf-8",
            )
            analysis = week_dir / "analysis.md"
            analysis.write_text(
                f"""---
type: Weekly Analysis
sources:
  - id: weekly-facts
    resource: facts.md
x-lifekernel:
{common_profile}  migrated_from: 周报/2026-W22/本周分析.md
---
Archived analysis.[weekly-facts](facts.md)
""",
                encoding="utf-8",
            )
            brief = week_dir / "brief.md"
            brief.write_text(
                f"""---
type: Weekly Brief
sources:
  - id: weekly-facts
    resource: facts.md
x-lifekernel:
{common_profile}  migrated_from: 周报/2026-W22/周报简版.md
---
Archived brief.[weekly-facts](facts.md)
""",
                encoding="utf-8",
            )

            errors, warnings = validate_bundle(bundle)

            self.assertEqual(errors, [])
            self.assertEqual(warnings, [])

    def test_v2_week_accepts_prior_week_baseline(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            bundle = Path(tmp) / "knowledge"
            write_v2_week_bundle(bundle, include_baseline=True)

            errors, warnings = validate_bundle(bundle)

            self.assertEqual(errors, [])
            self.assertEqual(warnings, [])

    def test_v2_week_accepts_free_form_analysis(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            bundle = Path(tmp) / "knowledge"
            write_v2_week_bundle(bundle, missing_dimension="风险与阻塞:")
            analysis = bundle / "weeks" / "2026" / "2026-W30" / "analysis.md"
            text = analysis.read_text(encoding="utf-8")
            body_start = text.index("# 2026-W30 周分析")
            analysis.write_text(
                text[:body_start]
                + "# 一篇自由组织的周复盘\n\n"
                + "这一周完成了结构选择，同时仍需验证真实运行。"
                + "[事实](facts.md)\n",
                encoding="utf-8",
            )

            errors, warnings = validate_bundle(bundle)

            self.assertEqual(errors, [])
            self.assertEqual(warnings, [])


class VisualizationTests(unittest.TestCase):
    def test_free_form_analysis_renders_without_fixed_headings(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            bundle = Path(tmp) / "logs"
            report_dir = bundle / "weeks" / "2026" / "2026-W30"
            report_dir.mkdir(parents=True)
            (report_dir / "facts.md").write_text("facts\n", encoding="utf-8")
            analysis = report_dir / "analysis.md"
            analysis.write_text(
                """---
type: Weekly Analysis
title: 自由结构周报
status: stable
generated: {by: test, at: 2026-08-12T12:00:00+08:00}
x-lifekernel:
  period: week
  period_id: 2026-W30
  start: 2026-07-20
  end: 2026-07-25
  coverage: complete
---
# 自由结构周报

这是一段不使用二级标题的正文，并链接到[事实](facts.md)。
""",
                encoding="utf-8",
            )
            page = render_report(bundle, analysis)

            rendered = page.read_text(encoding="utf-8")
            self.assertIn("自由结构周报", rendered)
            self.assertIn("报告正文", rendered)
            self.assertIn("这是一段不使用二级标题的正文", rendered)
            self.assertIn(">事实</a>", rendered)
            self.assertIn("facts.md", rendered)
            self.assertEqual(page, report_dir / "visual.html")
            self.assertIn("周报 · 2026-W30", rendered)
            self.assertNotIn("日报", rendered)

    def test_custom_sections_are_mapped_without_rewriting_content(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            bundle = Path(tmp) / "logs"
            report_dir = bundle / "days" / "2026" / "08" / "2026-08-11"
            report_dir.mkdir(parents=True)
            analysis = report_dir / "analysis.md"
            analysis.write_text(
                """---
type: Daily Analysis
title: 今天真正值得知道的事
x-lifekernel:
  period: day
  period_id: 2026-08-11
  start: 2026-08-11
  end: 2026-08-12
  coverage: complete
---
# 今天真正值得知道的事

## 已经改变的状态

- 一项真实结果。

## 明天先做什么

1. 验证结果。
""",
                encoding="utf-8",
            )

            page = render_report(bundle, analysis)
            rendered = page.read_text(encoding="utf-8")

            self.assertIn("已经改变的状态", rendered)
            self.assertIn("明天先做什么", rendered)
            self.assertIn("tone-action", rendered)
            self.assertIn("一项真实结果", rendered)
            self.assertEqual(page, report_dir / "visual.html")
            self.assertIn("日报 · 2026-08-11", rendered)
            self.assertNotIn("周报", rendered)


if __name__ == "__main__":
    unittest.main()

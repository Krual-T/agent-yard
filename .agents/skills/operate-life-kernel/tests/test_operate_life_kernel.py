from __future__ import annotations

import importlib.util
import sys
import tempfile
import unittest
from datetime import date, datetime, timezone
from pathlib import Path

import yaml


SKILL_ROOT = Path(__file__).parents[1]


def load_module(name: str, path: Path):
    spec = importlib.util.spec_from_file_location(name, path)
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module


prepare = load_module("prepare_briefing", SKILL_ROOT / "scripts/prepare_briefing.py")
resolve = load_module("resolve_account", SKILL_ROOT / "scripts/resolve_account.py")
validator = load_module("validate_briefing", SKILL_ROOT / "scripts/validate_briefing.py")


class OperateLifeKernelTests(unittest.TestCase):
    def test_latest_day_source_uses_prior_day(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            days = root / "feishu/logs/days/2026/08"
            days.mkdir(parents=True)
            for day in ("2026-08-07", "2026-08-08", "2026-08-09"):
                period = days / day
                period.mkdir()
                (period / "facts.md").write_text(
                    f"""---
x-lifekernel:
  period: day
  period_id: {day}
---

facts
""",
                    encoding="utf-8",
                )
            result = prepare.latest_day_source(root, date(2026, 8, 9), "facts")
            self.assertEqual(result, days / "2026-08-08/facts.md")

    def test_latest_day_source_supports_legacy_flat_files(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            days = root / "feishu/logs/days/2026/08"
            days.mkdir(parents=True)
            path = days / "2026-08-08-analysis.md"
            path.write_text("analysis", encoding="utf-8")
            result = prepare.latest_day_source(root, date(2026, 8, 9), "analysis")
            self.assertEqual(result, path)

    def test_json_safe_normalizes_yaml_timestamps(self) -> None:
        value = {"at": datetime(2026, 8, 9, 8, 30, tzinfo=timezone.utc)}
        self.assertEqual(prepare.json_safe(value), {"at": "2026-08-09T08:30:00+00:00"})

    def test_account_requires_explicit_command_center_default(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "accounts.yaml"
            path.write_text(
                yaml.safe_dump(
                    {
                        "accounts": {
                            "work": {
                                "lark_profile": "work-report",
                                "app_id": "cli_test",
                                "open_id": "ou_test",
                            }
                        }
                    }
                ),
                encoding="utf-8",
            )
            with self.assertRaisesRegex(ValueError, "not configured"):
                resolve.resolve(path, None)
            self.assertEqual(resolve.resolve(path, "work")["profile"], "work-report")

    def test_validate_briefing(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "briefing.md"
            path.write_text(
                """---
type: Command Center Briefing
title: 2026-08-09 个人总控简报
status: stable
generated:
  by: lifekernel-command-center/1
  at: 2026-08-09T08:30:00+08:00
x-lifekernel-command-center:
  date: 2026-08-09
  timezone: Asia/Shanghai
  coverage: partial
  delivery: preview
---

# 2026-08-09 个人总控简报

## 今日态势
今天应先收敛明确承诺，再扩展新事项。现有数据只覆盖授权来源。

## 三项优先级
1. 处理一个待确认事项。理由明确；下一步明确；完成信号明确。

## 日程与时间
实时日程不可用，不能判断冲突。

## 承诺与等待
本人承诺与团队活动已分开记录，目前没有可验证的新完成项。

## 建议动作
1. 需确认：向负责人索取状态。

## 能力观察
需要更可靠的承诺状态更新信号，但尚不足以固化为新 skill。

## 数据覆盖
读取了最近日报和 continuity；实时飞书输入缺失，因此覆盖为 partial。
""",
                encoding="utf-8",
            )
            errors, _ = validator.validate(path)
            self.assertEqual(errors, [])


if __name__ == "__main__":
    unittest.main()

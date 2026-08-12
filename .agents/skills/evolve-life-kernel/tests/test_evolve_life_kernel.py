from __future__ import annotations

import importlib.util
import sys
import tempfile
import unittest
from argparse import Namespace
from datetime import date
from pathlib import Path


SKILL_ROOT = Path(__file__).parents[1]


def load_module(name: str, path: Path):
    spec = importlib.util.spec_from_file_location(name, path)
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module


ledger = load_module("capability_ledger", SKILL_ROOT / "scripts/capability_ledger.py")
review = load_module("validate_review", SKILL_ROOT / "scripts/validate_review.py")
prompt_release = load_module(
    "validate_prompt_release", SKILL_ROOT / "scripts/validate_prompt_release.py"
)
scan = load_module(
    "prepare_evolution_scan", SKILL_ROOT / "scripts/prepare_evolution_scan.py"
)


def observation(key: str, occurred_at: str, impact: str = "medium"):
    return {
        "id": f"obs-{occurred_at}",
        "key": key,
        "kind": "missing-signal",
        "summary": "A material capability signal needs a reusable response",
        "impact": impact,
        "confidence": 0.8,
        "evidence": ["conversation://test"],
        "source": "agent",
        "occurred_at": occurred_at,
    }


class EvolveLifeKernelTests(unittest.TestCase):
    def test_daily_sources_follow_period_directories(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            included = root / "feishu/logs/days/2026/08/2026-08-08/analysis.md"
            excluded = root / "feishu/logs/days/2026/07/2026-07-20/analysis.md"
            included.parent.mkdir(parents=True)
            excluded.parent.mkdir(parents=True)
            included.write_text("included\n", encoding="utf-8")
            excluded.write_text("excluded\n", encoding="utf-8")

            self.assertEqual(
                scan.dated_sources(root, date(2026, 8, 12), 14),
                ["feishu/logs/days/2026/08/2026-08-08/analysis.md"],
            )

    def test_three_observations_across_two_dates_are_eligible(self) -> None:
        values = [
            observation("closure-radar", "2026-08-01T10:00:00+08:00"),
            observation("closure-radar", "2026-08-01T12:00:00+08:00"),
            observation("closure-radar", "2026-08-02T10:00:00+08:00"),
        ]
        summary = ledger.summarize(values)
        self.assertTrue(summary[0]["eligible_for_exploration"])

    def test_one_high_impact_observation_is_eligible(self) -> None:
        summary = ledger.summarize([observation("risk-monitor", "2026-08-01T10:00:00+08:00", "high")])
        self.assertTrue(summary[0]["eligible_for_exploration"])

    def test_sensitive_summary_is_rejected(self) -> None:
        args = Namespace(
            key="unsafe-observation",
            kind="failure",
            summary="An access_token was copied into an unsafe capability observation",
            impact="high",
            confidence=0.9,
            evidence=["conversation://test"],
            source="agent",
            occurred_at="2026-08-01T10:00:00+08:00",
        )
        with self.assertRaisesRegex(ValueError, "sensitive"):
            ledger.create_observation(args)

    def test_validate_review(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "review.md"
            path.write_text(
                """---
type: Capability Exploration Review
title: 2026-08-09 能力探索
status: stable
x-lifekernel-evolution:
  date: 2026-08-09
  lookback_days: 14
  status: exploring
---

# 2026-08-09 能力探索

## 能力信号
存在一项可追溯信号。

## 扩张问题
需要验证相邻能力是否有价值。

## 候选能力
### 候选 1
仍需试验。

## 最小试验
### 试验 1
做一次只读比较。

## 权限与风险
不扩大权限。

## 建议
先试验，不晋升。
""",
                encoding="utf-8",
            )
            self.assertEqual(review.validate(path), [])

    def test_validate_prompt_release(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            prompts = root / "prompts"
            releases = root / "releases"
            prompts.mkdir()
            releases.mkdir()
            hashes: dict[str, str] = {}
            for key, content in {
                "baseline": "baseline prompt\n",
                "previous": "previous prompt\n",
                "candidate": "candidate prompt\n",
            }.items():
                prompt_path = prompts / f"{key}.md"
                prompt_path.write_text(content, encoding="utf-8")
                hashes[key] = prompt_release.file_sha256(prompt_path)
            path = releases / "jarvis-v2.md"
            path.write_text(
                f"""---
type: Prompt Release Record
version: jarvis-v2
status: candidate
prompts:
  baseline: ../prompts/baseline.md
  previous: ../prompts/previous.md
  candidate: ../prompts/candidate.md
sha256:
  baseline: {hashes['baseline']}
  previous: {hashes['previous']}
  candidate: {hashes['candidate']}
---

# Jarvis v2

## 结论
候选待评估。

## 相对 Codex Baseline
记录行为差异。

## 相对上一版本
记录增量差异。

## 权限与数据边界
没有扩大权限。

## 精确差异
提供可复现命令。

## 评测与不确定性
列出证据缺口。

## 晋升与回滚
说明批准与回滚目标。
""",
                encoding="utf-8",
            )
            self.assertEqual(prompt_release.validate(path), [])

    def test_prompt_release_rejects_hash_mismatch(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "release.md"
            path.write_text("---\ntype: Prompt Release Record\n---\n", encoding="utf-8")
            errors = prompt_release.validate(path)
            self.assertIn("missing prompts mapping", errors)
            self.assertIn("missing sha256 mapping", errors)


if __name__ == "__main__":
    unittest.main()

from __future__ import annotations

import importlib.util
import sys
import tempfile
import unittest
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo


SCRIPT = Path(__file__).parents[1] / "scripts" / "continuity.py"
SPEC = importlib.util.spec_from_file_location("continuity", SCRIPT)
assert SPEC and SPEC.loader
continuity = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = continuity
SPEC.loader.exec_module(continuity)


BODY = """# Handoff

## 前因
Context.

## 用户意图
Intent.

## 关键演进
Evolution.

## 已确认决定
Decision.

## 当前状态
State.

## 未决事项
Open.

## 下一步
Next.

## 深入资料
References.
"""


class ContinuityTests(unittest.TestCase):
    timezone = ZoneInfo("Asia/Shanghai")

    def make_project(self, root: Path, *, legacy_markers: bool = False) -> None:
        (root / "wiki" / "continuity" / "handoffs" / "active").mkdir(parents=True)
        (root / "wiki" / "log.md").write_text("# LifeKernel Wiki Update Log\n", encoding="utf-8")
        marker_start = continuity.LEGACY_MARKER_START if legacy_markers else continuity.MARKER_START
        marker_end = continuity.LEGACY_MARKER_END if legacy_markers else continuity.MARKER_END
        (root / "AGENTS.md").write_text(
            "# Test\n\n"
            f"{marker_start}\n"
            "placeholder\n"
            f"{marker_end}\n",
            encoding="utf-8",
        )

    def write_handoff(
        self,
        root: Path,
        key: str,
        engaged_at: datetime,
        *,
        state: str = "active",
        protected: bool = False,
        continuity_value: str = "medium",
    ) -> Path:
        path = root / "wiki" / "continuity" / "handoffs" / "active" / f"{key}.md"
        frontmatter = {
            "type": continuity.HANDOFF_TYPE,
            "title": key,
            "description": f"Handoff for {key}",
            "status": "stable",
            "generated": {"by": "test/1", "at": engaged_at.isoformat()},
            "x-lifekernel-continuity": {
                "thread_key": key,
                "state": state,
                "protected": protected,
                "last_engaged_at": engaged_at.isoformat(),
                "value": {
                    "continuity": continuity_value,
                    "durable": "low",
                    "rationale": "Test value.",
                },
                "card": {
                    "current": f"Current {key}.",
                    "decision": f"Decision {key}.",
                    "next": f"Next {key}.",
                },
            },
        }
        continuity.write_concept(path, frontmatter, BODY)
        return path

    def test_maintain_deletes_the_lowest_priority_handoff(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            base = datetime(2026, 8, 1, 9, tzinfo=self.timezone)
            self.write_handoff(root, "completed", base, state="completed", continuity_value="high")
            self.write_handoff(root, "paused", base - timedelta(days=4), state="paused", continuity_value="low")
            self.write_handoff(root, "active-old", base - timedelta(days=3), continuity_value="low")
            self.write_handoff(root, "active-new", base - timedelta(days=1), continuity_value="medium")
            self.write_handoff(root, "protected-one", base - timedelta(days=10), protected=True)
            self.write_handoff(root, "protected-two", base - timedelta(days=9), protected=True)

            deleted = continuity.maintain(root, base, "Test rotation")

            self.assertEqual([path.name for path in deleted], ["completed.md"])
            self.assertFalse((root / "wiki/continuity/handoffs/active/completed.md").exists())
            self.assertFalse((root / "wiki/continuity/handoffs/archive").exists())
            log = (root / "wiki/log.md").read_text(encoding="utf-8")
            self.assertIn("Deleted expired continuity handoff(s): completed", log)
            self.assertEqual(continuity.check_state(root), [])

    def test_maintain_removes_indexes_from_empty_legacy_directories(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            legacy = root / "wiki/continuity/handoffs/archive/2026/08"
            legacy.mkdir(parents=True)
            legacy_index = legacy / "index.md"
            legacy_index.write_text("# 08\n", encoding="utf-8")
            now = datetime(2026, 8, 1, 9, tzinfo=self.timezone)

            continuity.maintain(root, now, "")

            self.assertFalse(legacy_index.exists())
            self.assertEqual(continuity.check_state(root), [])

    def test_duplicate_thread_key_is_rejected(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            now = datetime(2026, 8, 1, 9, tzinfo=self.timezone)
            first = self.write_handoff(root, "same-topic", now)
            second = first.with_name("duplicate-file.md")
            second.write_text(first.read_text(encoding="utf-8"), encoding="utf-8")

            with self.assertRaisesRegex(ValueError, "duplicate thread_key"):
                continuity.maintain(root, now, "")

    def test_more_than_two_protected_handoffs_is_rejected(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            now = datetime(2026, 8, 1, 9, tzinfo=self.timezone)
            for index in range(3):
                self.write_handoff(root, f"protected-{index}", now, protected=True)

            with self.assertRaisesRegex(ValueError, "protected handoffs exceed capacity"):
                continuity.maintain(root, now, "")

    def test_recent_entries_are_progressive_disclosure_routes(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            now = datetime(2026, 8, 1, 9, tzinfo=self.timezone)
            self.write_handoff(root, "topic", now)

            continuity.maintain(root, now, "")

            agents = (root / "AGENTS.md").read_text(encoding="utf-8")
            self.assertIn("- 最近：Current topic.", agents)
            self.assertIn("- 已经确定：Decision topic.", agents)
            self.assertIn("- 接下来：Next topic.", agents)
            self.assertIn("- 相关记忆：", agents)
            self.assertIn("wiki/continuity/handoffs/active/topic.md", agents)
            self.assertNotIn("## 前因", agents)

    def test_legacy_continuity_markers_are_migrated(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root, legacy_markers=True)
            now = datetime(2026, 8, 1, 9, tzinfo=self.timezone)
            self.write_handoff(root, "topic", now)

            continuity.maintain(root, now, "")

            agents = (root / "AGENTS.md").read_text(encoding="utf-8")
            self.assertIn(continuity.MARKER_START, agents)
            self.assertIn(continuity.MARKER_END, agents)
            self.assertNotIn(continuity.LEGACY_MARKER_START, agents)
            self.assertNotIn(continuity.LEGACY_MARKER_END, agents)
            self.assertEqual(continuity.check_state(root), [])

    def test_wiki_footnotes_are_rejected_but_code_examples_are_allowed(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            wiki_root = Path(tmp) / "wiki"
            concept = wiki_root / "projects" / "example.md"
            frontmatter = {
                "type": "Project Profile",
                "title": "Example",
                "status": "stable",
                "generated": {"by": "test/1", "at": "2026-08-12T00:00:00+08:00"},
            }
            continuity.write_concept(concept, frontmatter, "Claim.[^source]\n\n[^source]: Detail.\n")

            errors = continuity.validate_wiki(wiki_root)

            self.assertEqual(len(errors), 1)
            self.assertIn("unsupported Markdown footnote syntax", errors[0])

            continuity.write_concept(
                concept,
                frontmatter,
                "Use `[来源](path)` instead of `[^source]`.\n\n```markdown\n[^source]: Detail.\n```\n",
            )
            self.assertEqual(continuity.validate_wiki(wiki_root), [])


if __name__ == "__main__":
    unittest.main()

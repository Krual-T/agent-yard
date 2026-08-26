from __future__ import annotations

import importlib.util
import sys
import tempfile
import unittest
from datetime import datetime, timedelta
from pathlib import Path
from unittest import mock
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
        durable_value: str = "low",
        promotion_status: str = "resolved",
        promotion_targets: list[str] | None = None,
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
                    "durable": durable_value,
                    "rationale": "Test value.",
                },
                "promotion": {
                    "status": promotion_status,
                    "targets": promotion_targets or [],
                    "rationale": "Test promotion decision.",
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

    def snapshot_project(self, root: Path) -> dict[str, bytes]:
        return {
            path.relative_to(root).as_posix(): path.read_bytes()
            for path in sorted(root.rglob("*"))
            if path.is_file()
        }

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

    def test_pending_promotion_is_not_evicted(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            now = datetime(2026, 8, 1, 9, tzinfo=self.timezone)
            pending = self.write_handoff(
                root,
                "pending",
                now - timedelta(days=20),
                state="completed",
                continuity_value="low",
                promotion_status="pending",
            )
            for index in range(5):
                self.write_handoff(root, f"resolved-{index}", now - timedelta(days=index))

            deleted = continuity.maintain(root, now, "")

            self.assertTrue(pending.exists())
            self.assertEqual(len(deleted), 1)
            self.assertNotEqual(deleted[0], pending)

    def test_pending_promotions_block_rotation_without_partial_changes(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            now = datetime(2026, 8, 1, 9, tzinfo=self.timezone)
            for index in range(6):
                self.write_handoff(
                    root,
                    f"pending-{index}",
                    now - timedelta(days=index),
                    promotion_status="pending",
                )
            before = self.snapshot_project(root)

            with self.assertRaisesRegex(ValueError, "pending promotion: pending-0"):
                continuity.maintain(root, now, "Blocked rotation")

            self.assertEqual(self.snapshot_project(root), before)

    def test_resolved_high_durable_value_does_not_lock_capacity(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            now = datetime(2026, 8, 1, 9, tzinfo=self.timezone)
            high = self.write_handoff(
                root,
                "high-durable",
                now - timedelta(days=20),
                state="completed",
                durable_value="high",
            )
            for index in range(5):
                self.write_handoff(root, f"active-{index}", now - timedelta(days=index))

            deleted = continuity.maintain(root, now, "")

            self.assertEqual(deleted, [high])

    def test_promotion_contract_and_targets_are_validated(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            now = datetime(2026, 8, 1, 9, tzinfo=self.timezone)
            pending = self.write_handoff(
                root,
                "pending",
                now,
                promotion_status="pending",
                promotion_targets=["people/future.md"],
            )
            self.assertEqual(
                continuity.validate_handoff(
                    continuity.load_handoffs(pending.parent)[0],
                    root / "wiki",
                ),
                [],
            )

            data, body = continuity.parse_concept(pending)
            promotion = data["x-lifekernel-continuity"]["promotion"]
            promotion["status"] = "resolved"
            continuity.write_concept(pending, data, body)
            with self.assertRaisesRegex(ValueError, "resolved promotion target does not exist"):
                continuity.maintain(root, now, "")

            promotion["status"] = "pending"
            promotion["targets"] = ["../outside.md"]
            continuity.write_concept(pending, data, body)
            with self.assertRaisesRegex(ValueError, "relative to the Wiki root"):
                continuity.maintain(root, now, "")

            promotion["targets"] = ["people/index.md"]
            continuity.write_concept(pending, data, body)
            with self.assertRaisesRegex(ValueError, "generated Wiki file"):
                continuity.maintain(root, now, "")

    def test_missing_promotion_contract_is_rejected(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            now = datetime(2026, 8, 1, 9, tzinfo=self.timezone)
            path = self.write_handoff(root, "topic", now)
            data, body = continuity.parse_concept(path)
            del data["x-lifekernel-continuity"]["promotion"]
            continuity.write_concept(path, data, body)

            with self.assertRaisesRegex(ValueError, "promotion must be a mapping"):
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

    def test_missing_recent_markers_fail_before_any_change(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            now = datetime(2026, 8, 1, 9, tzinfo=self.timezone)
            for index in range(6):
                self.write_handoff(root, f"topic-{index}", now - timedelta(days=index))
            (root / "AGENTS.md").write_text("# No markers\n", encoding="utf-8")
            before = self.snapshot_project(root)

            with self.assertRaisesRegex(ValueError, "recent memory markers are missing"):
                continuity.maintain(root, now, "Should not persist")

            self.assertEqual(self.snapshot_project(root), before)

    def test_write_failure_rolls_back_all_maintenance_changes(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            now = datetime(2026, 8, 1, 9, tzinfo=self.timezone)
            for index in range(6):
                self.write_handoff(root, f"topic-{index}", now - timedelta(days=index))
            before = self.snapshot_project(root)
            original = continuity.atomic_write_text
            calls = 0

            def fail_once(path: Path, text: str, mode: int | None = None) -> None:
                nonlocal calls
                calls += 1
                if calls == 2:
                    raise OSError("injected write failure")
                original(path, text, mode)

            with mock.patch.object(continuity, "atomic_write_text", side_effect=fail_once):
                with self.assertRaisesRegex(OSError, "injected write failure"):
                    continuity.maintain(root, now, "Should roll back")

            self.assertEqual(self.snapshot_project(root), before)

    def test_delete_failure_rolls_back_all_maintenance_changes(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            now = datetime(2026, 8, 1, 9, tzinfo=self.timezone)
            expected_victim = self.write_handoff(
                root,
                "completed",
                now - timedelta(days=20),
                state="completed",
            )
            for index in range(5):
                self.write_handoff(root, f"topic-{index}", now - timedelta(days=index))
            before = self.snapshot_project(root)
            original = Path.unlink
            failed = False

            def fail_once(path: Path, *args: object, **kwargs: object) -> None:
                nonlocal failed
                if path == expected_victim and not failed:
                    failed = True
                    raise OSError("injected delete failure")
                original(path, *args, **kwargs)

            with mock.patch.object(Path, "unlink", autospec=True, side_effect=fail_once):
                with self.assertRaisesRegex(OSError, "injected delete failure"):
                    continuity.maintain(root, now, "Should roll back")

            self.assertEqual(self.snapshot_project(root), before)

    def test_rebuild_write_failure_rolls_back_all_changes(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            now = datetime(2026, 8, 1, 9, tzinfo=self.timezone)
            self.write_handoff(root, "topic", now)
            before = self.snapshot_project(root)
            original = continuity.atomic_write_text
            calls = 0

            def fail_once(path: Path, text: str, mode: int | None = None) -> None:
                nonlocal calls
                calls += 1
                if calls == 2:
                    raise OSError("injected rebuild failure")
                original(path, text, mode)

            with mock.patch.object(continuity, "atomic_write_text", side_effect=fail_once):
                with self.assertRaisesRegex(OSError, "injected rebuild failure"):
                    continuity.apply_plan(continuity.plan_rebuild(root))

            self.assertEqual(self.snapshot_project(root), before)

    def test_check_detects_unsynchronized_indexes(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            now = datetime(2026, 8, 1, 9, tzinfo=self.timezone)
            self.write_handoff(root, "topic", now)
            continuity.maintain(root, now, "")
            index = root / "wiki/continuity/handoffs/active/index.md"
            index.write_text("# stale\n", encoding="utf-8")

            errors = continuity.check_state(root)

            self.assertTrue(any("Wiki index is not synchronized" in error for error in errors))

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

    def test_temporal_metadata_contract_is_validated(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            wiki_root = Path(tmp) / "wiki"
            concept = wiki_root / "people" / "example.md"
            frontmatter = {
                "type": "Person Profile",
                "title": "Example",
                "status": "stable",
                "x-lifekernel": {
                    "temporal": {
                        "kind": "mixed",
                        "valid_from": "2022-06-06",
                        "valid_until": "2026-08-26",
                        "current_as_of": "2026-08-26",
                    }
                },
            }
            continuity.write_concept(concept, frontmatter, "Current and historical facts.\n")
            self.assertEqual(continuity.validate_wiki(wiki_root), [])

            frontmatter["x-lifekernel"]["temporal"]["current_as_of"] = "2026-08-27"
            continuity.write_concept(concept, frontmatter, "Current and historical facts.\n")
            errors = continuity.validate_wiki(wiki_root)
            self.assertTrue(any("outside the validity interval" in error for error in errors))

            frontmatter["x-lifekernel"]["temporal"] = {
                "kind": "interval",
                "valid_from": "2026-08-26",
            }
            continuity.write_concept(concept, frontmatter, "Interval.\n")
            errors = continuity.validate_wiki(wiki_root)
            self.assertTrue(any("valid_until is required for interval" in error for error in errors))

    def test_current_and_mixed_temporal_metadata_require_current_as_of(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            wiki_root = Path(tmp) / "wiki"
            concept = wiki_root / "identity" / "example.md"
            for kind in ("current", "mixed"):
                frontmatter = {
                    "type": "Identity Profile",
                    "title": "Example",
                    "status": "stable",
                    "x-lifekernel": {"temporal": {"kind": kind}},
                }
                continuity.write_concept(concept, frontmatter, "Current fact.\n")
                errors = continuity.validate_wiki(wiki_root)
                self.assertTrue(
                    any("current_as_of is required" in error for error in errors),
                    kind,
                )


if __name__ == "__main__":
    unittest.main()

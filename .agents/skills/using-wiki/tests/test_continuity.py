from __future__ import annotations

import importlib.util
import sys
import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from unittest import mock
from zoneinfo import ZoneInfo


SCRIPT = Path(__file__).parents[1] / "scripts" / "continuity.py"
SPEC = importlib.util.spec_from_file_location("continuity", SCRIPT)
assert SPEC and SPEC.loader
continuity = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = continuity
SPEC.loader.exec_module(continuity)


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
            f"{continuity.EMPTY_RECENT}\n"
            f"{marker_end}\n",
            encoding="utf-8",
        )

    def write_page(
        self,
        root: Path,
        relative: str,
        *,
        title: str | None = None,
        description: str | None = None,
        body: str = "Knowledge.\n",
        extra: dict[str, object] | None = None,
    ) -> Path:
        path = root / "wiki" / relative
        frontmatter: dict[str, object] = {
            "type": "Any Open Type",
            "title": title or path.stem,
            "description": description or f"Description for {path.stem}",
            "status": "stable",
        }
        if extra:
            frontmatter.update(extra)
        continuity.write_concept(path, frontmatter, body)
        return path

    def set_cache(self, root: Path, entries: list[continuity.CacheEntry]) -> None:
        agents = root / "AGENTS.md"
        text = agents.read_text(encoding="utf-8")
        agents.write_text(
            continuity.render_replaced_recent(
                text,
                continuity.render_recent(entries, root),
                agents,
            ),
            encoding="utf-8",
        )

    def read_cache(self, root: Path) -> list[continuity.CacheEntry]:
        agents = root / "AGENTS.md"
        entries, _ = continuity.parse_recent(
            agents.read_text(encoding="utf-8"),
            root,
            agents,
            allow_legacy=False,
        )
        return entries

    def snapshot_project(self, root: Path) -> dict[str, bytes]:
        return {
            path.relative_to(root).as_posix(): path.read_bytes()
            for path in sorted(root.rglob("*"))
            if path.is_file()
        }

    def test_drop_route_preserves_memory_and_other_routes(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            page = self.write_page(root, "ideas/parked.md")
            self.write_page(root, "projects/current.md")
            before = page.read_bytes()
            self.set_cache(root, [
                continuity.CacheEntry("ideas/parked.md", fixed=True),
                continuity.CacheEntry("projects/current.md"),
            ])
            continuity.maintain(root, datetime(2026, 10, 10, tzinfo=self.timezone), "", drop=["ideas/parked.md"])
            self.assertEqual(page.read_bytes(), before)
            self.assertEqual(self.read_cache(root), [continuity.CacheEntry("projects/current.md")])
            self.assertEqual(continuity.check_state(root), [])

    def test_drop_missing_routes_and_touch_moved_page(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            self.write_page(root, "ideas/old.md")
            self.write_page(root, "ideas/deleted.md")
            self.set_cache(root, [continuity.CacheEntry("ideas/old.md"), continuity.CacheEntry("ideas/deleted.md")])
            (root / "wiki/ideas/old.md").rename(root / "wiki/ideas/new.md")
            (root / "wiki/ideas/deleted.md").unlink()
            continuity.maintain(root, datetime(2026, 10, 10, tzinfo=self.timezone), "", "ideas/new.md", ["ideas/old.md", "ideas/deleted.md"])
            self.assertEqual(self.read_cache(root), [continuity.CacheEntry("ideas/new.md")])
            self.assertTrue((root / "wiki/ideas/new.md").is_file())
            self.assertEqual(continuity.check_state(root), [])

    def test_invalid_drop_does_not_change_files(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            self.write_page(root, "projects/current.md")
            self.set_cache(root, [continuity.CacheEntry("projects/current.md")])
            before = self.snapshot_project(root)
            for invalid in ("../outside.md", "/outside.md", "index.md", "projects/"):
                with self.subTest(path=invalid):
                    with self.assertRaises(ValueError):
                        continuity.maintain(root, datetime(2026, 10, 10, tzinfo=self.timezone), "", drop=[invalid])
                    self.assertEqual(self.snapshot_project(root), before)

    def test_touch_moves_page_to_top_and_drops_only_oldest_cache_route(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            for index in range(6):
                self.write_page(root, f"projects/topic-{index}.md")
            initial = [continuity.CacheEntry(f"projects/topic-{index}.md") for index in range(5)]
            self.set_cache(root, initial)

            deleted = continuity.maintain(
                root,
                datetime(2026, 8, 26, 9, tzinfo=self.timezone),
                "",
                "projects/topic-5.md",
            )

            self.assertEqual(deleted, [])
            self.assertEqual(
                [entry.wiki_path for entry in self.read_cache(root)],
                [
                    "projects/topic-5.md",
                    "projects/topic-0.md",
                    "projects/topic-1.md",
                    "projects/topic-2.md",
                    "projects/topic-3.md",
                ],
            )
            for index in range(6):
                self.assertTrue((root / f"wiki/projects/topic-{index}.md").is_file())
            self.assertEqual(continuity.check_state(root), [])

    def test_touch_preserves_fixed_routes_and_existing_fixed_state(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            for index in range(6):
                self.write_page(root, f"projects/topic-{index}.md")
            self.set_cache(
                root,
                [
                    continuity.CacheEntry("projects/topic-0.md"),
                    continuity.CacheEntry("projects/topic-1.md"),
                    continuity.CacheEntry("projects/topic-2.md"),
                    continuity.CacheEntry("projects/topic-3.md"),
                    continuity.CacheEntry("projects/topic-4.md", fixed=True),
                ],
            )
            now = datetime(2026, 8, 26, 9, tzinfo=self.timezone)

            continuity.maintain(root, now, "", "projects/topic-5.md")
            entries = self.read_cache(root)

            self.assertEqual(
                [entry.wiki_path for entry in entries],
                [
                    "projects/topic-5.md",
                    "projects/topic-0.md",
                    "projects/topic-1.md",
                    "projects/topic-2.md",
                    "projects/topic-4.md",
                ],
            )
            self.assertTrue(entries[-1].fixed)

            continuity.maintain(root, now, "", "projects/topic-4.md")
            entries = self.read_cache(root)
            self.assertEqual(entries[0], continuity.CacheEntry("projects/topic-4.md", fixed=True))

    def test_no_touch_preserves_order_updates_metadata_and_log(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            page_a = self.write_page(root, "projects/a.md", title="A", description="Old A")
            self.write_page(root, "projects/b.md", title="B", description="B desc")
            self.set_cache(
                root,
                [continuity.CacheEntry("projects/b.md"), continuity.CacheEntry("projects/a.md")],
            )
            data, body = continuity.parse_concept(page_a)
            data["description"] = "New A"
            continuity.write_concept(page_a, data, body)
            now = datetime(2026, 8, 26, 9, tzinfo=self.timezone)

            continuity.maintain(root, now, "Updated knowledge")

            self.assertEqual(
                [entry.wiki_path for entry in self.read_cache(root)],
                ["projects/b.md", "projects/a.md"],
            )
            agents = (root / "AGENTS.md").read_text(encoding="utf-8")
            self.assertIn("[A](wiki/projects/a.md) — New A", agents)
            self.assertIn("* **Update**: Updated knowledge", (root / "wiki/log.md").read_text())

    def test_rich_cards_and_legacy_markers_are_migrated_without_reordering(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root, legacy_markers=True)
            self.write_page(root, "projects/a.md", title="A")
            self.write_page(root, "projects/b.md", title="B")
            agents = root / "AGENTS.md"
            agents.write_text(
                "# Test\n\n"
                f"{continuity.LEGACY_MARKER_START}\n\n"
                "### B\n"
                "- 主题：`b`；状态：`active`；最近有效参与：`2026-08-26`\n"
                "- 相关记忆：[`wiki/projects/b.md`](wiki/projects/b.md)\n\n"
                "### A\n"
                "- 主题：`a`；状态：`active`，保护；最近有效参与：`2026-08-25`\n"
                "- 相关记忆：[`wiki/projects/a.md`](wiki/projects/a.md)\n\n"
                f"{continuity.LEGACY_MARKER_END}\n",
                encoding="utf-8",
            )

            continuity.maintain(root, datetime(2026, 8, 26, tzinfo=self.timezone), "")

            text = agents.read_text(encoding="utf-8")
            self.assertNotIn(continuity.LEGACY_MARKER_START, text)
            self.assertEqual(
                self.read_cache(root),
                [
                    continuity.CacheEntry("projects/b.md"),
                    continuity.CacheEntry("projects/a.md", fixed=True),
                ],
            )

    def test_handoff_is_only_required_to_be_an_ordinary_okf_page(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            self.write_page(
                root,
                "continuity/handoffs/active/topic.md",
                body="# Topic\n\nFree-form handoff body without prescribed sections.\n",
            )

            self.assertEqual(continuity.validate_wiki(root / "wiki"), [])
            continuity.maintain(root, datetime(2026, 8, 26, tzinfo=self.timezone), "")
            self.assertTrue((root / "wiki/continuity/handoffs/active/topic.md").is_file())

    def test_touch_path_must_be_wiki_root_relative_and_address_an_okf_page(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            self.write_page(root, "projects/topic.md")
            now = datetime(2026, 8, 26, tzinfo=self.timezone)

            for invalid in (
                "wiki/projects/topic.md",
                "../outside.md",
                "/absolute.md",
                "projects/index.md",
                "projects/missing.md",
            ):
                with self.subTest(invalid=invalid):
                    before = self.snapshot_project(root)
                    with self.assertRaisesRegex(ValueError, "--touch"):
                        continuity.maintain(root, now, "", invalid)
                    self.assertEqual(self.snapshot_project(root), before)

    def test_custom_status_generated_shape_and_extensions_are_not_governed(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            self.write_page(
                root,
                "projects/topic.md",
                extra={
                    "status": "needs-domain-review",
                    "generated": {"by": "test"},
                    "x-lifekernel": {"temporal": {"kind": "anything"}},
                    "x-lifekernel-continuity": {
                        "promotion": {"status": "anything", "targets": "not-a-list"}
                    },
                },
            )

            self.assertEqual(continuity.validate_wiki(root / "wiki"), [])

    def test_navigation_preflight_requires_string_type(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            self.write_page(root, "projects/topic.md", extra={"type": 42})

            errors = continuity.validate_wiki(root / "wiki")

            self.assertTrue(any("type must be a non-empty string" in error for error in errors))

    def test_check_rejects_duplicate_over_capacity_and_too_many_fixed_routes(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            for index in range(6):
                self.write_page(root, f"projects/topic-{index}.md")
            entries = [
                continuity.CacheEntry(f"projects/topic-{index}.md", fixed=index < 3)
                for index in range(6)
            ]
            entries[-1] = continuity.CacheEntry("projects/topic-0.md")
            self.set_cache(root, entries)

            errors = continuity.check_state(root)

            self.assertTrue(any("exceeds capacity 5" in error for error in errors))
            self.assertTrue(any("fixed recent memory routes exceed capacity 2" in error for error in errors))
            self.assertTrue(any("duplicate Wiki routes" in error for error in errors))

    def test_check_requires_exact_unique_standard_marker_and_current_page_metadata(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            self.write_page(root, "projects/topic.md", title="Canonical", description="Current")
            self.set_cache(root, [continuity.CacheEntry("projects/topic.md")])
            continuity.maintain(root, datetime(2026, 8, 26, tzinfo=self.timezone), "")
            agents = root / "AGENTS.md"
            agents.write_text(
                agents.read_text(encoding="utf-8").replace("[Canonical]", "[Stale]"),
                encoding="utf-8",
            )

            errors = continuity.check_state(root)
            self.assertTrue(any('AGENTS.md "最近" is not synchronized' in error for error in errors))

            agents.write_text(
                agents.read_text(encoding="utf-8")
                + f"\n{continuity.LEGACY_MARKER_START}\n{continuity.LEGACY_MARKER_END}\n",
                encoding="utf-8",
            )
            before = self.snapshot_project(root)
            with self.assertRaisesRegex(ValueError, "coexist"):
                continuity.maintain(root, datetime(2026, 8, 26, tzinfo=self.timezone), "")
            self.assertEqual(self.snapshot_project(root), before)

    def test_check_requires_cached_page_to_exist(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            page = self.write_page(root, "projects/topic.md")
            self.set_cache(root, [continuity.CacheEntry("projects/topic.md")])
            page.unlink()

            errors = continuity.check_state(root)

            self.assertTrue(any("recent memory route does not exist" in error for error in errors))

    def test_broken_body_links_and_source_resources_are_tolerated(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            target = self.write_page(root, "projects/target.md")
            self.write_page(
                root,
                "projects/source.md",
                body="[Target](target.md)\n",
                extra={"sources": [{"resource": "target.md"}]},
            )
            self.assertEqual(continuity.validate_wiki(root / "wiki"), [])

            target.unlink()
            self.assertEqual(continuity.validate_wiki(root / "wiki"), [])

    def test_external_and_code_example_links_do_not_require_local_files(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            self.write_page(
                root,
                "projects/source.md",
                body=(
                    "[Web](https://example.com/missing.md)\n\n"
                    "Use `[Missing](missing.md)` as an example.\n\n"
                    "```markdown\n[Missing](also-missing.md)\n```\n"
                ),
                extra={"sources": [{"resource": "conversation://topic"}]},
            )

            self.assertEqual(continuity.validate_wiki(root / "wiki"), [])

    def test_maintain_never_deletes_wiki_markdown(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            for index in range(7):
                self.write_page(root, f"continuity/handoffs/active/topic-{index}.md")
            stale_directory = root / "wiki/continuity/handoffs/archive/2026/08"
            stale_directory.mkdir(parents=True)
            (stale_directory / "index.md").write_text("# stale\n", encoding="utf-8")
            before_paths = {path for path in (root / "wiki").rglob("*.md")}

            continuity.maintain(
                root,
                datetime(2026, 8, 26, tzinfo=self.timezone),
                "",
                "continuity/handoffs/active/topic-6.md",
            )

            self.assertTrue(all(path.exists() for path in before_paths))
            self.assertEqual(
                len(list((root / "wiki/continuity/handoffs/active").glob("topic-*.md"))),
                7,
            )

    def test_write_failure_rolls_back_all_generated_changes(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            self.write_page(root, "projects/topic.md")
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
                    continuity.maintain(
                        root,
                        datetime(2026, 8, 26, tzinfo=self.timezone),
                        "Should roll back",
                        "projects/topic.md",
                    )

            self.assertEqual(self.snapshot_project(root), before)

    def test_apply_rejects_inputs_changed_after_planning(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            self.write_page(root, "projects/topic.md")
            now = datetime(2026, 8, 26, tzinfo=self.timezone)
            plan = continuity.plan_maintenance(root, now, "Planned update")
            agents = root / "AGENTS.md"
            agents.write_text(agents.read_text(encoding="utf-8") + "\nConcurrent edit.\n", encoding="utf-8")
            before_apply = self.snapshot_project(root)

            with self.assertRaisesRegex(RuntimeError, "inputs changed after planning"):
                continuity.apply_plan(plan)

            self.assertEqual(self.snapshot_project(root), before_apply)

    def test_check_detects_unsynchronized_indexes(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            self.write_page(root, "projects/topic.md")
            continuity.maintain(root, datetime(2026, 8, 26, tzinfo=self.timezone), "")
            index = root / "wiki/projects/index.md"
            index.write_text("# stale\n", encoding="utf-8")

            errors = continuity.check_state(root)

            self.assertTrue(any("Wiki index is not synchronized" in error for error in errors))

    def test_sources_id_footnotes_are_allowed(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            concept = self.write_page(
                root,
                "projects/example.md",
                body="Claim.[^source]\n\n[^source]: Detail.\n",
            )

            self.assertEqual(continuity.validate_wiki(root / "wiki"), [])

            data, _ = continuity.parse_concept(concept)
            continuity.write_concept(
                concept,
                data,
                "Use `[^source]` in code.\n\n```markdown\n[^source]: Detail.\n```\n",
            )
            self.assertEqual(continuity.validate_wiki(root / "wiki"), [])


if __name__ == "__main__":
    unittest.main()

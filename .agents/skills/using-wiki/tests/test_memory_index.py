from __future__ import annotations

import importlib.util
import sys
import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from unittest import mock
from zoneinfo import ZoneInfo


SCRIPT = Path(__file__).parents[1] / "scripts" / "memory_index.py"
SPEC = importlib.util.spec_from_file_location("memory_index", SCRIPT)
assert SPEC and SPEC.loader
memory_index = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = memory_index
SPEC.loader.exec_module(memory_index)


class MemoryIndexTests(unittest.TestCase):
    timezone = ZoneInfo("Asia/Shanghai")

    def make_project(self, root: Path) -> None:
        (root / "wiki").mkdir(parents=True)
        (root / "wiki" / "log.md").write_text("# LifeKernel Wiki Update Log\n", encoding="utf-8")
        marker_start = memory_index.MARKER_START
        marker_end = memory_index.MARKER_END
        (root / "AGENTS.md").write_text(
            "# Test\n\n"
            f"{marker_start}\n"
            f"{memory_index.EMPTY_RECENT}\n"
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
        memory_index.write_concept(path, frontmatter, body)
        return path

    def set_cache(self, root: Path, entries: list[memory_index.IndexEntry]) -> None:
        agents = root / "AGENTS.md"
        text = agents.read_text(encoding="utf-8")
        agents.write_text(
            memory_index.render_replaced_recent(
                text,
                memory_index.render_recent(entries, root),
                agents,
            ),
            encoding="utf-8",
        )

    def read_cache(self, root: Path) -> list[memory_index.IndexEntry]:
        agents = root / "AGENTS.md"
        entries, _ = memory_index.parse_recent(
            agents.read_text(encoding="utf-8"),
            root,
            agents,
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
                memory_index.IndexEntry("ideas/parked.md"),
                memory_index.IndexEntry("projects/current.md"),
            ])
            memory_index.maintain(root, datetime(2026, 10, 10, tzinfo=self.timezone), "", drop=["ideas/parked.md"])
            self.assertEqual(page.read_bytes(), before)
            self.assertEqual(self.read_cache(root), [memory_index.IndexEntry("projects/current.md")])
            self.assertEqual(memory_index.check_state(root), [])

    def test_drop_missing_routes_and_touch_moved_page(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            self.write_page(root, "ideas/old.md")
            self.write_page(root, "ideas/deleted.md")
            self.set_cache(root, [memory_index.IndexEntry("ideas/old.md"), memory_index.IndexEntry("ideas/deleted.md")])
            (root / "wiki/ideas/old.md").rename(root / "wiki/ideas/new.md")
            (root / "wiki/ideas/deleted.md").unlink()
            memory_index.maintain(root, datetime(2026, 10, 10, tzinfo=self.timezone), "", "ideas/new.md", ["ideas/old.md", "ideas/deleted.md"])
            self.assertEqual(self.read_cache(root), [memory_index.IndexEntry("ideas/new.md")])
            self.assertTrue((root / "wiki/ideas/new.md").is_file())
            self.assertEqual(memory_index.check_state(root), [])

    def test_invalid_drop_does_not_change_files(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            self.write_page(root, "projects/current.md")
            self.set_cache(root, [memory_index.IndexEntry("projects/current.md")])
            before = self.snapshot_project(root)
            for invalid in ("../outside.md", "/outside.md", "index.md", "projects/"):
                with self.subTest(path=invalid):
                    with self.assertRaises(ValueError):
                        memory_index.maintain(root, datetime(2026, 10, 10, tzinfo=self.timezone), "", drop=[invalid])
                    self.assertEqual(self.snapshot_project(root), before)

    def test_touch_evicts_oldest_route_but_preserves_all_memory_pages(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            for index in range(6):
                self.write_page(root, f"projects/topic-{index}.md")
            initial = [memory_index.IndexEntry(f"projects/topic-{index}.md") for index in range(5)]
            self.set_cache(root, initial)

            memory_index.maintain(
                root,
                datetime(2026, 8, 26, 9, tzinfo=self.timezone),
                "",
                "projects/topic-5.md",
            )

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
            self.assertEqual(memory_index.check_state(root), [])

    def test_touch_protects_fixed_route_and_reorders_without_duplication(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            for index in range(6):
                self.write_page(root, f"projects/topic-{index}.md")
            self.set_cache(
                root,
                [
                    memory_index.IndexEntry("projects/topic-0.md"),
                    memory_index.IndexEntry("projects/topic-1.md"),
                    memory_index.IndexEntry("projects/topic-2.md"),
                    memory_index.IndexEntry("projects/topic-3.md"),
                    memory_index.IndexEntry("projects/topic-4.md", fixed=True),
                ],
            )
            now = datetime(2026, 8, 26, 9, tzinfo=self.timezone)

            memory_index.maintain(root, now, "", "projects/topic-5.md")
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

            memory_index.maintain(root, now, "", "projects/topic-4.md")
            entries = self.read_cache(root)
            self.assertEqual(entries[0], memory_index.IndexEntry("projects/topic-4.md", fixed=True))
            self.assertEqual(len(entries), 5)
            self.assertEqual(memory_index.check_state(root), [])

    def test_check_reports_capacity_and_fixed_slot_overflow(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            for index in range(6):
                self.write_page(root, f"projects/topic-{index}.md")
            self.set_cache(root, [memory_index.IndexEntry(f"projects/topic-{index}.md", fixed=index < 3) for index in range(6)])
            errors = memory_index.check_state(root)
            self.assertTrue(any("exceeds capacity 5" in error for error in errors))
            self.assertTrue(any("fixed recent memory routes exceed capacity 2" in error for error in errors))

    def test_no_touch_preserves_order_updates_metadata_and_log(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            page_a = self.write_page(root, "projects/a.md", title="A", description="Old A")
            self.write_page(root, "projects/b.md", title="B", description="B desc")
            self.set_cache(
                root,
                [memory_index.IndexEntry("projects/b.md"), memory_index.IndexEntry("projects/a.md")],
            )
            data, body = memory_index.parse_concept(page_a)
            data["description"] = "New A"
            memory_index.write_concept(page_a, data, body)
            now = datetime(2026, 8, 26, 9, tzinfo=self.timezone)

            memory_index.maintain(root, now, "Updated knowledge")

            self.assertEqual(
                [entry.wiki_path for entry in self.read_cache(root)],
                ["projects/b.md", "projects/a.md"],
            )
            agents = (root / "AGENTS.md").read_text(encoding="utf-8")
            self.assertIn("[A](wiki/projects/a.md) — New A", agents)
            self.assertIn("* **Update**: Updated knowledge", (root / "wiki/log.md").read_text())

    def test_memory_can_be_an_ordinary_okf_page_at_wiki_root(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            self.write_page(
                root,
                "idea.md",
                body="# Idea\n\nA passing thought without any next step.\n",
            )

            self.assertEqual(memory_index.validate_wiki(root / "wiki"), [])
            memory_index.maintain(root, datetime(2026, 8, 26, tzinfo=self.timezone), "")
            self.assertTrue((root / "wiki/idea.md").is_file())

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
                        memory_index.maintain(root, now, "", invalid)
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
                    "x-lifekernel-memory_index": {
                        "promotion": {"status": "anything", "targets": "not-a-list"}
                    },
                },
            )

            self.assertEqual(memory_index.validate_wiki(root / "wiki"), [])

    def test_navigation_preflight_requires_string_type(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            self.write_page(root, "projects/topic.md", extra={"type": 42})

            errors = memory_index.validate_wiki(root / "wiki")

            self.assertTrue(any("type must be a non-empty string" in error for error in errors))

    def test_check_rejects_duplicate_routes(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            for index in range(6):
                self.write_page(root, f"projects/topic-{index}.md")
            entries = [
                memory_index.IndexEntry(f"projects/topic-{index}.md")
                for index in range(6)
            ]
            entries[-1] = memory_index.IndexEntry("projects/topic-0.md")
            self.set_cache(root, entries)

            errors = memory_index.check_state(root)

            self.assertTrue(any("duplicate Wiki routes" in error for error in errors))

    def test_check_requires_exact_unique_standard_marker_and_current_page_metadata(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            self.write_page(root, "projects/topic.md", title="Canonical", description="Current")
            self.set_cache(root, [memory_index.IndexEntry("projects/topic.md")])
            memory_index.maintain(root, datetime(2026, 8, 26, tzinfo=self.timezone), "")
            agents = root / "AGENTS.md"
            agents.write_text(
                agents.read_text(encoding="utf-8").replace("[Canonical]", "[Stale]"),
                encoding="utf-8",
            )

            errors = memory_index.check_state(root)
            self.assertTrue(any('AGENTS.md "最近" is not synchronized' in error for error in errors))

            agents.write_text(
                agents.read_text(encoding="utf-8")
                + f"\n{memory_index.MARKER_START}\n{memory_index.MARKER_END}\n",
                encoding="utf-8",
            )
            before = self.snapshot_project(root)
            with self.assertRaisesRegex(ValueError, "exactly one pair"):
                memory_index.maintain(root, datetime(2026, 8, 26, tzinfo=self.timezone), "")
            self.assertEqual(self.snapshot_project(root), before)

    def test_check_requires_cached_page_to_exist(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            page = self.write_page(root, "projects/topic.md")
            self.set_cache(root, [memory_index.IndexEntry("projects/topic.md")])
            page.unlink()

            errors = memory_index.check_state(root)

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
            self.assertEqual(memory_index.validate_wiki(root / "wiki"), [])

            target.unlink()
            self.assertEqual(memory_index.validate_wiki(root / "wiki"), [])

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

            self.assertEqual(memory_index.validate_wiki(root / "wiki"), [])

    def test_maintain_never_deletes_wiki_markdown(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            for index in range(7):
                self.write_page(root, f"projects/topic-{index}.md")
            stale_directory = root / "wiki/older/2026/08"
            stale_directory.mkdir(parents=True)
            (stale_directory / "index.md").write_text("# stale\n", encoding="utf-8")
            before_paths = {path for path in (root / "wiki").rglob("*.md")}

            memory_index.maintain(
                root,
                datetime(2026, 8, 26, tzinfo=self.timezone),
                "",
                "projects/topic-6.md",
            )

            self.assertTrue(all(path.exists() for path in before_paths))
            self.assertEqual(
                len(list((root / "wiki/projects").glob("topic-*.md"))),
                7,
            )

    def test_write_failure_rolls_back_all_generated_changes(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            self.write_page(root, "projects/topic.md")
            before = self.snapshot_project(root)
            original = memory_index.atomic_write_text
            calls = 0

            def fail_once(path: Path, text: str, mode: int | None = None) -> None:
                nonlocal calls
                calls += 1
                if calls == 2:
                    raise OSError("injected write failure")
                original(path, text, mode)

            with mock.patch.object(memory_index, "atomic_write_text", side_effect=fail_once):
                with self.assertRaisesRegex(OSError, "injected write failure"):
                    memory_index.maintain(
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
            plan = memory_index.plan_maintenance(root, now, "Planned update")
            agents = root / "AGENTS.md"
            agents.write_text(agents.read_text(encoding="utf-8") + "\nConcurrent edit.\n", encoding="utf-8")
            before_apply = self.snapshot_project(root)

            with self.assertRaisesRegex(RuntimeError, "inputs changed after planning"):
                memory_index.apply_plan(plan)

            self.assertEqual(self.snapshot_project(root), before_apply)

    def test_check_detects_unsynchronized_indexes(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_project(root)
            self.write_page(root, "projects/topic.md")
            memory_index.maintain(root, datetime(2026, 8, 26, tzinfo=self.timezone), "")
            index = root / "wiki/projects/index.md"
            index.write_text("# stale\n", encoding="utf-8")

            errors = memory_index.check_state(root)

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

            self.assertEqual(memory_index.validate_wiki(root / "wiki"), [])

            data, _ = memory_index.parse_concept(concept)
            memory_index.write_concept(
                concept,
                data,
                "Use `[^source]` in code.\n\n```markdown\n[^source]: Detail.\n```\n",
            )
            self.assertEqual(memory_index.validate_wiki(root / "wiki"), [])


if __name__ == "__main__":
    unittest.main()

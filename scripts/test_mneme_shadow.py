import unittest

from mneme_shadow import destination, relocate


class MigrationTest(unittest.TestCase):
    def test_sources_and_examples(self):
        raw = """---
type: Note
sources:
  - resource: ../topics/a.md
  - resource: s3://store/item?versionId=12
---
[see][key]

[key]: ../topics/a.md#test

![image](a.png)

`[example](../topics/a.md)`
~~~
[example](../topics/a.md)
~~~
[code](../../scripts/file.py)
"""
        result, issues = relocate(
            raw,
            "projects/p.md",
            {
                "topics/a.md": "semantic/concepts/a.md",
                "projects/a.png": "semantic/entities/projects/a.png",
            },
            "rev",
            {"scripts/file.py"},
        )
        self.assertEqual(issues, [])
        self.assertEqual(result.count("/semantic/concepts/a.md"), 2)
        self.assertIn("s3://store/item?versionId=12", result)
        self.assertIn("git://lifekernel/rev/scripts/file.py", result)
        self.assertIn("![image](/semantic/entities/projects/a.png)", result)
        self.assertEqual(result.count("[example](../topics/a.md)"), 2)

    def test_unavailable_source(self):
        raw = "[file](../../tmp/missing.txt)"
        result, issues = relocate(raw, "projects/p.md", {}, "rev", set())
        self.assertEqual(result, raw)
        self.assertTrue(issues)

    def test_routing(self):
        self.assertEqual(
            destination("journal/AGENTS.md"),
            "archive/wiki-rules/journal/maintenance.md",
        )
        self.assertEqual(
            destination("journal/days/2026/12/15/test.md"),
            "episodic/2026/12/15/days/test.md",
        )
        self.assertEqual(destination("projects/archive/a.md"), "archive/projects/a.md")


class ReviewTest(unittest.TestCase):
    def test_protected_content(self):
        from mneme_verify import compare_page

        before = "---\ntype: Note\ntitle: X\nsources: [{resource: 's3://book/file?versionId=42'}]\n---\n# Test\n> quote\n\n[link](/page.md)\n\nA 9 `code`"
        after = before.replace(
            "type:", "generated: {by: author, at: 2026-10-12}\ntype:"
        )
        self.assertIsNone(compare_page(before, after.replace("A 9", "B 9")))
        for word in ("42", "quote", "/page.md", "code", "9"):
            with self.subTest(word=word):
                self.assertIsNotNone(
                    compare_page(before, after.replace(word, "changed"))
                )


class RetreatTest(unittest.TestCase):
    def test_late_write_blocks_retreat(self):
        from pathlib import Path
        from tempfile import TemporaryDirectory

        from mneme_rehearse import inventory, retreat, switch

        with TemporaryDirectory() as tmp:
            pointer = Path(tmp) / "writer"
            package = Path(tmp) / "memory"
            package.mkdir()
            switch(pointer, "memory")
            empty = inventory(package)
            (package / "new.md").write_text("new")
            with self.assertRaises(ValueError):
                retreat(pointer, package, empty)
            self.assertEqual(pointer.read_text(), "memory")
            self.assertEqual((package / "new.md").read_text(), "new")
            approved = inventory(package)
            (package / ".okf").mkdir()
            (package / ".okf/index.sqlite3").touch()
            retreat(pointer, package, approved)
            self.assertEqual(pointer.read_text(), "wiki")


class CoverageTest(unittest.TestCase):
    def test_extra_files(self):
        from pathlib import Path
        from tempfile import TemporaryDirectory

        from mneme_verify import check_inventory

        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            for name in ("B", "C"):
                (root / name).mkdir()
                (root / name / "trial.md").write_text("baseline")
            (root / "C" / ".okf").mkdir()
            (root / "C" / ".okf/index.sqlite3").touch()
            self.assertEqual(check_inventory(root, set()), [])
            (root / "C" / "trial.md").write_text("changed")
            (root / "C" / "extra.md").touch()
            self.assertEqual(
                [x[0] for x in check_inventory(root, set())], ["extra.md", "trial.md"]
            )

    def test_title_and_description(self):
        from mneme_verify import compare_page

        raw = "---\ntype: Note\ntitle: 2026年\ndescription: 完成1.2%\n---\n正文"
        revised = raw.replace(
            "title:", "generated: {by: author, at: 2026-12-15}\ntitle:"
        )
        for old, new in [("2026", "2027"), ("1.2%", "1.2"), ("1.2%", "1、2%")]:
            self.assertIsNotNone(compare_page(raw, revised.replace(old, new)))

    def test_replay_with_generated_metadata(self):
        from mneme_verify import replay

        raw = "---\ntitle: 原稿\n---\ngenerated: 正文\n原句"
        updated = raw.replace(
            "原稿", "改稿\ngenerated:\n  by: agent:jarvis\n  at: today"
        )
        edits = [["原稿", "改稿"]]
        self.assertIsNone(replay(raw, updated, edits))
        for new in [
            updated + "增补",
            updated.replace("正文", "改动"),
            updated.replace("改稿", "新标题"),
        ]:
            self.assertEqual(replay(raw, new, edits), "unlisted change")
        self.assertEqual(replay(raw, updated, [["原", "新"]]), "ambiguous edit")


class ScopeTest(unittest.TestCase):
    def test_indirect_dependencies(self):
        from pathlib import Path
        from tempfile import TemporaryDirectory

        from mneme_scope import scope

        with TemporaryDirectory() as folder:
            root = Path(folder)
            pages = {
                "a.md": "[b](b.md#part)",
                "b.md": "![pending](c.md)",
                "c.md": "[a](a.md)",
                "d.md": "[e](e.md)",
                "e.md": "[d](d.md) `[b](b.md)`",
            }
            for name, body in pages.items():
                (root / name).write_text("---\ntype: Note\ntitle: Test\n---\n" + body)
            report = {
                "errors": [],
                "restore_errors": [],
                "accepted": list(pages),
                "issues": ["c.md"],
                "drift": [],
            }
            records = [{"source": name, "target": name} for name in pages]
            result = scope(root, records, report, None)
            self.assertEqual(result["closed"], ["d.md", "e.md"])
            self.assertEqual(result["outgoing"], {"b.md": ["c.md"]})
            self.assertEqual(result["incoming"], {"a.md": ["c.md"]})
            self.assertEqual(
                scope(root, records, report, ["a.md", "c.md"])["excluded"], ["c.md"]
            )


class BatchRehearsalTest(unittest.TestCase):
    def test_rollback_conflicts(self):
        from mneme_batch_rehearse import append_back

        self.assertEqual(
            append_back("原稿", "审校", "审校\n补充", "入口", "入口"), "原稿\n补充"
        )
        for current, stub in [
            ("改写", "入口"),
            ("审校", "另有修改"),
            ("审校半句", "入口"),
        ]:
            with self.subTest(current=current), self.assertRaises(ValueError):
                append_back("原稿", "审校", current, stub, "入口")

    def test_pointer(self):
        from mneme_batch_rehearse import redirect
        from okf_retrieval import okf03

        header, body = okf03.read(
            redirect("projects/datgs/sample.md", "semantic/a b.md", "任务 #1")
        )
        self.assertEqual(header["title"], "任务 #1")
        self.assertEqual(
            [v for v, _, _ in okf03.references(header, body)],
            ["../../../memory/semantic/a%20b.md"],
        )

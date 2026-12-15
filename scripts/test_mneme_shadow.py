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

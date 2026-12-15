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
            destination("journal/days/2026/12/15/test.md"),
            "episodic/2026/12/15/days/test.md",
        )
        self.assertEqual(destination("projects/archive/a.md"), "archive/projects/a.md")

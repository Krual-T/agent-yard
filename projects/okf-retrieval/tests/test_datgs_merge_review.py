from __future__ import annotations

import importlib.util
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

import yaml


SCRIPT = (
    Path(__file__).parents[1]
    / "integrations"
    / "datgs"
    / "skill"
    / "scripts"
    / "merge_review.py"
)
SPEC = importlib.util.spec_from_file_location("merge_review", SCRIPT)
assert SPEC and SPEC.loader
merge_review = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = merge_review
SPEC.loader.exec_module(merge_review)


def command(root: Path, *args: str) -> str:
    return subprocess.run(args, cwd=root, text=True, capture_output=True, check=True).stdout.strip()


class MergeReviewTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temporary = tempfile.TemporaryDirectory()
        self.root = Path(self.temporary.name) / "datgs"
        self.root.mkdir()
        command(self.root, "git", "init", "-b", "develop")
        command(self.root, "git", "config", "user.name", "Test")
        command(self.root, "git", "config", "user.email", "test@example.com")
        (self.root / "base.txt").write_text("base\n", encoding="utf-8")
        command(self.root, "git", "add", "base.txt")
        command(self.root, "git", "commit", "-m", "base")
        self.cursor = command(self.root, "git", "rev-parse", "HEAD")

    def tearDown(self) -> None:
        self.temporary.cleanup()

    def merge_feature(self, branch: str, relative: str, content: str) -> str:
        command(self.root, "git", "switch", "-c", branch)
        path = self.root / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")
        command(self.root, "git", "add", relative)
        command(self.root, "git", "commit", "-m", branch)
        command(self.root, "git", "switch", "develop")
        command(self.root, "git", "merge", "--no-ff", branch, "-m", f"merge {branch}")
        return command(self.root, "git", "rev-parse", "HEAD")

    def test_first_parent_oldest_first_and_scope_filter(self) -> None:
        first = self.merge_feature(
            "runtime",
            "server/agent_runtime/runtime.py",
            "class Runtime:\n    pass\n",
        )
        second = self.merge_feature("unrelated", "server/payments/pay.py", "paid = True\n")
        target = command(self.root, "git", "rev-parse", "HEAD")

        merges = merge_review.enumerate_merges(self.root, self.cursor, target)
        first_record = merge_review.merge_record(self.root, first)
        second_record = merge_review.merge_record(self.root, second)

        self.assertEqual(merges, [first, second])
        self.assertEqual(first_record["relevant_files"], ["server/agent_runtime/runtime.py"])
        self.assertEqual(second_record["relevant_files"], [])
        self.assertIn("class Runtime", first_record["diff"])

    def test_docs_and_tests_require_module_evidence(self) -> None:
        merge = self.merge_feature(
            "docs",
            "docs/runtime.md",
            "The server/agent_sessions coordinator owns reconnect.\n",
        )
        paths = merge_review.relevant_files(self.root, merge)
        self.assertEqual(paths, ["docs/runtime.md"])

    def test_cursor_and_head_change_guards(self) -> None:
        wiki = Path(self.temporary.name) / "wiki"
        (wiki / "maintenance").mkdir(parents=True)
        (wiki / "maintenance" / "merge-cursor.yaml").write_text(
            yaml.safe_dump({"schema_version": 1, "last_reviewed_merge": self.cursor}),
            encoding="utf-8",
        )
        self.assertEqual(merge_review.load_cursor(wiki)["last_reviewed_merge"], self.cursor)

        command(wiki, "git", "init", "-b", "main")
        command(wiki, "git", "config", "user.name", "Test")
        command(wiki, "git", "config", "user.email", "test@example.com")
        command(wiki, "git", "add", "maintenance/merge-cursor.yaml")
        command(wiki, "git", "commit", "-m", "init")
        patch = Path(self.temporary.name) / "candidate.patch"
        patch.write_text("", encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "Wiki HEAD changed"):
            merge_review.apply_candidate(wiki, "0" * 40, patch, "wiki: test")

    def test_skill_disables_implicit_invocation(self) -> None:
        openai = yaml.safe_load((SCRIPT.parents[1] / "agents" / "openai.yaml").read_text(encoding="utf-8"))
        self.assertFalse(openai["policy"]["allow_implicit_invocation"])


if __name__ == "__main__":
    unittest.main()

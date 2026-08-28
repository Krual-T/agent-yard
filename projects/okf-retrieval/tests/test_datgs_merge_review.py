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
        direct_path = self.root / "server" / "agent_runtime" / "direct.py"
        direct_path.write_text("DIRECT = True\n", encoding="utf-8")
        command(self.root, "git", "add", str(direct_path.relative_to(self.root)))
        command(self.root, "git", "commit", "-m", "direct runtime fix")
        direct = command(self.root, "git", "rev-parse", "HEAD")
        target = command(self.root, "git", "rev-parse", "HEAD")

        commits = merge_review.enumerate_commits(self.root, self.cursor, target)
        first_record = merge_review.commit_record(self.root, first)
        second_record = merge_review.commit_record(self.root, second)
        direct_record = merge_review.commit_record(self.root, direct)

        self.assertEqual(commits, [first, second, direct])
        self.assertEqual(first_record["kind"], "merge")
        self.assertEqual(first_record["changed_files"], ["server/agent_runtime/runtime.py"])
        self.assertEqual(second_record["changed_files"], ["server/payments/pay.py"])
        self.assertEqual(direct_record["kind"], "direct")
        self.assertEqual(direct_record["changed_files"], ["server/agent_runtime/direct.py"])

    def test_rename_and_delete_are_explicit(self) -> None:
        original = self.root / "server" / "agent_runtime" / "old.py"
        original.parent.mkdir(parents=True, exist_ok=True)
        original.write_text("OLD = True\n", encoding="utf-8")
        command(self.root, "git", "add", str(original.relative_to(self.root)))
        command(self.root, "git", "commit", "-m", "add old runtime module")
        command(
            self.root,
            "git",
            "mv",
            "server/agent_runtime/old.py",
            "server/agent_runtime/new.py",
        )
        command(self.root, "git", "commit", "-m", "rename runtime module")
        renamed = command(self.root, "git", "rev-parse", "HEAD")
        command(self.root, "git", "rm", "server/agent_runtime/new.py")
        command(self.root, "git", "commit", "-m", "remove runtime module")
        deleted = command(self.root, "git", "rev-parse", "HEAD")

        rename_record = merge_review.commit_record(self.root, renamed)
        delete_record = merge_review.commit_record(self.root, deleted)

        self.assertEqual(
            rename_record["renames"],
            [
                {
                    "status": "R100",
                    "old_path": "server/agent_runtime/old.py",
                    "path": "server/agent_runtime/new.py",
                }
            ],
        )
        self.assertEqual(delete_record["deletions"], ["server/agent_runtime/new.py"])

    def test_cursor_and_head_change_guards(self) -> None:
        wiki = Path(self.temporary.name) / "wiki"
        (wiki / "maintenance").mkdir(parents=True)
        (wiki / "maintenance" / "merge-cursor.yaml").write_text(
            yaml.safe_dump({"schema_version": 1, "last_reviewed_merge": self.cursor}),
            encoding="utf-8",
        )
        self.assertEqual(merge_review.load_cursor(wiki)["last_reviewed_merge"], self.cursor)
        self.assertEqual(merge_review.cursor_commit(merge_review.load_cursor(wiki)), self.cursor)
        (wiki / "maintenance" / "merge-cursor.yaml").write_text(
            yaml.safe_dump({"schema_version": 2, "last_reviewed_commit": self.cursor}),
            encoding="utf-8",
        )
        self.assertEqual(merge_review.cursor_commit(merge_review.load_cursor(wiki)), self.cursor)

        command(wiki, "git", "init", "-b", "main")
        command(wiki, "git", "config", "user.name", "Test")
        command(wiki, "git", "config", "user.email", "test@example.com")
        command(wiki, "git", "add", "maintenance/merge-cursor.yaml")
        command(wiki, "git", "commit", "-m", "init")
        patch = Path(self.temporary.name) / "candidate.patch"
        patch.write_text("", encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "Wiki HEAD changed"):
            merge_review.apply_candidate(wiki, "0" * 40, patch, "wiki: test")

    def test_query_check_contract(self) -> None:
        self.assertEqual(
            merge_review.parse_query_check("concepts/skill-runtime.md::Skill 缓存如何刷新"),
            ("concepts/skill-runtime.md", "Skill 缓存如何刷新"),
        )
        with self.assertRaisesRegex(ValueError, "expected-path"):
            merge_review.parse_query_check("missing separator")

    def test_skill_disables_implicit_invocation(self) -> None:
        openai = yaml.safe_load((SCRIPT.parents[1] / "agents" / "openai.yaml").read_text(encoding="utf-8"))
        self.assertFalse(openai["policy"]["allow_implicit_invocation"])


if __name__ == "__main__":
    unittest.main()

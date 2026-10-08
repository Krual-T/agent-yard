"""Bounded source planning tests use synthetic records only."""
from __future__ import annotations

import copy
from datetime import date
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from report_common import write_json
from source_day import default_message, job_records, make_source_jobs, record_text, validate_source_plan

TARGET = date(2026, 9, 5)
PERIOD = {"start": "2026-09-05T08:05:00+08:00", "end": "2026-09-06T08:05:00+08:00"}


def record(number=1, text="合成消息", **overrides):
    return {"record_id": f"original-{number}", "thread_id": "thread-1", "parent_thread_id": None,
            "timestamp": "2026-09-05T09:00:00+08:00", "kind": "message", "role": "user", "actor": "user",
            "origin": {"path": "synthetic.jsonl", "line": number}, "text": text, **overrides}


class SourcePartsTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory(prefix="bounded-source-test-")
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name).resolve()
        self.forbid_network = patch("subprocess.run", side_effect=AssertionError("no collection"))
        self.forbid_network.start()
        self.addCleanup(self.forbid_network.stop)

    def make(self, rows, **kwargs):
        before = copy.deepcopy(rows)
        jobs = make_source_jobs(rows, "synthetic", PERIOD, self.root, target=TARGET, **kwargs)
        self.assertEqual(before, rows)
        validate_source_plan(self.root, jobs)
        for job in jobs:
            measured = sum(Path(path).stat().st_size for path in job["mandatory_paths"])
            self.assertEqual(job["budget"]["mandatory_input_bytes"], measured)
            self.assertLessEqual(measured, job["budget"]["limit"])
        return jobs

    def reconstruct(self, jobs, rows):
        fragments = {}
        for job in jobs:
            ids = []
            for row in job_records(job):
                if row["kind"] != "git_commit" and not default_message(row):
                    continue
                ids.append(row["record_id"])
                detail = next(r for r in job_records(job, include_text=True) if r["record_id"] == row["record_id"])
                self.assertEqual(record_text(row, job), detail["text"])
                fragments.setdefault(row["record_id"], []).append(detail)
            self.assertEqual(len(ids), len(set(ids)))
        for original in rows:
            if original["kind"] != "git_commit" and not default_message(original):
                continue
            parts = sorted(fragments[original["record_id"]], key=lambda p: p["text_range"]["start"])
            self.assertEqual("".join(p["text"] for p in parts), original["text"])
            position = 0
            for part in parts:
                self.assertEqual(part["timestamp"], original["timestamp"])
                self.assertEqual(part["record_id"], original["record_id"])
                self.assertEqual(part["parent_thread_id"], original["parent_thread_id"])
                self.assertEqual(part["text_range"]["start"], position)
                position = part["text_range"]["end"]
            self.assertEqual(position, len(original["text"]))

    def test_small_dialogue_and_empty_keep_original_layout(self):
        jobs = self.make([record()])
        self.assertEqual(len(jobs), 1)
        self.assertEqual(jobs[0]["job_id"], "synthetic-2026-09-05")
        self.assertEqual(Path(jobs[0]["input_path"]), self.root / "source-day.json")
        self.assertEqual(jobs[0]["budget"]["limit"] + sum(jobs[0]["budget"]["reserved_context_bytes"].values()), 192 * 1024)
        self.reconstruct(jobs, [record()])
        empty_root = self.root / "empty"
        empty = make_source_jobs([], "synthetic", PERIOD, empty_root, target=TARGET)
        self.assertEqual(len(empty), 1)
        self.assertEqual(job_records(empty[0]), [])
        self.assertEqual(validate_source_plan(empty_root, empty)["records"], [])

    def test_small_git_only_keeps_original_layout(self):
        rows = [record(kind="git_commit", role="tool", text="diff --git a/x b/x\n+new")]
        jobs = self.make(rows)
        self.assertEqual(len(jobs), 1)
        self.assertEqual(jobs[0]["component"], "git")
        self.assertEqual(Path(jobs[0]["input_path"]).parent, self.root)
        self.assertEqual(json.loads(Path(jobs[0]["input_path"]).read_text())["conversations"], [])
        self.reconstruct(jobs, rows)

    def test_mixed_components_separate_and_pack_many_commits(self):
        rows = [record(), record(2, "明确final", role="assistant", phase="final")]
        rows += [record(i, f"commit-{i}\ndiff --git a/x b/x\n+x", kind="git_commit", role="tool") for i in range(3, 13)]
        jobs = self.make(rows)
        self.assertEqual([j["component"] for j in jobs], ["dialogue", "git"])
        self.assertTrue(jobs[0]["job_id"].endswith("dialogue-0001"))
        self.assertTrue(jobs[1]["job_id"].endswith("git-0001"))
        self.assertEqual(len(job_records(jobs[1])), 10)  # Not one Agent per commit/file.
        for job in jobs:
            kinds = {r["kind"] for r in job_records(job)}
            self.assertNotIn("git_commit", kinds) if job["component"] == "dialogue" else self.assertEqual(kinds, {"git_commit"})
        self.assertEqual(len({j["checkpoint_path"] for j in jobs}), len(jobs))
        self.assertEqual(len({j["output_path"] for j in jobs}), len(jobs))
        self.reconstruct(jobs, rows)

    def test_large_multibyte_messages_lossless_and_optional_tools_not_in_budget(self):
        rows = [record(1, "开头\n" + "蓝🧪藻" * 5000 + "\n结尾", parent_thread_id="parent-main"),
                record(2, "final\n" + "答复" * 6000, role="assistant", phase="final"),
                record(3, "工具大输出" * 100000, kind="tool_result", role="tool", call_id="call-1"),
                record(4, "中间状态", role="assistant", phase="commentary")]
        jobs = self.make(rows, max_input_bytes=12 * 1024)
        self.assertGreater(len(jobs), 2)
        self.reconstruct(jobs, rows)
        for job in jobs:
            payload = json.loads(Path(job["input_path"]).read_text())
            for thread in payload["conversations"]:
                body = Path(thread["messages_path"]).read_text()
                self.assertNotIn("工具大输出", body)
                self.assertNotIn("中间状态", body)
                self.assertIn("lookup", body)
                if "original-1" in body:
                    self.assertIn("parent-main", body)
                    self.assertIn("不能仅凭 role 认定汤少坤本人", body)
            for row in job_records(job):
                if row["kind"] == "tool_result":
                    self.assertNotIn(row["detail_path"], job["mandatory_paths"])

    def test_large_diff_preserves_ranges_scope_refs_and_hunk_context(self):
        text = "Commit subject\ndiff --git a/one b/one\n@@ -1 +1 @@\n" + "+蓝🧪" * 5000
        text += "\ndiff --git a/two b/two\n@@ -1 +1 @@\n" + "-旧\n+新\n" * 3000
        rows = [record(text=text, kind="git_commit", role="tool", git={"commit": "c", "patch_complete": True})]
        scope = {"complete": True, "status": "complete", "repo_root": "/synthetic/repo", "shallow": True,
                 "limitations": ["Original acquisition limitation"], "frozen_refs": [{"ref": f"refs/heads/{i}", "oid": "a" * 40} for i in range(5000)]}
        jobs = self.make(rows, max_input_bytes=12 * 1024, git_scope=scope)
        self.assertGreater(len(jobs), 2)
        self.reconstruct(jobs, rows)
        self.assertEqual(json.loads((self.root / "git-scope.json").read_text()), scope)
        self.assertTrue(any(r.get("fragment_context", {}).get("hunk") for j in jobs for r in job_records(j, include_text=True)))
        for job in jobs:
            self.assertNotIn(str(self.root / "git-scope.json"), job["mandatory_paths"])
            self.assertIn(str(self.root / "git-scope-summary.json"), job["mandatory_paths"])
            self.assertEqual(job["git_scope_path"], str(self.root / "git-scope-summary.json"))
            summary = json.loads(Path(job["git_scope_path"]).read_text())
            self.assertEqual(summary["limitations"], scope["limitations"])
            self.assertEqual(summary["shallow"], scope["shallow"])
            self.assertEqual(summary["repo_root"], scope["repo_root"])

    def test_plan_rejects_missing_job_range_overbudget_and_escaping_path(self):
        jobs = self.make([record(text="蓝🧪" * 5000)], max_input_bytes=10 * 1024)
        original = json.loads((self.root / "source-plan.json").read_text())
        with self.assertRaisesRegex(ValueError, "job coverage"):
            validate_source_plan(self.root, jobs[:-1])
        corruptions = [
            lambda p: p["parts"][0]["ranges"].clear(),
            lambda p: p["parts"][0]["ranges"][0]["text_range"].update(start=1),
            lambda p: p["parts"][0]["budget"].update(mandatory_input_bytes=0),
            lambda p: p["records"][0].update(detail_path=str(self.root.parent / "outside.json")),
            lambda p: p["parts"][0].update(checkpoint_path=str(self.root.parent / "outside.json")),
        ]
        for mutate in corruptions:
            changed = copy.deepcopy(original)
            mutate(changed)
            write_json(self.root / "source-plan.json", changed)
            with self.assertRaises(ValueError):
                validate_source_plan(self.root, jobs)
        write_json(self.root / "source-plan.json", original)
        with self.assertRaisesRegex(ValueError, "job coverage"):
            validate_source_plan(self.root, [*jobs, jobs[0]])

    def test_old_frozen_batches_and_missing_new_plan(self):
        legacy = {"job_id": "legacy", "source_id": "synthetic", "period": PERIOD,
                  "input_path": str(self.root / "legacy.json")}
        write_json(Path(legacy["input_path"]), {"records": [record()], "background": []})
        self.assertEqual(job_records(legacy, include_text=True), [record()])
        self.assertIsNone(validate_source_plan(self.root, [legacy]))
        with self.assertRaisesRegex(ValueError, "missing source plan"):
            validate_source_plan(self.root, [{**legacy, "source_root": str(self.root)}])

    def test_empty_message_range_is_covered(self):
        jobs = self.make([record(text="")])
        self.reconstruct(jobs, [record(text="")])

    def test_same_size_default_body_corruption_is_rejected(self):
        jobs = self.make([record(text="合成消息")])
        payload = json.loads(Path(jobs[0]["input_path"]).read_text())
        messages = Path(payload["conversations"][0]["messages_path"])
        messages.write_text(messages.read_text().replace("合成消息", "篡改消息"), encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "default message body"):
            validate_source_plan(self.root, jobs)

    def test_mixed_crlf_lone_cr_and_lf_preserved_in_small_and_large_messages(self):
        sample = "开头\r\n第二行\r单独回车\nLF行🧪\r\n结尾"
        for repeats in (1, 2500):
            with self.subTest(repeats=repeats):
                rows = [record(text=sample * repeats)]
                jobs = self.make(rows, max_input_bytes=12 * 1024)
                self.reconstruct(jobs, rows)
                if repeats > 1:
                    self.assertGreater(len(jobs), 1)
                carriage_returns = 0
                for job in jobs:
                    payload = json.loads(Path(job["input_path"]).read_text())
                    for thread in payload["conversations"]:
                        body = Path(thread["messages_path"]).read_bytes()
                        carriage_returns += body.count(b"\r")
                self.assertEqual(carriage_returns, rows[0]["text"].count("\r"))


if __name__ == "__main__":
    unittest.main()

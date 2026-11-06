"""PR acquisition and downstream coverage, with no live services."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

SKILL = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SKILL / "sources/git"))
sys.path.insert(0, str(SKILL / "scripts"))
import pr_records
import project_dialogues
from source_day import make_source_jobs, job_records, record_text, validate_source_plan
from datetime import date

START, END = "2026-10-22T23:30:00+08:00", "2026-10-23T23:30:00+08:00"
STAMP = "2026-10-23T12:00:00+08:00"
SOURCE = {"id": "fixture", "host": "remote-fixture", "git": {"enabled": True,
          "collection_mode": "pull_requests", "organization_id": "org", "repository_id": "42"}}


def row(number=1, **kwargs):
    return {"localId": number, "projectId": 42, "createdAt": STAMP, "updatedAt": STAMP,
            "state": "MERGED", "detailUrl": f"https://fixture.test/change/{number}",
            "sourceBranch": "topic", "targetBranch": "main", "author": {"name": "Other"}, **kwargs}


def version(kind, number=1, stamp=STAMP):
    return {"type": kind, "id": f"{kind}-{number}", "version": number, "createdAt": stamp,
            "commitId": f"existing-revision-{kind}-{number}"}


class PrRecordsTests(unittest.TestCase):
    def read(self, rows=None, versions=None, diff=None, fail_diff=False, compare=None):
        calls = []
        def fake(command, **kwargs):
            calls.append(command)
            operation = command[2]
            if command[1] == "api":
                value = compare if compare is not None else {"diffs": [{"newPath": "x", "diff":
                    "--- a/x\n+++ b/x\n@@ -1 +1 @@\n-old\n+new"}], "messages": []}
            elif operation == "list":
                page = int(command[command.index("--page") + 1])
                value = (rows or [[row()]])[page - 1]
            elif operation == "view":
                value = {"title": "Visible change", "description": "participant statement"}
            elif operation == "patchsets":
                value = {"patchsets": versions or [version("merge_source"), version("merge_target")]}
            else:
                if fail_diff:
                    return subprocess.CompletedProcess(command, 1, "", "secret must not escape")
                value = diff if diff is not None else {"files": [{"path": "x", "additions": 1, "deletions": 1}],
                          "patches": [{"path": "x", "patch": "--- a/x\n+++ b/x\n@@ -1 +1 @@\n-old\n+new"}]}
            return subprocess.CompletedProcess(command, 0, json.dumps(value), "")
        with patch.object(pr_records.subprocess, "run", side_effect=fake):
            result = pr_records.read_pr_records(SOURCE, START, END)
        return result, calls

    def test_reads_all_pages_and_all_states_once(self):
        result, calls = self.read(rows=[[row(i) for i in range(100)], [row(100, state="CLOSED")]])
        self.assertTrue(result["scope"]["complete"])
        self.assertEqual(len(result["records"]), 101)
        self.assertEqual(sum(c[2] == "diff" for c in calls), 101)
        self.assertTrue(all("--state" not in c for c in calls if c[2] == "list"))

    def test_freezes_versions_and_keeps_later_state_out_of_day(self):
        late = "2026-10-24T01:00:00+08:00"
        versions = [version("merge_source"), version("merge_target"),
                    version("merge_source", 2, late), version("merge_target", 2, late)]
        result, calls = self.read(rows=[[row(updatedAt=late)]], versions=versions)
        record = result["records"][0]
        self.assertIsNone(record["git"]["state_at_window_end"])
        self.assertEqual(record["git"]["observed_state"], "MERGED")
        diff = next(c for c in calls if c[2] == "diff")
        self.assertEqual(diff[diff.index("--to") + 1], "merge_source-1")
        self.assertLess(pr_records._time(record["timestamp"]), pr_records._time(END))
        compare = next(c for c in calls if c[1] == "api")
        self.assertIn("to=existing-revision-merge_source-1", compare)

    def test_divergent_branches_use_merge_base_comparison(self):
        result, calls = self.read()
        self.assertTrue(result["scope"]["complete"])
        compare = next(c for c in calls if c[1] == "api")
        self.assertIn("straight=false", compare)
        self.assertIn("from=existing-revision-merge_target-1", compare)
        self.assertFalse(any("--patch" in c for c in calls))

    def test_unexpected_patch_paths_are_partial(self):
        result, _ = self.read(compare={"diffs": [{"newPath": "target-only", "diff": "@@ -1 +0,0 @@\n-old"}]})
        self.assertFalse(result["scope"]["complete"])
        self.assertEqual(result["records"][0]["git"]["extra_text_paths"], ["target-only"])

    def test_partial_when_file_or_patch_lines_are_missing(self):
        for diff in ({"files": [{"path": "x", "additions": 2}], "patches": []},
                     {"files": [{"path": "x", "additions": 2}], "patches": [{"path": "x", "patch": "+one"}]},
                     {"files": [], "patches": [], "truncated": True}):
            result, _ = self.read(diff=diff)
            self.assertFalse(result["scope"]["complete"])
            self.assertFalse(result["records"][0]["git"]["patch_complete"])

    def test_failed_cli_is_partial_without_leaking_error(self):
        result, _ = self.read(fail_diff=True)
        self.assertFalse(result["scope"]["complete"])
        self.assertEqual(result["records"], [])
        self.assertNotIn("secret", json.dumps(result))

    def test_old_or_post_window_pr_has_no_day_event(self):
        result, calls = self.read(rows=[[row(createdAt="2026-10-24T00:00:00+08:00", updatedAt="2026-10-24T00:00:00+08:00")]])
        self.assertEqual(result["records"], [])
        self.assertFalse(any(c[2] == "diff" for c in calls))

    def test_pr_patch_survives_planning_and_semantic_event_validation(self):
        result, _ = self.read()
        with tempfile.TemporaryDirectory() as tmp:
            period = {"start": START, "end": END}
            jobs = make_source_jobs(result["records"], "fixture", period, Path(tmp),
                                    target=date(2026, 10, 23), git_scope=result["scope"])
            validate_source_plan(Path(tmp), jobs)
            job = jobs[0]
            records = job_records(job)
            self.assertEqual(job["component"], "git")
            self.assertEqual(record_text(records[0], job), result["records"][0]["text"])
            event = {"time": result["records"][0]["timestamp"], "actor": "third_party", "kind": "result",
                     "claim": "Changed x", "evidence_level": "observed_git_change",
                     "record_ids": [records[0]["record_id"]], "uncertainty": None}
            Path(job["output_path"]).write_text(json.dumps({"job_id": job["job_id"], "events": [event], "context_gaps": []}))
            self.assertEqual(len(project_dialogues.validate_events(job)["events"]), 1)

    def test_new_contract_rejects_old_prepared_but_retains_historical_coverage(self):
        status = {"components": {"git": {"status": "complete"}}}
        self.assertTrue(project_dialogues.coverage_matches(status, {**SOURCE, "codex": {"enabled": False}}))
        self.assertFalse(project_dialogues.coverage_matches(status, {**SOURCE, "codex": {"enabled": False}}, current_contract=True))


if __name__ == "__main__":
    unittest.main()

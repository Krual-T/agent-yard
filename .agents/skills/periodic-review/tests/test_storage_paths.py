from datetime import date
import json
from pathlib import Path
import shutil
from subprocess import CompletedProcess
import sys
import tempfile
import unittest
from unittest.mock import patch

SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"
sys.path.insert(0, str(SCRIPTS))
import daily_review
from report_common import (daily_evidence_dir, day_window, file_inventory, reflection_path,
                           resolve_stored_path, verify_sealed_inventory, write_json)
from migrate_storage import preserve_source_date_precision


class StoragePathTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.project = Path(self.temp.name)
        self.bundle = self.project / "wiki/logs"
        self.target = date(2026, 10, 17)
        self.run = daily_evidence_dir(self.bundle, self.target) / "runs/fixture"
        self.remote = self.project / "remote"
        self.remote.mkdir()
        (self.remote / "draft.md").write_text("Collected event")
        (self.remote / "original.json").write_text('{"raw": "original evidence"}')
        start, end = day_window(self.target)
        self.old_root = "feishu/logs/evidence/daily/2026/10/2026-10-17/runs/fixture"
        self.manifest = {"run_id": "fixture", "date": self.target.isoformat(), "status": "complete",
                         "period": {"start": start.isoformat(), "end": end.isoformat()},
                         "files": file_inventory(self.remote),
                         "draft_sources": [{"id": "event", "path": self.old_root + "/draft.md"}]}
        write_json(self.remote / "manifest.json", self.manifest)

    def fake_restore(self, command, **kwargs):
        shutil.copytree(self.remote, Path(command[-1]), dirs_exist_ok=True)
        return CompletedProcess(command, 0, '{"files": 3}', "")

    def test_relocated_manifest_keeps_original_bytes_and_current_read_paths(self):
        shutil.copytree(self.remote, self.run)
        saved = (self.run / "manifest.json").read_bytes()
        result = daily_review.load_evidence(self.project, self.bundle, self.target, self.run / "manifest.json")
        self.assertEqual(result["draft_sources"][0]["path"], "data/daily_log/2026/10/17/runs/fixture/draft.md")
        self.assertEqual(result["facts_output"], "wiki/logs/days/2026/10/2026-10-17/facts.md")
        self.assertEqual((self.run / "manifest.json").read_bytes(), saved)
        self.assertEqual(resolve_stored_path(self.project, "/old-host/" + self.old_root + "/draft.md"), self.run / "draft.md")
        old_reflection = "feishu/logs/evidence/daily/2026/10/2026-10-17/review/reflection.md"
        self.assertEqual(resolve_stored_path(self.project, old_reflection), reflection_path(self.bundle, self.target))

    def test_empty_cache_restores_complete_run_before_use(self):
        with patch.object(daily_review.subprocess, "run", side_effect=self.fake_restore) as restore:
            result = daily_review.load_evidence(self.project, self.bundle, self.target, self.run / "manifest.json")
        self.assertEqual(result["status"], "complete")
        self.assertEqual(verify_sealed_inventory(self.run, self.manifest)["files"], 2)
        self.assertEqual(restore.call_args.args[0][-2], "data/daily_log/2026/10/17/runs/fixture")
        self.assertEqual((self.run / "manifest.json").read_bytes(), (self.remote / "manifest.json").read_bytes())

    def test_partial_restore_missing_raw_never_installs_and_can_retry(self):
        self.run.mkdir(parents=True)
        shutil.copy2(self.remote / "manifest.json", self.run / "manifest.json")
        saved = (self.run / "manifest.json").read_bytes()
        def partial(command, **kwargs):
            destination = Path(command[-1])
            for filename in ("manifest.json", "draft.md"):
                shutil.copy2(self.remote / filename, destination / filename)
            return CompletedProcess(command, 0, '{"files": 2}', "")
        with patch.object(daily_review.subprocess, "run", side_effect=partial):
            with self.assertRaisesRegex(ValueError, "missing or invalid sealed file"):
                daily_review.load_evidence(self.project, self.bundle, self.target, self.run / "manifest.json")
        self.assertFalse((self.run / "draft.md").exists())
        self.assertEqual((self.run / "manifest.json").read_bytes(), saved)
        with patch.object(daily_review.subprocess, "run", side_effect=self.fake_restore):
            result = daily_review.load_evidence(self.project, self.bundle, self.target, self.run / "manifest.json")
        self.assertEqual(result["status"], "complete")
        self.assertTrue(list(self.run.parents[1].glob(".before-restore-*")))

    def test_corrupt_or_empty_restore_is_rejected_without_changing_state(self):
        def corrupt(command, **kwargs):
            result = self.fake_restore(command, **kwargs)
            (Path(command[-1]) / "draft.md").write_text("Corrupted event")
            return result
        with patch.object(daily_review.subprocess, "run", side_effect=corrupt):
            with self.assertRaisesRegex(ValueError, "sealed inventory mismatch"):
                daily_review.load_evidence(self.project, self.bundle, self.target, self.run / "manifest.json")
        self.assertFalse(self.run.exists())
        with patch.object(daily_review.subprocess, "run", return_value=CompletedProcess([], 0, '{"files": 0}', "")):
            with self.assertRaisesRegex(ValueError, "restore failed"):
                daily_review.load_evidence(self.project, self.bundle, self.target, self.run / "manifest.json")
        self.assertFalse(self.run.exists())

    def test_existing_cache_with_all_drafts_but_missing_raw_restores_or_stays_retryable(self):
        shutil.copytree(self.remote, self.run)
        (self.run / "original.json").unlink()
        saved = (self.run / "manifest.json").read_bytes()
        with patch.object(daily_review.subprocess, "run", return_value=CompletedProcess([], 1, "", "offline")):
            with self.assertRaisesRegex(ValueError, "restore failed"):
                daily_review.load_evidence(self.project, self.bundle, self.target, self.run / "manifest.json")
        self.assertTrue((self.run / "draft.md").exists())
        self.assertFalse((self.run / "original.json").exists())
        self.assertEqual((self.run / "manifest.json").read_bytes(), saved)
        with patch.object(daily_review.subprocess, "run", side_effect=self.fake_restore) as restore:
            result = daily_review.load_evidence(self.project, self.bundle, self.target, self.run / "manifest.json")
        self.assertEqual(restore.call_count, 1)
        self.assertEqual(result["status"], "complete")
        self.assertTrue((self.run / "original.json").exists())

    def test_empty_cache_restores_only_this_days_bound_external_supplement(self):
        self.manifest["draft_sources"].append({"id": "supplement", "path":
            "feishu/logs/evidence/daily/2026/10/2026-10-17/supplements/note.md"})
        write_json(self.remote / "manifest.json", self.manifest)
        supplement = self.run.parents[1] / "supplements/note.md"
        commands = []
        def restore_and_get(command, **kwargs):
            commands.append(command)
            if command[3] == "restore":
                return self.fake_restore(command, **kwargs)
            self.assertEqual(command[3:5], ["get", "data/daily_log/2026/10/17/supplements/note.md"])
            destination = Path(command[-1])
            destination.parent.mkdir(parents=True, exist_ok=True)
            destination.write_text("Original user supplement")
            return CompletedProcess(command, 0, "{}", "")
        with patch.object(daily_review.subprocess, "run", side_effect=restore_and_get):
            result = daily_review.load_evidence(self.project, self.bundle, self.target, self.run / "manifest.json")
        self.assertEqual([command[3] for command in commands], ["restore", "get"])
        self.assertEqual((self.project / result["draft_sources"][-1]["path"]), supplement)
        self.assertEqual(supplement.read_text(), "Original user supplement")
        self.assertEqual((self.run / "manifest.json").read_bytes(), (self.remote / "manifest.json").read_bytes())

    def test_missing_source_outside_bound_days_supplements_is_not_downloaded(self):
        self.manifest["draft_sources"].append({"id": "other-day", "path": "data/daily_log/2026/10/16/supplements/note.md"})
        write_json(self.remote / "manifest.json", self.manifest)
        shutil.copytree(self.remote, self.run)
        with patch.object(daily_review.subprocess, "run") as download:
            with self.assertRaisesRegex(ValueError, "collected source files are missing"):
                daily_review.load_evidence(self.project, self.bundle, self.target, self.run / "manifest.json")
        download.assert_not_called()


class MigrationMetadataTests(unittest.TestCase):
    def test_date_precision_is_preserved_and_timestamps_and_body_are_unchanged(self):
        original = ("---\ntype: Note\ntitle: Source dates\nsources:\n"
                    "  - resource: conversation://example/one\n    last_modified: 2026-08-07\n"
                    "  - resource: conversation://example/two\n    last_modified: '2026-08-06' # source precision\n"
                    "  - resource: conversation://example/three\n    last_modified: 2026-08-07T03:02:13+08:00\n"
                    "---\n# Original body\nlast_modified: 2026-08-06\n")
        result = preserve_source_date_precision(original)
        expected = original.replace("    last_modified: 2026-08-07\n", "    last_modified_date: 2026-08-07\n").replace(
            "    last_modified: '2026-08-06'", "    last_modified_date: '2026-08-06'")
        self.assertEqual(result, expected)
        self.assertEqual(preserve_source_date_precision(result), result)
        sys.path.insert(0, str(Path(__file__).resolve().parents[4] / "projects/okf-retrieval/src"))
        from okf_retrieval.core import parse_markdown
        with tempfile.TemporaryDirectory() as temporary:
            path = Path(temporary) / "report.md"
            path.write_text(result)
            metadata, body, _ = parse_markdown(path)
        self.assertEqual(str(metadata["sources"][0]["last_modified_date"]), "2026-08-07")
        self.assertEqual(metadata["sources"][1]["last_modified_date"], "2026-08-06")
        self.assertEqual(body, "# Original body\nlast_modified: 2026-08-06\n")


if __name__ == "__main__":
    unittest.main()

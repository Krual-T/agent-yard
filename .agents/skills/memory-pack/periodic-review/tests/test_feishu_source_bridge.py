"""Exercise the private collector's public-reader boundary without real services."""
from contextlib import redirect_stdout
import io
import json
from pathlib import Path
from subprocess import CompletedProcess
import sys
import tempfile
import unittest
from unittest.mock import patch

SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"
sys.path.insert(0, str(SCRIPTS))
import collect_day
import project_dialogues


class FeishuSourceBridgeTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory(prefix="review-source-bridge-")
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        self.invocations = 0

    def invoke(self, *, export_code=1, records=None, failed_outputs=None, metadata=True, weekly=None, extract_code=0):
        self.invocations += 1
        root = self.root / str(self.invocations)
        root.mkdir()
        target = "2026-09-04" if weekly is not None else "2026-09-05"
        records = records if records is not None else {
            "raw_tasks.json": {"ok": True, "tasks": [{"summary": "retained task"}]},
            "raw_doc_comments.json": {"ok": True, "results": [{"comments": {"ok": False, "_error": "permission denied"}}]},
        }
        account = {"lark_profile": "test-profile", "app_id": "test-app", "open_id": "test-user"}
        commands = []

        def execute(command, **kwargs):
            commands.append(command)
            output = Path(command[command.index("--output-dir") + 1])
            output.mkdir(parents=True, exist_ok=True)
            reader = Path(command[1]).name
            if reader == "export_raw.py":
                self.assertEqual(command[command.index("--timezone") + 1], "Asia/Shanghai")
                self.assertEqual(command[command.index("--profile") + 1], account["lark_profile"])
                for name, value in records.items():
                    (output / name).write_text(json.dumps(value))
                if metadata:
                    (output / "_meta.json").write_text(json.dumps({
                        "current_user": {"open_id": account["open_id"]},
                        "failed_outputs": (failed_outputs or ["raw_doc_comments.json"]) if export_code else [],
                    }))
                return CompletedProcess(command, export_code)
            if reader == "fetch_weekly_context.py":
                (output / "raw_weekly_context.json").write_text(json.dumps(weekly))
                return CompletedProcess(command, 1)
            if reader == "extract_drafts.py":
                (output / "facts.md").write_text("# Preserved source material\n")
                return CompletedProcess(command, extract_code)
            raise AssertionError(f"unexpected external command: {command}")

        argv = ["collect_day.py", "--date", target, "--report-root", "reports", "--run-id", "fixture"]
        with patch.object(Path, "cwd", return_value=root), patch.object(sys, "argv", argv), \
                patch.object(project_dialogues, "source_config", return_value=[]), \
                patch.object(collect_day, "periodic_report_account", return_value=("test-account", account)), \
                patch.object(collect_day, "verify_lark_identity", return_value={"key": "test-account", **account}), \
                patch.object(collect_day.subprocess, "run", side_effect=execute), redirect_stdout(io.StringIO()):
            collect_day.main()
        day = root / "reports/evidence/daily/2026/09" / target
        return json.loads((day / "runs/fixture/manifest.json").read_text()), commands

    def test_partial_export_preserves_material_and_marks_nested_failure(self):
        manifest, _ = self.invoke()
        self.assertEqual(manifest["coverage"], "partial")
        self.assertEqual(manifest["failures"], [{"path": "raw_doc_comments.json", "error": "source reader reported incomplete output"}])
        self.assertTrue(manifest["draft_sources"])

    def test_retained_tasks_allow_partial_export_when_that_component_failed(self):
        manifest, _ = self.invoke(failed_outputs=["raw_tasks.json"], records={"raw_tasks.json": {
            "ok": False, "_error": "one task endpoint failed", "tasks": [{"summary": "retained task"}],
        }})
        self.assertEqual(manifest["coverage"], "partial")
        self.assertTrue(any(item["path"] == "raw_tasks.json" for item in manifest["failures"]))

    def test_missing_output_and_command_errors_remain_failed(self):
        for options in ({"metadata": False}, {"export_code": 2}):
            with self.subTest(options=options), self.assertRaisesRegex(RuntimeError, "command failed"):
                self.invoke(**options)
            failed = list((self.root / str(self.invocations)).rglob(".incomplete-fixture/manifest.json"))
            self.assertEqual(json.loads(failed[0].read_text())["status"], "failed")

    def test_all_auth_failures_are_not_rescued_by_empty_derived_wrappers(self):
        with self.assertRaisesRegex(RuntimeError, "command failed"):
            self.invoke(failed_outputs=["raw_tasks.json", "raw_docs_edited.json"], records={
                "raw_tasks.json": {"ok": False, "_error": "authentication failed", "tasks": []},
                "raw_docs_edited.json": {"ok": False, "_error": "authentication failed"},
                "raw_doc_comments.json": {"ok": True, "results": []},
                "raw_doc_contents.json": {"ok": True, "results": []},
                "raw_doc_versions.json": {"ok": True, "results": []},
            })

    def test_other_commands_still_fail_on_nonzero_exit(self):
        with self.assertRaisesRegex(RuntimeError, "command failed"):
            self.invoke(export_code=0, records={"raw_tasks.json": {"ok": True}}, extract_code=1)

    def test_optional_weekly_entry_failure_keeps_usable_release_and_gap(self):
        weekly = {
            "warnings": ["weekly_report fetch failed: permission denied"],
            "weekly_report": {"fetch": {"ok": False, "_error": "permission denied"}, "document": {}},
            "release": {"fetch": {"ok": True}, "document": {"content": "usable release"}},
        }
        manifest, _ = self.invoke(export_code=0, records={"raw_tasks.json": {"ok": True}}, weekly=weekly)
        self.assertEqual(manifest["coverage"], "complete")
        self.assertIn(weekly["warnings"][0], manifest["context_gaps"])

    def test_missing_release_keeps_other_results_but_marks_partial(self):
        weekly = {
            "warnings": ["release document not found"],
            "weekly_report": {"fetch": {"ok": True}, "document": {"content": "usable weekly entry"}},
            "release": {"fetch": {}, "document": {}, "searches": [{"result": {"ok": True}}]},
        }
        manifest, _ = self.invoke(export_code=0, records={"raw_tasks.json": {"ok": True}}, weekly=weekly)
        self.assertEqual(manifest["coverage"], "partial")
        self.assertEqual(manifest["failures"][0]["path"], "raw_weekly_context.json")

    def test_weekly_auth_failure_without_any_success_remains_failed(self):
        failure = {"ok": False, "_error": "authentication failed"}
        weekly = {
            "warnings": ["authentication failed"],
            "weekly_report": {"fetch": failure, "document": {}},
            "release": {"fetch": failure, "document": {}, "searches": [{"result": failure}]},
        }
        with self.assertRaisesRegex(RuntimeError, "command failed"):
            self.invoke(export_code=0, records={"raw_tasks.json": {"ok": True}}, weekly=weekly)


if __name__ == "__main__":
    unittest.main()

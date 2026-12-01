from datetime import date
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from review_cycle import day_window
import review_sources as sources


class FeishuSourceBridgeTests(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.project = Path(temp.name)
        self.config = self.project / "feishu"
        self.work = self.project / "work"
        self.work.mkdir()
        self.raw = self.work / "feishu-raw"
        path = self.config / "身份/accounts.yaml"
        path.parent.mkdir(parents=True)
        path.write_text("""defaults: {periodic_report: owner}
accounts:
  owner: {lark_profile: fixture, app_id: app, open_id: user}
""", encoding="utf-8")
        self.day = date(2026, 12, 2)
        self.window = day_window(self.day)

    def run_with_export(self, command, *, logged_in="user", partial="messages", **kwargs):
        if "auth" in command:
            return subprocess.CompletedProcess(command, 0, json.dumps({
                "appId": "app", "identities": {"user": {"status": "ready", "openId": "user"}},
            }))
        if command[1].endswith("extract_drafts.py"):
            return subprocess.CompletedProcess(command, 0)
        self.assertTrue(command[1].endswith("export_raw.py"))
        self.raw.mkdir()
        (self.raw / "_meta.json").write_text(json.dumps({
            "current_user": {"open_id": logged_in}, "failed_outputs": ["raw_tasks.json"],
        }))
        (self.raw / "raw_doc_contents.json").write_text('{"ok": true, "results": []}')
        data = {"ok": True, "messages": [{"message_id": "test"}]} if partial == "messages" else {"ok": False}
        (self.raw / "raw_group_work.json").write_text(json.dumps(data))
        tasks = {"ok": False, "tasks": [{"id": "t"}]} if partial == "tasks" else {"ok": False}
        (self.raw / "raw_tasks.json").write_text(json.dumps(tasks))
        return subprocess.CompletedProcess(command, 1)

    def test_partial_export_preserves_messages_and_reports_gaps(self):
        with patch.object(sources.subprocess, "run", side_effect=self.run_with_export) as run:
            self.assertEqual(sources.collect_feishu(self.config, self.work, *self.window), ["raw_tasks.json"])
        self.assertEqual(run.call_count, 3)
        self.assertEqual(sources.ephemeral_files(self.raw), [Path("raw_group_work.json")])

    def test_partial_task_result_is_material_but_not_a_chat_snapshot(self):
        with patch.object(sources.subprocess, "run", side_effect=lambda *a, **kw: self.run_with_export(
                *a, partial="tasks", **kw)):
            self.assertEqual(sources.collect_feishu(self.config, self.work, *self.window), ["raw_tasks.json"])
        self.assertEqual(sources.ephemeral_files(self.raw), [])

    def test_empty_derived_wrappers_do_not_mask_total_failure(self):
        with patch.object(sources.subprocess, "run", side_effect=lambda *a, **kw: self.run_with_export(
                *a, partial="none", **kw)):
            with self.assertRaisesRegex(RuntimeError, "no usable responses"):
                sources.collect_feishu(self.config, self.work, *self.window)

    def test_wrong_export_identity_drops_the_untrusted_files(self):
        with patch.object(sources, "source_config", return_value=[]), patch.object(
                sources.subprocess, "run", side_effect=lambda *a, **kw: self.run_with_export(
                    *a, logged_in="other", **kw)):
            notes = sources.collect_activity(self.project, self.day, self.work, *self.window)
        self.assertRegex(notes[0], "飞书：采集失败")
        self.assertFalse(self.raw.exists())
        self.assertEqual(sources.ephemeral_files(self.raw), [])


if __name__ == "__main__":
    unittest.main()

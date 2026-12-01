"""Source scope tests: fake CLI responses and temporary files only."""

from contextlib import ExitStack, redirect_stderr, redirect_stdout
from datetime import datetime
import importlib.util
import io
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch


SOURCE = Path(__file__).resolve().parents[1] / "sources" / "feishu"


def load(name):
    spec = importlib.util.spec_from_file_location(name, SOURCE / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


export = load("export_raw")
drafts = load("extract_drafts")


class FeishuSourceTests(unittest.TestCase):
    def test_document_diff_does_not_read_sibling_inputs(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            raw = root / "2026-09-08" / "raw"
            sibling = root / "2026-09-01" / "raw"
            raw.mkdir(parents=True)
            sibling.mkdir(parents=True)
            (sibling / "raw_doc_contents.json").write_text(json.dumps({"results": [{
                "token": "shared-document",
                "content": {"data": {"document": {"content": "<p>Unselected material</p>"}}},
            }]}))
            result = drafts.build_doc_change_summary(raw, "shared-document", {
                "content": {"data": {"document": {"content": "<p>Selected material</p>"}}},
            })
            self.assertEqual(result["status"], "no_previous_snapshot")
            self.assertEqual(result["lines"], ["Selected material"])

    def test_document_diff_keeps_snapshots_from_the_selected_input(self):
        with tempfile.TemporaryDirectory() as directory:
            raw = Path(directory) / "raw"
            raw.mkdir()
            previous = raw / "raw_doc_contents.json"
            previous.write_text(json.dumps({"results": [{
                "token": "shared-document",
                "content": {"data": {"document": {"content": "<p>Previous version</p>"}}},
            }]}))
            archived = export.archive_existing_file(previous)
            result = drafts.build_doc_change_summary(raw, "shared-document", {
                "content": {"data": {"document": {"content": "<p>Current version</p>"}}},
            })
            self.assertEqual(result["status"], "diff")
            self.assertEqual(result["added"], ["Current version"])
            self.assertEqual(result["removed"], ["Previous version"])
            self.assertEqual(result["previous_snapshot"], str(archived))

    def test_draft_times_follow_input_timezone_instead_of_host(self):
        instant = "2026-09-01T00:00:00+08:00"
        epoch = int(datetime.fromisoformat(instant).timestamp())
        cases = [
            ({}, [], "2026-08-31 16:00+00:00"),
            ({"timezone": "Asia/Shanghai"}, [], "2026-09-01 00:00+08:00"),
            ({"start": instant}, [], "2026-09-01 00:00+08:00"),
            ({"week_start": instant}, [], "2026-09-01 00:00+08:00"),
            ({"timezone": "Asia/Shanghai"}, ["--timezone", "America/New_York"], "2026-08-31 12:00-04:00"),
        ]
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            raw = root / "raw"
            raw.mkdir()
            (raw / "raw_tasks.json").write_text(json.dumps({"tasks": [{
                "summary": "Same instant in three API formats",
                "created_at": epoch, "completed_at": epoch * 1000, "due": instant,
            }]}))
            for kind in ("group", "p2p"):
                (raw / f"raw_{kind}_sample.json").write_text(json.dumps({"messages": [
                    {"create_time": value, "msg_type": "text", "content": "A message"}
                    for value in (epoch, instant)
                ]}))
            for meta, arguments, expected in cases:
                (raw / "_meta.json").write_text(json.dumps(meta))
                for host_zone in ("UTC", "Pacific/Honolulu"):
                    with self.subTest(meta=meta, arguments=arguments, host_zone=host_zone):
                        output = root / "readable"
                        subprocess.run([
                            sys.executable, str(SOURCE / "extract_drafts.py"),
                            "--raw-dir", str(raw), "--output-dir", str(output), *arguments,
                        ], check=True, capture_output=True, text=True,
                            env={**os.environ, "TZ": host_zone})
                        report = (output / "tasks.md").read_text()
                        self.assertEqual(report.count(expected), 3, report)
                        self.assertIn(expected, (output / "index.html").read_text())
                        for kind in ("group", "p2p"):
                            chat = (output / f"{kind}_sample.md").read_text()
                            self.assertIn(f"## {expected[:10]}", chat)
                            self.assertEqual(chat.count(f"**{expected[11:]}**"), 2, chat)

    def test_comment_times_use_the_same_formatter(self):
        instant = "2026-09-01T00:00:00+08:00"
        epoch = int(datetime.fromisoformat(instant).timestamp())
        rows = drafts.collect_comment_items({"comments": {"data": {"items": [{
            "reply_list": {"replies": [{
                "create_time": value,
                "content": {"elements": [{"type": "text_run", "text_run": {"text": "A comment"}}]},
            } for value in (epoch, epoch * 1000, instant)]},
        }]}}})
        self.assertEqual([row["time"] for row in rows], ["2026-08-31 16:00+00:00"] * 3)

    def test_date_only_values_do_not_gain_a_time(self):
        self.assertEqual(drafts.format_lark_time({"date": "2026-09-01"}), "2026-09-01")

    def test_task_completion_window_accepts_all_time_formats_without_rounding(self):
        boundary = "2026-09-01T00:00:30+08:00"
        cutoff = datetime.fromisoformat(boundary).timestamp()
        with tempfile.TemporaryDirectory() as directory:
            raw = Path(directory)
            (raw / "_meta.json").write_text(json.dumps({"end": boundary}))
            for delta in (-1, 0, 1):
                instant = datetime.fromtimestamp(cutoff + delta, datetime.fromisoformat(boundary).tzinfo)
                for value in (instant.isoformat(), int(cutoff + delta), int(cutoff + delta) * 1000):
                    with self.subTest(delta=delta, value=value):
                        (raw / "raw_tasks.json").write_text(json.dumps({"tasks": [{
                            "summary": "Completion boundary", "completed_at": value,
                        }]}))
                        report = drafts.generate_tasks_draft(raw)
                        self.assertEqual("完成时间（日报窗口之后）" in report, delta >= 0)

    def test_tasks_only_never_reads_other_material_types(self):
        with tempfile.TemporaryDirectory() as directory, ExitStack() as stack:
            for name in ("get_current_user", "load_configs", "fetch_docs", "fetch_doc_contents",
                         "fetch_doc_comments", "fetch_doc_versions", "fetch_calendar", "fetch_vc",
                         "fetch_minutes", "fetch_group_messages", "fetch_p2p_messages"):
                stack.enter_context(patch.object(export, name, side_effect=AssertionError(f"unexpected {name}")))
            tasks = stack.enter_context(patch.object(export, "fetch_tasks", return_value={"tasks": [{"summary": "a task"}]}))
            stack.enter_context(redirect_stdout(io.StringIO()))
            code = export.main(["--profile", "test-profile", "--include", "tasks",
                                "--start", "2026-09-01", "--end", "2026-09-02",
                                "--timezone", "Asia/Shanghai", "--output-dir", directory])
            self.assertEqual(code, 0)
            tasks.assert_called_once_with("2026-09-01T00:00:00+08:00", "2026-09-02T00:00:00+08:00")
            self.assertEqual({path.name for path in Path(directory).iterdir()}, {"_meta.json", "raw_tasks.json"})
            meta = json.loads((Path(directory) / "_meta.json").read_text())
            self.assertEqual(meta["included"], ["tasks"])
            self.assertEqual(meta["timezone"], "Asia/Shanghai")
            self.assertTrue(meta["generated_at"].endswith("+08:00"))

    def test_reader_failure_is_retained_and_returns_nonzero(self):
        with tempfile.TemporaryDirectory() as directory, patch.object(export, "fetch_tasks", return_value={"ok": False, "_error": "no access"}), redirect_stdout(io.StringIO()), redirect_stderr(io.StringIO()):
            code = export.main(["--profile", "test-profile", "--include", "tasks",
                                "--start", "2026-09-01", "--end", "2026-09-02", "--output-dir", directory])
            self.assertEqual(code, 1)
            self.assertEqual(json.loads((Path(directory) / "raw_tasks.json").read_text())["_error"], "no access")

    def test_historical_action_hits_keep_window_precision(self):
        hit = {"action": "edited", "window_start": "2026-09-01T00:00:00+08:00",
               "window_end": "2026-09-02T00:00:00+08:00", "actor_name": "Window actor", "precision": "hour"}
        for key in ("_review_action_hit", "_lifekernel_action_hit"):
            with self.subTest(key=key):
                result = drafts.build_doc_action_events({"edited": {
                    key: hit, "result_meta": {"edit_user_name": "Later editor", "update_time_iso": "2026-10-01T08:00:00+08:00"},
                }})
                self.assertEqual(result[0]["time"], "本窗口内（小时级筛选）")
                self.assertEqual(result[0]["actor"], "Window actor")


if __name__ == "__main__":
    unittest.main()

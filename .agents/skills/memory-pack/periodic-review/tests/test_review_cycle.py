from datetime import date, datetime, timedelta
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from botocore.exceptions import ClientError

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from fake_storage import FakeS3
import review_cycle as cycle
from review_cycle import TIMEZONE, day_window
import review_sources


def model_output(title, sections, paragraphs=1):
    return "\n".join([title, "", *(line for section in sections
                                    for line in [f"## {section}", "",
                                                 *(f"- 记录 {i}" for i in range(paragraphs)), ""])])


class ReviewCycleTests(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.project = Path(temp.name)
        self.monday = date(2026, 12, 28)  # 2026-W53 crosses into January 2027.
        self.store = FakeS3()
        self.enterContext(patch.object(cycle, "storage_client", return_value=(self.store, "lifekernel")))

    def create_day(self, target):
        draft = model_output(f"# 日摘要 {target}", cycle.DAY_SECTIONS, paragraphs=5).strip()
        with patch.object(cycle, "collect_activity", return_value=["飞书：已读取",
                                                                  "registered: Codex 1 条，PR/Git 2 条"]), \
                patch.object(cycle, "synthesize", return_value=draft):
            return cycle.run_day(self.project, target)

    def test_daily_to_weekly_to_user_confirmed_publication(self):
        sunday = self.monday + timedelta(days=6)
        day = self.create_day(self.monday)
        self.create_day(sunday)
        self.assertEqual(day["status"], "published")
        self.assertIn("s3://lifekernel/data/daily_log/2026/12/28/summary.md?versionId=", day["uri"])
        self.assertEqual(set(self.store.current), {cycle.date_key(self.monday), cycle.date_key(sunday)})
        self.assertFalse((self.project / "wiki").exists())
        self.assertIn((cycle.date_key(self.monday), "1"), self.store.reads)

        def weekly_model(kind, work, context):
            self.assertEqual(kind, "week")
            self.assertEqual({p.name for p in work.glob("*.md")}, {"2026-12-28.md", "2027-01-03.md"})
            self.assertIn("材料覆盖（2/7 天）", context)
            self.assertIn("2027-01-02：缺少日摘要", context)
            return model_output("# 周复盘简报 2026-W53", cycle.WEEK_SECTIONS).strip()

        with patch.object(cycle, "synthesize", side_effect=weekly_model) as model, \
                patch.object(cycle, "send_invitation", return_value={"message_id": "fixture"}) as send, \
                patch.object(cycle, "collect_activity") as collect:
            self.assertEqual(cycle.run_day(self.project, self.monday)["status"], "already-published")
            self.assertEqual(cycle.run_week(self.project, self.monday)["status"], "notified")
            self.assertEqual(cycle.run_week(self.project, self.monday)["status"], "already-notified")
        collect.assert_not_called()
        model.assert_called_once()
        send.assert_called_once()
        self.assertEqual(send.call_args.args[2], "lk-review-week-2026-W53")
        self.assertNotIn("记录 0", send.call_args.args[1])
        self.assertFalse((self.project / "wiki").exists())
        brief = cycle.show_week(self.project, self.monday)
        self.assertIn("2027-01-03：[日摘要]", brief["brief"])
        self.assertIn(day["uri"], brief["brief"])
        self.assertEqual(brief["brief"].count("缺少日摘要"), 5)

        conversation = "conversation://fixture/confirmed-week"
        candidate = self.project / "candidate.md"
        candidate.write_text(f"""---
type: Note
title: 2026-W53 周复盘
description: 通过团队修复与缺失日期回顾本周
status: stable
sources:
  - id: brief
    resource: {brief["brief_uri"]}
  - id: owner
    resource: {conversation}
---

# 2026-W53 周复盘

确认保留独立验收步骤。
""", encoding="utf-8")
        target = self.project / "wiki/journal/weeks/2026/2026-W53/review.md"
        with self.assertRaisesRegex(ValueError, "closure"):
            cycle.publish_week(self.project, self.monday, candidate, conversation=conversation, closed=False)
        with self.assertRaisesRegex(ValueError, "closure"):
            cycle.plan_mneme_week(self.project, self.monday, candidate, conversation=conversation, closed=False)
        edit = cycle.plan_mneme_week(self.project, self.monday, candidate, conversation=conversation, closed=True)
        self.assertEqual(edit, {"path": "/episodic/weeks/2026/2026-W53/review.md",
                                "content": candidate.read_text(), "expected": None})
        self.assertFalse(target.exists())
        self.assertFalse((self.project / "memory").exists())
        with self.assertRaisesRegex(ValueError, "closing conversation"):
            cycle.publish_week(self.project, self.monday, candidate,
                               conversation="conversation://fixture/other", closed=True)
        self.assertEqual(cycle.publish_week(self.project, self.monday, candidate,
                                           conversation=conversation, closed=True), target)
        self.assertEqual(target.read_bytes(), candidate.read_bytes())
        with self.assertRaises(FileExistsError):
            cycle.publish_week(self.project, self.monday, candidate, conversation=conversation, closed=True)
        self.assertEqual(cycle.run_week(self.project, self.monday)["status"], "already-published")

    def test_missing_permission_and_bad_content_are_not_interchangeable(self):
        with patch.object(cycle, "send_invitation") as send, patch.object(cycle, "synthesize") as model:
            result = cycle.run_week(self.project, self.monday)
            self.assertEqual(result["status"], "no-summaries")
            self.assertEqual(len(result["missing"]), 7)
            self.assertEqual(len([key for key, _ in self.store.reads if key.endswith("/summary.md")]), 7)
            with patch.object(self.store, "get_object",
                              side_effect=ClientError({"Error": {"Code": "AccessDenied"}}, "GetObject")):
                with self.assertRaisesRegex(cycle.StorageError, "cannot read"):
                    cycle.run_week(self.project, self.monday)
            self.store.seed(cycle.date_key(self.monday), b"# A different format\n")
            with self.assertRaisesRegex(ValueError, "unexpected title"):
                cycle.run_week(self.project, self.monday)
        send.assert_not_called()
        model.assert_not_called()

    def test_failed_notification_reuses_brief_and_same_key(self):
        self.create_day(self.monday)
        output = model_output("# 周复盘简报 2026-W53", cycle.WEEK_SECTIONS).strip()
        with patch.object(cycle, "synthesize", return_value=output) as model, \
                patch.object(cycle, "send_invitation", side_effect=[RuntimeError("fixture timeout"),
                                                                    {"message_id": "fixture"}]) as send:
            with self.assertRaisesRegex(RuntimeError, "fixture timeout"):
                cycle.run_week(self.project, self.monday)
            self.assertNotIn(cycle.week_key(self.monday, "notified.json"), self.store.current)
            self.assertEqual(cycle.run_week(self.project, self.monday)["status"], "notified")
        model.assert_called_once()
        self.assertEqual(send.call_args_list[0], send.call_args_list[1])

    def test_rejects_invalid_daily_output_before_write(self):
        with patch.object(cycle, "collect_activity", return_value=["飞书：无活动"]), \
                patch.object(cycle, "synthesize",
                             return_value=model_output(f"# 日摘要 {self.monday}", cycle.DAY_SECTIONS).strip()):
            with self.assertRaisesRegex(ValueError, "30–60"):
                cycle.run_day(self.project, self.monday)
        self.assertEqual(self.store.current, {})

    def test_collector_reuses_registered_readers_and_compacts_evidence(self):
        def export(config, work, start, end):
            self.assertEqual((start, end), day_window(self.monday))
            self.assertEqual(config, self.project / "feishu")
            return ["raw_tasks.json"]

        codex = [
            {"kind": "message", "role": "user", "thread_id": "t", "text": "确认验收"},
            {"kind": "tool_result", "role": "tool", "text": "not summarized"},
            {"kind": "message", "role": "user", "text": "background", "background": True},
        ]
        prs = [
            {"kind": "git_pull_request", "role": "tool", "git": {"url": "https://fixture.test/pr/123?token=excluded"},
             "text": "PR description (participant statement, observed at collection time):\n变更说明"
                     "\n\nFinal merge-base-to-source text diff:\npatch content"},
        ]
        source = {"id": "registered", "git": {"enabled": True, "collection_mode": "pull_requests"}}
        with patch.object(review_sources, "collect_feishu", side_effect=export), \
                patch.object(review_sources, "source_config", return_value=[source]), \
                patch.object(review_sources, "read_component", side_effect=[
                    {"records": codex, "failures": [], "context_gaps": []},
                    {"records": prs, "failures": [], "context_gaps": []},
                ]) as read:
            coverage = cycle.collect_activity(self.project, self.monday, self.project, *day_window(self.monday))
        self.assertIn("飞书：部分来源未取得（raw_tasks.json）", coverage)
        self.assertTrue(coverage[1].startswith("registered：Codex 1 条，PR/Git 1 条"))
        self.assertIn("conversation://codex/t", coverage[1])
        self.assertIn("https://fixture.test/pr/123", coverage[1])
        self.assertNotIn("excluded", coverage[1])
        self.assertEqual(read.call_args.args[0], source)
        rows = [json.loads(line) for line in (self.project / "registered.jsonl").read_text().splitlines()]
        self.assertEqual([row["text"] for row in rows], ["确认验收", "变更说明"])

    def write_feishu_fixture(self, project, target, work, start, end):
        raw = work / "feishu-raw"
        (raw / "images").mkdir(parents=True)
        fixtures = {
            "_meta.json": "{}",
            "raw_p2p_work.json": '{"ok": true, "messages": [{"message_id": "fixture", "text": "原始会话"}]}',
            "raw_group_idle.json": '{"ok": true, "messages": []}',
            "raw_group_failed.json": '{"ok": false, "error": "fixture"}',
            "images/image.png": "image fixture",
        }
        for filename, value in fixtures.items():
            (raw / filename).write_text(value, encoding="utf-8")
        (work / "private-codex.jsonl").write_text("Codex fixture", encoding="utf-8")
        return ["飞书：部分来源未取得（raw_group_failed.json）"]

    def test_snapshot_is_one_versioned_object_and_daily_stays_silent(self):
        target = self.monday
        snapshot_key = cycle.date_key(target, "snapshot.tar.zst")
        draft = model_output(f"# 日摘要 {target}", cycle.DAY_SECTIONS, paragraphs=5).strip()
        with patch.object(cycle, "collect_activity", side_effect=self.write_feishu_fixture), \
                patch.object(cycle, "synthesize", return_value=draft), patch.object(cycle, "send_invitation") as send:
            result = cycle.run_day(self.project, target)
        send.assert_not_called()
        self.assertEqual(result["status"], "published")
        self.assertEqual(set(self.store.current), {cycle.date_key(target), snapshot_key})
        self.assertFalse((self.project / "wiki").exists())
        self.assertFalse((self.project / "tmp").exists())
        snapshot_version = self.store.current[snapshot_key]
        self.assertIn((snapshot_key, snapshot_version), self.store.reads)
        pack = self.project / "readback.tar.zst"
        pack.write_bytes(self.store.versions[snapshot_key, snapshot_version])
        members = subprocess.check_output(["tar", "--zstd", "-tf", str(pack)], text=True).splitlines()
        self.assertEqual(members, ["images/image.png", "raw_p2p_work.json"])
        summary = cycle.read_object(cycle.date_key(target))[0].decode()
        self.assertIn(f"snapshot.tar.zst?versionId={snapshot_version}", summary)
        self.assertNotIn("原始会话", summary)

    def test_snapshot_readback_failure_blocks_summary_and_retry_reuses_the_pack(self):
        target = self.monday
        snapshot_key = cycle.date_key(target, "snapshot.tar.zst")
        draft = model_output(f"# 日摘要 {target}", cycle.DAY_SECTIONS, paragraphs=5).strip()
        get = cycle.object_store.get

        def damaged(s3, bucket, key, destination, version):
            result = get(s3, bucket, key, destination, version)
            destination.write_bytes(b"invalid readback")
            return result

        with patch.object(cycle, "collect_activity", side_effect=self.write_feishu_fixture), \
                patch.object(cycle, "synthesize", return_value=draft):
            with patch.object(cycle.object_store, "get", side_effect=damaged):
                with self.assertRaisesRegex(cycle.StorageError, "write not verified"):
                    cycle.run_day(self.project, target)
            self.assertNotIn(cycle.date_key(target), self.store.current)
            version = self.store.current[snapshot_key]
            self.assertEqual(cycle.run_day(self.project, target)["status"], "published")
            self.assertEqual(self.store.current[snapshot_key], version)
            self.assertEqual(len(self.store.versions), 2)

    def test_model_execution_is_read_only_and_ephemeral(self):
        def run(args, **kwargs):
            self.assertIn("--ephemeral", args)
            self.assertEqual(args[args.index("--sandbox") + 1], "read-only")
            self.assertEqual(kwargs["cwd"], self.project)
            self.assertIn("当天 fixture", kwargs["input"])
            Path(args[args.index("--output-last-message") + 1]).write_text("summary fixture")
            return subprocess.CompletedProcess(args, 0)

        with patch.object(cycle.subprocess, "run", side_effect=run):
            self.assertEqual(cycle.synthesize("day", self.project, "当天 fixture"), "summary fixture")

    def test_iso_week_closes_sunday_at_the_daily_boundary(self):
        before = datetime(2027, 1, 3, 23, 29, tzinfo=TIMEZONE)
        after = datetime(2027, 1, 3, 23, 55, tzinfo=TIMEZONE)
        self.assertEqual(cycle.resolve_week(None, before), self.monday - timedelta(days=7))
        self.assertEqual(cycle.resolve_week(None, after), self.monday)
        self.assertEqual(cycle.resolve_week("2026-W53", after), self.monday)
        with self.assertRaisesRegex(ValueError, "has not closed"):
            cycle.resolve_week("2026-W53", before)


if __name__ == "__main__":
    unittest.main()

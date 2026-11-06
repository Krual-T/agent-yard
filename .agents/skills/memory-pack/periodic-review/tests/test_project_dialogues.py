"""Synthetic dialogue/transaction tests; never read real Codex or Lark data."""
from __future__ import annotations

import copy
import io
import json
import os
import sys
import tempfile
import unittest
from contextlib import redirect_stderr, redirect_stdout
from datetime import date, datetime, timedelta
from pathlib import Path
from subprocess import CompletedProcess
from unittest.mock import patch


SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"
sys.path.insert(0, str(SCRIPTS))

import collect_day  # noqa: E402
import list_due_periods  # noqa: E402
import project_dialogues as dialogues  # noqa: E402
import prepare_dialogue_backfill as backfill  # noqa: E402
import seal_day  # noqa: E402
from report_common import write_json  # noqa: E402
from fake_storage import install_storage


TARGET = date(2026, 9, 5)
PERIOD = {"start": "2026-09-05T08:05:00+08:00", "end": "2026-09-06T08:05:00+08:00"}
SOURCE = {"id": "synthetic", "host": "local"}
ACCOUNT = {"lark_profile": "test-profile", "app_id": "test-app", "open_id": "test-user"}
IDENTITY = {"key": "test-account", "app_id": "test-app", "open_id": "test-user"}


def record(number=1, text="合成记录", **overrides):
    value = {
        "record_id": f"record-{number}", "thread_id": "synthetic-thread",
        "timestamp": "2026-09-05T09:00:00+08:00", "kind": "message",
        "actor": "user", "role": "user", "text": text,
        "origin": {"path": "synthetic.jsonl", "line": number},
    }
    return {**value, **overrides}


def event(**overrides):
    return {
        "time": "2026-09-05T09:00:00+08:00", "actor": "user", "kind": "decision",
        "claim": "决定使用合成数据验证。", "evidence_level": "statement",
        "record_ids": ["record-1"], "uncertainty": None, **overrides,
    }


def output(job, events=None, gaps=None):
    value = {"job_id": job["job_id"], "events": [event()] if events is None else events,
             "context_gaps": [] if gaps is None else gaps}
    write_json(Path(job["output_path"]), value)
    return value


class IsolatedTest(unittest.TestCase):
    def setUp(self):
        self.storage = install_storage(self)
        temporary = tempfile.TemporaryDirectory(prefix="dialogue-unit-")
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name).resolve()
        # Any accidental collection is a test failure, not a real subprocess.
        self.addCleanup(patch.stopall)
        patch("subprocess.run", side_effect=AssertionError("external collection forbidden")).start()


class BatchTests(IsolatedTest):
    def test_git_and_dialogue_are_separate_budgeted_jobs(self):
        rows = [record(), record(2, "diff --git a/code.py b/code.py\n-old\n+new", role="tool", kind="git_commit")]
        jobs = dialogues.make_source_jobs(rows, SOURCE["id"], PERIOD, self.root, target=TARGET)
        self.assertEqual(len(jobs), 2)
        self.assertEqual({j["component"] for j in jobs}, {"dialogue", "git"})
        all_records = [r for j in jobs for r in dialogues.job_records(j, include_text=True)]
        self.assertEqual({r["record_id"] for r in all_records}, {"record-1", "record-2"})
        git_job = next(j for j in jobs if j["component"] == "git")
        git_index = json.loads(Path(git_job["input_path"]).read_text())
        self.assertEqual(git_index["conversations"], [])
        self.assertIn("+new", dialogues.record_text(git_index["git_changes"][0], git_job))

    def test_git_only_active_day_still_has_readable_input(self):
        job, index = self.source_day([record(kind="git_commit", role="tool")])
        self.assertEqual(index["conversations"], [])
        self.assertEqual(len(index["git_changes"]), 1)
        self.assertEqual(len(dialogues.job_records(job)), 1)

    def test_default_view_is_users_and_every_explicit_final(self):
        rows = [record(1, "用户需求"),
                record(2, "中途状态", role="assistant", phase="commentary"),
                record(3, "第一轮最终", role="assistant", phase="final"),
                record(4, "第二轮需求"),
                record(5, "第二轮最终", role="assistant", phase="final"),
                record(6, "旧版未标记", role="assistant")]
        job, index = self.source_day(rows)
        thread = index["conversations"][0]
        body = Path(thread["messages_path"]).read_text()
        for text in ("用户需求", "第一轮最终", "第二轮需求", "第二轮最终"):
            self.assertIn(text, body)
        for text in ("中途状态", "旧版未标记"):
            self.assertNotIn(text, body)
        self.assertEqual(thread["message_count"], 4)
        self.assertEqual(thread["unknown_phase_record_ids"], ["record-6"])
        self.assertIn("覆盖限制", body)
        self.assertEqual(len(dialogues.job_records(job, include_text=True)), 6)

    def source_day(self, records):
        before = copy.deepcopy(records)
        jobs = dialogues.make_source_jobs(records, SOURCE["id"], PERIOD, self.root, target=TARGET)
        self.assertEqual(records, before)
        self.assertEqual(len(jobs), 1)
        job = jobs[0]
        self.assertEqual(job["job_id"], "synthetic-2026-09-05")
        self.assertEqual(job["kind"], "source-day")
        self.assertEqual(Path(job["input_path"]), self.root / "source-day.json")
        self.assertEqual(Path(job["output_path"]), self.root / "events/synthetic-2026-09-05.events.json")
        self.assertEqual(Path(job["checkpoint_path"]), self.root / "checkpoint.json")
        index = json.loads(Path(job["input_path"]).read_text())
        self.assertEqual(index["kind"], "source-day")
        self.assertEqual(index["job_id"], job["job_id"])
        self.assertEqual(index["source_id"], SOURCE["id"])
        self.assertEqual(index["period"], PERIOD)
        self.assertEqual(index["record_count"], len(records))
        return job, index

    def test_small_source_keeps_single_job_and_large_source_is_partitioned(self):
        for count, text in [(1, "短"), (2, "蓝🧪藻" * 13000), (25, "多线程")]:
            with self.subTest(count=count, length=len(text)):
                rows = [record(i, text, thread_id=f"thread-{i}") for i in range(count)]
                jobs = dialogues.make_source_jobs(rows, SOURCE["id"], PERIOD, self.root / str(count), target=TARGET)
                if len(text) > 10000:
                    self.assertGreater(len(jobs), 1)
                else:
                    self.assertEqual(len(jobs), 1)
                    index = json.loads(Path(jobs[0]["input_path"]).read_text())
                    self.assertEqual(len(index["conversations"]), count)
                loaded = [r for j in jobs for r in dialogues.job_records(j, include_text=True)]
                restored = {r["record_id"]: "" for r in rows}
                for r in loaded:
                    restored[r["record_id"]] += r["text"]
                self.assertEqual(restored, {r["record_id"]: r["text"] for r in rows})

    def test_evening_window_jobs_use_report_label_not_start_date(self):
        target = date(2026, 10, 5)
        period = {"start": "2026-10-04T23:30:00+08:00", "end": "2026-10-05T23:30:00+08:00"}
        with patch.object(dialogues, "source_config", return_value=[SOURCE]), \
                patch.object(dialogues, "read_source", return_value={"records": [], "failures": [], "context_gaps": []}):
            jobs, _ = dialogues.prepare_sources(self.root, target, period, [])
        self.assertEqual(jobs[0]["job_id"], "synthetic-2026-10-05")
        self.assertEqual(jobs[0]["period"], period)
        self.assertEqual(Path(jobs[0]["output_path"]).name, "synthetic-2026-10-05.events.json")
        index = json.loads(Path(jobs[0]["input_path"]).read_text())
        self.assertEqual(index["job_id"], "synthetic-2026-10-05")

    def test_messages_lossless_with_ids_times_and_tools_only_in_index(self):
        rows = [record(1, "用户开头\n" + "蓝🧪藻" * 13000 + "\n用户结尾"),
                record(2, "助手开头\n" + "答复" * 30000 + "\n助手结尾", actor="assistant", role="assistant", phase="final"),
                record(3, "工具参数唯一标记" * 20000, kind="tool_call", call_id="call-1"),
                record(4, "工具输出唯一标记" * 20000, kind="tool_result", call_id="call-1")]
        jobs = dialogues.make_source_jobs(rows, SOURCE["id"], PERIOD, self.root, target=TARGET)
        self.assertGreater(len(jobs), 1)
        restored = {r["record_id"]: "" for r in rows[:2]}
        for job in jobs:
            index = json.loads(Path(job["input_path"]).read_text())
            for conversation in index["conversations"]:
                messages = Path(conversation["messages_path"]).read_text()
                self.assertNotIn("工具参数唯一标记", messages)
                self.assertNotIn("工具输出唯一标记", messages)
            for item in dialogues.job_records(job, include_text=True):
                if item["record_id"] in restored:
                    restored[item["record_id"]] += item["text"]
        self.assertEqual(restored, {r["record_id"]: r["text"] for r in rows[:2]})
        originals = [json.loads(p.read_text()) for p in (self.root / "records").glob("*.json")]
        self.assertEqual({r["record_id"]: r["text"] for r in originals}, {r["record_id"]: r["text"] for r in rows})

    def test_necessary_background_and_call_association_are_lossless_once(self):
        rows = [record(1, "背景用户" * 10000, background=True, timestamp="2026-09-05T08:00:00+08:00"),
                record(2, "调用参数🧪" * 3000, kind="tool_call", call_id="call-1", background=True,
                       timestamp="2026-09-05T08:04:59+08:00"),
                record(3, "成功", kind="tool_result", call_id="call-1"),
                record(4, "后续", role="assistant", actor="assistant")]
        jobs = dialogues.make_source_jobs(rows, SOURCE["id"], PERIOD, self.root, target=TARGET)
        loaded = [r for j in jobs for r in dialogues.job_records(j, include_text=True)]
        restored = "".join(r["text"] for r in loaded if r["record_id"] == "record-1")
        self.assertEqual(restored, rows[0]["text"])
        for original in rows[1:]:
            copies = [r for r in loaded if r["record_id"] == original["record_id"]]
            self.assertTrue(copies)
            for actual in copies:
                for key, value in original.items():
                    self.assertEqual(actual[key], value)
                self.assertFalse(actual.get("context_truncated", False))

    def test_thread_indexes_and_messages_do_not_share_records(self):
        rows = [record(2, "仅属于线程乙", thread_id="b"), record(1, "仅属于线程甲", thread_id="a")]
        _, index = self.source_day(rows)
        self.assertEqual({c["thread_id"] for c in index["conversations"]}, {"a", "b"})
        for conversation in index["conversations"]:
            metadata = json.loads(Path(conversation["index_path"]).read_text())["records"]
            self.assertEqual([r["thread_id"] for r in metadata], [conversation["thread_id"]])
            messages = Path(conversation["messages_path"]).read_text()
            for original in rows:
                self.assertEqual(original["text"] in messages, original["thread_id"] == conversation["thread_id"])

    def test_empty_source_has_one_job_and_accepts_empty_events(self):
        job, index = self.source_day([])
        self.assertEqual(index["conversations"], [])
        self.assertEqual(dialogues.job_records(job), [])
        self.assertEqual(dialogues.job_records(job, include_text=True), [])
        expected = output(job, [])
        self.assertEqual(dialogues.validate_events(job), expected)
        output(job)
        with self.assertRaises(ValueError):
            dialogues.validate_events(job)

    def test_empty_message_text_keeps_record_and_message_marker(self):
        job, index = self.source_day([record(text="")])
        self.assertEqual(dialogues.job_records(job, include_text=True)[0]["text"], "")
        self.assertEqual(index["conversations"][0]["message_count"], 1)
        self.assertIn("record-1", Path(index["conversations"][0]["messages_path"]).read_text())

    def test_source_activation_uses_temporary_config(self):
        config = self.root / "sources.json"
        write_json(config, {"enabled_from": TARGET.isoformat(), "rollout_status": "active", "sources": [SOURCE]})
        with patch.object(dialogues, "SOURCES", config):
            self.assertEqual(dialogues.source_config(date(2026, 9, 4)), [])
            self.assertEqual(dialogues.source_config(TARGET), [SOURCE])

    def test_prepare_persists_records_jobs_and_partial_source(self):
        payload = {"records": [record()], "failures": ["reader_timeout"], "context_gaps": ["缺上下文"]}
        with patch.object(dialogues, "source_config", return_value=[SOURCE]), \
                patch.object(dialogues, "read_source", return_value=payload) as reader:
            jobs, statuses = dialogues.prepare_sources(self.root, TARGET, PERIOD, ["excluded-thread"])
        reader.assert_called_once_with(SOURCE, PERIOD, ["excluded-thread"])
        source_root = self.root / "project-dialogues" / SOURCE["id"]
        self.assertEqual(json.loads((source_root / "records.jsonl").read_text()), record())
        self.assertEqual(json.loads((source_root / "progress.json").read_text()), {"jobs": {}})
        self.assertEqual(len(jobs), 1)
        self.assertEqual(statuses[SOURCE["id"]], {
            "status": "partial", "record_count": 1, "job_count": 1,
            "failures": ["reader_timeout"], "context_gaps": ["缺上下文"],
        })

    def test_prepare_empty_source_still_has_one_job(self):
        with patch.object(dialogues, "source_config", return_value=[SOURCE]), \
                patch.object(dialogues, "read_source", return_value={"records": [], "failures": [], "context_gaps": []}):
            jobs, statuses = dialogues.prepare_sources(self.root, TARGET, PERIOD, [])
        self.assertEqual(len(jobs), 1)
        self.assertEqual(statuses["synthetic"]["job_count"], 1)
        self.assertEqual(statuses["synthetic"]["record_count"], 0)
        self.assertNotIn("batch_count", statuses["synthetic"])
        expected = output(jobs[0], [])
        self.assertEqual(dialogues.validate_events(jobs[0]), expected)

    def test_unknown_phase_limit_survives_collection_status(self):
        rows = [record(1, "旧助手记录", role="assistant", phase="unknown")]
        with patch.object(dialogues, "source_config", return_value=[SOURCE]), \
                patch.object(dialogues, "read_source", return_value={"records": rows, "failures": [], "context_gaps": []}):
            jobs, statuses = dialogues.prepare_sources(self.root, TARGET, PERIOD, [])
        self.assertEqual(statuses["synthetic"]["context_gaps"],
                         ["unknown_assistant_phase: record-1"])
        self.assertEqual(len(jobs), 1)


class EventTests(IsolatedTest):
    def test_git_observation_requires_git_evidence_not_assistant_or_tool_statement(self):
        output(self.job, [event(evidence_level="observed_git_change")])
        with self.assertRaisesRegex(ValueError, "Git observation"):
            dialogues.validate_events(self.job)
        git_job = dialogues.make_source_jobs([record(kind="git_commit", role="tool", git={"patch_complete": True})], SOURCE["id"], PERIOD, self.root / "git", target=TARGET)[0]
        result = output(git_job, [event(kind="result", actor="third_party", evidence_level="observed_git_change")])
        self.assertEqual(dialogues.validate_events(git_job), result)
        markdown = dialogues.evidence_markdown(git_job, result)
        self.assertIn("observed_git_change", markdown)
        self.assertIn("../records/record-000001.json", markdown)
        self.assertNotIn("> 合成记录", markdown)
        failed_job = dialogues.make_source_jobs([record(kind="git_commit", role="tool", git={"patch_complete": False})], SOURCE["id"], PERIOD, self.root / "missing-patch", target=TARGET)[0]
        output(failed_job, [event(evidence_level="observed_git_change")])
        with self.assertRaisesRegex(ValueError, "complete patch"):
            dialogues.validate_events(failed_job)

    def setUp(self):
        super().setUp()
        self.records = [record(), record(2, "工具实际输出", kind="tool_result"),
                        record(3, "背景", background=True)]
        self.job = dialogues.make_source_jobs(self.records, SOURCE["id"], PERIOD, self.root, target=TARGET)[0]

    def test_valid_statement_and_tool_observation(self):
        expected = output(self.job, [event(), event(actor="tool", kind="result", record_ids=["record-2"],
                                                   evidence_level="observed_tool_result")])
        self.assertEqual(dialogues.validate_events(self.job), expected)

    def test_duplicate_record_ids_are_rejected(self):
        output(self.job, [event(record_ids=["record-1", "record-1"])])
        with self.assertRaises(ValueError):
            dialogues.validate_events(self.job)

    def test_child_dispatch_cannot_be_attributed_to_the_human(self):
        rows = [record(parent_thread_id="parent-agent", text="主Agent派发：只读调查")]
        job = dialogues.make_source_jobs(rows, SOURCE["id"], PERIOD, self.root / "child", target=TARGET)[0]
        output(job, [event()])
        with self.assertRaisesRegex(ValueError, "direct user evidence"):
            dialogues.validate_events(job)
        output(job, [event(actor="assistant", kind="attempt", claim="主Agent派发只读调查任务。")])
        dialogues.validate_events(job)

    def test_compiler_excerpt_does_not_reinject_a_large_record(self):
        rows = [record(text="研究材料" * 8000)]
        job = dialogues.make_source_jobs(rows, SOURCE["id"], PERIOD, self.root / "excerpt", target=TARGET)[0]
        markdown = dialogues.evidence_markdown(job, output(job))
        self.assertLess(len(markdown), 3000)
        self.assertIn("对话原始记录或本分片", markdown)
        self.assertIn("不是额外证据缺口", markdown)

    def test_rejects_result_schema_and_job_mismatch(self):
        valid = output(self.job)
        cases = [[], {**valid, "extra": True}, {**valid, "job_id": "other"},
                 {**valid, "events": {}}, {**valid, "context_gaps": "gap"},
                 {**valid, "context_gaps": [1]}]
        for value in cases:
            with self.subTest(value=value):
                write_json(Path(self.job["output_path"]), value)
                with self.assertRaises(ValueError):
                    dialogues.validate_events(self.job)

    def test_rejects_invalid_event_fields_and_references(self):
        cases = [event(extra=True), {k: v for k, v in event().items() if k != "claim"},
                 event(actor="system"), event(kind="summary"), event(evidence_level="verified"),
                 event(claim="  "), event(claim=1), event(uncertainty=[]),
                 event(record_ids=[]), event(record_ids="record-1"), event(record_ids=[1]),
                 event(record_ids=["missing"]), event(record_ids=["record-3"]),
                 event(evidence_level="observed_tool_result", record_ids=["record-1"])]
        for value in cases:
            with self.subTest(event=value):
                output(self.job, [value])
                with self.assertRaises(ValueError):
                    dialogues.validate_events(self.job)

    def test_half_open_window_timezone_and_primary_timestamp(self):
        for time in ["not-a-time", "2026-09-05T09:00:00", "2026-09-05T08:04:59+08:00",
                     PERIOD["end"], "2026-09-05T10:00:00+08:00"]:
            with self.subTest(time=time):
                output(self.job, [event(time=time)])
                with self.assertRaises(ValueError):
                    dialogues.validate_events(self.job)
        for time in [PERIOD["start"], "2026-09-06T08:04:59+08:00"]:
            with self.subTest(valid_time=time):
                self.records[0]["timestamp"] = time
                self.job = dialogues.make_source_jobs(self.records, SOURCE["id"], PERIOD, self.root, target=TARGET)[0]
                expected = output(self.job, [event(time=time)])
                self.assertEqual(dialogues.validate_events(self.job), expected)

    def test_same_instant_with_different_offset_is_valid(self):
        expected = output(self.job, [event(time="2026-09-05T01:00:00+00:00")])
        self.assertEqual(dialogues.validate_events(self.job), expected)

    def test_empty_events_and_context_gap_are_valid(self):
        expected = output(self.job, [], ["材料未形成事件"])
        self.assertEqual(dialogues.validate_events(self.job), expected)

    def test_markdown_keeps_locator_quotes_and_uncertainty(self):
        result = output(self.job, [event(record_ids=["record-2"], actor="tool", kind="result",
                                         evidence_level="observed_tool_result", uncertainty="仅本次调用")], ["缺前文"])
        markdown = dialogues.evidence_markdown(self.job, result)
        for expected in ["record-2", "synthetic.jsonl", "> 工具实际输出", "仅本次调用", "缺前文", "未人工核验"]:
            self.assertIn(expected, markdown)

    def test_validation_and_metadata_loading_do_not_read_details(self):
        details = {Path(r["detail_path"]) for r in dialogues.job_records(self.job)}
        read_text = Path.read_text

        def metadata_only(path, *args, **kwargs):
            self.assertNotIn(path, details, "metadata-only operation read a detail body")
            return read_text(path, *args, **kwargs)

        expected = output(self.job)
        with patch.object(Path, "read_text", metadata_only):
            self.assertTrue(all("text" not in r for r in dialogues.job_records(self.job)))
            self.assertEqual(dialogues.validate_events(self.job), expected)

    def test_markdown_loads_only_actually_referenced_detail(self):
        metadata = dialogues.job_records(self.job)
        details = {Path(r["detail_path"]) for r in metadata}
        referenced = next(Path(r["detail_path"]) for r in metadata if r["record_id"] == "record-2")
        reads = []
        read_text = Path.read_text

        def tracked_read(path, *args, **kwargs):
            if path in details:
                self.assertEqual(path, referenced, "unreferenced detail body was loaded")
                reads.append(path)
            return read_text(path, *args, **kwargs)

        result = output(self.job, [event(record_ids=["record-2"], actor="tool", kind="result",
                                         evidence_level="observed_tool_result")])
        with patch.object(Path, "read_text", tracked_read):
            markdown = dialogues.evidence_markdown(self.job, result)
        self.assertEqual(reads, [referenced])
        self.assertIn("> 工具实际输出", markdown)

    def test_source_day_rejects_external_index_messages_and_detail_paths(self):
        input_path = Path(self.job["input_path"])
        source_day = json.loads(input_path.read_text())
        index_path = Path(source_day["conversations"][0]["index_path"])
        index = json.loads(index_path.read_text())
        outside = str(self.root.parent / "outside-dialogue-test.json")
        for key in ("index_path", "messages_path", "detail_path"):
            with self.subTest(key=key):
                changed_day, changed_index = copy.deepcopy(source_day), copy.deepcopy(index)
                if key == "detail_path":
                    changed_index["records"][0][key] = outside
                else:
                    changed_day["conversations"][0][key] = outside
                write_json(input_path, changed_day)
                write_json(index_path, changed_index)
                with self.assertRaisesRegex(ValueError, "escapes"):
                    dialogues.job_records(self.job)
        write_json(input_path, source_day)
        write_json(index_path, index)

    def test_source_day_record_count_mismatch_is_rejected(self):
        path = Path(self.job["input_path"])
        source_day = json.loads(path.read_text())
        source_day["record_count"] += 1
        write_json(path, source_day)
        with self.assertRaisesRegex(ValueError, "record count mismatch"):
            dialogues.job_records(self.job)

    def test_detail_identity_mismatch_is_rejected_when_text_is_requested(self):
        metadata = dialogues.job_records(self.job)
        detail_path = Path(next(r["detail_path"] for r in metadata if r["record_id"] == "record-1"))
        detail = json.loads(detail_path.read_text())
        write_json(detail_path, {**detail, "record_id": "unrelated-record"})
        with self.assertRaisesRegex(ValueError, "does not match record index"):
            dialogues.job_records(self.job, include_text=True)
        with self.assertRaisesRegex(ValueError, "does not match record index"):
            dialogues.evidence_markdown(self.job, output(self.job))

    def test_legacy_batch_sample_remains_readable_without_regeneration(self):
        # A frozen old-format sample, never constructed by the new source-day producer.
        legacy = {"job_id": "synthetic-001", "source_id": "synthetic", "period": PERIOD,
                  "input_path": str(self.root / "legacy-batch.json"),
                  "output_path": str(self.root / "legacy.events.json")}
        write_json(Path(legacy["input_path"]), {
            "job_id": legacy["job_id"], "source_id": "synthetic", "period": PERIOD,
            "records": [record()], "background": [record(3, "旧背景", background=True)],
        })
        before = Path(legacy["input_path"]).read_bytes()
        expected = output(legacy)
        self.assertEqual(dialogues.validate_events(legacy), expected)
        self.assertIn("> 合成记录", dialogues.evidence_markdown(legacy, expected))
        output(legacy, [event(record_ids=["record-3"])])
        with self.assertRaises(ValueError):
            dialogues.validate_events(legacy)
        self.assertEqual(Path(legacy["input_path"]).read_bytes(), before)


class TransactionTests(IsolatedTest):
    def test_git_only_source_prepares_and_seals_without_codex(self):
        source = {**SOURCE, "codex": {"enabled": False}, "git": {"enabled": True}}
        rows = [record(kind="git_commit", role="tool", git={"patch_complete": True})]
        value = {"records": rows, "failures": [], "context_gaps": [], "git_scope": {},
                 "components": {"git": {"status": "collected", "failures": [], "record_count": 1}}}
        with patch.object(dialogues, "source_config", return_value=[source]), \
                patch.object(dialogues, "read_source", return_value=value):
            jobs, statuses = dialogues.prepare_sources(self.staging, TARGET, PERIOD, [])
        self.context["extraction_jobs"], self.context["source_status"] = jobs, statuses
        for job in jobs:
            output(job, [event(actor="third_party", kind="result", evidence_level="observed_git_change")])
            seal_day.accept_job(self.context, job["job_id"])
        with patch.object(seal_day, "source_config", return_value=[source]):
            result = seal_day.seal(self.context)
        self.assertEqual(result["coverage"], "complete")
        components = result["source_status"][source["id"]]["components"]
        self.assertEqual(set(components), {"git"})
        self.assertEqual(components["git"]["extraction_status"], "complete")
        self.assertTrue(dialogues.coverage_matches(result["source_status"][source["id"]], source, complete=True))

    def split_context(self):
        source = {**SOURCE, "git": {"enabled": True}}
        rows = [record(), record(2, "diff --git a/code b/code\n-old\n+new", role="tool", kind="git_commit",
                                git={"patch_complete": True})]
        value = {"records": rows, "failures": [], "context_gaps": [], "git_scope": {}, "components": {
            "codex": {"status": "collected", "failures": [], "record_count": 1},
            "git": {"status": "collected", "failures": [], "record_count": 1}}}
        with patch.object(dialogues, "source_config", return_value=[source]), \
                patch.object(dialogues, "read_source", return_value=value):
            jobs, statuses = dialogues.prepare_sources(self.staging, TARGET, PERIOD, [])
        self.context["extraction_jobs"], self.context["source_status"] = jobs, statuses
        return source, jobs

    def test_failed_git_part_marks_extraction_partial_not_collection(self):
        source, jobs = self.split_context()
        for job in jobs:
            if job["component"] == "git":
                seal_day.accept_job(self.context, job["job_id"], "agent_failed")
            else:
                output(job)
                seal_day.accept_job(self.context, job["job_id"])
        with patch.object(seal_day, "source_config", return_value=[source]):
            result = seal_day.seal(self.context)
        self.assertEqual(result["coverage"], "partial")
        parts = result["source_status"][SOURCE["id"]]["components"]
        self.assertEqual(parts["git"]["collection_status"], "complete")
        self.assertEqual(parts["git"]["extraction_status"], "partial")
        self.assertEqual(parts["git"]["status"], "partial")
        self.assertEqual(parts["codex"]["status"], "complete")

    def test_split_git_draft_link_survives_atomic_seal(self):
        source, jobs = self.split_context()
        for job in jobs:
            events = [event(actor="tool", kind="result", evidence_level="observed_git_change", record_ids=["record-2"])] \
                if job["component"] == "git" else [event()]
            output(job, events)
            seal_day.accept_job(self.context, job["job_id"])
        with patch.object(seal_day, "source_config", return_value=[source]):
            result = seal_day.seal(self.context)
        self.assertEqual(result["coverage"], "complete")
        git_draft = next(p for p in (self.day / "runs/test-run/project-dialogues/synthetic/drafts").glob("*git*.md"))
        import re
        relative = re.search(r"\[Git [^\]]+\]\(([^)]+)\)", git_draft.read_text()).group(1)
        self.assertTrue((git_draft.parent / relative).resolve().is_file())

    def test_seal_rejects_missing_planned_part_even_if_rest_accepted(self):
        source, jobs = self.split_context()
        output(jobs[0])
        seal_day.accept_job(self.context, jobs[0]["job_id"])
        self.context["extraction_jobs"] = jobs[:1]
        with patch.object(seal_day, "source_config", return_value=[source]), \
                self.assertRaisesRegex(ValueError, "job coverage"):
            seal_day.seal(self.context)

    def test_git_enabled_contract_rejects_old_dialogue_only_transaction(self):
        self.accept()
        with patch.object(seal_day, "source_config", return_value=[{**SOURCE, "git": {"enabled": True}}]):
            with self.assertRaisesRegex(ValueError, "contract"):
                seal_day.seal(self.context)
        self.assertTrue(self.staging.is_dir())

    def test_git_failure_cannot_be_hidden_by_dialogue_success(self):
        self.accept()
        self.context["source_status"][SOURCE["id"]]["components"] = {
            "codex": {"status": "collected", "failures": [], "record_count": 1},
            "git": {"status": "partial", "failures": ["missing_object"], "record_count": 0}}
        with patch.object(seal_day, "source_config", return_value=[{**SOURCE, "git": {"enabled": True}}]):
            result = seal_day.seal(self.context)
        self.assertEqual(result["status"], "partial")
        self.assertEqual(result["source_status"][SOURCE["id"]]["components"]["codex"]["status"], "complete")
        self.assertEqual(result["source_status"][SOURCE["id"]]["components"]["git"]["status"], "partial")

    def setUp(self):
        super().setUp()
        self.report = self.root / "reports"
        self.day = self.report / "evidence/daily/2026/09/2026-09-05"
        self.staging = self.day / ".incomplete-test-run"
        self.staging.mkdir(parents=True)
        patch.object(dialogues, "source_config", return_value=[SOURCE]).start()
        patch.object(seal_day, "source_config", return_value=[SOURCE]).start()
        patch.object(collect_day, "periodic_report_account", return_value=("test-account", ACCOUNT)).start()
        with patch.object(dialogues, "read_source", return_value={"records": [record()], "failures": [], "context_gaps": []}):
            jobs, statuses = dialogues.prepare_sources(self.staging, TARGET, PERIOD, [])
        self.job = jobs[0]
        self.context = {
            "phase": "prepared", "date": TARGET.isoformat(), "period": PERIOD.copy(), "run_id": "test-run",
            "staging": str(self.staging), "work_context": str(self.staging / "work_context.json"),
            "project_root": str(self.root), "report_root": str(self.report),
            "accounts_path": str(self.root / "accounts.yaml"), "started_at": PERIOD["end"],
            "lark_profile": ACCOUNT["lark_profile"], "lark_account": IDENTITY.copy(),
            "extraction_jobs": jobs, "source_status": statuses,
        }
        write_json(Path(self.context["work_context"]), self.context)
        write_json(self.staging / "raw/activity.json", {"ok": True})
        drafts = self.staging / "drafts"
        drafts.mkdir()
        (drafts / "activity.md").write_text("# 合成飞书证据\n", encoding="utf-8")

    def accept(self):
        output(self.job)
        seal_day.accept_job(self.context, self.job["job_id"])

    def test_load_context_rejects_path_escape_and_wrong_location(self):
        path = Path(self.context["work_context"])
        self.assertEqual(seal_day.load_context(path), self.context)
        for key in ("input_path", "output_path", "source_root", "source_plan_path"):
            altered = copy.deepcopy(self.context)
            altered["extraction_jobs"][0][key] = str(self.root / "outside.json")
            write_json(path, altered)
            with self.subTest(key=key), self.assertRaisesRegex(ValueError, "escapes"):
                seal_day.load_context(path)
        altered = {**self.context, "work_context": str(self.root / "different.json")}
        write_json(path, altered)
        with self.assertRaisesRegex(ValueError, "path mismatch"):
            seal_day.load_context(path)

    def test_load_context_accepts_resolved_path_through_staging_symlink(self):
        alias = self.root / "staging-alias" / self.staging.name
        alias.parent.mkdir()
        alias.symlink_to(self.staging, target_is_directory=True)
        context = copy.deepcopy(self.context)
        old_prefix = str(self.staging)
        new_prefix = str(alias)
        context["staging"] = new_prefix
        context["work_context"] = str(alias / "work_context.json")
        for job in context["extraction_jobs"]:
            for key in ("input_path", "output_path", "checkpoint_path", "git_scope_path"):
                if key in job:
                    job[key] = job[key].replace(old_prefix, new_prefix, 1)
        write_json(Path(self.context["work_context"]), context)
        self.assertEqual(seal_day.load_context(Path(self.context["work_context"]).resolve()), context)

    def test_moved_prepared_transaction_seals_real_directory_and_removes_only_old_symlink(self):
        self.context["report_root"] = str(self.root / "feishu/logs")
        write_json(Path(self.context["work_context"]), self.context)
        originals = {path.relative_to(self.staging): path.read_bytes()
                     for path in self.staging.rglob("*") if path.is_file()}
        moved = self.root / "tmp/periodic-review/daily_log/2026/09/05" / self.staging.name
        moved.parent.mkdir(parents=True)
        self.staging.rename(moved)
        self.staging.symlink_to(moved, target_is_directory=True)
        context = seal_day.load_context(moved / "work_context.json")
        self.accept()
        result = seal_day.seal(context)
        final = self.root / "tmp/periodic-review/daily_log/2026/09/05/runs/test-run"
        self.assertFalse(self.staging.is_symlink())
        self.assertFalse(moved.exists())
        self.assertFalse(final.is_symlink())
        self.assertEqual(result["status"], "complete")
        for relative, content in originals.items():
            if relative.name != "progress.json":
                self.assertEqual((final / relative).read_bytes(), content, str(relative))
        self.assertTrue((self.root / result["manifest"]).is_file())

    def test_pending_refuses_to_freeze_or_update_latest(self):
        output(self.job)  # An output file alone is not acceptance.
        with self.assertRaisesRegex(ValueError, "not accepted"):
            seal_day.seal(self.context)
        self.assertTrue(self.staging.exists())
        self.assertFalse((self.day / "latest.json").exists())
        self.assertFalse((self.staging / "manifest.json").exists())
        self.assertFalse((self.staging / "project-dialogues/synthetic/drafts").exists())

    def test_unknown_phase_gap_survives_sealing(self):
        self.context["source_status"]["synthetic"]["context_gaps"] = ["unknown_assistant_phase: record-1"]
        self.accept()
        result = seal_day.seal(self.context)
        self.assertIn("unknown_assistant_phase: record-1", result["context_gaps"])

    def test_accept_is_idempotent_but_revalidates_output(self):
        self.accept()
        progress = seal_day.progress_path(self.context, self.job)
        before = progress.read_bytes()
        seal_day.accept_job(self.context, self.job["job_id"])
        self.assertEqual(progress.read_bytes(), before)
        output(self.job, [event(record_ids=["missing"])])
        with self.assertRaises(ValueError):
            seal_day.accept_job(self.context, self.job["job_id"])
        with self.assertRaises(ValueError):
            seal_day.seal(self.context)
        self.assertFalse((self.day / "latest.json").exists())

    def test_invalid_output_does_not_mark_job_accepted(self):
        output(self.job, [event(claim="")])
        with self.assertRaises(ValueError):
            seal_day.accept_job(self.context, self.job["job_id"])
        self.assertEqual(json.loads(seal_day.progress_path(self.context, self.job).read_text()), {"jobs": {}})

    def test_explicit_failed_job_seals_partial_and_cannot_be_reaccepted(self):
        seal_day.accept_job(self.context, self.job["job_id"], "timeout")
        with self.assertRaisesRegex(ValueError, "already finalized"):
            seal_day.accept_job(self.context, self.job["job_id"])
        result = seal_day.seal(self.context)
        self.assertEqual(result["status"], "partial")
        self.assertEqual(result["source_status"]["synthetic"]["status"], "partial")
        self.assertIn({"source": "synthetic", "job_id": self.job["job_id"], "error": "timeout"}, result["failures"])
        self.assertEqual(json.loads((self.day / "latest.json").read_text())["status"], "partial")

    def test_failure_reason_is_allowlisted(self):
        with self.assertRaisesRegex(ValueError, "unsupported failure"):
            seal_day.accept_job(self.context, self.job["job_id"], "arbitrary private traceback")
        self.assertEqual(json.loads(seal_day.progress_path(self.context, self.job).read_text()), {"jobs": {}})

    def test_identity_and_source_mismatch_refuse_seal(self):
        self.accept()
        for key in ("key", "app_id", "open_id"):
            altered = copy.deepcopy(self.context)
            altered["lark_account"][key] = "wrong"
            with self.subTest(key=key), self.assertRaisesRegex(ValueError, "identity mismatch"):
                seal_day.seal(altered)
        with patch.object(seal_day, "source_config", return_value=[{"id": "different"}]):
            with self.assertRaisesRegex(ValueError, "sources no longer match"):
                seal_day.seal(self.context)
        self.assertTrue(self.staging.exists())
        self.assertFalse((self.day / "latest.json").exists())

    def test_complete_freeze_has_final_references_and_latest(self):
        self.accept()
        result = seal_day.seal(self.context)
        final = self.day / "runs/test-run"
        self.assertFalse(self.staging.exists())
        self.assertEqual(result["phase"], "sealed")
        self.assertEqual(result["coverage"], "complete")
        self.assertEqual(result["source_status"]["synthetic"]["status"], "complete")
        manifest = json.loads((final / "manifest.json").read_text())
        self.assertEqual(manifest["status"], "complete")
        self.assertEqual(json.loads((self.day / "latest.json").read_text()), {
            "run_id": "test-run", "status": "complete", "manifest": result["manifest"],
        })
        self.assertEqual(len(result["draft_sources"]), 2)
        for source in result["draft_sources"]:
            resolved = self.root / source["path"]
            self.assertTrue(resolved.is_file())
            self.assertTrue(resolved.is_relative_to(final))
            facts = self.root / result["facts_output"]
            self.assertEqual((facts.parent / source["resource"]).resolve(), resolved)
        for item in manifest["files"]:
            self.assertEqual((final / item["path"]).stat().st_size, item["size"])

    def test_existing_prepared_plan_seals_into_new_storage_without_rewriting_inputs(self):
        self.context["report_root"] = str(self.root / "feishu/logs")
        original_plan = Path(self.job["source_plan_path"]).read_bytes()
        original_input = Path(self.job["input_path"]).read_bytes()
        self.accept()
        result = seal_day.seal(self.context)
        final = self.root / "tmp/periodic-review/daily_log/2026/09/05/runs/test-run"
        self.assertTrue((final / "manifest.json").is_file())
        self.assertEqual(result["facts_output"], "wiki/logs/days/2026/09/2026-09-05/facts.md")
        plan = final / Path(self.job["source_plan_path"]).relative_to(self.staging)
        entry = final / Path(self.job["input_path"]).relative_to(self.staging)
        self.assertEqual(plan.read_bytes(), original_plan)
        self.assertEqual(entry.read_bytes(), original_input)
        self.assertEqual(json.loads((final.parents[1] / "latest.json").read_text())["manifest"], result["manifest"])

    def test_rename_failure_preserves_staging_and_previous_latest(self):
        self.accept()
        latest = self.day / "latest.json"
        write_json(latest, {"run_id": "previous", "status": "complete"})
        before = latest.read_bytes()
        original_rename = Path.rename

        def refuse_freeze(path, target):
            if path == self.staging:
                self.assertTrue((path / "manifest.json").is_file())
                self.assertEqual(latest.read_bytes(), before)
                raise OSError("synthetic rename failure")
            return original_rename(path, target)

        with patch.object(Path, "rename", refuse_freeze):
            with self.assertRaisesRegex(OSError, "synthetic rename failure"):
                seal_day.seal(self.context)
        self.assertTrue(self.staging.is_dir())
        self.assertFalse((self.day / "runs/test-run").exists())
        self.assertEqual(latest.read_bytes(), before)

    def test_source_and_raw_failures_propagate_to_partial(self):
        self.accept()
        self.context["source_status"]["synthetic"]["failures"] = ["reader_exit_1"]
        write_json(self.staging / "raw/activity.json", {"ok": False, "error": "synthetic fetch failure"})
        result = seal_day.seal(self.context)
        self.assertEqual(result["coverage"], "partial")
        self.assertEqual({f["error"] for f in result["failures"]}, {"reader_exit_1", "synthetic fetch failure"})


class PrepareTests(IsolatedTest):
    def test_private_friday_collection_passes_explicit_source_scope_and_weekly_config(self):
        with patch.object(dialogues, "read_source", return_value={"records": [], "failures": [], "context_gaps": []}):
            self.invoke("--date", "2026-09-04", "--prepare", "--run-id", "friday")
        commands = {Path(call.args[0][1]).name: call.args[0] for call in self.collect.call_args_list}
        export = commands["export_raw.py"]
        self.assertEqual(Path(export[1]).parent, SCRIPTS.parent / "sources/feishu")
        self.assertEqual(export[export.index("--profile") + 1], ACCOUNT["lark_profile"])
        self.assertEqual({export[index + 1] for index, item in enumerate(export) if item == "--include"},
                         {"groups", "contacts", "docs", "tasks", "calendar", "meetings", "minutes"})
        weekly = commands["fetch_weekly_context.py"]
        config = json.loads((SCRIPTS.parent / "sources/feishu/weekly-context.json").read_text())
        self.assertEqual(weekly[weekly.index("--profile") + 1], ACCOUNT["lark_profile"])
        for key, value in config.items():
            option = "--" + key.replace("_", "-")
            self.assertEqual(weekly[weekly.index(option) + 1], value)

    def test_smaller_host_budget_is_passed_to_the_planner(self):
        original = dialogues.prepare_sources
        with patch.object(dialogues, "prepare_sources", wraps=original) as planner:
            _, work = self.invoke("--prepare", "--run-id", "smaller-host", "--project-input-bytes", "32768")
        self.assertEqual(planner.call_args.kwargs["max_input_bytes"], 32768)
        self.assertTrue(all(j["budget"]["limit"] == 32768 for j in work["extraction_jobs"]))

    def test_resume_rejects_unplanned_jobs_without_recollecting(self):
        _, work = self.invoke("--prepare", "--run-id", "unplanned")
        plan = Path(work["staging"]) / "project-dialogues/synthetic/source-plan.json"
        plan.rename(plan.with_suffix(".saved"))
        before = self.collect.call_count
        with self.assertRaisesRegex(RuntimeError, "unplanned source-day"):
            self.invoke("--resume-only")
        self.assertEqual(self.collect.call_count, before)

    def test_resume_manual_pending_transaction_uses_saved_opt_in_without_rescanning(self):
        _, work = self.invoke("--prepare", "--run-id", "manual")
        work["manual_dialogue_snapshot"] = True
        write_json(Path(work["work_context"]), work)
        count = self.collect.call_count
        with patch.object(dialogues, "source_config", side_effect=lambda target, include_pending=False: [SOURCE] if include_pending else []):
            code, resumed = self.invoke("--resume-only")
        self.assertEqual(code, 0)
        self.assertEqual(resumed, work)
        self.assertEqual(self.collect.call_count, count)

    def test_resume_rejects_pre_git_contract_without_recollecting(self):
        _, work = self.invoke("--prepare", "--run-id", "before-git")
        before = Path(work["work_context"]).read_bytes()
        count = self.collect.call_count
        with patch.object(dialogues, "source_config", return_value=[{**SOURCE, "git": {"enabled": True}}]):
            with self.assertRaisesRegex(RuntimeError, "source contract changed"):
                self.invoke("--resume-only")
        self.assertEqual(self.collect.call_count, count)
        self.assertEqual(Path(work["work_context"]).read_bytes(), before)

    def setUp(self):
        super().setUp()
        patch.object(Path, "cwd", return_value=self.root).start()
        patch.dict(os.environ, {"CODEX_THREAD_ID": "synthetic-current-thread"}).start()
        patch.object(dialogues, "source_config", return_value=[SOURCE]).start()
        patch.object(collect_day, "periodic_report_account", return_value=("test-account", ACCOUNT)).start()
        self.verify = patch.object(collect_day, "verify_lark_identity", return_value=IDENTITY.copy()).start()
        self.reader = patch.object(dialogues, "read_source", return_value={
            "records": [record()], "failures": [], "context_gaps": [],
        }).start()

        def synthetic_feishu(command):
            if "--output-dir" in command:
                directory = Path(command[command.index("--output-dir") + 1])
                directory.mkdir(parents=True, exist_ok=True)
                if Path(command[1]).name == "extract_drafts.py":
                    (directory / "synthetic.md").write_text("# 合成飞书草稿\n", encoding="utf-8")
                else:
                    write_json(directory / "synthetic.json", {"ok": True})

        self.collect = patch.object(collect_day, "run_checked", side_effect=synthetic_feishu).start()

    def invoke(self, *args):
        stream = io.StringIO()
        argv = ["collect_day.py", "--date", TARGET.isoformat(), "--report-root", "reports", *args]
        with patch.object(sys, "argv", argv), redirect_stdout(stream):
            code = collect_day.main()
        return code, json.loads(stream.getvalue()) if stream.getvalue().strip() else None

    def test_prepare_then_resume_does_not_collect_again(self):
        code, work = self.invoke("--prepare", "--run-id", "first", "--exclude-thread", "synthetic-child")
        self.assertEqual(code, 0)
        self.assertEqual(work["phase"], "prepared")
        self.assertEqual(len(work["extraction_jobs"]), 1)
        self.assertEqual(self.reader.call_args.args[2], ["synthetic-child", "synthetic-current-thread"])
        excluded = self.root / ".agents/skills/memory-pack/periodic-review/sources/codex/excluded-threads.json"
        self.assertEqual(json.loads(excluded.read_text())["thread_ids"], ["synthetic-child", "synthetic-current-thread"])
        calls = (self.collect.call_count, self.reader.call_count, self.verify.call_count)
        code, resumed = self.invoke("--resume-only")
        self.assertEqual(code, 0)
        self.assertEqual(resumed, work)
        self.assertEqual((self.collect.call_count, self.reader.call_count, self.verify.call_count), calls)

    def test_resume_counts_tmp_transaction_and_legacy_symlink_once(self):
        _, work = self.invoke("--prepare", "--run-id", "first", "--report-root", "wiki/logs")
        legacy = self.root / "feishu/logs/evidence/daily/2026/09/2026-09-05/.incomplete-first"
        legacy.parent.mkdir(parents=True)
        legacy.symlink_to(Path(work["staging"]), target_is_directory=True)
        calls = (self.collect.call_count, self.reader.call_count, self.verify.call_count)
        code, resumed = self.invoke("--resume-only", "--report-root", "wiki/logs")
        self.assertEqual(code, 0)
        self.assertEqual(resumed, work)
        self.assertEqual((self.collect.call_count, self.reader.call_count, self.verify.call_count), calls)

    def test_resume_only_without_transaction_does_not_collect(self):
        self.assertEqual(self.invoke("--resume-only"), (3, None))
        self.collect.assert_not_called()
        self.reader.assert_not_called()
        self.verify.assert_not_called()

    def test_recollect_creates_distinct_transaction_and_keeps_old_one(self):
        _, first = self.invoke("--prepare", "--run-id", "first")
        before = Path(first["work_context"]).read_bytes()
        _, second = self.invoke("--prepare", "--recollect", "--run-id", "second")
        self.assertNotEqual(first["staging"], second["staging"])
        self.assertEqual(Path(first["work_context"]).read_bytes(), before)
        self.assertTrue(Path(second["work_context"]).exists())
        self.assertEqual(self.reader.call_count, 2)
        self.assertEqual(self.verify.call_count, 2)
        with self.assertRaisesRegex(RuntimeError, "multiple incomplete"):
            self.invoke("--resume-only")

    def test_resume_rejects_identity_and_window_mismatch_without_collection(self):
        _, work = self.invoke("--prepare", "--run-id", "first")
        calls = self.collect.call_count
        for field in ("identity", "window"):
            bad = copy.deepcopy(work)
            if field == "identity":
                bad["lark_account"]["open_id"] = "another-user"
            else:
                bad["period"]["start"] = "2026-09-05T08:06:00+08:00"
            write_json(Path(work["work_context"]), bad)
            with self.subTest(field=field), self.assertRaisesRegex(RuntimeError, "identity/window mismatch"):
                self.invoke("--resume-only")
        self.assertEqual(self.collect.call_count, calls)


class RolloutTests(IsolatedTest):
    def test_old_complete_dialogue_report_is_debt_until_git_component_complete(self):
        report = self.root / "reports"
        fact = report / "days/2026/09/2026-09-05/facts.md"
        fact.parent.mkdir(parents=True)
        fact.write_text("---\ntype: Daily Fact Record\nstatus: stable\nx-lifekernel:\n  period: day\n  coverage: complete\n  evidence_run: run\n---\n# fact\n")
        manifest_path = report / "evidence/daily/2026/09/2026-09-05/runs/run/manifest.json"
        manifest = {"status": "complete", "source_status": {SOURCE["id"]: {"status": "complete"}}}
        write_json(manifest_path, manifest)
        source = {**SOURCE, "git": {"enabled": True}}
        with patch.object(dialogues, "source_config", return_value=[source]):
            self.assertFalse(list_due_periods.is_complete_fact(fact, "day"))
            components = {"codex": {"status": "complete"}, "git": {"status": "partial"}}
            manifest["source_status"][SOURCE["id"]]["components"] = components
            write_json(manifest_path, manifest)
            self.assertFalse(list_due_periods.is_complete_fact(fact, "day"))
            components["git"]["status"] = "complete"
            write_json(manifest_path, manifest)
            self.assertTrue(list_due_periods.is_complete_fact(fact, "day"))

    def configure(self, status):
        config = self.root / "sources.json"
        value = {"enabled_from": "2026-08-30", "sources": [SOURCE]}
        if status is not None:
            value["rollout_status"] = status
        write_json(config, value)
        return config

    def test_only_active_sources_are_automatic_and_manual_opt_in_respects_start(self):
        for status in ("active", "pending", "disabled", None):
            with self.subTest(status=status), patch.object(dialogues, "SOURCES", self.configure(status)):
                self.assertEqual(dialogues.source_config(TARGET), [SOURCE] if status == "active" else [])
                self.assertEqual(dialogues.source_config(TARGET, include_pending=True), [SOURCE])
                self.assertEqual(dialogues.source_config(date(2026, 8, 29)), [])
                self.assertEqual(dialogues.source_config(date(2026, 8, 29), include_pending=True), [])

    def test_pending_does_not_turn_existing_complete_feishu_days_into_debt(self):
        report = self.root / "reports"
        facts = []
        for target in (date(2026, 9, 4), TARGET):
            path = report / "days" / f"{target:%Y/%m}" / target.isoformat() / "facts.md"
            path.parent.mkdir(parents=True)
            path.write_text(
                "---\ntype: Daily Fact Record\nstatus: stable\nx-lifekernel:\n"
                "  period: day\n  coverage: complete\n---\n# 已完成飞书日报\n", encoding="utf-8")
            facts.append(path)
        current = datetime.fromisoformat(PERIOD["end"])
        with patch.object(dialogues, "SOURCES", self.configure("pending")):
            self.assertTrue(all(list_due_periods.is_complete_fact(path, "day") for path in facts))
            self.assertEqual(list_due_periods.due_days(report, current)["targets"], [])
        # Positive control: once activated, missing dialogue evidence really is debt.
        with patch.object(dialogues, "SOURCES", self.configure("active")):
            self.assertFalse(any(list_due_periods.is_complete_fact(path, "day") for path in facts))
            self.assertEqual(list_due_periods.due_days(report, current)["targets"], ["2026-09-04", "2026-09-05"])

    def test_pending_skips_automatic_reader_but_manual_snapshot_prepares_jobs(self):
        snapshot = self.root / "snapshot"
        write_json(snapshot / "synthetic.json", {"source": SOURCE, "period": PERIOD,
                   "data": {"records": [record()], "failures": [], "context_gaps": []}})
        with patch.object(dialogues, "SOURCES", self.configure("pending")), \
                patch.object(dialogues, "read_source", side_effect=AssertionError("pending source must not scan")):
            self.assertEqual(dialogues.prepare_sources(self.root / "automatic", TARGET, PERIOD, []), ([], {}))
            jobs, statuses = dialogues.prepare_sources(self.root / "manual", TARGET, PERIOD, [], snapshot)
        self.assertEqual(len(jobs), 1)
        self.assertEqual(statuses["synthetic"]["record_count"], 1)
        self.assertFalse((self.root / "automatic").exists())


class SnapshotTests(IsolatedTest):
    def test_slice_git_counts_are_daily_and_do_not_include_old_commits_as_background(self):
        rows = [record(), record(2, kind="git_commit", role="tool"),
                record(3, kind="git_commit", role="tool", timestamp="2026-09-04T09:00:00+08:00")]
        value = {"records": rows, "components": {"codex": {"record_count": 1}, "git": {"record_count": 2}}}
        sliced = dialogues.slice_snapshot(value, PERIOD)
        self.assertEqual(sliced["components"]["git"]["record_count"], 1)
        self.assertEqual({r["record_id"] for r in sliced["records"]}, {"record-1", "record-2"})

    def test_dialogue_only_snapshot_cannot_satisfy_git_enabled_source(self):
        source = {**SOURCE, "git": {"enabled": True}}
        write_json(self.root / "snapshot/synthetic.json", {"source": source, "period": PERIOD,
                   "data": {"records": [], "failures": [], "context_gaps": []}})
        with patch.object(dialogues, "source_config", return_value=[source]):
            with self.assertRaisesRegex(ValueError, "lacks Git"):
                dialogues.prepare_sources(self.root / "stage", TARGET, PERIOD, [], self.root / "snapshot")

    def test_slice_half_open_window_preserves_text_and_input(self):
        text = "完整材料🧪" * 20000
        records = [record(1, timestamp=PERIOD["start"], text=text),
                   record(2, timestamp="2026-09-06T08:04:59+08:00"),
                   record(3, timestamp=PERIOD["end"]),
                   record(4, timestamp="2026-09-07T09:00:00+08:00")]
        value = {"records": records, "failures": ["partial scan"], "context_gaps": ["缺口"]}
        before = copy.deepcopy(value)
        sliced = dialogues.slice_snapshot(value, PERIOD)
        self.assertEqual([r["record_id"] for r in sliced["records"]], ["record-1", "record-2"])
        self.assertEqual(sliced["records"][0]["text"], text)
        self.assertEqual(sliced["failures"], value["failures"])
        self.assertEqual(sliced["context_gaps"], value["context_gaps"])
        self.assertEqual(value, before)

    def test_slice_keeps_latest_prior_user_per_active_thread_once(self):
        rows = [record(1, timestamp="2026-09-05T07:00:00+08:00"),
                record(2, timestamp="2026-09-05T08:00:00+08:00"),
                record(3, timestamp="2026-09-05T08:01:00+08:00", thread_id="inactive"),
                record(4, role="assistant"), record(5, role="assistant")]
        sliced = dialogues.slice_snapshot({"records": list(reversed(rows))}, PERIOD)["records"]
        self.assertEqual([r["record_id"] for r in sliced], ["record-2", "record-4", "record-5"])
        self.assertTrue(sliced[0]["background"])
        self.assertFalse(sliced[1].get("background", False))

    def test_slice_keeps_prior_call_for_matching_result_only_once(self):
        call = record(1, "参数" * 20000, role="assistant", kind="tool_call", call_id="call-1",
                      timestamp="2026-09-05T08:00:00+08:00")
        rows = [call, record(2, role="tool", kind="tool_result", call_id="call-1"),
                record(3, role="tool", kind="tool_result", call_id="call-1")]
        sliced = dialogues.slice_snapshot({"records": rows}, PERIOD)["records"]
        self.assertEqual([r["record_id"] for r in sliced], ["record-1", "record-2", "record-3"])
        self.assertTrue(sliced[0]["background"])
        self.assertEqual(sliced[0]["text"], call["text"])

    def test_slice_does_not_promote_existing_background_to_primary(self):
        rows = [record(1, background=True), record(2)]
        self.assertEqual(dialogues.slice_snapshot({"records": rows}, PERIOD)["records"], [rows[1]])
        self.assertEqual(dialogues.slice_snapshot({"records": []}, PERIOD)["records"], [])

    def snapshot(self, **changes):
        directory = self.root / "snapshot"
        saved = {"source": SOURCE.copy(), "period": PERIOD.copy(), "excluded_thread_ids": [],
                 "data": {"records": [record(text="不裁剪🧪" * 20000)], "failures": [], "context_gaps": []}}
        saved.update(changes)
        write_json(directory / "synthetic.json", saved)
        return directory, saved

    def test_bounded_snapshot_rejects_source_or_window_mismatch_before_writing(self):
        cases = [{"source": {**SOURCE, "host": "another-host"}},
                 {"source": {**SOURCE, "id": "another-source"}},
                 {"period": {**PERIOD, "start": "2026-09-05T08:05:01+08:00"}},
                 {"period": {**PERIOD, "end": "2026-09-06T08:04:59+08:00"}}]
        with patch.object(dialogues, "source_config", return_value=[SOURCE]), \
                patch.object(dialogues, "read_source", side_effect=AssertionError("snapshot must not scan")):
            for changes in cases:
                with self.subTest(changes=changes):
                    directory, _ = self.snapshot(**changes)
                    staging = self.root / "staging"
                    with self.assertRaisesRegex(ValueError, "snapshot source/window mismatch"):
                        dialogues.prepare_sources(staging, TARGET, PERIOD, [], directory)
                    self.assertFalse(staging.exists())

    def test_snapshot_reuse_preserves_complete_records_and_lossless_messages(self):
        for index, window in enumerate([PERIOD, {"start": "2026-09-01T08:05:00+08:00",
                                                "end": "2026-09-08T08:05:00+08:00"}]):
            with self.subTest(window=window):
                directory, saved = self.snapshot(period=window)
                snapshot_bytes = (directory / "synthetic.json").read_bytes()
                staging = self.root / f"staging-{index}"
                with patch.object(dialogues, "source_config", return_value=[SOURCE]), \
                        patch.object(dialogues, "read_source", side_effect=AssertionError("snapshot must not scan")):
                    jobs, statuses = dialogues.prepare_sources(staging, TARGET, PERIOD, [], directory)
                stored = staging / "project-dialogues/synthetic/records.jsonl"
                self.assertEqual(json.loads(stored.read_text()), saved["data"]["records"][0])
                self.assertGreater(len(jobs), 1)
                self.assertTrue(all(j["job_id"].startswith("synthetic-2026-09-05-dialogue-") for j in jobs))
                text = "".join(r["text"] for j in jobs for r in dialogues.job_records(j, include_text=True))
                self.assertEqual(text, saved["data"]["records"][0]["text"])
                self.assertEqual(statuses["synthetic"]["record_count"], 1)
                self.assertEqual((directory / "synthetic.json").read_bytes(), snapshot_bytes)


class ReaderExitTests(IsolatedTest):
    def test_remote_components_send_the_relocated_reader_over_stdin(self):
        source = {**SOURCE, "host": "synthetic-host", "git": {"enabled": True}}
        process = CompletedProcess([], 0, stdout=json.dumps({"records": [], "failures": [], "context_gaps": []}), stderr="")
        with patch.object(dialogues.subprocess, "run", return_value=process) as run:
            dialogues.read_source(source, PERIOD, ["excluded-thread"])
        for call, name in zip(run.call_args_list, ("codex/codex_records.py", "git/git_records.py")):
            self.assertEqual(call.args[0][:6], ["ssh", "-o", "BatchMode=yes", "-o", "ConnectTimeout=8", "synthetic-host"])
            self.assertTrue(call.args[0][-1].startswith("python3 - "))
            self.assertEqual(call.kwargs["input"], (SCRIPTS.parent / "sources" / name).read_text())

    def test_git_only_source_never_reads_codex_and_requires_git_coverage(self):
        source = {**SOURCE, "codex": {"enabled": False}, "git": {"enabled": True}}
        git = {"records": [record(kind="git_commit", role="tool")], "failures": [],
               "context_gaps": [], "scope": {"time_basis": "committer_time"}}
        with patch.object(dialogues, "_read_component", return_value=git) as reader:
            value = dialogues.read_source(source, PERIOD, ["excluded-chat"])
        reader.assert_called_once_with(source, PERIOD, [], "git/git_records.py")
        self.assertEqual(set(value["components"]), {"git"})
        self.assertEqual(value["records"], git["records"])
        self.assertTrue(dialogues.coverage_matches(value, source))
        complete = {"status": "complete", "components": {"git": {"status": "complete"}}}
        self.assertTrue(dialogues.coverage_matches(complete, source, complete=True))
        complete["components"]["git"]["status"] = "partial"
        self.assertFalse(dialogues.coverage_matches(complete, source, complete=True))

    def test_git_collection_combines_records_but_not_failure_states(self):
        source = {**SOURCE, "git": {"enabled": True}}
        codex = {"records": [record()], "failures": [], "context_gaps": []}
        git = {"records": [record(2, kind="git_commit", role="tool")], "failures": ["partial_git"],
               "context_gaps": [], "scope": {"time_basis": "committer"}}
        with patch.object(dialogues, "_read_component", side_effect=[codex, git]) as reader:
            value = dialogues.read_source(source, PERIOD, ["excluded-chat"])
        self.assertEqual(reader.call_args_list[0].args[2:], (["excluded-chat"], "codex/codex_records.py"))
        self.assertEqual(reader.call_args_list[1].args[2:], ([], "git/git_records.py"))
        self.assertEqual(len(value["records"]), 2)
        self.assertEqual(value["components"]["codex"]["status"], "collected")
        self.assertEqual(value["components"]["git"]["status"], "partial")
        with patch.object(dialogues, "source_config", return_value=[source]), \
                patch.object(dialogues, "read_source", return_value=value):
            jobs, statuses = dialogues.prepare_sources(self.root, TARGET, PERIOD, [])
        self.assertEqual(len(jobs), 2)
        self.assertEqual(statuses[source["id"]]["status"], "partial")
        self.assertEqual(json.loads((self.root / "project-dialogues/synthetic/git-scope.json").read_text()), git["scope"])

    def test_git_components_required_when_checking_published_coverage(self):
        source = {**SOURCE, "git": {"enabled": True}}
        self.assertFalse(dialogues.coverage_matches({"status": "complete"}, source, complete=True))
        components = {"codex": {"status": "complete"}, "git": {"status": "partial"}}
        self.assertFalse(dialogues.coverage_matches({"status": "complete", "components": components}, source, complete=True))
        components["git"]["status"] = "complete"
        self.assertTrue(dialogues.coverage_matches({"status": "complete", "components": components}, source, complete=True))

    def test_exit_one_retains_records_and_normalizes_diagnostics(self):
        value = {"records": [record()], "failures": [{"reason": "partial", "line": 9}],
                 "context_gaps": [{"thread": "synthetic"}]}
        process = CompletedProcess([], 1, stdout=json.dumps(value), stderr="synthetic warning")
        with patch.object(dialogues.subprocess, "run", return_value=process) as run:
            actual = dialogues.read_source(SOURCE, PERIOD, ["excluded"])
        self.assertEqual(actual["records"], value["records"])
        self.assertEqual(actual["failures"], [json.dumps(value["failures"][0], sort_keys=True)])
        self.assertEqual(actual["context_gaps"], [json.dumps(value["context_gaps"][0], sort_keys=True)])
        command = run.call_args.args[0]
        self.assertEqual(command[command.index("--exclude-thread") + 1], "excluded")
        self.assertEqual(command[command.index("--start") + 1], PERIOD["start"])
        self.assertEqual(command[command.index("--end") + 1], PERIOD["end"])

    def test_exit_one_without_failure_marks_partial_without_losing_records(self):
        for failures in (None, []):
            with self.subTest(failures=failures):
                value = {"records": [record()]}
                if failures is not None:
                    value["failures"] = failures
                process = CompletedProcess([], 1, stdout=json.dumps(value), stderr="")
                with patch.object(dialogues.subprocess, "run", return_value=process):
                    actual = dialogues.read_source(SOURCE, PERIOD, [])
                self.assertEqual(actual["records"], value["records"])
                self.assertEqual(actual["failures"], ["reader_exit_1"])
                self.assertEqual(actual["context_gaps"], [])

    def test_exit_one_records_reach_prepared_jobs_with_partial_status(self):
        process = CompletedProcess([], 1, stdout=json.dumps({"records": [record()]}), stderr="")
        with patch.object(dialogues.subprocess, "run", return_value=process), \
                patch.object(dialogues, "source_config", return_value=[SOURCE]):
            jobs, statuses = dialogues.prepare_sources(self.root, TARGET, PERIOD, [])
        self.assertEqual(len(jobs), 1)
        self.assertEqual(statuses["synthetic"]["status"], "partial")
        self.assertEqual(statuses["synthetic"]["record_count"], 1)


class BackfillTests(IsolatedTest):
    def test_output_rejects_the_retired_lifekernel_bucket(self):
        previous = Path.cwd()
        os.chdir(self.root)
        self.addCleanup(os.chdir, previous)
        argv = ["prepare_dialogue_backfill.py", "--start", "2026-08-30", "--end", "2026-09-05",
                "--output", str(self.root / ".lifekernel/test-backfill")]
        with patch.object(sys, "argv", argv), redirect_stderr(io.StringIO()), \
                self.assertRaises(SystemExit) as raised:
            backfill.main()
        self.assertEqual(raised.exception.code, 2)

    def test_one_scan_prepares_seven_days_without_trimming_snapshot(self):
        # Real orchestration + real collect main; only external data acquisition is mocked.
        previous = Path.cwd()
        os.chdir(self.root)
        self.addCleanup(os.chdir, previous)
        start = date(2026, 8, 30)
        rows = []
        for offset in range(7):
            day = start + timedelta(days=offset)
            begin, end = collect_day.day_window(day)
            rows.append(record(offset + 1, "完整日材料🧪" * 9000,
                               timestamp=begin.isoformat(), thread_id=f"thread-{offset}"))
            day_root = self.root / "tmp/periodic-review/daily_log" / f"{day:%Y/%m/%d}"
            run = day_root / "runs/synthetic-original"
            write_json(run / "manifest.json", {"period": {"start": begin.isoformat(), "end": end.isoformat()},
                                                "lark_account": IDENTITY.copy()})
            write_json(run / "raw/synthetic.json", {"ok": True})
            (run / "drafts").mkdir()
            (run / "drafts/synthetic.md").write_text("# 合成旧证据\n", encoding="utf-8")
            write_json(day_root / "latest.json", {"manifest": str(run / "manifest.json")})
        destination = self.root / "tmp/periodic-review/backfills/test-backfill"
        value = {"records": rows, "failures": [], "context_gaps": []}

        def collect_in_process(command, **kwargs):
            stream = io.StringIO()
            with patch.object(sys, "argv", command[1:]), redirect_stdout(stream):
                self.assertEqual(collect_day.main(), 0)
            return CompletedProcess(command, 0, stdout=stream.getvalue(), stderr="")

        argv = ["prepare_dialogue_backfill.py", "--start", start.isoformat(), "--end", TARGET.isoformat(),
                "--output", str(destination), "--exclude-thread", "synthetic-child"]
        with patch.object(sys, "argv", argv), redirect_stdout(io.StringIO()), \
                patch.dict(os.environ, {"CODEX_THREAD_ID": "synthetic-parent"}), \
                patch.object(backfill, "source_config", return_value=[SOURCE]), \
                patch.object(dialogues, "source_config", return_value=[SOURCE]), \
                patch.object(backfill, "read_source", return_value=value) as reader, \
                patch.object(dialogues, "read_source", side_effect=AssertionError("daily rescan forbidden")), \
                patch.object(collect_day, "periodic_report_account", return_value=("test-account", ACCOUNT)), \
                patch.object(collect_day, "verify_lark_identity", side_effect=AssertionError("live identity forbidden")), \
                patch.object(collect_day, "run_checked", side_effect=AssertionError("live Feishu forbidden")), \
                patch.object(backfill.subprocess, "run", side_effect=collect_in_process) as subprocess_run:
            backfill.main()
        reader.assert_called_once_with(SOURCE, {"start": "2026-08-30T08:05:00+08:00", "end": PERIOD["end"]},
                                       ["synthetic-child", "synthetic-parent"])
        self.assertEqual(subprocess_run.call_count, 7)
        snapshot = json.loads((destination / "snapshot/synthetic.json").read_text())
        self.assertEqual(snapshot["data"], value)
        summary = json.loads((destination / "backfill.json").read_text())
        self.assertEqual(len(summary["days"]), 7)
        for item, original in zip(summary["days"], rows):
            context = json.loads(Path(item["context"]).read_text())
            records_path = Path(context["staging"]) / "project-dialogues/synthetic/records.jsonl"
            self.assertEqual(json.loads(records_path.read_text()), original)
            self.assertGreater(len(context["extraction_jobs"]), 1)
            self.assertTrue(all(j["job_id"].startswith(f"synthetic-{item['date']}-dialogue-")
                                for j in context["extraction_jobs"]))
            primary = [r for job in context["extraction_jobs"]
                       for r in dialogues.job_records(job, include_text=True) if not r.get("background")]
            self.assertEqual("".join(r["text"] for r in primary), original["text"])


if __name__ == "__main__":
    unittest.main()

"""Synthetic dialogue/transaction tests; never read real Codex or Lark data."""
from __future__ import annotations

import copy
import io
import json
import os
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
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
        temporary = tempfile.TemporaryDirectory(prefix="dialogue-unit-")
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name).resolve()
        # Any accidental collection is a test failure, not a real subprocess.
        self.addCleanup(patch.stopall)
        patch("subprocess.run", side_effect=AssertionError("external collection forbidden")).start()


class BatchTests(IsolatedTest):
    def batches(self, records):
        jobs = dialogues.make_batches(records, SOURCE["id"], PERIOD, self.root)
        return jobs, [json.loads(Path(job["input_path"]).read_text()) for job in jobs]

    def test_utf8_fragments_are_lossless_and_bounded_by_48_kib(self):
        text = "a" + "蓝🧪藻" * 13000
        jobs, batches = self.batches([record(text=text)])
        fragments = [r for batch in batches for r in batch["records"]]
        self.assertGreater(len(jobs), 2)
        self.assertEqual("".join(r["text"] for r in fragments), text)
        self.assertEqual([r["fragment"] for r in fragments], list(range(1, len(fragments) + 1)))
        for batch in batches:
            self.assertLessEqual(sum(len(r["text"].encode()) for r in batch["records"]), 48 * 1024)
        for fragment in fragments:
            self.assertEqual(fragment["record_id"], "record-1")
            self.assertEqual(fragment["origin"], record()["origin"])
            self.assertEqual(fragment["fragments"], len(fragments))

    def test_exact_capacity_then_next_record_creates_new_batch(self):
        _, batches = self.batches([record(text="中" * (48 * 1024 // 3)), record(2, "尾")])
        self.assertEqual(len(batches), 2)
        self.assertEqual(len(batches[0]["records"][0]["text"].encode()), 48 * 1024)
        background = batches[1]["background"]
        self.assertTrue(background[0]["background"])
        self.assertTrue(background[0]["context_truncated"])
        self.assertLessEqual(sum(len(r["text"].encode()) for r in background), 8 * 1024)
        self.assertEqual(background[0]["text"], "中" * (8 * 1024 // 3))

    def test_call_association_prioritizes_out_of_window_call(self):
        call = record(1, "调用参数🧪" * 3000, kind="tool_call", call_id="call-1", background=True,
                      timestamp="2026-09-05T08:04:59+08:00")
        result = record(2, "成功", kind="tool_result", call_id="call-1")
        _, batches = self.batches([call, result])
        self.assertEqual([r["record_id"] for r in batches[0]["records"]], ["record-2"])
        context = batches[0]["background"]
        self.assertEqual(context[0]["call_id"], result["call_id"])
        self.assertEqual(context[0]["record_id"], call["record_id"])
        self.assertTrue(context[0]["context_truncated"])
        self.assertLessEqual(len(context[0]["text"].encode()), 8 * 1024)

    def test_call_in_primary_is_not_duplicated_as_background(self):
        _, batches = self.batches([record(kind="tool_call", call_id="call-1"),
                                   record(2, kind="tool_result", call_id="call-1")])
        self.assertEqual(len(batches), 1)
        self.assertEqual(batches[0]["background"], [])

    def test_threads_do_not_share_primary_or_history(self):
        _, batches = self.batches([record(2, thread_id="b"), record(1, thread_id="a")])
        self.assertEqual(len(batches), 2)
        self.assertEqual(batches[0]["records"][0]["thread_id"], "a")
        self.assertEqual(batches[1]["background"], [])

    def test_empty_input_and_empty_text(self):
        self.assertEqual(self.batches([]), ([], []))
        _, batches = self.batches([record(text="")])
        self.assertEqual(batches[0]["records"][0]["text"], "")
        with self.assertRaises(ValueError):
            list(dialogues.split_text("中", 2))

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
            "status": "partial", "record_count": 1, "batch_count": 1,
            "failures": ["reader_timeout"], "context_gaps": ["缺上下文"],
        })


class EventTests(IsolatedTest):
    def setUp(self):
        super().setUp()
        records = [record(), record(2, "工具实际输出", kind="tool_result")]
        self.job = dialogues.make_batches(records, SOURCE["id"], PERIOD, self.root)[0]
        self.batch = json.loads(Path(self.job["input_path"]).read_text())
        self.batch["background"] = [record(3, "背景", background=True)]
        write_json(Path(self.job["input_path"]), self.batch)

    def test_valid_statement_and_tool_observation(self):
        expected = output(self.job, [event(), event(actor="tool", kind="result", record_ids=["record-2"],
                                                   evidence_level="observed_tool_result")])
        self.assertEqual(dialogues.validate_events(self.job), expected)

    def test_duplicate_record_ids_are_rejected(self):
        output(self.job, [event(record_ids=["record-1", "record-1"])])
        with self.assertRaises(ValueError):
            dialogues.validate_events(self.job)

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
                self.batch["records"][0]["timestamp"] = time
                write_json(Path(self.job["input_path"]), self.batch)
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


class TransactionTests(IsolatedTest):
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
        for key in ("input_path", "output_path"):
            altered = copy.deepcopy(self.context)
            altered["extraction_jobs"][0][key] = str(self.root / "outside.json")
            write_json(path, altered)
            with self.subTest(key=key), self.assertRaisesRegex(ValueError, "escapes"):
                seal_day.load_context(path)
        altered = {**self.context, "work_context": str(self.root / "different.json")}
        write_json(path, altered)
        with self.assertRaisesRegex(ValueError, "path mismatch"):
            seal_day.load_context(path)

    def test_pending_refuses_to_freeze_or_update_latest(self):
        output(self.job)  # An output file alone is not acceptance.
        with self.assertRaisesRegex(ValueError, "not accepted"):
            seal_day.seal(self.context)
        self.assertTrue(self.staging.exists())
        self.assertFalse((self.day / "latest.json").exists())
        self.assertFalse((self.staging / "manifest.json").exists())
        self.assertFalse((self.staging / "project-dialogues/synthetic/drafts").exists())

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
        calls = (self.collect.call_count, self.reader.call_count, self.verify.call_count)
        code, resumed = self.invoke("--resume-only")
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

    def test_snapshot_reuse_preserves_complete_records_and_lossless_primary_fragments(self):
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
                text = "".join(r["text"] for j in jobs
                               for r in json.loads(Path(j["input_path"]).read_text())["records"])
                self.assertEqual(text, saved["data"]["records"][0]["text"])
                self.assertEqual(statuses["synthetic"]["record_count"], 1)
                self.assertEqual((directory / "synthetic.json").read_bytes(), snapshot_bytes)


class ReaderExitTests(IsolatedTest):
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
            day_root = self.root / "feishu/logs/evidence/daily" / f"{day:%Y/%m}" / day.isoformat()
            run = day_root / "runs/synthetic-original"
            write_json(run / "manifest.json", {"period": {"start": begin.isoformat(), "end": end.isoformat()},
                                                "lark_account": IDENTITY.copy()})
            write_json(run / "raw/synthetic.json", {"ok": True})
            (run / "drafts").mkdir()
            (run / "drafts/synthetic.md").write_text("# 合成旧证据\n", encoding="utf-8")
            write_json(day_root / "latest.json", {"manifest": str(run / "manifest.json")})
        destination = self.root / ".lifekernel/test-backfill"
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
            primary = [r for job in context["extraction_jobs"]
                       for r in json.loads(Path(job["input_path"]).read_text())["records"]]
            self.assertEqual("".join(r["text"] for r in primary), original["text"])


if __name__ == "__main__":
    unittest.main()

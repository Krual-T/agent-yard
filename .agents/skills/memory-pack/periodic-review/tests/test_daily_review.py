from datetime import date, datetime
import json
import io
from pathlib import Path
from subprocess import CompletedProcess
import sys
import tempfile
import unittest
import yaml
from unittest.mock import patch

SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"
sys.path.insert(0, str(SCRIPTS))
import daily_review as review
from report_common import TIMEZONE, day_output_paths, day_window, reflection_path, relative_resource, write_json


class DailyReviewTests(unittest.TestCase):
    def setUp(self):
        # These fixtures exercise the review lifecycle with a Feishu-only run;
        # the live rollout configuration must not change their source contract.
        sources = patch("project_dialogues.source_config", return_value=[])
        sources.start()
        self.addCleanup(sources.stop)
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.project = Path(self.temp.name)
        self.bundle = self.project / "reports"
        self.target = date(2026, 10, 2)
        self.directory = review.review_dir(self.bundle, self.target)
        self.directory.mkdir(parents=True)
        self.run = self.directory.parent / "runs/fixture"
        self.run.mkdir(parents=True)
        source = self.run / "draft.md"
        source.write_text("A collected event")
        start, end = day_window(self.target)
        self.period = {"start": start.isoformat(), "end": end.isoformat()}
        self.evidence = {"run_id": "fixture", "date": self.target.isoformat(), "status": "complete",
                         "period": self.period, "draft_sources": [{"id": "event", "path": str(source)}]}
        write_json(self.run / "manifest.json", self.evidence)
        write_json(self.directory.parent / "latest.json", {"manifest": str(self.run / "manifest.json")})
        (self.directory / "brief.md").write_text("Evidence and one question to discuss")
        clock = patch.object(review, "now_local", return_value=datetime(2026, 10, 3, 0, 1, tzinfo=TIMEZONE))
        clock.start()
        self.addCleanup(clock.stop)
        self.account = {"lark_profile": "work-report", "app_id": "fixture-app", "open_id": "ou_owner",
                        "display_name": "汤少坤"}

    def prepare(self):
        return review.prepare_review(self.project, self.bundle, self.target)

    def sources_for_run(self, run: Path):
        # A real new collection snapshots its sources into its own immutable run.
        run.mkdir(parents=True, exist_ok=True)
        sources = []
        for source in self.evidence["draft_sources"]:
            destination = run / Path(source["path"]).name
            destination.write_bytes(Path(source["path"]).read_bytes())
            sources.append({**source, "path": str(destination)})
        return sources

    def close(self):
        reflection = reflection_path(self.bundle, self.target)
        reflection.parent.mkdir(parents=True, exist_ok=True)
        reflection.write_text("---\ntype: Note\ntitle: 本人复盘补充\nstatus: draft\n---\n"
                              "本人说今天很满足，明确可以写了。来源：conversation://fixture/review")
        return review.finish_review(self.project, self.bundle, self.target, "conversation://fixture/review")

    def wiki_document(self, *, status="draft", closed=False):
        document = day_output_paths(self.bundle, self.target)[0].with_name("review.md")
        document.parent.mkdir(parents=True, exist_ok=True)
        source = self.project / "wiki/projects/experience.md"
        source.parent.mkdir(parents=True, exist_ok=True)
        source.write_text("---\ntype: Note\n---\nA prior decision and its observed result.\n")
        resource = relative_resource(source, document)
        sources = [{"id": "experience", "resource": resource}]
        body = f"# Review\nA change and a tentative explanation. [Experience]({resource})\n"
        if closed:
            sources.append({"id": "user", "resource": "conversation://fixture/review"})
            body += "The user closes this review. [User](conversation://fixture/review)\n"
        metadata = {"type": "Note", "title": "Wiki review", "description": "A change to understand",
                    "status": status, "sources": sources}
        document.write_text("---\n" + yaml.safe_dump(metadata) + "---\n" + body)
        return document

    def test_wiki_review_resumes_and_publishes_without_collected_evidence(self):
        document = self.wiki_document()
        with patch.object(review, "select_latest", side_effect=AssertionError("must not select raw evidence")), \
             patch.object(review, "load_evidence", side_effect=AssertionError("must not read raw evidence")), \
             patch.object(review, "read_brief", side_effect=AssertionError("must not require a brief")):
            state = review.prepare_review(self.project, self.bundle, self.target, document=document)
            self.assertEqual(state["coverage"], "selected")
            self.assertNotIn("evidence_run", state)
            self.assertEqual(review.prepare_review(self.project, self.bundle, self.target, document=document), state)
            context = review.compilation_context(self.project, self.bundle, self.target)
            self.assertEqual(context["document"], str(document.relative_to(self.project)))
            self.assertEqual(context["phase"], "awaiting_user")
            with self.assertRaisesRegex(ValueError, "closes"):
                review.mark_completed(self.bundle, self.target)
            with self.assertRaisesRegex(ValueError, "closing conversation"):
                review.finish_review(self.project, self.bundle, self.target, "conversation://fixture/review")
            self.wiki_document(closed=True)
            review.finish_review(self.project, self.bundle, self.target, "conversation://fixture/review")
            with self.assertRaisesRegex(ValueError, "stable"):
                review.mark_completed(self.bundle, self.target)
            self.wiki_document(status="stable", closed=True)
            args = ["daily_review", "publish", "--date", str(self.target), "--bundle", str(self.bundle)]
            with patch.object(sys, "argv", args), patch("sys.stdout", new_callable=io.StringIO):
                self.assertEqual(review.main(), 0)
            context = review.compilation_context(self.project, self.bundle, self.target)
            self.assertEqual(context["phase"], "completed")
            self.assertTrue(document.is_file())
            self.assertFalse(any(path.exists() for path in day_output_paths(self.bundle, self.target)))

    def test_wiki_notification_reuses_daily_idempotency_without_raw_reads(self):
        review.prepare_review(self.project, self.bundle, self.target, document=self.wiki_document())
        response = CompletedProcess([], 0, json.dumps({"data": {"message_id": "om_wiki"}}), "")
        with patch.object(review, "load_evidence", side_effect=AssertionError("no raw evidence")), \
             patch("collect_day.periodic_report_account", return_value=("work", self.account)), \
             patch("collect_day.verify_lark_identity"), \
             patch.object(review.subprocess, "run", return_value=response) as send:
            preview = review.notify_review(self.project, self.bundle, self.target, dry_run=True)
            send.assert_not_called()
            self.assertIn("Wiki", preview["command"][preview["command"].index("--text") + 1])
            review.notify_review(self.project, self.bundle, self.target)
            self.assertTrue(review.notify_review(self.project, self.bundle, self.target)["already_sent"])
            send.assert_called_once()
            command = send.call_args.args[0]
            self.assertEqual(command[command.index("--idempotency-key") + 1], "lk-review-2026-10-02")

    def test_wiki_document_must_match_the_day_and_have_valid_sources(self):
        document = self.wiki_document()
        with self.assertRaisesRegex(ValueError, "this day's"):
            review.prepare_review(self.project, self.bundle, self.target, document=document.with_name("other.md"))
        self.wiki_document(status="stable")
        with self.assertRaisesRegex(ValueError, "draft"):
            review.prepare_review(self.project, self.bundle, self.target, document=document)
        self.wiki_document()
        (self.project / "wiki/projects/experience.md").unlink()
        with self.assertRaisesRegex(ValueError, "missing local source"):
            review.prepare_review(self.project, self.bundle, self.target, document=document)
        self.assertIsNone(review.read_review(self.bundle, self.target))

    def test_wiki_ready_preserves_existing_legacy_binding(self):
        original = self.prepare()
        result = review.prepare_review(self.project, self.bundle, self.target, document=self.wiki_document())
        self.assertEqual(result, original)
        self.assertEqual(result["evidence_run"], "fixture")
        self.assertNotIn("document", result)

    def test_default_cli_plan_selects_latest_closed_day_without_backlog_scan(self):
        self.prepare()
        current = datetime(2026, 11, 5, 12, 0, tzinfo=TIMEZONE)
        args = ["daily_review", "plan", "--bundle", str(self.bundle)]
        with patch.object(review, "now_local", return_value=current), \
             patch("list_due_periods.due_days", side_effect=AssertionError("must not scan backlog")), \
             patch.object(sys, "argv", args), patch("sys.stdout", new_callable=io.StringIO) as output:
            self.assertEqual(review.main(), 0)
        plan = json.loads(output.getvalue())
        self.assertEqual(plan["target"], "2026-11-04")
        self.assertEqual(plan["prepare"], ["2026-11-04"])
        self.assertEqual(plan["awaiting_user"], [])
        self.assertTrue(plan["document"].endswith("2026-11-04/review.md"))

    def test_preparation_requires_closed_window_and_does_not_publish(self):
        with patch.object(review, "now_local", return_value=datetime(2026, 10, 2, 23, 29, tzinfo=TIMEZONE)):
            with self.assertRaisesRegex(ValueError, "closed"):
                self.prepare()
        self.assertEqual(self.prepare()["state"], "awaiting_user")
        self.assertFalse(any(path.exists() for path in day_output_paths(self.bundle, self.target)))
        self.assertTrue(review.publication_errors(self.bundle, self.target, self.period, [], facts=True))

    def test_preparation_is_idempotent_and_pins_evidence(self):
        state = self.prepare()
        write_json(self.directory.parent / "latest.json", {"manifest": "some-newer-run"})
        self.assertEqual(self.prepare(), state)
        self.assertEqual(review.compilation_context(self.project, self.bundle, self.target)["run_id"], "fixture")

    def test_closed_reflection_adds_source_without_rewriting_sealed_evidence(self):
        self.prepare()
        with self.assertRaises(ValueError):
            review.finish_review(self.project, self.bundle, self.target, "conversation://fixture/review")
        self.close()
        context = review.compilation_context(self.project, self.bundle, self.target)
        self.assertEqual(context["phase"], "ready_to_write")
        self.assertEqual(context["draft_sources"][-1]["id"], "personal-reflection")
        self.assertEqual(json.loads((self.run / "manifest.json").read_text()), self.evidence)
        profile = {**self.period, "evidence_run": "fixture"}
        self.assertEqual(review.publication_errors(self.bundle, self.target, profile, context["draft_sources"], facts=True), [])
        self.assertTrue(review.publication_errors(self.bundle, self.target, profile, [], facts=True))
        self.assertTrue(review.publication_errors(self.bundle, self.target,
                        {**profile, "evidence_run": "different"}, context["draft_sources"], facts=True))

    def test_notification_is_once_per_day_from_bot_to_owner(self):
        self.prepare()
        response = CompletedProcess([], 0, json.dumps({"data": {"message_id": "om_fixture"}}), "")
        with patch("collect_day.periodic_report_account", return_value=("work", self.account)), \
             patch("collect_day.verify_lark_identity") as verify, \
             patch.object(review.subprocess, "run", return_value=response) as send:
            preview = review.notify_review(self.project, self.bundle, self.target, dry_run=True)
            send.assert_not_called()
            self.assertFalse(preview["sent"])
            review.notify_review(self.project, self.bundle, self.target)
            self.assertTrue(review.notify_review(self.project, self.bundle, self.target)["already_sent"])
            send.assert_called_once()
            verify.assert_called_once_with(self.project / "feishu/身份/accounts.yaml", "work-report")
            cmd = send.call_args.args[0]
            self.assertEqual(cmd[cmd.index("--as") + 1], "bot")
            self.assertEqual(cmd[cmd.index("--user-id") + 1], "ou_owner")
            self.assertEqual(cmd[cmd.index("--idempotency-key") + 1], "lk-review-2026-10-02")

    def test_failed_notification_remains_retryable(self):
        self.prepare()
        with patch("collect_day.periodic_report_account", return_value=("work", self.account)), \
             patch("collect_day.verify_lark_identity"), \
             patch.object(review.subprocess, "run", return_value=CompletedProcess([], 1, "", "failure")):
            with self.assertRaisesRegex(ValueError, "unsent"):
                review.notify_review(self.project, self.bundle, self.target)
        self.assertIsNone(review.read_review(self.bundle, self.target)["notification"])

    def test_pending_day_does_not_block_tomorrows_preparation(self):
        self.prepare()
        now = datetime(2026, 10, 3, 23, 31, tzinfo=TIMEZONE)
        plan = review.review_plan(self.bundle, now)
        self.assertEqual(plan["prepare"], ["2026-10-03"])
        self.assertEqual(plan["awaiting_user"], [{"date": "2026-10-02", "notified": False}])
        self.close()
        plan = review.review_plan(self.bundle, now)
        self.assertEqual(plan["ready_to_write"], ["2026-10-02"])
        self.assertEqual(plan["prepare"], ["2026-10-03"])

    def test_completion_requires_conversation_and_legacy_is_unchanged(self):
        self.prepare()
        with self.assertRaises(ValueError):
            review.mark_completed(self.bundle, self.target)
        self.close()
        review.mark_completed(self.bundle, self.target)
        self.assertEqual(review.read_review(self.bundle, self.target)["state"], "completed")
        self.assertEqual(review.publication_errors(self.bundle, date(2026, 10, 1), {}, [], facts=True), [])

    def test_actual_finalizer_blocks_before_dialogue_and_publishes_after_closure(self):
        from finalize_period import main as finalize
        from list_due_periods import is_complete_fact
        from prepare_period import inspect_fact
        from report_common import relative_resource
        self.prepare()
        facts, analysis = day_output_paths(self.bundle, self.target)
        facts.parent.mkdir(parents=True)
        event = relative_resource(self.run / "draft.md", facts)
        reflection = relative_resource(reflection_path(self.bundle, self.target), facts)
        metadata = {"generated": {"by": "test", "at": "2026-10-03T00:02:00+08:00"},
                    "status": "stable", "x-lifekernel": {"period": "day", "period_id": "2026-10-02",
                    **self.period, "coverage": "complete", "profile": "periodic-review/v2"}}
        fact_meta = {**metadata, "type": "Daily Fact Record", "title": "Test facts",
                     "sources": [{"id": "event", "resource": event},
                                 {"id": "personal-reflection", "resource": reflection}],
                     "x-lifekernel": {**metadata["x-lifekernel"], "evidence_run": "fixture"}}
        facts.write_text("---\n" + yaml.safe_dump(fact_meta, allow_unicode=True) + "---\n"
                         f"# Facts\n## 主题: 经历\n### 时间线\n发生事件。[来源]({event})\n"
                         f"### 当前状态\n本人满意。[本人回述]({reflection})\n## 数据覆盖与缺口\n无。\n")
        analysis_meta = {**metadata, "type": "Daily Analysis", "title": "Test reflection",
                         "sources": [{"id": "period-facts", "resource": "facts.md"}]}
        analysis.write_text("---\n" + yaml.safe_dump(analysis_meta, allow_unicode=True) + "---\n"
                            "# Reflection\n本人表达满意。[事实](facts.md)\n")
        args = ["finalize", "--facts", str(facts), "--analysis", str(analysis), "--bundle", str(self.bundle)]
        with patch.object(sys, "argv", args), patch("sys.stdout", new_callable=io.StringIO):
            self.assertEqual(finalize(), 1)
        self.assertFalse(analysis.with_name("visual.html").exists())
        self.close()
        self.assertFalse(is_complete_fact(facts, "day"))
        self.assertEqual(review.review_plan(self.bundle)["ready_to_write"], ["2026-10-02"])
        with self.assertRaisesRegex(ValueError, "finalization"):
            inspect_fact(facts, self.project, self.bundle, "Daily Fact Record", "day", analysis)
        with patch.object(sys, "argv", args), patch("sys.stdout", new_callable=io.StringIO):
            self.assertEqual(finalize(), 0)
        self.assertTrue(analysis.with_name("visual.html").is_file())
        self.assertEqual(review.read_review(self.bundle, self.target)["state"], "completed")
        self.assertTrue(is_complete_fact(facts, "day"))

        # Activating an additional source must leave the old sealed report valid,
        # while the due scanner correctly keeps its missing coverage outstanding.
        from validate_bundle import validate_bundle
        with patch("project_dialogues.source_config", return_value=[{"id": "codex-new"}]):
            self.assertEqual(validate_bundle(self.bundle)[0], [])
            self.assertFalse(is_complete_fact(facts, "day"))
            write_json(self.run / "manifest.json", {**self.evidence, "required_sources": ["codex-new"]})
            self.assertTrue(validate_bundle(self.bundle)[0])

    def test_partial_repair_preserves_dialogue_and_does_not_reinvite(self):
        self.evidence["status"] = "partial"
        write_json(self.run / "manifest.json", self.evidence)
        self.prepare()
        with self.assertRaisesRegex(ValueError, "new, complete"):
            review.refresh_evidence(self.project, self.bundle, self.target)
        self.close()
        review.mark_completed(self.bundle, self.target)
        self.assertEqual(review.review_plan(self.bundle)["partial_reports"], ["2026-10-02"])
        with self.assertRaisesRegex(ValueError, "new, complete"):
            review.refresh_evidence(self.project, self.bundle, self.target)
        repaired = self.run.parent / "repaired/manifest.json"
        write_json(repaired, {**self.evidence, "run_id": "repaired", "status": "complete",
                             "draft_sources": self.sources_for_run(repaired.parent)})
        write_json(self.directory.parent / "latest.json", {"manifest": str(repaired)})
        original = review.read_review(self.bundle, self.target)
        original["notification"] = {"message_id": "om_already_sent"}
        review.save_review(self.directory, original)
        state = review.refresh_evidence(self.project, self.bundle, self.target)
        self.assertEqual(state["state"], "ready_to_write")
        self.assertEqual(state["evidence_run"], "repaired")
        for key in ("closed_at", "conversation", "reflection", "notification"):
            self.assertEqual(state[key], original[key])
        self.assertEqual(review.compilation_context(self.project, self.bundle, self.target)["draft_sources"][-1]["id"], "personal-reflection")

    def test_waiting_review_can_add_evidence_without_closing_or_reinviting(self):
        original = self.prepare()
        original["notification"] = {"message_id": "om_already_sent"}
        review.save_review(self.directory, original)
        dialogue = self.directory / "dialogue.md"
        dialogue.write_text("本人补充尚未聊完")
        expanded = self.run.parent / "expanded/manifest.json"
        sources = self.sources_for_run(expanded.parent)
        added = {"id": "codex", "path": str(expanded.parent / "draft.md")}
        write_json(expanded, {**self.evidence, "run_id": "expanded",
                             "draft_sources": [*sources, added]})
        write_json(self.directory.parent / "latest.json", {"manifest": str(expanded)})
        state = review.refresh_evidence(self.project, self.bundle, self.target)
        self.assertEqual(state["state"], "awaiting_user")
        self.assertNotIn("closed_at", state)
        self.assertEqual(state["notification"], original["notification"])
        self.assertEqual(dialogue.read_text(), "本人补充尚未聊完")
        self.assertEqual(json.loads((self.run / "manifest.json").read_text()), self.evidence)
        actual = review.compilation_context(self.project, self.bundle, self.target)["draft_sources"][-1]
        self.assertEqual(actual["id"], added["id"])
        self.assertEqual((self.project / actual["path"]).resolve(), Path(added["path"]).resolve())
        self.assertTrue(review.notify_review(self.project, self.bundle, self.target)["already_sent"])
        self.assertTrue(review.publication_errors(self.bundle, self.target, self.period, [], facts=True))

    def test_closed_complete_review_can_repair_a_new_required_component(self):
        old_status = {"project": {"status": "complete", "components": {"codex": {"status": "complete"}}}}
        self.evidence["source_status"] = old_status
        write_json(self.run / "manifest.json", self.evidence)
        self.prepare()
        self.close()
        review.mark_completed(self.bundle, self.target)
        original = review.read_review(self.bundle, self.target)
        original["notification"] = {"message_id": "om_already_sent"}
        review.save_review(self.directory, original)
        reflection = reflection_path(self.bundle, self.target).read_bytes()
        sealed = (self.run / "manifest.json").read_bytes()
        repaired = self.run.parent / "repaired/manifest.json"
        sources = self.sources_for_run(repaired.parent)
        required = [{"id": "project", "git": {"enabled": True}}]
        write_json(self.directory.parent / "latest.json", {"manifest": str(repaired)})
        evidence = {**self.evidence, "run_id": "repaired", "draft_sources": sources}
        with patch("project_dialogues.source_config", return_value=required):
            # A complete label under the former contract cannot stand in for Git.
            write_json(repaired, evidence)
            with self.assertRaisesRegex(ValueError, "new, complete"):
                review.refresh_evidence(self.project, self.bundle, self.target)
            self.assertEqual(review.read_review(self.bundle, self.target), original)
            complete = {"project": {"status": "complete", "components": {
                "codex": {"status": "complete"}, "git": {"status": "complete"}}}}
            write_json(repaired, {**evidence, "source_status": complete})
            state = review.refresh_evidence(self.project, self.bundle, self.target)
        self.assertEqual(state["state"], "ready_to_write")
        self.assertEqual(state["evidence_run"], "repaired")
        for key in ("closed_at", "conversation", "reflection", "notification"):
            self.assertEqual(state[key], original[key])
        self.assertEqual(reflection_path(self.bundle, self.target).read_bytes(), reflection)
        self.assertEqual((self.run / "manifest.json").read_bytes(), sealed)

    def test_closed_complete_review_rejects_refresh_without_coverage_debt(self):
        self.prepare()
        self.close()
        review.mark_completed(self.bundle, self.target)
        original = review.read_review(self.bundle, self.target)
        with self.assertRaisesRegex(ValueError, "only a partial reflection"):
            review.refresh_evidence(self.project, self.bundle, self.target)
        self.assertEqual(review.read_review(self.bundle, self.target), original)

    def test_waiting_refresh_rejects_lost_sources_or_changed_identity(self):
        original = self.prepare()
        expanded = self.run.parent / "expanded/manifest.json"
        sources = self.sources_for_run(expanded.parent)
        write_json(self.directory.parent / "latest.json", {"manifest": str(expanded)})
        for changes, error in [({"draft_sources": []}, "existing sources"),
                               ({"lark_profile": "different-account"}, "identity"),
                               ({"status": "partial"}, "new, complete")]:
            with self.subTest(changes=changes):
                write_json(expanded, {**self.evidence, "run_id": "expanded", "draft_sources": sources, **changes})
                with self.assertRaisesRegex(ValueError, error):
                    review.refresh_evidence(self.project, self.bundle, self.target)
                self.assertEqual(review.read_review(self.bundle, self.target), original)


if __name__ == "__main__":
    unittest.main()

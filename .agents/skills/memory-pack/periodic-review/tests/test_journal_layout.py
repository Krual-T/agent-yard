"""Migration contracts: old handoffs, generic sources and short dates."""
from datetime import date
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

import yaml

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import daily_review
import daily_storage
import report_common
from fake_storage import install_storage
from list_due_periods import complete_day_dates, expected_fact_window
from validate_bundle import validate_bundle, validate_concept
sys.path.insert(0, str(Path(__file__).resolve().parents[5] / "scripts"))
from migrate_wiki_layout import normalize_review_documents, mapped_path, relocate


class JournalLayoutTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.project = Path(self.temp.name)
        self.bundle = self.project / "wiki/journal"
        self.day = date(2026, 11, 23)
        self.storage = install_storage(self)

    def note(self, target=None, *, status="draft"):
        target = target or self.day
        path = report_common.day_output_paths(self.bundle, target)[0].with_name("review.md")
        path.parent.mkdir(parents=True, exist_ok=True)
        resource = "s3://lifekernel/data/wiki/papers/example.pdf?versionId=original"
        data = {"type": "Note", "title": "Review", "description": "Observed changes", "status": status,
                "generated": {"by": "agent:fixture"},
                "sources": [{"resource": resource}, {"resource": "conversation://fixture/closed"}]}
        path.write_text("---\n" + yaml.safe_dump(data) + "---\n"
                        f"Personal additions. [Original]({resource}) [Closing](conversation://fixture/closed)\n")
        return path

    def test_short_dates_and_raw_evidence_are_separate(self):
        for target in (self.day, date(2026, 12, 1), date(2028, 2, 29)):
            with self.subTest(target=target):
                facts, _ = report_common.day_output_paths(self.bundle, target)
                self.assertEqual(facts.relative_to(self.project).as_posix(), f"wiki/journal/days/{target:%Y/%m/%d}/facts.md")
                self.assertEqual(report_common.daily_evidence_dir(self.bundle, target),
                                 self.project / daily_storage.LOCAL_ROOT / f"{target:%Y/%m/%d}")
                self.assertEqual(expected_fact_window(facts, "day"), report_common.day_window(target))
        scratch = self.project / "scratch"
        self.assertEqual(report_common.daily_evidence_dir(scratch, self.day),
                         scratch / "evidence/daily/2026/11/2026-11-23")

    def test_old_relative_and_worktree_paths_relocate_without_storage(self):
        expected = self.note()
        with patch.object(daily_storage, "storage_client", side_effect=AssertionError("path resolution is local")):
            for pointer in ("wiki/logs/days/2026/11/2026-11-23/review.md",
                            "/old/worktree/wiki/logs/days/2026/11/2026-11-23/review.md",
                            "/old/worktree/wiki/journal/days/2026/11/23/review.md",
                            "feishu/logs/days/2026/11/2026-11-23/review.md"):
                self.assertEqual(report_common.resolve_stored_path(self.project, pointer), expected)
        with self.assertRaises(ValueError):
            report_common.resolve_stored_path(self.project, "wiki/logs/days/2026/10/2026-11-23/review.md")

    def test_old_handoff_show_finish_publish_preserve_receipt_and_personal_text(self):
        path = self.note()
        with patch("validate_bundle.stat_archived_resources"):
            state = daily_review.prepare_review(self.project, self.bundle, self.day, document=path)
            state["document"] = "/old/worktree/wiki/logs/days/2026/11/2026-11-23/review.md"
            state["notification"] = {"message_id": "already-sent"}
            directory = daily_review.review_dir(self.bundle, self.day)
            daily_review.save_review(directory, state)
            current = daily_review.compilation_context(self.project, self.bundle, self.day)
            self.assertEqual(current["document"], "wiki/journal/days/2026/11/23/review.md")
            closed = daily_review.finish_review(self.project, self.bundle, self.day, "conversation://fixture/closed")
            self.assertEqual(closed["document"], current["document"])
            path.write_text(path.read_text().replace("status: draft", "status: stable"))
            daily_review.mark_completed(self.bundle, self.day)
        result = daily_review.read_review(self.bundle, self.day)
        self.assertEqual(result["state"], "completed")
        self.assertEqual(result["notification"], {"message_id": "already-sent"})
        self.assertIn("Personal additions", path.read_text())

    def test_generic_object_checks_do_not_enter_sealed_run_parser(self):
        path = self.note()
        with patch("validate_bundle.archived_source_path", side_effect=AssertionError("not a sealed report")), \
             patch("validate_bundle.stat_archived_resources") as stat:
            errors, _ = validate_concept(path, self.bundle)
            self.assertEqual(errors, [])
            stat.assert_called_once()
            stat.reset_mock()
            errors, _ = validate_bundle(self.bundle)
            self.assertEqual(errors, [])
            stat.assert_called_once()
        with patch("validate_bundle.stat_archived_resources", side_effect=daily_storage.StorageError("read failed")):
            errors, _ = validate_concept(path, self.bundle)
            self.assertTrue(any("read failed" in e for e in errors))
        # The same source under a sealed profile must still satisfy archive/run constraints.
        text = path.read_text().replace("---\ntype:", "---\nx-lifekernel: {period: day}\ntype:")
        # yaml.safe_dump orders keys, so add directly inside the existing frontmatter.
        if "x-lifekernel" not in text:
            text = text.replace("---\n", "---\nx-lifekernel: {period: day}\n", 1)
        path.write_text(text)
        with patch("validate_bundle.stat_archived_resources"):
            errors, _ = validate_concept(path, self.bundle)
        self.assertTrue(any("invalid archived source" in e for e in errors))

    def test_completed_date_discovery_uses_year_and_month(self):
        for target in (date(2026, 12, 1), date(2028, 2, 29)):
            path = report_common.day_output_paths(self.bundle, target)[0]
            path.parent.mkdir(parents=True)
            path.write_text("---\ntype: Daily Fact Record\nstatus: stable\nx-lifekernel: {period: day, coverage: complete}\n---\n")
        with patch("list_due_periods.is_complete_fact", return_value=True):
            self.assertEqual(complete_day_dates(self.bundle), [date(2026, 12, 1), date(2028, 2, 29)])

    def test_rollback_normalizes_only_current_document_and_preserves_all_three_states(self):
        for day, phase in ((21, "awaiting_user"), (22, "ready_to_write"), (23, "completed")):
            target = date(2026, 11, day)
            path = self.note(target)
            old = mapped_path(path.relative_to(self.project).as_posix(), {}, reverse=True)
            destination = self.project / old
            destination.parent.mkdir(parents=True, exist_ok=True)
            path.rename(destination)
            state = {"state": phase, "document": path.relative_to(self.project).as_posix(),
                     "personal": "latest additions", "notification": {"message_id": "sent-once"}}
            daily_review.save_review(daily_review.review_dir(self.bundle, target), state)
        saved_versions = dict(self.storage.current)
        preview = normalize_review_documents(self.project, reverse=True)
        self.assertEqual(preview["review_pointers"], 3)
        self.assertEqual(self.storage.current, saved_versions)
        def old_evidence_root(bundle):
            return (bundle.parent.parent / daily_storage.LOCAL_ROOT
                    if bundle.name == "logs" and bundle.parent.name == "wiki"
                    else bundle / "evidence/daily")
        # Exercise the operation after restoring the pre-migration root helper.
        with patch.object(report_common, "daily_evidence_root", side_effect=old_evidence_root):
            normalized = normalize_review_documents(self.project, reverse=True, apply=True)
        self.assertEqual(normalized["review_pointers"], 3)
        for day, phase in ((21, "awaiting_user"), (22, "ready_to_write"), (23, "completed")):
            state = daily_review.read_review(self.bundle, date(2026, 11, day))
            self.assertEqual(state["document"], f"wiki/logs/days/2026/11/2026-11-{day}/review.md")
            self.assertEqual(state["state"], phase)
            self.assertEqual(state["personal"], "latest additions")
            self.assertEqual(state["notification"], {"message_id": "sent-once"})

    def test_local_reference_relocation_preserves_uri_and_code_scalars(self):
        old = "wiki/research/example/reading.md"
        new = "wiki/topics/ml/reading.md"
        mapping = {"wiki/research/example/input.md": "wiki/sources/papers/input.md"}
        body = ('---\nresource: input.md\nsources:\n  - resource: "input.md"\n---\n'
                '[Input](input.md#条件)\n'
                'path: null, matches: 3,\n'
                '[Historic](git://lifekernel/revision/wiki/research/example/input.md)\n'
                '[Object](s3://lifekernel/data/wiki/original?versionId=v1)\n')
        changed = relocate(body, old, new, mapping)
        self.assertIn("../../sources/papers/input.md#条件", changed)
        self.assertIn("resource: ../../sources/papers/input.md", changed)
        self.assertIn('- resource: "../../sources/papers/input.md"', changed)
        self.assertIn("path: null, matches: 3,", changed)
        for line in body.splitlines()[-3:]:
            self.assertIn(line, changed)


if __name__ == "__main__":
    unittest.main()

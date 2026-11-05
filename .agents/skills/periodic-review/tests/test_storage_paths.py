from datetime import date, datetime
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import shutil
from subprocess import CompletedProcess
import sys
import tempfile
import unittest
from unittest.mock import patch
from urllib.parse import parse_qs, quote, unquote, urlsplit

import yaml

SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"
sys.path.insert(0, str(SCRIPTS))
import daily_review
import daily_storage
import report_common
from fake_storage import install_storage
from collect_day import copy_reused_feishu, resumable_context, stage_supplements
from report_common import (archived_resource, daily_evidence_dir, day_output_paths, day_window,
                           file_inventory, reflection_path, relative_resource, resolve_stored_path,
                           verify_sealed_inventory, write_json)
from migrate_storage import preserve_source_date_precision
from validate_bundle import validate_bundle


class StoragePathTests(unittest.TestCase):
    def setUp(self):
        self.storage = install_storage(self)
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.project = Path(self.temp.name)
        self.bundle = self.project / "wiki/logs"
        self.target = date(2026, 10, 17)
        self.day = daily_evidence_dir(self.bundle, self.target)
        self.run = self.day / "runs/fixture"
        self.remote = self.project / "remote"
        (self.remote / "drafts").mkdir(parents=True)
        (self.remote / "raw").mkdir()
        (self.remote / "drafts/draft.md").write_text("Collected event")
        (self.remote / "raw/original.json").write_text('{"raw": "original evidence"}')
        start, end = day_window(self.target)
        self.old_root = "feishu/logs/evidence/daily/2026/10/2026-10-17/runs/fixture"
        self.manifest = {"run_id": "fixture", "date": self.target.isoformat(), "status": "complete",
                         "period": {"start": start.isoformat(), "end": end.isoformat()},
                         "lark_profile": "work-report", "lark_account": {"key": "work", "app_id": "app", "open_id": "user"},
                         "files": file_inventory(self.remote), "required_sources": [], "source_status": {},
                         "facts_output": "feishu/logs/days/2026/10/2026-10-17/facts.md",
                         "analysis_output": "feishu/logs/days/2026/10/2026-10-17/analysis.md",
                         "draft_sources": [{"id": "event", "path": self.old_root + "/drafts/draft.md"}]}
        write_json(self.remote / "manifest.json", self.manifest)
        self.prefix = daily_storage.metadata_key(self.run / "manifest.json").removesuffix("/manifest.json")
        self.uri = "s3://lifekernel/" + self.prefix

    def remote_json(self, path):
        return daily_storage.read_metadata(path, local=False)

    def test_wiki_review_persists_only_handoff_and_keeps_its_document_in_wiki(self):
        document = day_output_paths(self.bundle, self.target)[0].with_name("review.md")
        document.parent.mkdir(parents=True)
        source = self.project / "wiki/experience.md"
        source.write_text("---\ntype: Note\n---\nThe user's earlier decision.\n")
        resource = relative_resource(source, document)
        metadata = {"type": "Note", "title": "Review", "description": "An observed change",
                    "status": "draft", "sources": [{"id": "experience", "resource": resource}]}
        document.write_text("---\n" + yaml.safe_dump(metadata) + "---\n"
                            f"A change to discuss. [Experience]({resource})\n")
        with patch.object(daily_review, "select_latest", side_effect=AssertionError("no evidence run")), \
             patch.object(daily_review, "now_local", return_value=datetime(2026, 10, 18, 12, tzinfo=report_common.TIMEZONE)):
            state = daily_review.prepare_review(self.project, self.bundle, self.target, document=document)
            context = daily_review.compilation_context(self.project, self.bundle, self.target)
        key = daily_storage.metadata_key(self.day / "review/manifest.json")
        self.assertEqual(set(self.storage.current), {key})
        self.assertEqual({entry[0] for entry in self.storage.reads}, {key})
        self.assertEqual(context["review"], state)
        self.assertEqual(state["document"], document.relative_to(self.project).as_posix())
        self.assertEqual(state["coverage"], "selected")
        self.assertFalse((self.day / "review/manifest.json").exists())
        self.assertFalse((self.day / "review/brief.md").exists())
        self.assertTrue(document.is_file())

    def store_json(self, path, value):
        version = "manifest-version" if path == self.run / "manifest.json" else "fixture-version"
        self.storage.seed(daily_storage.metadata_key(path), (json.dumps(value, ensure_ascii=False, indent=2) + "\n").encode(), version)

    def archive(self):
        self.store_json(self.run / "manifest.json", self.manifest)
        self.store_json(self.day / "archive.json", {
            "day": self.target.isoformat(), "bucket": "lifekernel", "runs": [{
                "run_id": "fixture", "prefix": self.prefix, "archived_at": "2026-10-19T12:00:00+08:00",
                "manifest": self.uri + "/manifest.json?versionId=manifest-version"}], "supplements": []})

    def fake_stat(self, command, **kwargs):
        self.assertEqual(command[3:6], ["--config", str(daily_storage.CONFIG), "stat"])
        records = []
        for resource in command[6:]:
            uri = urlsplit(resource)
            key = unquote(uri.path.lstrip("/"))
            if key.endswith("manifest.json"):
                size = len(self.storage.versions[key, "manifest-version"])
            elif "/supplements/" in key:
                size = 42
            else:
                size = next(item["size"] for item in self.manifest["files"] if key.endswith("/" + item["path"]))
            records.append({"key": key, "bytes": size, "version_id": parse_qs(uri.query).get("versionId", ["file-version"])[0]})
        return CompletedProcess(command, 0, json.dumps(records if len(records) > 1 else records[0]), "")

    def snapshot(self):
        return {**{str(path.relative_to(self.project)): path.read_bytes() for path in self.project.rglob("*") if path.is_file()},
                **{"s3://" + key: self.storage.versions[key, version] for key, version in self.storage.current.items()}}

    def closed_review(self):
        reflection = reflection_path(self.bundle, self.target)
        reflection.parent.mkdir(parents=True, exist_ok=True)
        reflection.write_text("---\ntype: Note\n---\nUser reflection. conversation://fixture/closed\n")
        self.store_json(self.day / "review/manifest.json", {
            "state": "completed", "period": self.manifest["period"], "evidence_run": "fixture",
            "evidence_manifest": self.prefix + "/manifest.json", "coverage": "complete",
            "closed_at": "2026-10-18T12:00:00+08:00", "conversation": "conversation://fixture/closed"})

    def facts(self, resource=None):
        facts, _ = day_output_paths(self.bundle, self.target)
        sources = [{"id": "event", "resource": resource or self.uri + "/drafts/draft.md"},
                   {"id": "manifest", "resource": self.uri + "/manifest.json?versionId=manifest-version"},
                   {"id": "personal-reflection", "resource": relative_resource(reflection_path(self.bundle, self.target), facts)}]
        data = {"type": "Daily Fact Record", "status": "stable", "sources": sources,
                "x-lifekernel": {"period": "day", "period_id": self.target.isoformat(),
                                 **self.manifest["period"], "coverage": "complete", "evidence_run": "fixture"}}
        facts.write_text("---\n" + yaml.safe_dump(data) + "---\n" + "\n".join(
            f"Evidence. [{source['id']}]({source['resource']})" for source in sources))
        return facts

    def test_unarchived_local_run_preserves_original_bytes_and_paths(self):
        shutil.copytree(self.remote, self.run)
        saved = self.snapshot()
        with patch.object(report_common.subprocess, "run") as request:
            result = daily_review.load_evidence(self.project, self.bundle, self.target, self.run / "manifest.json")
        request.assert_not_called()
        self.assertEqual(result["draft_sources"][0]["path"], (self.run / "drafts/draft.md").relative_to(self.project).as_posix())
        self.assertEqual(result["facts_output"], "wiki/logs/days/2026/10/2026-10-17/facts.md")
        self.assertEqual(self.snapshot(), saved)
        self.assertEqual(resolve_stored_path(self.project, "/old-host/" + self.old_root + "/drafts/draft.md"), self.run / "drafts/draft.md")

    def test_show_uses_only_light_metadata_and_one_stat_without_writing_cache(self):
        self.archive()
        self.closed_review()
        saved = self.snapshot()
        with patch.object(report_common.subprocess, "run", side_effect=self.fake_stat) as request:
            result = daily_review.compilation_context(self.project, self.bundle, self.target)
        self.assertEqual(request.call_count, 1)
        self.assertEqual(result["phase"], "completed")
        self.assertEqual(result["draft_sources"][0]["path"], self.uri + "/drafts/draft.md")
        self.assertEqual(result["draft_sources"][0]["resource"], self.uri + "/drafts/draft.md")
        self.assertEqual(result["draft_sources"][-1]["id"], "personal-reflection")
        self.assertEqual(self.snapshot(), saved)
        self.assertFalse(self.day.exists())

    def test_archived_run_resumes_without_local_originals_or_collection(self):
        self.archive()
        self.store_json(self.day / "latest.json", {"manifest": self.prefix + "/manifest.json"})
        saved = self.snapshot()
        with patch.object(report_common.subprocess, "run", side_effect=self.fake_stat) as request:
            result = resumable_context(self.day, self.project, self.target, *day_window(self.target), "work",
                                       {"lark_profile": "work-report", "app_id": "app", "open_id": "user"})
        self.assertEqual(result["phase"], "sealed")
        self.assertEqual(result["draft_sources"][0]["path"], self.uri + "/drafts/draft.md")
        self.assertEqual(request.call_count, 1)
        self.assertEqual(self.snapshot(), saved)

    def test_missing_object_and_offline_store_preserve_state_and_do_not_fallback(self):
        self.archive()
        self.closed_review()
        saved = self.snapshot()
        for error in ("NoSuchKey", "connection refused"):
            with self.subTest(error=error), patch.object(report_common.subprocess, "run", return_value=CompletedProcess([], 1, "", error)):
                with self.assertRaisesRegex(daily_storage.StorageError, "archived evidence unavailable"):
                    daily_review.compilation_context(self.project, self.bundle, self.target)
            self.assertEqual(self.snapshot(), saved)

    def test_stat_size_mismatch_rejects_use_without_changing_manifest(self):
        self.archive()
        saved = self.snapshot()
        def wrong_size(command, **kwargs):
            response = self.fake_stat(command, **kwargs)
            records = json.loads(response.stdout)
            records[-1]["bytes"] += 1
            response.stdout = json.dumps(records)
            return response
        with patch.object(report_common.subprocess, "run", side_effect=wrong_size):
            with self.assertRaisesRegex(ValueError, "metadata mismatch"):
                daily_review.load_evidence(self.project, self.bundle, self.target, self.run / "manifest.json")
        self.assertEqual(self.snapshot(), saved)

    def test_unarchived_missing_file_does_not_guess_a_remote_key(self):
        write_json(self.run / "manifest.json", self.manifest)
        with patch.object(report_common.subprocess, "run") as request:
            with self.assertRaisesRegex(ValueError, "unarchived sealed file"):
                daily_review.load_evidence(self.project, self.bundle, self.target, self.run / "manifest.json")
        request.assert_not_called()

    def test_only_inventory_files_and_receipted_supplements_map_to_s3(self):
        self.archive()
        self.assertIsNone(archived_resource(self.project, self.run / "uncollected.json"))
        self.assertIsNone(archived_resource(self.project, self.day / "supplements/new.md"))
        self.assertIsNone(archived_resource(self.project, self.day / ".incomplete-new/draft.md"))
        self.assertEqual(archived_resource(self.project, self.run / "raw/original.json"), self.uri + "/raw/original.json")
        key = daily_storage.metadata_key(self.day / "supplements/会议 + 笔记.md")
        uri = "s3://lifekernel/" + quote(key, safe="/") + "?versionId=saved-version"
        receipt = self.remote_json(self.day / "archive.json")
        receipt["supplements"] = [{"key": key, "uri": uri}]
        self.store_json(self.day / "archive.json", receipt)
        self.manifest["draft_sources"].append({"id": "supplement", "path": key})
        self.store_json(self.run / "manifest.json", self.manifest)
        saved = self.snapshot()
        with patch.object(report_common.subprocess, "run", side_effect=self.fake_stat):
            result = daily_review.load_evidence(self.project, self.bundle, self.target, self.run / "manifest.json")
        self.assertEqual(result["draft_sources"][-1]["path"], uri)
        self.assertEqual(self.snapshot(), saved)

    def test_source_outside_run_and_day_is_rejected_without_remote_access(self):
        self.manifest["draft_sources"].append({"id": "other-day", "path": "data/daily_log/2026/10/16/supplements/note.md"})
        self.archive()
        with patch.object(report_common.subprocess, "run") as request:
            with self.assertRaisesRegex(ValueError, "must belong to this run"):
                daily_review.load_evidence(self.project, self.bundle, self.target, self.run / "manifest.json")
        request.assert_not_called()

    def test_bundle_checks_s3_without_treating_it_as_local_or_downloading(self):
        self.archive()
        self.closed_review()
        facts = self.facts()
        saved = self.snapshot()
        with patch.object(report_common.subprocess, "run", side_effect=self.fake_stat) as request:
            errors, warnings = validate_bundle(self.bundle, [facts, facts])
        self.assertEqual((errors, warnings), ([], []))
        self.assertEqual(request.call_count, 1)
        self.assertEqual(len(request.call_args.args[0][6:]), 2)
        self.assertEqual(self.snapshot(), saved)

    def test_bundle_rejects_wrong_run_and_unarchived_uri_before_stat(self):
        self.archive()
        self.closed_review()
        for resource in (self.uri + "/not-collected.md", self.uri.replace("fixture", "other-run") + "/drafts/draft.md"):
            facts = self.facts(resource)
            with patch.object(report_common.subprocess, "run") as request:
                errors, _ = validate_bundle(self.bundle, [facts])
            self.assertTrue(any("invalid archived source" in error for error in errors), errors)
            request.assert_not_called()
        facts = self.facts()
        facts.write_text(facts.read_text().replace("evidence_run: fixture", "evidence_run: different"))
        with patch.object(report_common.subprocess, "run") as request:
            errors, _ = validate_bundle(self.bundle, [facts])
        self.assertTrue(any("different evidence run" in error for error in errors), errors)
        request.assert_not_called()

    def test_bundle_surfaces_missing_object_and_keeps_publication_rules(self):
        self.archive()
        self.closed_review()
        facts = self.facts()
        with patch.object(report_common.subprocess, "run", return_value=CompletedProcess([], 1, "", "NoSuchKey")):
            errors, _ = validate_bundle(self.bundle, [facts])
        self.assertTrue(any("NoSuchKey" in error for error in errors), errors)
        state = self.remote_json(self.day / "review/manifest.json")
        state["state"] = "awaiting_user"
        self.store_json(self.day / "review/manifest.json", state)
        with patch.object(report_common.subprocess, "run") as request:
            errors, _ = validate_bundle(self.bundle, [facts])
        self.assertTrue(any("closed by the user" in error for error in errors), errors)
        request.assert_not_called()

    def test_historical_yaml_dates_and_timestamps_keep_the_original_evidence_window(self):
        self.target = date(2026, 7, 26)
        self.day = daily_evidence_dir(self.bundle, self.target)
        self.run = self.day / "runs/fixture"
        self.prefix = daily_storage.metadata_key(self.run / "manifest.json").removesuffix("/manifest.json")
        self.uri = "s3://lifekernel/" + self.prefix
        self.manifest.update(date=str(self.target), draft_sources=[{"id": "event", "path": self.prefix + "/drafts/draft.md"}])
        for value_type, period in ((date, {"start": "2026-07-26", "end": "2026-07-27"}),
                                   (datetime, {"start": "2026-07-26T08:05:00+08:00", "end": "2026-07-27T08:05:00+08:00"})):
            with self.subTest(yaml_type=value_type.__name__):
                self.manifest["period"] = period
                self.archive()
                self.closed_review()
                facts = self.facts()
                metadata, body = report_common.parse_frontmatter(facts)
                metadata["x-lifekernel"].pop("evidence_run")
                for key in ("start", "end"):
                    metadata["x-lifekernel"][key] = value_type.fromisoformat(period[key])
                facts.write_text("---\n" + yaml.safe_dump(metadata) + "---\n" + body)
                saved = self.snapshot()
                with patch.object(report_common.subprocess, "run", side_effect=self.fake_stat):
                    self.assertEqual(validate_bundle(self.bundle, [facts]), ([], []))
                self.assertEqual(self.snapshot(), saved)
                self.store_json(self.run / "manifest.json", {**self.manifest, "period": {**period, "end": "2026-07-28"}})
                with patch.object(report_common.subprocess, "run") as request:
                    errors, _ = validate_bundle(self.bundle, [facts])
                self.assertTrue(any("evidence window mismatch" in error for error in errors), errors)
                request.assert_not_called()

    def test_manual_reuse_downloads_only_feishu_into_new_staging(self):
        self.archive()
        staging = self.day / ".incomplete-new"
        saved = self.remote_json(self.run / "manifest.json")
        def get(command):
            self.assertEqual(command[3:6], ["--config", str(daily_storage.CONFIG), "get"])
            relative = unquote(urlsplit(command[6]).path).split("/runs/fixture/", 1)[1]
            destination = Path(command[-1])
            destination.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(self.remote / relative, destination)
        with patch("collect_day.run_checked", side_effect=get) as request:
            copy_reused_feishu(self.project, self.run / "manifest.json", self.manifest, staging)
        self.assertEqual(request.call_count, 2)
        self.assertEqual(verify_sealed_inventory(staging, self.manifest)["files"], 2)
        self.assertEqual(self.remote_json(self.run / "manifest.json"), saved)
        self.assertFalse(self.run.exists())

    def test_new_collection_preserves_archived_supplements_without_day_root_cache(self):
        self.archive()
        key = daily_storage.metadata_key(self.day / "supplements/note.md")
        uri = "s3://lifekernel/" + key + "?versionId=supplement-version"
        receipt = self.remote_json(self.day / "archive.json")
        receipt["supplements"] = [{"key": key, "uri": uri}]
        self.store_json(self.day / "archive.json", receipt)
        staging = self.project / "backfill/evidence/.incomplete-new"
        def get(command):
            self.assertEqual(command[3:7], ["--config", str(daily_storage.CONFIG), "get", uri])
            destination = Path(command[-1])
            destination.parent.mkdir(parents=True, exist_ok=True)
            destination.write_text("Original archived user note")
        saved = self.remote_json(self.day / "archive.json")
        with patch("collect_day.run_checked", side_effect=get) as request:
            paths = stage_supplements(self.project, staging.parent, staging, self.run / "manifest.json")
        self.assertEqual(request.call_count, 1)
        self.assertEqual([path.read_text() for path in paths], ["Original archived user note"])
        self.assertFalse((self.day / "supplements").exists())
        self.assertEqual(self.remote_json(self.day / "archive.json"), saved)
        local = self.day / "supplements/note.md"
        local.parent.mkdir(parents=True)
        local.write_text("New local user note")
        with patch("collect_day.run_checked") as request:
            paths = stage_supplements(self.project, self.day, self.day / ".incomplete-new")
        request.assert_not_called()
        self.assertEqual([path.read_text() for path in paths], ["New local user note"])
        self.assertEqual(self.remote_json(self.day / "archive.json"), saved)

    def test_missing_archived_supplement_stops_new_collection(self):
        self.archive()
        key = daily_storage.metadata_key(self.day / "supplements/note.md")
        receipt = self.remote_json(self.day / "archive.json")
        receipt["supplements"] = [{"key": key, "uri": "s3://lifekernel/" + key + "?versionId=v"}]
        self.store_json(self.day / "archive.json", receipt)
        saved = self.snapshot()
        with patch("collect_day.run_checked", side_effect=RuntimeError("NoSuchKey")):
            with self.assertRaisesRegex(RuntimeError, "NoSuchKey"):
                stage_supplements(self.project, self.day, self.day / ".incomplete-new")
        self.assertEqual(self.snapshot(), saved)

    def test_run_supplement_receipts_follow_the_selected_manifest_and_local_overrides(self):
        # 2026-10-09 has both inventory entries and duplicate pinned supplement receipts.
        (self.remote / "supplements").mkdir()
        names = ("darpa-import-followup.md", "liuyang-design-review.md")
        for name in names:
            (self.remote / "supplements" / name).write_text("Original " + name)
            self.manifest["draft_sources"].append({"id": name, "path": self.old_root + "/supplements/" + name})
        self.manifest["files"] = [item for item in file_inventory(self.remote) if item["path"] != "manifest.json"]
        self.archive()
        self.store_json(self.day / "latest.json", {"manifest": self.prefix + "/manifest.json"})
        receipt = self.remote_json(self.day / "archive.json")
        receipt["supplements"] = [{"key": self.prefix + "/supplements/" + name,
                                  "uri": self.uri + "/supplements/" + name + "?versionId=duplicate-receipt"}
                                 for name in names]
        self.store_json(self.day / "archive.json", receipt)
        def get(command):
            self.assertEqual(command[3:6], ["--config", str(daily_storage.CONFIG), "get"])
            self.assertNotIn("versionId", command[6])
            name = unquote(urlsplit(command[6]).path).rsplit("/", 1)[1]
            destination = Path(command[-1])
            destination.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(self.remote / "supplements" / name, destination)
        for reuse in (None, self.run / "manifest.json"):
            if reuse is not None:
                # Explicit reuse selects its own source even if latest points elsewhere.
                self.store_json(self.day / "latest.json", {"manifest": str(self.day / "runs/other/manifest.json")})
            with patch("collect_day.run_checked", side_effect=get) as request:
                paths = stage_supplements(self.project, self.day, self.day / ".incomplete-new", reuse)
            self.assertEqual(request.call_count, 2)
            self.assertEqual([path.name for path in paths], list(names))
            self.assertTrue(all(path.read_text().startswith("Original ") for path in paths))
            self.assertFalse((self.day / "supplements").exists())
        local = self.day / "supplements" / names[0]
        local.parent.mkdir(parents=True)
        local.write_text("Updated local note")
        with patch("collect_day.run_checked", side_effect=get) as request:
            paths = stage_supplements(self.project, self.day, self.day / ".incomplete-new", self.run / "manifest.json")
        self.assertEqual(request.call_count, 1)
        self.assertEqual(paths[0].read_text(), "Updated local note")
        self.assertEqual(self.remote_json(self.day / "archive.json"), receipt)

    def prepare_remote_review(self):
        self.archive()
        self.store_json(self.day / "latest.json", {"manifest": self.prefix + "/manifest.json"})
        brief = self.day / "review/brief.md"
        brief.parent.mkdir(parents=True)
        brief.write_text("已读证据，准备讨论当天经历。")
        with patch.object(report_common.subprocess, "run", side_effect=self.fake_stat):
            return daily_review.prepare_review(self.project, self.bundle, self.target)

    def test_ready_persists_remote_state_and_show_reads_brief_without_local_metadata(self):
        state = self.prepare_remote_review()
        self.assertTrue(state["brief"].startswith("s3://lifekernel/data/daily_log/"))
        self.assertFalse((self.day / "review/brief.md").exists())
        self.assertFalse((self.day / "review/manifest.json").exists())
        shutil.rmtree(self.day)
        reflection = reflection_path(self.bundle, self.target)
        reflection.parent.mkdir(parents=True)
        reflection.write_text("---\nstatus: draft\n---\n本人补充，尚未收尾。")
        with patch.object(report_common.subprocess, "run", side_effect=self.fake_stat):
            shown = daily_review.compilation_context(self.project, self.bundle, self.target)
        self.assertEqual(shown["review"]["brief_text"], "已读证据，准备讨论当天经历。")
        self.assertEqual(shown["phase"], "awaiting_user")
        self.assertIn("reflection", shown["review"])
        self.assertNotIn("personal-reflection", [source["id"] for source in shown["draft_sources"]])
        self.assertFalse(self.day.exists())
        plan = daily_review.review_plan(self.bundle, datetime(2026, 10, 18, 0, 2, tzinfo=report_common.TIMEZONE))
        self.assertEqual(plan["awaiting_user"], [{"date": "2026-10-17", "notified": False}])
        self.assertEqual(plan["prepare"], [])

    def test_ready_retains_brief_until_both_upload_and_review_publication_succeed(self):
        self.archive()
        self.store_json(self.day / "latest.json", {"manifest": self.prefix + "/manifest.json"})
        brief = self.day / "review/brief.md"
        brief.parent.mkdir(parents=True)
        brief.write_text("Keep this until publication is confirmed")
        for function in ("save_bytes", "save_metadata"):
            with self.subTest(failure=function), \
                    patch.object(report_common.subprocess, "run", side_effect=self.fake_stat), \
                    patch.object(daily_review, function, side_effect=daily_storage.StorageError("offline")):
                with self.assertRaises(daily_storage.StorageError):
                    daily_review.prepare_review(self.project, self.bundle, self.target)
            self.assertTrue(brief.is_file())
            self.assertIsNone(daily_review.read_review(self.bundle, self.target))
        with patch.object(report_common.subprocess, "run", side_effect=self.fake_stat):
            state = daily_review.prepare_review(self.project, self.bundle, self.target)
        self.assertEqual(state["state"], "awaiting_user")
        self.assertFalse(brief.exists())

    def test_ready_requires_archived_evidence_before_publishing_state(self):
        shutil.copytree(self.remote, self.run)
        write_json(self.day / "latest.json", {"manifest": str(self.run / "manifest.json")})
        brief = self.day / "review/brief.md"
        brief.parent.mkdir()
        brief.write_text("Waiting to archive")
        with self.assertRaisesRegex(ValueError, "archive this evidence"):
            daily_review.prepare_review(self.project, self.bundle, self.target)
        self.assertTrue(brief.is_file())
        self.assertFalse(self.storage.current)

    def test_completed_brief_cleanup_retries_without_losing_closure(self):
        state = self.prepare_remote_review()
        version = parse_qs(urlsplit(state["brief"]).query)["versionId"][0]
        self.closed_review()
        state.update(state="ready_to_write", closed_at="2026-10-18T00:01:00+08:00",
                     conversation="conversation://fixture/closed")
        self.store_json(self.day / "review/manifest.json", state)
        with patch.object(daily_review, "delete_brief", side_effect=daily_storage.StorageError("offline")):
            with self.assertRaises(daily_storage.StorageError):
                daily_review.mark_completed(self.bundle, self.target)
        self.assertEqual(daily_review.read_review(self.bundle, self.target)["state"], "completed")
        daily_review.mark_completed(self.bundle, self.target)
        daily_review.mark_completed(self.bundle, self.target)
        final = daily_review.read_review(self.bundle, self.target)
        self.assertNotIn("brief", final)
        key = daily_storage.metadata_key(self.day / "review/brief.md")
        self.assertNotIn(key, self.storage.current)
        self.assertIn((key, version), self.storage.versions)
        self.assertEqual(final["conversation"], "conversation://fixture/closed")

    def test_remote_state_lock_keeps_notification_receipt_and_sends_once(self):
        self.prepare_remote_review()
        sent = []
        account = {"lark_profile": "work-report", "app_id": "app", "open_id": "user", "display_name": "本人"}
        def execute(command, **kwargs):
            if command[0] == "uv":
                return self.fake_stat(command, **kwargs)
            self.assertEqual(command[0], "lark-cli")
            sent.append(command)
            return CompletedProcess(command, 0, json.dumps({"data": {"message_id": "notice"}}), "")
        with patch("collect_day.periodic_report_account", return_value=("work", account)), \
                patch("collect_day.verify_lark_identity"), \
                patch.object(report_common.subprocess, "run", side_effect=execute), \
                ThreadPoolExecutor(max_workers=2) as pool:
            results = list(pool.map(lambda _: daily_review.notify_review(self.project, self.bundle, self.target), range(2)))
        self.assertEqual(len(sent), 1)
        self.assertEqual(sum(result.get("already_sent", False) for result in results), 1)
        self.assertEqual(daily_review.read_review(self.bundle, self.target)["notification"]["message_id"], "notice")

    def test_missing_state_and_offline_storage_are_distinct_and_stale_local_is_ignored(self):
        self.assertIsNone(daily_review.read_review(self.bundle, self.target))
        self.archive()
        self.closed_review()
        facts = self.facts()
        write_json(self.day / "review/manifest.json", {"state": "awaiting_user"})
        self.assertEqual(daily_review.read_review(self.bundle, self.target)["state"], "completed")
        from list_due_periods import is_complete_fact
        with patch.object(daily_storage, "storage_client", side_effect=daily_storage.StorageError("offline")):
            with self.assertRaisesRegex(daily_storage.StorageError, "offline"):
                is_complete_fact(facts, "day")
            with self.assertRaisesRegex(daily_storage.StorageError, "offline"):
                daily_review.review_plan(self.bundle)

    def test_archived_manifest_is_read_at_the_receipted_version(self):
        self.archive()
        altered = {**self.manifest, "run_id": "overwritten"}
        self.storage.seed(self.prefix + "/manifest.json", json.dumps(altered).encode(), "newer-version")
        with patch.object(report_common.subprocess, "run", side_effect=self.fake_stat):
            evidence = daily_review.load_evidence(self.project, self.bundle, self.target, self.run / "manifest.json")
        self.assertEqual(evidence["run_id"], "fixture")
        self.assertTrue(any(key.endswith("manifest.json") and version == "manifest-version"
                            for key, version in self.storage.reads))
        with self.assertRaisesRegex(ValueError, "not a recorded archive"):
            resolve_stored_path(self.project, self.uri.replace("lifekernel", "wrong-bucket") + "/manifest.json?versionId=manifest-version")

    def test_newer_remote_latest_wins_over_an_older_local_pending_pointer(self):
        self.manifest["completed_at"] = "2026-10-18T00:01:00+08:00"
        self.archive()
        remote_pointer = {"run_id": "fixture", "manifest": self.prefix + "/manifest.json"}
        self.store_json(self.day / "latest.json", remote_pointer)
        older = self.day / "runs/older/manifest.json"
        write_json(older, {**self.manifest, "run_id": "older", "completed_at": "2026-10-17T23:31:00+08:00"})
        local_pointer = {"run_id": "older", "manifest": str(older)}
        write_json(self.day / "latest.json", local_pointer)
        saved = self.snapshot()
        self.assertEqual(report_common.select_latest(self.project, self.day), remote_pointer)
        with patch.object(report_common.subprocess, "run", side_effect=self.fake_stat):
            resumed = resumable_context(self.day, self.project, self.target, *day_window(self.target), "work",
                                         {"lark_profile": "work-report", "app_id": "app", "open_id": "user"})
        self.assertEqual(resumed["run_id"], "fixture")
        self.assertEqual(self.snapshot(), saved)
        write_json(older, {**self.manifest, "run_id": "older", "completed_at": "2026-10-18T00:02:00+08:00"})
        self.assertEqual(report_common.select_latest(self.project, self.day), local_pointer)
        write_json(older, {**self.manifest, "run_id": "older", "completed_at": self.manifest["completed_at"]})
        self.assertEqual(report_common.select_latest(self.project, self.day), local_pointer)

    def test_pending_local_latest_does_not_hide_an_unavailable_remote(self):
        write_json(self.day / "latest.json", {"manifest": str(self.run / "manifest.json")})
        with patch.object(daily_storage, "storage_client", side_effect=daily_storage.StorageError("offline")):
            with self.assertRaisesRegex(daily_storage.StorageError, "offline"):
                report_common.select_latest(self.project, self.day)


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

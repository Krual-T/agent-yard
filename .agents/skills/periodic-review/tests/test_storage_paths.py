from datetime import date, datetime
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
import report_common
from collect_day import copy_reused_feishu, resumable_context, stage_supplements
from report_common import (archived_resource, daily_evidence_dir, day_output_paths, day_window,
                           file_inventory, reflection_path, relative_resource, resolve_stored_path,
                           verify_sealed_inventory, write_json)
from migrate_storage import preserve_source_date_precision
from validate_bundle import validate_bundle


class StoragePathTests(unittest.TestCase):
    def setUp(self):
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
        self.prefix = self.run.relative_to(self.project).as_posix()
        self.uri = "s3://lifekernel/" + self.prefix

    def archive(self):
        write_json(self.run / "manifest.json", self.manifest)
        write_json(self.day / "archive.json", {
            "day": self.target.isoformat(), "bucket": "lifekernel", "runs": [{
                "run_id": "fixture", "prefix": self.prefix, "archived_at": "2026-10-19T12:00:00+08:00",
                "manifest": self.uri + "/manifest.json?versionId=manifest-version"}], "supplements": []})

    def fake_stat(self, command, **kwargs):
        self.assertEqual(command[3], "stat")
        records = []
        for resource in command[4:]:
            uri = urlsplit(resource)
            key = unquote(uri.path.lstrip("/"))
            if key.endswith("manifest.json"):
                size = (self.run / "manifest.json").stat().st_size
            elif "/supplements/" in key:
                size = 42
            else:
                size = next(item["size"] for item in self.manifest["files"] if key.endswith("/" + item["path"]))
            records.append({"key": key, "bytes": size, "version_id": parse_qs(uri.query).get("versionId", ["file-version"])[0]})
        return CompletedProcess(command, 0, json.dumps(records if len(records) > 1 else records[0]), "")

    def snapshot(self):
        return {str(path.relative_to(self.project)): path.read_bytes() for path in self.project.rglob("*") if path.is_file()}

    def closed_review(self):
        reflection = reflection_path(self.bundle, self.target)
        reflection.parent.mkdir(parents=True, exist_ok=True)
        reflection.write_text("---\ntype: Note\n---\nUser reflection. conversation://fixture/closed\n")
        write_json(self.day / "review/manifest.json", {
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
        self.assertEqual(result["draft_sources"][0]["path"], self.prefix + "/drafts/draft.md")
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
        self.assertEqual(list(self.run.iterdir()), [self.run / "manifest.json"])

    def test_archived_run_resumes_without_local_originals_or_collection(self):
        self.archive()
        write_json(self.day / "latest.json", {"manifest": self.prefix + "/manifest.json"})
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
                with self.assertRaisesRegex(ValueError, "archived evidence unavailable"):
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
        key = self.day.relative_to(self.project).as_posix() + "/supplements/会议 + 笔记.md"
        uri = "s3://lifekernel/" + quote(key, safe="/") + "?versionId=saved-version"
        receipt = json.loads((self.day / "archive.json").read_text())
        receipt["supplements"] = [{"key": key, "uri": uri}]
        write_json(self.day / "archive.json", receipt)
        self.manifest["draft_sources"].append({"id": "supplement", "path": key})
        write_json(self.run / "manifest.json", self.manifest)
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
        self.assertEqual(len(request.call_args.args[0][4:]), 2)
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
        state = json.loads((self.day / "review/manifest.json").read_text())
        state["state"] = "awaiting_user"
        write_json(self.day / "review/manifest.json", state)
        with patch.object(report_common.subprocess, "run") as request:
            errors, _ = validate_bundle(self.bundle, [facts])
        self.assertTrue(any("closed by the user" in error for error in errors), errors)
        request.assert_not_called()

    def test_historical_yaml_dates_and_timestamps_keep_the_original_evidence_window(self):
        self.target = date(2026, 7, 26)
        self.day = daily_evidence_dir(self.bundle, self.target)
        self.run = self.day / "runs/fixture"
        self.prefix = self.run.relative_to(self.project).as_posix()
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
                write_json(self.run / "manifest.json", {**self.manifest, "period": {**period, "end": "2026-07-28"}})
                with patch.object(report_common.subprocess, "run") as request:
                    errors, _ = validate_bundle(self.bundle, [facts])
                self.assertTrue(any("evidence window mismatch" in error for error in errors), errors)
                request.assert_not_called()

    def test_manual_reuse_downloads_only_feishu_into_new_staging(self):
        self.archive()
        staging = self.day / ".incomplete-new"
        saved = (self.run / "manifest.json").read_bytes()
        def get(command):
            self.assertEqual(command[3], "get")
            relative = unquote(urlsplit(command[4]).path).split("/runs/fixture/", 1)[1]
            destination = Path(command[-1])
            destination.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(self.remote / relative, destination)
        with patch("collect_day.run_checked", side_effect=get) as request:
            copy_reused_feishu(self.project, self.run / "manifest.json", self.manifest, staging)
        self.assertEqual(request.call_count, 2)
        self.assertEqual(verify_sealed_inventory(staging, self.manifest)["files"], 2)
        self.assertEqual((self.run / "manifest.json").read_bytes(), saved)
        self.assertEqual(list(self.run.iterdir()), [self.run / "manifest.json"])

    def test_new_collection_preserves_archived_supplements_without_day_root_cache(self):
        self.archive()
        key = self.day.relative_to(self.project).as_posix() + "/supplements/note.md"
        uri = "s3://lifekernel/" + key + "?versionId=supplement-version"
        receipt = json.loads((self.day / "archive.json").read_text())
        receipt["supplements"] = [{"key": key, "uri": uri}]
        write_json(self.day / "archive.json", receipt)
        staging = self.project / "backfill/evidence/.incomplete-new"
        def get(command):
            self.assertEqual(command[3:5], ["get", uri])
            destination = Path(command[-1])
            destination.parent.mkdir(parents=True, exist_ok=True)
            destination.write_text("Original archived user note")
        saved = (self.day / "archive.json").read_bytes()
        with patch("collect_day.run_checked", side_effect=get) as request:
            paths = stage_supplements(self.project, staging.parent, staging, self.run / "manifest.json")
        self.assertEqual(request.call_count, 1)
        self.assertEqual([path.read_text() for path in paths], ["Original archived user note"])
        self.assertFalse((self.day / "supplements").exists())
        self.assertEqual((self.day / "archive.json").read_bytes(), saved)
        local = self.day / "supplements/note.md"
        local.parent.mkdir()
        local.write_text("New local user note")
        with patch("collect_day.run_checked") as request:
            paths = stage_supplements(self.project, self.day, self.day / ".incomplete-new")
        request.assert_not_called()
        self.assertEqual([path.read_text() for path in paths], ["New local user note"])
        self.assertEqual((self.day / "archive.json").read_bytes(), saved)

    def test_missing_archived_supplement_stops_new_collection(self):
        self.archive()
        key = self.day.relative_to(self.project).as_posix() + "/supplements/note.md"
        receipt = json.loads((self.day / "archive.json").read_text())
        receipt["supplements"] = [{"key": key, "uri": "s3://lifekernel/" + key + "?versionId=v"}]
        write_json(self.day / "archive.json", receipt)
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
        write_json(self.day / "latest.json", {"manifest": self.prefix + "/manifest.json"})
        receipt = json.loads((self.day / "archive.json").read_text())
        receipt["supplements"] = [{"key": self.prefix + "/supplements/" + name,
                                  "uri": self.uri + "/supplements/" + name + "?versionId=duplicate-receipt"}
                                 for name in names]
        write_json(self.day / "archive.json", receipt)
        def get(command):
            self.assertEqual(command[3], "get")
            self.assertNotIn("versionId", command[4])
            name = unquote(urlsplit(command[4]).path).rsplit("/", 1)[1]
            destination = Path(command[-1])
            destination.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(self.remote / "supplements" / name, destination)
        for reuse in (None, self.run / "manifest.json"):
            if reuse is not None:
                # Explicit reuse selects its own source even if latest points elsewhere.
                write_json(self.day / "latest.json", {"manifest": str(self.day / "runs/other/manifest.json")})
            with patch("collect_day.run_checked", side_effect=get) as request:
                paths = stage_supplements(self.project, self.day, self.day / ".incomplete-new", reuse)
            self.assertEqual(request.call_count, 2)
            self.assertEqual([path.name for path in paths], list(names))
            self.assertTrue(all(path.read_text().startswith("Original ") for path in paths))
            self.assertFalse((self.day / "supplements").exists())
        local = self.day / "supplements" / names[0]
        local.parent.mkdir()
        local.write_text("Updated local note")
        with patch("collect_day.run_checked", side_effect=get) as request:
            paths = stage_supplements(self.project, self.day, self.day / ".incomplete-new", self.run / "manifest.json")
        self.assertEqual(request.call_count, 1)
        self.assertEqual(paths[0].read_text(), "Updated local note")
        self.assertEqual(json.loads((self.day / "archive.json").read_text()), receipt)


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

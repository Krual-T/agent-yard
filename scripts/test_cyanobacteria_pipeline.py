# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy==2.3.4", "pillow==12.0.0", "scipy==1.18.1", "scikit-image==0.26.0"]
# ///
"""Exercise queue handoff, independent review, and accepted-mask gating."""

from concurrent.futures import ThreadPoolExecutor
from copy import deepcopy
from pathlib import Path
import json
import os
import signal
import subprocess
import sys
import tempfile
import threading
import time
from types import SimpleNamespace
import unittest
from unittest.mock import patch

import numpy as np
from PIL import Image

import cyanobacteria_annotation as annotation
import cyanobacteria_pipeline as pipeline


class PipelineTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        root = Path(self.temp.name)
        packs = root / "packs"
        self.packs = packs
        packs.mkdir()
        self.run = root / "run"
        for index in range(3):
            pack = packs / str(index)
            pack.mkdir()
            Image.new("RGB", (3, 2), (30, 60, 70)).save(pack / "image.png")
            Image.new("RGB", (6, 2)).save(pack / "overview.jpg")
            Image.fromarray(np.array([[0, 1, 1], [2, 3, 3]], dtype=np.uint16)).save(pack / "region-ids.png")
            task = {"schema": annotation.SCHEMA, "image": f"{index}.png", "region_pages": [],
                    "regions": [{"id": r} for r in (1, 2, 3)], "output_size_wh": [3, 2],
                    "crop_xyxy_on_source": [0, 0, 3, 2]}
            annotation.write_json(pack / "task.json", task)
            annotation.write_json(pack / "labels.template.json", self.labels(task["image"]))
        pipeline.init(SimpleNamespace(packs=packs, images=None, source_manifest=None, splits=None,
                                     centers=None, reference=[], regions=12, dataset="test", out=self.run))

    @staticmethod
    def labels(image, pending=False):
        return {"schema": annotation.SCHEMA, "image": image, "background": [1],
                "light": [] if pending else [2], "heavy": [3], "glare_background": [1],
                "review": [2] if pending else [], "note": ""}

    @staticmethod
    def audit(image, verdict="pass"):
        return {"schema": pipeline.AUDIT_SCHEMA, "image": image, "verdict": verdict,
                "issues": [] if verdict == "pass" else [{"regions": [2], "reason": "Mixed algae and water"}], "note": ""}

    def produce(self, worker="p", pending=False):
        inputs = pipeline.claim(self.run, "producer", worker)
        pipeline.submit(self.run, inputs["job_id"], worker, self.labels(inputs["image"], pending))
        return inputs

    def test_handoff_review_export_and_original_grid(self):
        produced = self.produce()
        reviewed = pipeline.claim(self.run, "reviewer", "r")
        self.assertEqual(produced["job_id"], reviewed["job_id"])
        self.assertIn("producer_labels", reviewed)
        self.assertTrue(all(Path(p).is_file() for p in reviewed["images"]))
        pipeline.audit_job(self.run, reviewed["job_id"], "r", self.audit(reviewed["image"]))
        export = self.run / "jobs" / "000001" / "accepted"
        with Image.open(export / "mask.png") as im:
            self.assertEqual(im.mode, "L")
            self.assertEqual(im.size, (3, 2))
            np.testing.assert_array_equal(np.asarray(im), [[0, 0, 0], [1, 2, 2]])
        provenance = annotation.read_json(export / "provenance.json")
        self.assertEqual(provenance["human_review"], "pending")
        self.assertEqual(provenance["producer"], "p")
        self.assertEqual(provenance["reviewer"], "r")

    def test_unresolved_draft_cannot_pass_or_export(self):
        self.produce(pending=True)
        inputs = pipeline.claim(self.run, "reviewer", "r")
        with self.assertRaisesRegex(ValueError, "Resolve review"):
            pipeline.audit_job(self.run, 1, "r", self.audit(inputs["image"]))
        self.assertFalse((self.run / "jobs" / "000001" / "accepted").exists())
        pipeline.audit_job(self.run, 1, "r", self.audit(inputs["image"], "suspect"))
        with pipeline.database(self.run) as db:
            self.assertEqual(db.execute("SELECT status FROM jobs WHERE id=1").fetchone()[0], "suspect")

    def test_cannot_review_own_draft(self):
        self.produce(worker="same")
        self.assertEqual(pipeline.claim(self.run, "reviewer", "same")["state"], "wait")
        self.assertEqual(pipeline.claim(self.run, "reviewer", "other")["job_id"], 1)

    def test_claim_resume_and_wrong_owner(self):
        first = pipeline.claim(self.run, "producer", "p")
        second = pipeline.claim(self.run, "producer", "p")
        self.assertEqual(first["job_id"], second["job_id"])
        with self.assertRaisesRegex(ValueError, "not claimed"):
            pipeline.submit(self.run, 1, "intruder", self.labels(first["image"]))

    def test_atomic_claims_and_bounded_backlog(self):
        with ThreadPoolExecutor(max_workers=2) as pool:
            a, b = list(pool.map(lambda w: pipeline.claim(self.run, "producer", w), ("p1", "p2")))
        self.assertNotEqual(a["job_id"], b["job_id"])
        self.assertEqual(pipeline.claim(self.run, "producer", "p3")["state"], "wait")

    def test_audit_requires_concrete_issues_and_known_ids(self):
        self.produce()
        inputs = pipeline.claim(self.run, "reviewer", "r")
        invalid = self.audit(inputs["image"], "suspect")
        invalid["issues"][0]["regions"] = [99]
        with self.assertRaisesRegex(ValueError, "unknown region"):
            pipeline.audit_job(self.run, 1, "r", invalid)
        invalid["issues"] = []
        with self.assertRaisesRegex(ValueError, "at least one issue"):
            pipeline.audit_job(self.run, 1, "r", invalid)

    def test_pass_with_interrupted_export_can_resume(self):
        self.produce()
        inputs = pipeline.claim(self.run, "reviewer", "r")
        with pipeline.database(self.run) as db:
            db.execute("UPDATE jobs SET status='pass', audit=? WHERE id=1",
                       (pipeline.json.dumps(self.audit(inputs["image"])),))
        first = pipeline.report(SimpleNamespace(run=self.run))
        self.assertEqual(first["pending_exports"], 1)
        self.assertEqual((self.run / "accepted.jsonl").read_text(), "")
        pipeline.publish(self.run, 1)
        pipeline.publish(self.run, 1)
        second = pipeline.report(SimpleNamespace(run=self.run))
        self.assertEqual(second["pending_exports"], 0)
        self.assertIn('"export_ready": true', (self.run / "accepted.jsonl").read_text())

    def test_export_failure_is_recorded_and_recovery_clears_it(self):
        self.produce()
        inputs = pipeline.claim(self.run, "reviewer", "r")
        with patch.object(annotation, "export", side_effect=OSError("disk full")):
            with self.assertRaisesRegex(OSError, "disk full"):
                pipeline.audit_job(self.run, 1, "r", self.audit(inputs["image"]))
        with pipeline.database(self.run) as db:
            row = db.execute("SELECT status,error FROM jobs WHERE id=1").fetchone()
            self.assertEqual(row["status"], "pass")
            self.assertIn("disk full", row["error"])
        pipeline.publish(self.run, 1)
        with pipeline.database(self.run) as db:
            self.assertIsNone(db.execute("SELECT error FROM jobs WHERE id=1").fetchone()[0])

    def test_complete_source_metadata_and_fixed_splits_can_coexist(self):
        root = Path(self.temp.name)
        manifest = root / "source.json"
        annotation.write_json(manifest, {"items": [{"image": f"{i}.png", "camera": "DJI"} for i in range(3)]})
        splits = root / "splits"
        splits.mkdir()
        for index, split in enumerate(("train", "val", "test")):
            (splits / f"{split}.txt").write_text(f"{index}.png\n")
        other_run = root / "combined"
        pipeline.init(SimpleNamespace(packs=self.packs, images=None, source_manifest=manifest, splits=splits,
                                     centers=None, reference=[], regions=12, dataset="V1", out=other_run))
        with pipeline.database(other_run) as db:
            items = [pipeline.json.loads(row[0]) for row in db.execute("SELECT item FROM jobs ORDER BY id")]
        self.assertEqual([item["split"] for item in items], ["train", "val", "test"])
        self.assertTrue(all(item["camera"] == "DJI" for item in items))

    def test_fixed_region_choices_convert_to_standard_labels(self):
        inputs = pipeline.claim(self.run, "producer", "p")
        raw = {"image": inputs["image"], "assignments": {"1": "glare_background", "2": "review", "3": "heavy"}, "note": ""}
        labels = pipeline.decode_assignments(inputs["task"], raw)
        self.assertEqual(labels["background"], [1])
        self.assertEqual(labels["glare_background"], [1])
        self.assertEqual(labels["review"], [2])
        pipeline.submit(self.run, 1, "p", labels)
        reviewed = pipeline.claim(self.run, "reviewer", "r")
        with self.assertRaisesRegex(ValueError, "Resolve review"):
            pipeline.audit_job(self.run, 1, "r", self.audit(reviewed["image"]))

    def test_fixed_choices_require_all_known_regions_and_single_classes(self):
        task = annotation.read_json(self.packs / "0" / "task.json")
        schema = pipeline.output_schema("producer", task)
        self.assertEqual(set(schema["properties"]["assignments"]["required"]), {"1", "2", "3"})
        for choices in ({"1": "background"}, {"1": "background", "2": "light", "99": "heavy"},
                        {"1": "background", "2": "light", "3": "invalid"}):
            with self.assertRaises(ValueError):
                pipeline.decode_assignments(task, {"image": task["image"], "assignments": choices, "note": ""})

    def test_two_pairs_keep_unique_owners_and_complete_handoffs(self):
        pipeline.claim(self.run, "producer", "luna-producer")
        settings = pipeline.config(self.run)
        settings.update(producer_workers=2, reviewer_workers=2, max_inflight=4)
        pipeline.dump(self.run / "run.json", settings)
        gates = {role: threading.Barrier(2) for role in ("producer", "reviewer")}

        def model(run, inputs, role, executable, timeout):
            if inputs["job_id"] in (1, 2):
                gates[role].wait(timeout=10)
            return self.labels(inputs["image"]) if role == "producer" else self.audit(inputs["image"])

        with patch.object(pipeline, "invoke_model", side_effect=model):
            pipeline.run_workers(SimpleNamespace(run=self.run, detach=False, codex="unused", timeout=30))
        with pipeline.database(self.run) as db:
            rows = list(db.execute("SELECT status,producer,reviewer FROM jobs"))
        self.assertEqual([row["status"] for row in rows], ["pass"] * 3)
        self.assertEqual(len({row["producer"] for row in rows}), 2)
        self.assertEqual(len({row["reviewer"] for row in rows}), 2)
        self.assertTrue(all(row["producer"] != row["reviewer"] for row in rows))

    def test_timeout_stops_the_wrapper_and_its_active_child(self):
        root = Path(self.temp.name)
        heartbeat, pidfile = root / "heartbeat", root / "child.pid"
        child = ("import time\nfrom pathlib import Path\np=Path(" + repr(str(heartbeat)) + ")\n"
                 "while True:\n p.write_text(str(time.monotonic_ns()))\n time.sleep(.02)\n")
        wrapper = ("import subprocess,sys,time\nfrom pathlib import Path\n"
                   "p=subprocess.Popen([sys.executable,'-c'," + repr(child) + "])\n"
                   "Path(" + repr(str(pidfile)) + ").write_text(str(p.pid))\n"
                   "time.sleep(30)\n")
        try:
            with (root / "events").open("w") as events, (root / "errors").open("w") as errors:
                with self.assertRaises(subprocess.TimeoutExpired):
                    pipeline.run_model_process([sys.executable, "-c", wrapper], "", events, errors, .5)
            before = heartbeat.read_text()
            time.sleep(.15)
            self.assertEqual(heartbeat.read_text(), before)
        finally:
            if pidfile.exists():
                try:
                    os.kill(int(pidfile.read_text()), signal.SIGKILL)
                except ProcessLookupError:
                    pass

    def test_one_image_timeout_does_not_stop_remaining_images(self):
        def model(run, inputs, role, executable, timeout):
            if role == "producer" and inputs["job_id"] == 1:
                raise subprocess.TimeoutExpired("model", timeout)
            return self.labels(inputs["image"]) if role == "producer" else self.audit(inputs["image"])

        with patch.object(pipeline, "invoke_model", side_effect=model):
            pipeline.run_workers(SimpleNamespace(run=self.run, detach=False, codex="unused", timeout=30))
        with pipeline.database(self.run) as db:
            statuses = [row[0] for row in db.execute("SELECT status FROM jobs ORDER BY id")]
        self.assertEqual(statuses, ["error_producer", "pass", "pass"])

    def test_live_settings_resume_paused_stages_without_restarting_supervisor(self):
        pipeline.configure_workers(self.run, producer_workers=0, reviewer_workers=0)
        called = threading.Event()

        def model(run, inputs, role, executable, timeout):
            called.set()
            return self.labels(inputs["image"]) if role == "producer" else self.audit(inputs["image"])

        thread = threading.Thread(target=pipeline.run_workers,
                                  args=(SimpleNamespace(run=self.run, detach=False, codex="unused", timeout=30),))
        with patch.object(pipeline, "invoke_model", side_effect=model):
            thread.start()
            try:
                self.assertFalse(called.wait(.15))
                pipeline.configure_workers(self.run, producer_workers=2, reviewer_workers=1)
                self.assertTrue(called.wait(3))
                thread.join(5)
                self.assertFalse(thread.is_alive())
            finally:
                (self.run / "STOP").touch()
                thread.join(5)
        with pipeline.database(self.run) as db:
            self.assertEqual(db.execute("SELECT COUNT(*) FROM jobs WHERE status='pass'").fetchone()[0], 3)


class MaskedColorTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.image = self.root / "scene.png"
        self.mask = self.root / "scope.png"
        rgb = np.zeros((24, 36, 3), dtype=np.uint8)
        rgb[:, :12] = [85, 90, 100]
        rgb[:, 12:24] = [80, 120, 85]
        rgb[:, 24:] = [85, 165, 45]
        scope = np.zeros((24, 36), dtype=np.uint8)
        scope[2:10, 2:34] = 255
        scope[14:22, 2:34] = 255
        self.scope = scope > 0
        Image.fromarray(rgb).save(self.image)
        Image.fromarray(scope).save(self.mask)

    def prepare(self, name="pack"):
        pack = self.root / name
        annotation.prepare_masked_colors(SimpleNamespace(image=self.image, bloom_mask=self.mask, out=pack))
        return pack, annotation.read_json(pack / "task.json")

    def test_three_global_groups_preserve_scope_geometry_and_determinism(self):
        pack, task = self.prepare()
        other, again = self.prepare("again")
        ids = np.asarray(Image.open(pack / "region-ids.png"))
        np.testing.assert_array_equal(ids, np.asarray(Image.open(other / "region-ids.png")))
        self.assertEqual(ids.shape, self.scope.shape)
        self.assertTrue(np.all(ids[~self.scope] == 0))
        self.assertTrue(np.all(ids[self.scope] > 0))
        self.assertEqual([r["color_group"] for r in task["regions"]], ["A", "B", "C"])
        self.assertEqual(task["masked_color_centers_ab"], again["masked_color_centers_ab"])
        self.assertEqual(len(task["regions"]), 3)
        for key in ("scope_preview", "group_overview"):
            self.assertTrue((pack / task[key]).is_file())

    def test_group_mapping_glare_export_and_audit_contract(self):
        pack, task = self.prepare()
        raw = {"image": task["image"], "assignments": {"A": 0, "B": 1, "C": 2},
               "glare_background_groups": ["A"], "note": ""}
        labels = pipeline.decode_assignments(task, raw)
        annotation.write_json(self.root / "labels.json", labels)
        out = self.root / "export"
        annotation.export(SimpleNamespace(pack=pack, labels=self.root / "labels.json", out=out))
        mask = np.asarray(Image.open(out / "mask.png"))
        ids = np.asarray(Image.open(pack / "region-ids.png"))
        np.testing.assert_array_equal(mask, np.array([0, 0, 1, 2], dtype=np.uint8)[ids])
        self.assertTrue(np.all(mask[~self.scope] == 0))
        provenance = annotation.read_json(out / "provenance.json")
        self.assertEqual(provenance["bloom_mask"], str(self.mask))
        self.assertEqual(provenance["outside_mask_class"], 0)
        audit = {"schema": pipeline.AUDIT_SCHEMA, "image": task["image"], "verdict": "suspect",
                 "issues": [{"groups": ["B"], "reason": "Visible mixed grades"}], "note": ""}
        converted = pipeline.decode_group_audit(task, audit)
        self.assertEqual(converted["issues"][0]["regions"], [2])
        pipeline.validate_audit(task, labels, converted)
        audit["issues"][0]["groups"] = ["D"]
        with self.assertRaisesRegex(ValueError, "unknown A/B/C"):
            pipeline.decode_group_audit(task, audit)

    def test_repeated_classes_allowed_but_missing_groups_or_glare_conflicts_rejected(self):
        _, task = self.prepare()
        raw = {"image": task["image"], "assignments": {"A": 0, "B": 0, "C": 2},
               "glare_background_groups": [], "note": ""}
        labels = pipeline.decode_assignments(task, raw)
        self.assertEqual(labels["background"], [1, 2])
        raw["glare_background_groups"] = ["C"]
        with self.assertRaises(ValueError):
            pipeline.decode_assignments(task, raw)
        raw["glare_background_groups"] = []
        raw["assignments"].pop("B")
        with self.assertRaises(ValueError):
            pipeline.decode_assignments(task, raw)

    def test_scope_rejects_wrong_size_nonbinary_and_empty_masks(self):
        for index, pixels in enumerate((np.zeros((2, 2), dtype=np.uint8),
                                        np.full((24, 36), 128, dtype=np.uint8),
                                        np.zeros((24, 36), dtype=np.uint8))):
            with self.subTest(index=index):
                Image.fromarray(pixels).save(self.mask)
                with self.assertRaises(ValueError):
                    self.prepare(f"invalid-{index}")

    def test_masked_queue_attaches_all_group_materials_and_exports_only_after_review(self):
        images, masks = self.root / "images", self.root / "masks"
        images.mkdir()
        masks.mkdir()
        (images / self.image.name).symlink_to(self.image)
        (masks / self.image.name).symlink_to(self.mask)
        run = self.root / "run"
        pipeline.init(SimpleNamespace(packs=None, images=images, bloom_masks=masks, source_manifest=None,
                                     splits=None, centers=None, reference=[], regions=24, parallel_pairs=2,
                                     dataset="test", out=run))
        self.assertEqual(pipeline.config(run)["max_inflight"], 4)
        inputs = pipeline.claim(run, "producer", "p1")
        self.assertEqual(set(inputs["template"]["assignments"]), {"A", "B", "C"})
        self.assertTrue(all(Path(p).is_file() for p in inputs["images"]))
        self.assertIn("bloom-range.jpg", [Path(p).name for p in inputs["images"]])
        self.assertIn("groups.jpg", [Path(p).name for p in inputs["images"]])
        raw = {"image": inputs["image"], "assignments": {"A": 0, "B": 1, "C": 2},
               "glare_background_groups": [], "note": ""}
        pipeline.submit(run, 1, "p1", pipeline.decode_assignments(inputs["task"], raw))
        self.assertFalse((run / "jobs/000001/accepted").exists())
        reviewed = pipeline.claim(run, "reviewer", "r1")
        audit = pipeline.decode_group_audit(reviewed["task"], {"schema": pipeline.AUDIT_SCHEMA, "image": reviewed["image"],
                    "verdict": "pass", "issues": [], "note": "可见等级一致", "proposal": {k: v for k, v in raw.items() if k != "image"}})
        pipeline.audit_job(run, 1, "r1", audit)
        self.assertFalse((run / "jobs/000001/accepted").exists())
        with self.assertRaisesRegex(ValueError, "Human selection"):
            pipeline.publish(run, 1)
        self.assertEqual(pipeline.human_next(run)["producer"]["assignments"], raw["assignments"])
        pipeline.human_decide(run, 1, "producer", revision=0)
        self.assertTrue((run / "jobs/000001/human-accepted/mask.png").is_file())

    def reviewable_run(self, name):
        root = self.root / name
        images, masks = root / "images", root / "masks"
        images.mkdir(parents=True)
        masks.mkdir()
        (images / self.image.name).symlink_to(self.image)
        (masks / self.image.name).symlink_to(self.mask)
        run = root / "run"
        pipeline.init(SimpleNamespace(packs=None, images=images, bloom_masks=masks, source_manifest=None,
                                     splits=None, centers=None, reference=[], regions=24, parallel_pairs=1,
                                     dataset="test", out=run))
        first = pipeline.claim(run, "producer", "p")
        raw = {"image": first["image"], "assignments": {"A": 0, "B": 1, "C": 2}, "glare_background_groups": [], "note": "第一份方案"}
        pipeline.submit(run, 1, "p", pipeline.decode_assignments(first["task"], raw))
        second = pipeline.claim(run, "reviewer", "r")
        audit = {"schema": pipeline.AUDIT_SCHEMA, "image": first["image"], "verdict": "suspect",
                 "issues": [{"groups": ["A", "B", "C"], "reason": "等级需要调整"}], "note": "第二份方案",
                 "proposal": {"assignments": {"A": 2, "B": 0, "C": 1}, "glare_background_groups": ["B"], "note": "已调整等级"}}
        pipeline.audit_job(run, 1, "r", pipeline.decode_group_audit(second["task"], audit))
        return run

    def test_chinese_notes_are_required_at_both_queue_handoffs(self):
        run = self.reviewable_run("language")
        with pipeline.database(run) as db:
            row = db.execute("SELECT * FROM jobs WHERE id=1").fetchone()
            first = json.loads(row["labels"])
            audit = json.loads(row["audit"])
            db.execute("UPDATE jobs SET status='annotating' WHERE id=1")
        first["note"] = "Visible algae"
        with self.assertRaisesRegex(ValueError, "中文"):
            pipeline.submit(run, 1, "p", first)
        first["note"] = "可辨认藻体，局部反光不改变等级"
        pipeline.submit(run, 1, "p", first)
        inputs = pipeline.claim(run, "reviewer", "r")
        for field in ("note", "reason", "proposal_note"):
            bad = deepcopy(audit)
            if field == "reason":
                bad["issues"][0]["reason"] = "Different grades"
            elif field == "proposal_note":
                bad["proposal"]["note"] = "Corrected grades"
            else:
                bad["note"] = "Needs review"
            with self.subTest(field=field), self.assertRaisesRegex(ValueError, "中文"):
                pipeline.audit_job(run, 1, "r", pipeline.decode_group_audit(inputs["task"], bad))
        pipeline.audit_job(run, 1, "r", pipeline.decode_group_audit(inputs["task"], audit))

    def test_passing_audit_requires_matching_classes_and_glare(self):
        run = self.reviewable_run("matching")
        with pipeline.database(run) as db:
            first = json.loads(db.execute("SELECT labels FROM jobs WHERE id=1").fetchone()[0])
            db.execute("UPDATE jobs SET status='reviewing' WHERE id=1")
        inputs = annotation.read_json(run / "jobs/000001/reviewer-input.json")
        for assignments, glare in (({"A": 2, "B": 0, "C": 1}, ["B"]),
                                   (first["group_assignments"], ["A"])):
            audit = {"schema": pipeline.AUDIT_SCHEMA, "image": first["image"], "verdict": "pass", "issues": [], "note": "通过",
                     "proposal": {"assignments": assignments, "glare_background_groups": glare, "note": "审核方案"}}
            with self.subTest(assignments=assignments, glare=glare), self.assertRaisesRegex(ValueError, "必须一致"):
                pipeline.audit_job(run, 1, "r", pipeline.decode_group_audit(inputs["task"], audit))
        audit["proposal"] = {"assignments": first["group_assignments"], "glare_background_groups": [], "note": "一致"}
        pipeline.audit_job(run, 1, "r", pipeline.decode_group_audit(inputs["task"], audit))
        self.assertTrue(pipeline.human_next(run)["proposals_agree"])

    def test_reprocessing_item_is_not_presented_as_ready_for_human_selection(self):
        run = self.reviewable_run("reprocessing")
        with pipeline.database(run) as db:
            db.execute("UPDATE jobs SET status='annotating',audit=NULL,reviewer_labels=NULL WHERE id=1")
        self.assertIsNone(pipeline.human_next(run))

    def test_chinese_display_translation_preserves_original_note(self):
        run = self.reviewable_run("translation")
        with pipeline.database(run) as db:
            labels = json.loads(db.execute("SELECT labels FROM jobs WHERE id=1").fetchone()[0])
            labels.update(note="Original English evidence", note_zh="原始证据的中文译文")
            db.execute("UPDATE jobs SET labels=? WHERE id=1", (json.dumps(labels),))
        self.assertEqual(pipeline.human_next(run)["producer"]["note"], "原始证据的中文译文")
        self.assertEqual(labels["note"], "Original English evidence")

    def test_human_can_adopt_either_complete_proposal_and_exports_selected_pixels(self):
        for choice, lookup in (("producer", [0, 0, 1, 2]), ("reviewer", [0, 2, 0, 1])):
            with self.subTest(choice=choice):
                run = self.reviewable_run(choice)
                item = pipeline.human_next(run)
                self.assertNotEqual(item["producer"]["assignments"], item["reviewer"]["assignments"])
                self.assertEqual(pipeline.human_status(run)["counts"]["pending"], 1)
                result = pipeline.human_decide(run, 1, choice, "operator note", item["revision"])
                self.assertTrue(result["export_ready"])
                job = run / "jobs/000001"
                ids = np.asarray(Image.open(job / "pack/region-ids.png"))
                mask = np.asarray(Image.open(job / "human-accepted/mask.png"))
                np.testing.assert_array_equal(mask, np.asarray(lookup, dtype=np.uint8)[ids])
                self.assertIsNone(pipeline.human_next(run))
                provenance = annotation.read_json(job / "human-accepted/provenance.json")
                self.assertEqual(provenance["selected_proposal"], choice)
                self.assertEqual(provenance["status"], "human_accepted")
                self.assertEqual(provenance["rules_version"], pipeline.config(run)["rules_version"])
                with self.assertRaisesRegex(ValueError, "already reviewed"):
                    pipeline.human_decide(run, 1, "producer", revision=0)
                manifest = pipeline.report(SimpleNamespace(run=run))
                self.assertEqual(manifest["human_counts"]["accepted"], 1)

    def test_re_evaluation_is_parked_without_starting_a_consumer(self):
        run = self.reviewable_run("park")
        with patch.object(pipeline, "invoke_model") as invoke:
            result = pipeline.human_decide(run, 1, "re_evaluate", "uncertain", revision=0)
            invoke.assert_not_called()
        self.assertEqual(result["status"], "re_evaluate")
        self.assertFalse(result["export_ready"])
        self.assertIsNone(pipeline.human_next(run))
        status = pipeline.human_status(run)
        self.assertEqual(status["counts"], {"pending": 0, "accepted": 0, "re_evaluate": 1})
        self.assertFalse(status["reevaluation_consumer_enabled"])
        self.assertFalse((run / "jobs/000001/human-accepted").exists())

    def test_independent_worker_settings_persist_and_can_pause_both_stages(self):
        run = self.reviewable_run("settings")
        self.assertEqual(pipeline.configure_workers(run, producer_workers=3, reviewer_workers=1),
                         {"producer_workers": 3, "reviewer_workers": 1, "max_inflight": 4})
        pipeline.configure_workers(run, reviewer_workers=0)
        self.assertEqual(pipeline.config(run)["producer_workers"], 3)
        self.assertEqual(pipeline.config(run)["reviewer_workers"], 0)
        pipeline.configure_workers(run, producer_workers=0)
        self.assertEqual(pipeline.human_status(run)["settings"]["max_inflight"], 1)
        for invalid in (-1, 17, True, 1.5):
            with self.assertRaises(ValueError):
                pipeline.configure_workers(run, producer_workers=invalid)


if __name__ == "__main__":
    unittest.main()

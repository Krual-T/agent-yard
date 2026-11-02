# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy==2.3.4", "pillow==12.0.0", "scikit-image==0.26.0"]
# ///
"""Exercise queue handoff, independent review, and accepted-mask gating."""

from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import tempfile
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


if __name__ == "__main__":
    unittest.main()

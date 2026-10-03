#!/usr/bin/env python3
"""Build fixed V1 validation/test scene variants using the frozen training recipes."""
import argparse
import json
from concurrent.futures import ProcessPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

from build_three_scene_datasets import SCENES, build_one
from prototype import read_csv, validate_split


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--workers", type=int, default=16)
    args = parser.parse_args()
    project, output = args.project.resolve(), args.output.resolve()
    source = (project / "data/蓝藻-分割/v1/dataset").resolve()
    split_dir = project / "splits/v1-date-group-s42"
    rows = read_csv(project / "docs/analysis/v1-scene-index/scene_index.csv")
    validate_split(rows, split_dir)
    held = sorted((r for r in rows if r["split"] in ("validation", "test")), key=lambda r: r["image"])
    # Freeze existing best checkpoint identities before reading any test pixels.
    checkpoints = {}
    for name in ("pooled", *SCENES):
        folder = project / "checkpoints" / f"exp-20261002-three-scenes-v1-{name}"
        run = json.loads((folder / "run_manifest.json").read_text())
        if run["status"] != "success" or not (folder / "best.pt").is_file():
            raise ValueError(f"Checkpoint not complete: {name}")
        expected_train = {r["image"] for r in rows if r["split"] == "train"}
        observed_train = {Path(n).name.split("__")[0].rsplit(".", 1)[0] for n in run["split"]["train_images"]}
        if observed_train != {Path(n).stem for n in expected_train}:
            raise ValueError(f"Training provenance mismatch: {name}")
        if set(run["split"]["val_images"]) != {r["image"] for r in held if r["split"] == "validation"}:
            raise ValueError(f"Validation provenance mismatch: {name}")
        if Path(run["split"]["test_list"]).resolve() != (split_dir / "test.txt").resolve():
            raise ValueError(f"Test provenance mismatch: {name}")
        checkpoints[name] = {"path": str(folder / "best.pt"), "best_epoch": run["best_epoch"],
                             "training_end": run["end_time"], "selected_on": "original validation foreground IoU"}
    output.mkdir(parents=True, exist_ok=False)
    for folder in ("images", "masks", "shared_masks", "splits"):
        (output / folder).mkdir()
    for scene in SCENES:
        for folder in ("images", "masks"):
            (output / scene / folder).mkdir(parents=True)
    manifest = {"status": "building", "created_at": datetime.now(timezone.utc).isoformat(),
                "source_dataset": str(source), "source_split_dir": str(split_dir), "scenes": SCENES,
                "seed_start": 100042, "longest_side": 1996, "checkpoints": checkpoints,
                "policy": "Frozen recipes and best weights; no training or checkpoint reselection; test is now used for evaluation"}
    manifest_path = output / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
    samples = []
    try:
        for row in held:
            for folder, key in (("images", "image"), ("masks", "mask")):
                (output / folder / row[key]).symlink_to(source / folder / row[key])
            samples.append({"image": row["image"], "source_image": row["image"],
                            "source_split": row["split"], "source_date": row["date"],
                            "scene": "original", "level": "original"})
        jobs = [(r, str(source), str(output), 1996, 100042 + i) for i, r in enumerate(held)]
        with ProcessPoolExecutor(max_workers=args.workers) as pool:
            for index, records in enumerate(pool.map(build_one, jobs), 1):
                for r in records:
                    for folder, key in (("images", "image"), ("masks", "mask")):
                        (output / folder / r[key]).symlink_to(output / r["scene"] / folder / r[key])
                samples.extend(records)
                if index % 25 == 0 or index == len(held):
                    print(f"{index}/{len(held)} source images -> {index * 9} fixed variants", flush=True)
        if len(samples) != len(held) * 10 or len({r["image"] for r in samples}) != len(samples):
            raise ValueError("Unexpected evaluation count or duplicate names")
        (output / "samples.jsonl").write_text("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in samples))
        (output / "splits/all.txt").write_text("\n".join(r["image"] for r in samples) + "\n")
        for split in ("validation", "test"):
            (output / "splits" / f"{split}.txt").write_text("\n".join(r["image"] for r in samples if r["source_split"] == split) + "\n")
        manifest.update(status="complete", completed_at=datetime.now(timezone.utc).isoformat(),
                        total=len(samples), validation=sum(r["source_split"] == "validation" for r in samples),
                        test=sum(r["source_split"] == "test" for r in samples))
    except BaseException as exc:
        manifest.update(status="failed", error=repr(exc))
        raise
    finally:
        manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps({k: manifest[k] for k in ("status", "total", "validation", "test")}), flush=True)


if __name__ == "__main__":
    main()

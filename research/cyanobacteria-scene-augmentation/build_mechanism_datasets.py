#!/usr/bin/env python3
"""Build V1 mechanism-directed variants and the full-epoch training protocol."""
import argparse
import json
from collections import Counter
from concurrent.futures import ProcessPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

from mechanism_transforms import LEVELS, SCENES, augment
from prototype import read_csv, validate_split

MODELS = ("pooled", "dark_shadow", "low_contrast", "glare_wave")
TITLES = {"dark_shadow": "低照度／噪声", "low_contrast": "弱藻水分离", "glare_wave": "镜面反光干扰"}
PREVIEW_STEMS = ("DJI_20250408140917_0091_V", "DJI_20250417153430_0098_V",
                 "DJI_20250915110257_0028_V", "DJI_20250918144210_0030_V")
REFERENCES = []


def timestamp():
    return datetime.now(timezone.utc).isoformat()


def save_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")


def read_rgb(path, longest):
    with Image.open(path) as handle:
        rgb = np.asarray(handle.convert("RGB"))
    factor = longest / max(rgb.shape[:2])
    return cv2.resize(rgb, (round(rgb.shape[1] * factor), round(rgb.shape[0] * factor)), interpolation=cv2.INTER_AREA)


def choose_references(rows):
    # Select appearance donors from the frozen TRAIN index only. GT is never
    # passed to the transform and never used to place local synthetic effects.
    candidates = [r for r in rows if r["split"] == "train"
                  and .03 <= float(r["foreground_ratio"]) <= .80
                  and 70 <= float(r["brightness_mean"]) <= 200
                  and float(r["specular_proxy_ratio"]) < .01
                  and float(r["gradient_mean"]) > 4]
    candidates.sort(key=lambda r: (abs(float(r["foreground_background_luma_delta"])), r["image"]))
    chosen, dates, segments = [], Counter(), set()
    for row in candidates:
        if dates[row["date"]] >= 2 or row["capture_segment_id"] in segments:
            continue
        chosen.append(row)
        dates[row["date"]] += 1
        segments.add(row["capture_segment_id"])
        if len(chosen) == 12:
            break
    if len(chosen) < 4:
        raise ValueError("Insufficient train references for weak-separation appearance")
    return chosen


def initialize_references(source, reference_rows):
    global REFERENCES
    cv2.setNumThreads(1)
    REFERENCES = [(r["image"], read_rgb(Path(source) / "images" / r["image"], 512)) for r in reference_rows]


def build_one(job):
    row, source, data, longest, seed = job
    source, data = Path(source), Path(data)
    rgb = read_rgb(source / "images" / row["image"], longest)
    with Image.open(source / "masks" / row["mask"]) as handle:
        mask = np.asarray(handle.convert("L")) > 0
    original_wh = (int(row["width"]), int(row["height"]))
    if (mask.shape[1], mask.shape[0]) != original_wh:
        raise ValueError(f"Source mask geometry mismatch: {row['image']}")
    size = (rgb.shape[1], rgb.shape[0])
    mask = cv2.resize(mask.astype(np.uint8), size, interpolation=cv2.INTER_NEAREST)
    stem = Path(row["image"]).stem
    mask_path = data / "shared_masks" / (stem + ".png")
    if not cv2.imwrite(str(mask_path), mask * 255):
        raise OSError(mask_path)
    # One appearance donor and random realization per scene across severity.
    reference_name, reference = REFERENCES[seed % len(REFERENCES)]
    if reference_name == row["image"]:
        reference_name, reference = REFERENCES[(seed + 1) % len(REFERENCES)]
    records = []
    for scene_index, scene in enumerate(MODELS[1:]):
        scene_seed = seed * 10 + scene_index
        for level in LEVELS:
            image, parameters = augment(rgb, scene, level, scene_seed,
                                        reference=reference if scene == "low_contrast" else None)
            if image.shape != rgb.shape or image.dtype != np.uint8:
                raise ValueError("Augmentation changed geometry or dtype")
            name = f"{stem}__{scene}_{level}"
            image_path = data / "images" / (name + ".jpg")
            if not cv2.imwrite(str(image_path), cv2.cvtColor(image, cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, 95]):
                raise OSError(image_path)
            (data / "masks" / (name + ".png")).symlink_to(mask_path)
            records.append({"image": name + ".jpg", "mask": name + ".png", "scene": scene, "level": level,
                            "source_image": row["image"], "source_mask": row["mask"],
                            "source_split": row["split"], "source_date": row["date"],
                            "seed": scene_seed, "parameters": parameters,
                            "reference_image": reference_name if scene == "low_contrast" else None,
                            "reference_split": "train" if scene == "low_contrast" else None,
                            "original_wh": original_wh, "generated_wh": size})
    return records


def contact_sheet(paths, labels, output):
    tile_w, tile_h, row_h = 400, 300, 334
    canvas = Image.new("RGB", (4 * tile_w, len(paths) * row_h), "#f2f4f6")
    draw = ImageDraw.Draw(canvas)
    for row_index, row in enumerate(paths):
        for col_index, path in enumerate(row):
            with Image.open(path) as handle:
                tile = handle.convert("RGB")
                tile.thumbnail((tile_w, tile_h))
            x, y = col_index * tile_w, row_index * row_h
            draw.text((x + 5, y + 5), labels[row_index][col_index], fill="#142230")
            canvas.paste(tile, (x + (tile_w - tile.width) // 2, y + 28 + (tile_h - tile.height) // 2))
    canvas.save(output, quality=94)


def make_preview(experiment, source, rows, refs):
    preview = experiment / "preview"
    preview.mkdir()
    for row in rows:
        original = read_rgb(source / "images" / row["image"], 1996)
        Image.fromarray(original).save(preview / row["image"], quality=95)
    for level in LEVELS:
        paths, labels = [], []
        for row in rows:
            stem = Path(row["image"]).stem
            paths.append([preview / row["image"]] + [experiment / "dataset/images" / f"{stem}__{s}_{level}.jpg" for s in MODELS[1:]])
            labels.append([stem] + [f"{s} / {level}" for s in MODELS[1:]])
        contact_sheet(paths, labels, preview / f"overview-{level}.jpg")
    ref_paths = []
    for r in refs:
        path = preview / (Path(r["image"]).stem + "-reference.jpg")
        Image.fromarray(read_rgb(source / "images" / r["image"], 512)).save(path)
        ref_paths.append(path)
    contact_sheet([ref_paths[i:i + 4] for i in range(0, len(ref_paths), 4)],
                  [[p.stem for p in ref_paths[i:i + 4]] for i in range(0, len(ref_paths), 4)], preview / "train-references.jpg")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project", type=Path, required=True)
    parser.add_argument("--experiment", type=Path, required=True)
    parser.add_argument("--workers", type=int, default=8)
    parser.add_argument("--longest", type=int, default=1996)
    parser.add_argument("--preview", action="store_true")
    args = parser.parse_args()
    project, experiment = args.project.resolve(), args.experiment.resolve()
    source = (project / "data/蓝藻-分割/v1/dataset").resolve()
    split_dir = project / "splits/v1-date-group-s42"
    rows = read_csv(project / "docs/analysis/v1-scene-index/scene_index.csv")
    validate_split(rows, split_dir)
    if Counter(r["split"] for r in rows) != {"train": 821, "validation": 186, "test": 193}:
        raise ValueError("Expected frozen 1200-image V1 split")
    rows.sort(key=lambda r: r["image"])
    reference_rows = choose_references(rows)
    seeds = {r["image"]: 42 + i for i, r in enumerate(rows)}
    if args.preview:
        rows = [r for r in rows if Path(r["image"]).stem in PREVIEW_STEMS]
        if len(rows) != 4 or any(r["split"] != "train" for r in rows):
            raise ValueError("Preview must use the four selected training photos")
    experiment.mkdir(parents=True, exist_ok=False)
    data = experiment / "dataset"
    for folder in ("images", "masks", "shared_masks", "splits"):
        (data / folder).mkdir(parents=True)
    refs = [{k: r[k] for k in ("image", "date", "split", "capture_segment_id", "foreground_ratio",
                              "foreground_background_luma_delta", "brightness_mean", "specular_proxy_ratio")} for r in reference_rows]
    save_json(experiment / "train_references.json", {"selection": "train only, weak foreground/background luminance separation, date/segment diversity", "references": refs})
    manifest = {"status": "building", "version": "v1-mechanism-scenes-20261004", "created_at": timestamp(),
                "source_dataset": str(source), "source_split_dir": str(split_dir), "seed": 42,
                "preview": args.preview, "longest_side": args.longest, "scenes": SCENES,
                "original_fraction": 0, "reference_images": [r["image"] for r in refs]}
    save_json(data / "manifest.json", manifest)
    samples = []
    try:
        jobs = [(r, str(source), str(data), args.longest, seeds[r["image"]]) for r in rows]
        with (data / "samples.jsonl").open("x") as stream, ProcessPoolExecutor(
                max_workers=args.workers, initializer=initialize_references, initargs=(str(source), reference_rows)) as executor:
            for index, records in enumerate(executor.map(build_one, jobs), 1):
                samples.extend(records)
                for record in records:
                    stream.write(json.dumps(record, ensure_ascii=False) + "\n")
                if index % 25 == 0 or index == len(rows):
                    stream.flush()
                    print(f"{index}/{len(rows)} V1 sources -> {index * 9} variants", flush=True)
        if len(samples) != 9 * len(rows) or len({r["image"] for r in samples}) != len(samples):
            raise ValueError("Unexpected count or duplicate generated names")
        models = {}
        for model in MODELS:
            counts = {}
            for split in ("train", "validation", "test"):
                selected = [r for r in samples if r["source_split"] == split and (model == "pooled" or r["scene"] == model)]
                (data / "splits" / f"{split}-{model}.txt").write_text("".join(r["image"] + "\n" for r in selected))
                counts[split] = len(selected)
                if model == "pooled":
                    (data / "splits" / f"{split}-all.txt").write_text("".join(r["image"] + "\n" for r in selected))
                    (experiment / f"{split}_samples.jsonl").write_text("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in selected))
            models[model] = {"unique_train_files": counts["train"], "train_batches_per_epoch": counts["train"] // 2,
                             "validation_views": counts["validation"], "test_views": counts["test"], "original_fraction": 0}
        if not args.preview:
            previous = json.loads((project / "experiments/v1-epoch-scenes-20261003/protocol.json").read_text())
            protocol = {key: previous[key] for key in ("epoch_definition", "training_drop_last", "final_training_batch_size",
                        "max_epochs", "early_stop_patience_epochs", "validation_every_epochs", "warmup_epochs",
                        "batch_size", "grad_accum_steps", "checkpoint_selection", "class_weights")}
            protocol.update(version=manifest["version"], status="prepared", models=models, source_dataset=str(source),
                            dataset=str(data), initialization="same E0, fresh optimizer", checkpoint_prefix="exp-20261004-v1-mechanism",
                            scene_titles=TITLES, test_policy="Frozen augmented test; evaluated after routing is fixed",
                            training_description="V1成像机制增强；三专家各2463张，混合7389张；全量epoch、最多60轮、patience12；共同E0初始化，原图比例0。")
            save_json(experiment / "protocol.json", protocol)
        else:
            make_preview(experiment, source, rows, reference_rows)
        manifest.update(status="complete", completed_at=timestamp(), total_augmented=len(samples), models=models)
    except BaseException as exc:
        manifest.update(status="failed", error=repr(exc))
        raise
    finally:
        save_json(data / "manifest.json", manifest)
    print(json.dumps({"status": manifest["status"], "total": len(samples), "models": models}, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Prepare train-only composites and fine-tune two candidate experts plus a control."""

from __future__ import annotations

import argparse
import importlib.util
import json
import os
import random
import shutil
import sys
from collections import defaultdict
from dataclasses import replace
from pathlib import Path

os.environ.setdefault("NO_ALBUMENTATIONS_UPDATE", "1")
os.environ.setdefault("HF_HUB_OFFLINE", "1")

import cv2
import numpy as np
from PIL import Image

from prototype import from_linear, read_csv, to_linear, validate_split


PROFILES = {"control": "gamma", "lowcontrast": "pilot_lowcontrast", "waterpatch": "pilot_waterpatch"}


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n")


def import_engine(path):
    spec = importlib.util.spec_from_file_location("barrientos_pilot_engine", path)
    engine = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = engine
    spec.loader.exec_module(engine)
    return engine


def read_pair(root, row, longest=1996):
    with Image.open(root / "images" / row["image"]) as im:
        rgb = np.asarray(im.convert("RGB"))
    with Image.open(root / "masks" / row["mask"]) as im:
        mask = np.asarray(im.convert("L")) > 0
    assert rgb.shape[:2] == mask.shape
    h, w = mask.shape
    factor = longest / max(h, w)
    size = (round(w * factor), round(h * factor))
    return (cv2.resize(rgb, size, interpolation=cv2.INTER_LINEAR),
            cv2.resize(mask.astype(np.uint8), size, interpolation=cv2.INTER_NEAREST))


def prepare(args):
    project, output = args.project, args.experiment
    if (output / "dataset_manifest.json").exists():
        raise FileExistsError("This experiment already has a dataset manifest")
    split = project / "splits/v1-date-group-s42"
    rows = read_csv(project / "docs/analysis/v1-scene-index/scene_index.csv")
    validate_split(rows, split)
    train_rows = [r for r in rows if r["split"] == "train"]
    train_by_stem = {Path(r["image"]).stem: r for r in train_rows}
    preview = json.loads(args.preview_manifest.read_text())
    donor_stems = sorted({Path(r["source_image"]).stem for r in preview["records"]})
    assert set(donor_stems) <= set(train_by_stem)
    root = (project / "data/蓝藻-分割/v1/dataset").resolve()
    output.mkdir(parents=True, exist_ok=True)
    images, masks = output / "synthetic/images", output / "synthetic/masks"
    images.mkdir(parents=True, exist_ok=False)
    masks.mkdir(parents=True, exist_ok=False)
    engine_path = project / "scripts/build_barrientos_composites.py"
    engine = import_engine(engine_path)
    shutil.copy2(engine_path, output / "barrientos_engine_snapshot.py")
    pool = []
    for stem in donor_stems:
        rgb, mask = read_pair(root, train_by_stem[stem])
        count, labels, stats, _ = cv2.connectedComponentsWithStats(mask, connectivity=8)
        for k in range(1, count):
            x, y, w, h, area = [int(v) for v in stats[k]]
            if area < 1200 or x <= 1 or y <= 1 or x + w >= mask.shape[1] - 1 or y + h >= mask.shape[0] - 1:
                continue
            if w > .34 * mask.shape[1] or h > .38 * mask.shape[0]:
                continue
            pool.append((stem, [x, y, w, h, area], rgb[y:y+h, x:x+w].copy(),
                         (labels[y:y+h, x:x+w] == k).astype(np.uint8)))
    if not pool:
        raise ValueError("No train donor patches")

    by_date = defaultdict(list)
    for row in train_rows:
        if (row["review_candidate_specular"] == "True" or row["review_candidate_wave_texture"] == "True") and float(row["foreground_ratio"]) < .7:
            by_date[row["date"]].append(row)
    rng = random.Random(42)
    for group in by_date.values():
        rng.shuffle(group)
    candidates = []
    while any(by_date.values()):
        for date in sorted(by_date):
            if by_date[date]:
                candidates.append(by_date[date].pop())
    records, skipped = [], []
    for row in candidates:
        if len(records) >= args.count:
            break
        bg, bm = read_pair(root, row)
        h, w = bm.shape
        small = cv2.resize(bg, (round(w * 640 / max(h, w)), round(h * 640 / max(h, w))))
        try:
            valid = engine.automatic_water_region(small)
        except ValueError:
            skipped.append({"image": row["image"], "reason": "no_heuristic_water_region"})
            continue
        valid = cv2.resize(valid, (w, h), interpolation=cv2.INTER_NEAREST)
        valid[cv2.dilate(bm, np.ones((9, 9), np.uint8)) > 0] = 0
        chosen = None
        for _ in range(35):
            donor, bbox, patch, pm = rng.choice(pool)
            if donor == Path(row["image"]).stem:
                continue
            angle, scale, flip = rng.uniform(-20, 20), rng.uniform(.8, 1.2), rng.random() < .5
            transformed, tm = engine.rotate_scale_patch(patch, pm, angle, scale, flip)
            pos = engine.choose_position(rng, tm, bm, valid, attempts=80)
            if pos is not None:
                chosen = donor, bbox, transformed, tm, angle, scale, flip, pos
                break
        if chosen is None:
            skipped.append({"image": row["image"], "reason": "no_valid_placement"})
            continue
        donor, bbox, patch, pm, angle, scale, flip, (x, y) = chosen
        result, result_mask = engine.composite(bg, bm, patch, pm, x, y, .85, 2, 0.)
        added = np.zeros_like(bm)
        added[y:y+pm.shape[0], x:x+pm.shape[1]] = pm
        assert np.all(valid[added > 0]) and not np.any(bm[added > 0])
        assert np.array_equal(result_mask, bm | added)
        assert np.array_equal(result[added == 0], bg[added == 0])
        image_name, mask_name = Path(row["image"]).stem + ".png", row["mask"]
        # Lossless RGB keeps the verified unchanged-pixel boundary exact.
        Image.fromarray(result).save(images / image_name)
        Image.fromarray(result_mask * 255).save(masks / mask_name)
        records.append({"background": row["image"], "source": donor, "split": "train", "date": row["date"],
                        "image": str(images / image_name), "mask": str(masks / mask_name),
                        "source_component_bbox": bbox, "position_xy": [x, y], "rotation": angle,
                        "scale": scale, "flip": flip, "new_foreground_pixels": int(added.sum())})
        if len(records) % 32 == 0:
            print(f"Prepared {len(records)}/{args.count} train composites", flush=True)
    if not records:
        raise ValueError("No composites generated")
    payload = {"status": "ready_for_pilot", "seed": 42, "dataset_root": str(root),
               "split_dir": str(split), "donor_train_images": donor_stems,
               "eligible_components": len(pool), "target_candidates": len(candidates),
               "requested_count": args.count, "count": len(records), "records": records, "skipped": skipped,
               "background_selection": "unreviewed specular OR wave_texture proxy; foreground ratio < .7",
               "placement": "heuristic water ROI, excluding existing bloom; NOT field truth",
               "geometry": "longest-side 1996 training resize plane, rotation +/-20, scale .8-1.2",
               "blend": {"alpha": .85, "feather": 2, "color_match": 0.},
               "training_swap_probability": .8,
               "limitations": ["visual artifacts accepted for pilot", "scene buckets are proxies", "no test pixels opened"]}
    write_json(output / "dataset_manifest.json", payload)
    print(json.dumps({"count": len(records), "candidates": len(candidates), "skipped": len(skipped),
                      "dates": sorted({r["date"] for r in records})}, ensure_ascii=False), flush=True)


def train(args):
    import torch
    sys.path.insert(0, str(args.project / "src"))
    from cyanobacteria_mae import train_segmentation as training

    data = json.loads((args.experiment / "dataset_manifest.json").read_text())
    original_build, original_spec = training.build_transforms, training.augmentation_spec
    original_subset = training.TransformedSubset
    original_class_weights = training.load_or_compute_class_weights
    profile = PROFILES[args.recipe]
    swaps = {r["background"]: r for r in data["records"]}
    train_names = set((Path(data["split_dir"]) / "train.txt").read_text().splitlines())
    assert set(swaps) <= train_names

    class LowContrast(training.A.ImageOnlyTransform):
        def __init__(self, alpha_range=(.65, .85), p=.5):
            super().__init__(p=p)
            self.alpha_range = alpha_range

        def get_params(self):
            return {"alpha": self.py_random.uniform(*self.alpha_range)}

        def apply(self, img, alpha=1., **params):
            linear = to_linear(img)
            mean = linear.mean(axis=(0, 1), keepdims=True)
            return from_linear(mean + alpha * (linear - mean))

        def get_transform_init_args_names(self):
            return ("alpha_range",)

    def build(cfg, training_mode=None, **kwargs):
        is_training = kwargs.get("training", training_mode)
        result = original_build(replace(cfg, augmentation_profile="gamma"), is_training)
        if is_training and args.recipe == "lowcontrast":
            transforms = result.transforms[:-2] + [LowContrast()] + result.transforms[-2:]
            return training.A.Compose(transforms, seed=cfg.seed, mask_interpolation=cv2.INTER_NEAREST)
        return result

    def spec(name):
        value = original_spec("gamma")
        value["profile"] = name
        value["pilot_recipe"] = args.recipe
        if args.recipe == "lowcontrast":
            value["transforms"].append({"name": "linear_RGB_mean_contrast", "alpha": [.65, .85], "p": .5})
        if args.recipe == "waterpatch":
            value["dataset_replacement"] = {"manifest": str(args.experiment / "dataset_manifest.json"), "probability": .8,
                                            "full_train_rehearsal": True, "class_weights": "original train masks"}
        return value

    class SwapBase:
        def __init__(self, base):
            self.base = base

        def __getitem__(self, index):
            name = self.base.images[index].name
            record = swaps.get(name)
            if record is None or random.random() >= .8:
                return self.base[index]
            with Image.open(record["image"]) as im:
                image = np.asarray(im.convert("RGB"))
            with Image.open(record["mask"]) as im:
                mask = np.asarray(im.convert("L"))
            return {"image": image, "mask": mask, "img_path": str(self.base.images[index])}

    class PilotSubset(original_subset):
        def __init__(self, base, indices, transform):
            names = {base.images[i].name for i in indices}
            if args.recipe == "waterpatch" and names <= train_names:
                base = SwapBase(base)
            super().__init__(base, indices, transform)

    training.build_transforms, training.augmentation_spec = build, spec
    training.TransformedSubset = PilotSubset
    checkpoint_dir = args.project / "checkpoints" / f"exp-20261002-v1-scene-{args.recipe}-r1"
    e0 = args.project / "checkpoints/exp-20260828-v1-date-s42-gamma-r1/best.pt"
    training.assert_checkpoint_dir_available(checkpoint_dir, None)

    def cached_class_weights(mask_paths, cache_path, device, write_cache=True):
        # The trainer first reserves an empty run directory. Copy its compatible
        # original-train cache only when the trainer requests class weights.
        if not cache_path.exists():
            shutil.copy2(e0.parent / "class_weights.json", cache_path)
        return original_class_weights(mask_paths, cache_path, device, write_cache)

    training.load_or_compute_class_weights = cached_class_weights
    cfg = training.Config(dataset_root=Path(data["dataset_root"]), image_dirname="images", mask_dirname="masks",
                          encoder_name="mit_b3", encoder_weights=None, input_crop_size=896, resize_shorter_side=1536,
                          batch_size=2, num_workers=6, encoder_lr=3e-5, head_lr=3e-5, weight_decay=.01,
                          max_epochs=args.epochs, grad_accum_steps=4, checkpoint_dir=checkpoint_dir,
                          train_list=Path(data["split_dir"]) / "train.txt", val_list=Path(data["split_dir"]) / "val.txt",
                          test_list=Path(data["split_dir"]) / "test.txt", seed=42, freeze_epochs=0,
                          warmup_epochs=1, early_stop_patience=args.epochs, export_onnx=False,
                          augmentation_profile=profile, selection_metric="foreground_iou")
    training.set_seed(42)
    if args.phase == "check":
        json.dumps(training.augmentation_manifest(cfg))
        dataset = training.CyanobacteriaSegDataset(cfg.dataset_root, "images", "masks")
        ti, vi, _ = training.make_split_indices(dataset, cfg)
        td = PilotSubset(dataset, ti, build(cfg, training=True))
        vd = PilotSubset(dataset, vi, build(cfg, training=False))
        assert vd.base is dataset
        assert isinstance(td.base, SwapBase) == (args.recipe == "waterpatch")
        # Exercise one actual train item and one real validation item; no test pixels.
        for subset in (td, vd):
            sample = subset[0]
            assert sample["image"].shape == (3, 896, 896)
            assert sample["mask"].shape == (896, 896)
            assert torch.isfinite(sample["image"]).all()
        print(f"{args.recipe}: transform serialization and train/val replacement boundary passed", flush=True)
        return
    device, _, rank, world_size = training.setup_distributed()
    if world_size != 1 or device.type != "cuda":
        raise ValueError("Pilot expects one CUDA GPU per run")
    try:
        training.run_training(cfg, device, init_weights_path=e0)
    finally:
        training.cleanup_distributed()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("phase", choices=("prepare", "check", "train"))
    parser.add_argument("--project", type=Path, required=True)
    parser.add_argument("--experiment", type=Path, required=True)
    parser.add_argument("--preview-manifest", type=Path)
    parser.add_argument("--recipe", choices=PROFILES)
    parser.add_argument("--count", type=int, default=256)
    parser.add_argument("--epochs", type=int, default=8)
    args = parser.parse_args()
    if args.phase == "prepare":
        prepare(args)
    else:
        train(args)


if __name__ == "__main__":
    main()

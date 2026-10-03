#!/usr/bin/env python3
"""Materialize three full scene-directed training datasets from the fixed V1 split."""

from __future__ import annotations

import argparse
import json
from concurrent.futures import ProcessPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

from prototype import from_linear, read_csv, to_linear, validate_split


SCENES = {
    "dark_shadow": {
        "title": "暗光与阴影", "mechanism": "Reduced incident light and spatial shading",
        "levels": [{"ev": -.5, "shadow": .15}, {"ev": -1., "shadow": .30}, {"ev": -1.5, "shadow": .45}],
    },
    "low_contrast": {
        "title": "低对比", "mechanism": "Reduced target/background appearance separation",
        "levels": [{"contrast": .8}, {"contrast": .6}, {"contrast": .4}],
    },
    "glare_wave": {
        "title": "反光与波纹干扰", "mechanism": "Spatially varying reflected-light interference",
        "levels": [{"opacity": .12}, {"opacity": .25}, {"opacity": .40}],
    },
}
LEVELS = ("weak", "medium", "strong")


def illumination_fields(height, width, seed):
    """Image-independent fields: no GT mask is used to place synthetic lighting."""
    rng = np.random.default_rng(seed)
    sh = max(32, round(height * 512 / max(height, width)))
    sw = max(32, round(width * 512 / max(height, width)))
    yy, xx = np.mgrid[:sh, :sw].astype(np.float32)
    xx, yy = xx / max(1, sw - 1), yy / max(1, sh - 1)
    angle = rng.uniform(-np.pi, np.pi)
    u = (xx - .5) * np.cos(angle) + (yy - .5) * np.sin(angle)
    v = -(xx - .5) * np.sin(angle) + (yy - .5) * np.cos(angle)
    shadow = (1 + np.tanh((u - rng.uniform(-.15, .15)) / .18)) / 2
    coarse = rng.random((16, 22), dtype=np.float32)
    coarse = np.clip(cv2.resize(coarse, (sw, sh), interpolation=cv2.INTER_CUBIC), 0, 1)
    phase = 110 * v + 18 * coarse + 6 * np.sin(13 * u)
    ridges = ((1 + np.sin(phase)) / 2) ** 6
    secondary = ((1 + np.sin(173 * v + 13 * coarse + rng.uniform(0, 6))) / 2) ** 8
    cx, cy = rng.uniform(.2, .8, size=2)
    envelope = np.exp(-.5 * (((xx - cx) / .40) ** 2 + ((yy - cy) / .30) ** 2))
    glare = np.clip(envelope * (.12 + .58 * ridges + .30 * secondary) * (.5 + .5 * coarse), 0, 1)
    return (cv2.resize(shadow.astype(np.float32), (width, height), interpolation=cv2.INTER_LINEAR),
            cv2.resize(glare.astype(np.float32), (width, height), interpolation=cv2.INTER_LINEAR))


def save_jpeg(path, rgb):
    written = cv2.imwrite(str(path), cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, 95])
    if not written:
        raise OSError(f"Could not write {path}")


def build_one(job):
    cv2.setNumThreads(1)
    row, source_dir, output_dir, longest, seed = job
    source, output = Path(source_dir), Path(output_dir)
    with Image.open(source / "images" / row["image"]) as handle:
        rgb = np.asarray(handle.convert("RGB"))
    with Image.open(source / "masks" / row["mask"]) as handle:
        mask = np.asarray(handle.convert("L")) > 0
    if rgb.shape[:2] != mask.shape:
        raise ValueError(f"Image/mask shape mismatch: {row['image']}")
    original_wh = [rgb.shape[1], rgb.shape[0]]
    factor = longest / max(mask.shape)
    size = (round(mask.shape[1] * factor), round(mask.shape[0] * factor))
    rgb = cv2.resize(rgb, size, interpolation=cv2.INTER_LINEAR)
    mask = cv2.resize(mask.astype(np.uint8), size, interpolation=cv2.INTER_NEAREST)
    stem = Path(row["image"]).stem
    mask_path = output / "shared_masks" / (stem + ".png")
    if not cv2.imwrite(str(mask_path), mask * 255):
        raise OSError(f"Could not write {mask_path}")
    linear = to_linear(rgb)
    mean = linear.mean(axis=(0, 1), keepdims=True)
    shadow, glare = illumination_fields(mask.shape[0], mask.shape[1], seed)
    records = []
    for scene, specification in SCENES.items():
        for level, params in zip(LEVELS, specification["levels"]):
            if scene == "dark_shadow":
                transformed = linear * (2 ** params["ev"]) * (1 - params["shadow"] * shadow[..., None])
            elif scene == "low_contrast":
                transformed = mean + params["contrast"] * (linear - mean)
            else:
                opacity = params["opacity"] * glare[..., None]
                transformed = linear * (1 - opacity) + opacity
            image = from_linear(transformed)
            if image.shape[:2] != mask.shape or image.dtype != np.uint8:
                raise ValueError("Augmentation broke image/mask geometry")
            new_stem = f"{stem}__{scene}_{level}"
            name = new_stem + ".jpg"
            save_jpeg(output / scene / "images" / name, image)
            (output / scene / "masks" / (new_stem + ".png")).symlink_to(mask_path)
            records.append({"scene": scene, "level": level, "image": name,
                            "mask": new_stem + ".png", "source_image": row["image"],
                            "source_mask": row["mask"], "source_split": row["split"], "source_date": row["date"],
                            "seed": seed, "parameters": params, "original_wh": original_wh,
                            "generated_wh": list(size), "mask_policy": "nearest resize only; no geometric warp"})
    return records


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--workers", type=int, default=8)
    parser.add_argument("--longest", type=int, default=1996)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()
    output = args.output.resolve()
    source = (args.project / "data/蓝藻-分割/v1/dataset").resolve()
    split_dir = args.project / "splits/v1-date-group-s42"
    rows = read_csv(args.project / "docs/analysis/v1-scene-index/scene_index.csv")
    validate_split(rows, split_dir)
    train = sorted((r for r in rows if r["split"] == "train"), key=lambda r: r["image"])
    output.mkdir(parents=True, exist_ok=False)
    (output / "shared_masks").mkdir()
    for scene in SCENES:
        for folder in ("images", "masks", "splits"):
            (output / scene / folder).mkdir(parents=True)
        # Preserve the original raw images, masks and held-out validation/test.
        # Only train pixels are opened by this builder; held-out files are links.
        for row in rows:
            for folder, key in (("images", "image"), ("masks", "mask")):
                origin = source / folder / row[key]
                if not origin.is_file():
                    raise FileNotFoundError(origin)
                (output / scene / folder / row[key]).symlink_to(origin)
        for filename in ("val.txt", "test.txt"):
            (output / scene / "splits" / filename).symlink_to((split_dir / filename).resolve())
    manifest = {"version": "nationalday-three-scenes-v1", "status": "building",
                "created_at": datetime.now(timezone.utc).isoformat(), "source_dataset": str(source),
                "source_split_dir": str(split_dir.resolve()), "seed": args.seed,
                "longest_side": args.longest, "scenes": SCENES,
                "train_sources": len(train), "validation": sum(r["split"] == "validation" for r in rows),
                "test": sum(r["split"] == "test" for r in rows),
                "original_fraction": .25, "augmented_fraction": .75,
                "notes": ["Fixed engineering scene hypotheses, not ecological categories",
                          "Glare/wave is synthetic lighting interference, not a calibrated water-rendering model",
                          "No manual visual approval gate; real validation measures downstream utility",
                          "Only train images augmented; original validation/test are unchanged links"]}
    manifest_path = output / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
    by_scene = {name: [r["image"] for r in train] for name in SCENES}
    jobs = [(row, str(source), str(output), args.longest, args.seed + index) for index, row in enumerate(train)]
    try:
        with (output / "samples.jsonl").open("x") as stream, ProcessPoolExecutor(max_workers=args.workers) as executor:
            for index, records in enumerate(executor.map(build_one, jobs), 1):
                for record in records:
                    by_scene[record["scene"]].append(record["image"])
                    stream.write(json.dumps(record, ensure_ascii=False) + "\n")
                if index % 50 == 0 or index == len(train):
                    stream.flush()
                    print(f"{index}/{len(train)} source images -> {index * 9} scene augmentations", flush=True)
        held_out = {r["image"] for r in rows if r["split"] != "train"}
        for scene, names in by_scene.items():
            if len(names) != len(train) * 4 or len(set(names)) != len(names) or set(names) & held_out:
                raise ValueError(f"Invalid train membership in {scene}")
            (output / scene / "splits/train.txt").write_text("\n".join(names) + "\n")
        manifest.update(status="complete", completed_at=datetime.now(timezone.utc).isoformat(),
                        train_per_scene=len(train) * 4, augmented_per_scene=len(train) * 3,
                        total_augmented=len(train) * 9,
                        checks=["source split/date isolation", "train-only augmentation",
                                "image/mask alignment during generation", "exact and unique train membership"])
    except BaseException as exc:
        manifest.update(status="failed", error=repr(exc))
        raise
    finally:
        manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps({key: manifest[key] for key in ["status", "train_per_scene", "augmented_per_scene", "total_augmented"]}), flush=True)


if __name__ == "__main__":
    main()

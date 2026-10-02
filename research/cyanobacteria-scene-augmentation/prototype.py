#!/usr/bin/env python3
"""Preview scene-directed photometric hypotheses; never produce approved train data."""

from __future__ import annotations

import argparse
import csv
import json
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw


SCENES = {
    "dark_shadow": [
        {"ev": -0.3, "shadow": 0.15},
        {"ev": -0.6, "shadow": 0.30},
        {"ev": -1.0, "shadow": 0.45},
    ],
    "low_contrast": [{"alpha": 0.85}, {"alpha": 0.65}, {"alpha": 0.45}],
    "highlight_proxy": [{"opacity": 0.15}, {"opacity": 0.30}, {"opacity": 0.50}],
}
PROXIES = {
    "dark": "review_candidate_dark",
    "low_contrast": "review_candidate_low_contrast",
    "specular": "review_candidate_specular",
    "wave_texture": "review_candidate_wave_texture",
    "sparse": "review_candidate_sparse",
    "complex_boundary": "review_candidate_complex_boundary",
}
LEVELS = ["weak", "medium", "strong"]


def read_csv(path):
    with path.open(newline="") as handle:
        return list(csv.DictReader(handle))


def to_linear(rgb):
    x = np.asarray(rgb, dtype=np.float32) / 255
    return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)


def from_linear(x):
    x = np.clip(x, 0, 1)
    s = np.where(x <= 0.0031308, 12.92 * x, 1.055 * x ** (1 / 2.4) - 0.055)
    return np.round(np.clip(s * 255, 0, 255)).astype(np.uint8)


def augment(rgb, scene, params, seed):
    """No mask input: the augmentation cannot exploit GT location or target statistics."""
    x = to_linear(rgb)
    height, width = x.shape[:2]
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[:height, :width].astype(np.float32)
    xx, yy = xx / width, yy / height
    if scene == "dark_shadow":
        angle = rng.uniform(0, 2 * np.pi)
        direction = (xx - 0.5) * np.cos(angle) + (yy - 0.5) * np.sin(angle)
        field = (1 + np.tanh(direction / 0.14)) / 2
        x = x * (2 ** params["ev"]) * (1 - params["shadow"] * field[..., None])
    elif scene == "low_contrast":
        mean = x.mean(axis=(0, 1), keepdims=True)
        x = mean + params["alpha"] * (x - mean)
    elif scene == "highlight_proxy":
        # A visual hypothesis, NOT a physically calibrated water specular model.
        cx, cy = rng.uniform(0.25, 0.75, size=2)
        angle = rng.uniform(-0.5, 0.5)
        u = (xx - cx) * np.cos(angle) + (yy - cy) * np.sin(angle)
        v = -(xx - cx) * np.sin(angle) + (yy - cy) * np.cos(angle)
        envelope = np.exp(-0.5 * ((u / 0.30) ** 2 + (v / 0.20) ** 2))
        texture = 0.50 + 0.50 * np.sin(220 * v + 12 * np.sin(15 * u)) ** 2
        opacity = params["opacity"] * envelope * texture
        x = x * (1 - opacity[..., None]) + opacity[..., None]
    else:
        raise ValueError(scene)
    return from_linear(x)


def select_train(rows, count):
    """Round-robin dates and foreground bins; prefer distinct capture segments."""
    by_date = defaultdict(list)
    for row in rows:
        if row["split"] == "train":
            by_date[row["date"]].append(row)
    selected, segments = [], set()
    for round_index in range(count):
        for date in sorted(by_date):
            target = [0.03, 0.20, 0.60, 0.90][len(selected) % 4]
            candidates = sorted(
                by_date[date],
                key=lambda r: (abs(float(r["foreground_ratio"]) - target), r["image"]),
            )
            candidate = next((r for r in candidates if r["capture_segment_id"] not in segments), None)
            if candidate is None:
                continue
            selected.append(candidate)
            segments.add(candidate["capture_segment_id"])
            by_date[date].remove(candidate)
            if len(selected) == count:
                return selected
    if len(selected) < count:
        used = {r["image"] for r in selected}
        remaining = sorted((r for r in rows if r["split"] == "train" and r["image"] not in used), key=lambda r: r["image"])
        selected.extend(remaining[:count - len(selected)])
    return selected


def load_pair(root, row, max_side):
    image_path, mask_path = root / "images" / row["image"], root / "masks" / row["mask"]
    with Image.open(image_path) as source:
        image = source.convert("RGB")
    original_size = image.size
    with Image.open(mask_path) as source:
        mask = source.convert("L")
    if mask.size != original_size:
        raise ValueError(f"Image/mask geometry mismatch: {row['image']}")
    image.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)
    mask = mask.resize(image.size, Image.Resampling.NEAREST)
    binary = np.asarray(mask) > 0
    return np.asarray(image), binary, original_size


def overlay(rgb, mask):
    result = np.array(rgb, copy=True)
    result[mask] = np.round(result[mask] * 0.65 + np.array([255, 30, 30]) * 0.35).astype(np.uint8)
    return result


def diagnostics(rgb, mask):
    x = np.asarray(rgb, dtype=np.float32)
    luma = x @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    delta = None
    if mask.any() and (~mask).any():
        delta = float(abs(luma[mask].mean() - luma[~mask].mean()))
    return {
        "luma_mean": float(luma.mean()),
        "luma_std": float(luma.std()),
        "near_white_ratio": float((luma >= 245).mean()),
        "near_black_ratio": float((luma <= 10).mean()),
        "gt_fg_bg_luma_delta_review_only": delta,
    }


def tile(rgb, label, width=280, height=210):
    cell = Image.new("RGB", (width, height + 42), "white")
    im = Image.fromarray(rgb)
    im.thumbnail((width, height), Image.Resampling.LANCZOS)
    cell.paste(im, ((width - im.width) // 2, (height - im.height) // 2))
    draw = ImageDraw.Draw(cell)
    for index, line in enumerate(label.split("\n")[:2]):
        draw.text((5, height + 4 + index * 15), line[:43], fill="black")
    return cell


def save_pages(rows, directory, prefix, title, per_page=4):
    directory.mkdir(parents=True, exist_ok=True)
    paths = []
    for start in range(0, len(rows), per_page):
        group = rows[start:start + per_page]
        columns = max(len(row) for row in group)
        sheet = Image.new("RGB", (columns * 280, len(group) * 252 + 32), "#e8e8e8")
        ImageDraw.Draw(sheet).text((8, 9), title, fill="black")
        for i, row in enumerate(group):
            for j, cell in enumerate(row):
                sheet.paste(cell, (j * 280, 32 + i * 252))
        path = directory / f"{prefix}-{start // per_page + 1:02d}.jpg"
        sheet.save(path, quality=92)
        paths.append(str(path.relative_to(directory.parent)))
    return paths


def validate_split(rows, split_dir):
    names, dates = {}, {}
    for split, filename in [("train", "train.txt"), ("validation", "val.txt"), ("test", "test.txt")]:
        names[split] = set((split_dir / filename).read_text().splitlines())
        index_names = {r["image"] for r in rows if r["split"] == split}
        if index_names != names[split]:
            raise ValueError(f"Scene index differs from authoritative {split} list")
        dates[split] = {r["date"] for r in rows if r["split"] == split}
    for left, right in [("train", "validation"), ("train", "test"), ("validation", "test")]:
        if names[left] & names[right] or dates[left] & dates[right]:
            raise ValueError(f"Split isolation violated: {left}/{right}")


def self_test():
    rgb = np.arange(12 * 16 * 3, dtype=np.uint16).reshape(12, 16, 3).astype(np.uint8)
    original = rgb.copy()
    for scene, levels in SCENES.items():
        for params in levels:
            result = augment(rgb, scene, params, 42)
            assert result.shape == rgb.shape and result.dtype == np.uint8
            assert np.array_equal(result, augment(rgb, scene, params, 42))
    assert np.array_equal(rgb, original)
    assert np.array_equal(from_linear(to_linear(rgb)), rgb)
    identity = augment(rgb, "low_contrast", {"alpha": 1.0}, 42)
    assert np.array_equal(identity, rgb)
    constant = np.full_like(rgb, 128)
    assert np.array_equal(augment(constant, "low_contrast", {"alpha": 0.45}, 42), constant)
    values = [diagnostics(augment(rgb, "low_contrast", p, 42), rgb[..., 0] > 100)["luma_std"] for p in SCENES["low_contrast"]]
    assert values[0] > values[1] > values[2]
    rows = [{"image": "a", "split": "validation", "date": "1", "foreground_ratio": "0.1", "capture_segment_id": "1"}]
    assert not select_train(rows, 1)
    print("PASS: transforms, reproducibility, source immutability, round trip, strength ordering, train-only selection")


def run(args):
    rows = read_csv(args.scene_index)
    validate_split(rows, args.split_dir)
    metrics = {r["image"]: r for r in read_csv(args.eval_csv)}
    validation = [r for r in rows if r["split"] == "validation"]
    if set(metrics) != {r["image"] for r in validation}:
        raise ValueError("E0 metrics do not cover exactly the validation set")
    selected = select_train(rows, args.count)
    if len(selected) != args.count:
        raise ValueError("Insufficient train samples")
    args.output.mkdir(parents=True, exist_ok=False)
    sheets = {scene: [] for scene in SCENES}
    records, opened = [], []
    for index, row in enumerate(selected):
        rgb, mask, original_size = load_pair(args.dataset_root, row, args.max_side)
        opened.append({"image": row["image"], "split": "train"})
        source_dir = args.output / "sources" / row["image_id"]
        source_dir.mkdir(parents=True)
        Image.fromarray(rgb).save(source_dir / "original.png")
        Image.fromarray(mask.astype(np.uint8) * 255).save(source_dir / "mask.png")
        for scene, levels in SCENES.items():
            cells = [tile(rgb, f"TRAIN {row['date']}\n{row['image_id']}" )]
            for level, params in zip(LEVELS, levels):
                seed = args.seed + index
                result = augment(rgb, scene, params, seed)
                variant_dir = args.output / "variants" / scene / level
                variant_dir.mkdir(parents=True, exist_ok=True)
                variant_path = variant_dir / f"{row['image_id']}.png"
                Image.fromarray(result).save(variant_path)
                records.append({
                    "source_image": row["image"], "source_mask": row["mask"], "split": "train",
                    "date": row["date"], "segment": row["capture_segment_id"],
                    "scene_hypothesis": scene, "level": level, "parameters": params, "seed": seed,
                    "original_size": original_size, "preview_size": [rgb.shape[1], rgb.shape[0]],
                    "preview_path": str(variant_path.relative_to(args.output)),
                    "preview_mask": str((source_dir / "mask.png").relative_to(args.output)),
                    "mask_policy": "shared nearest-resized mask; semantic validity unreviewed",
                    "training_approved": False, "diagnostics": diagnostics(result, mask),
                })
                cells.append(tile(result, f"{level}: {params}"))
            cells.append(tile(overlay(rgb, mask), "Original + GT overlay\nNot a prediction"))
            sheets[scene].append(cells)
    pages = []
    for scene, sheet_rows in sheets.items():
        pages.extend(save_pages(sheet_rows, args.output / "sheets", scene, f"{scene} | TRAIN PREVIEWS ONLY | original / weak / medium / strong / GT"))
    reference_rows, reference_records, candidate_stats = [], [], {}
    for label, field in PROXIES.items():
        candidates = [r for r in validation if r[field].lower() == "true"]
        candidate_stats[label] = {
            "unreviewed_count": len(candidates), "dates": len({r["date"] for r in candidates}),
            "low_iou_count_below_0_5": sum(float(metrics[r["image"]]["foreground_iou"]) < 0.5 for r in candidates),
        }
        chosen, segments = [], set()
        for row in sorted(candidates, key=lambda r: float(metrics[r["image"]]["foreground_iou"])):
            if row["capture_segment_id"] in segments:
                continue
            chosen.append(row)
            segments.add(row["capture_segment_id"])
            if len(chosen) == 4:
                break
        for row in chosen:
            rgb, mask, _ = load_pair(args.dataset_root, row, args.max_side)
            opened.append({"image": row["image"], "split": "validation"})
            m = metrics[row["image"]]
            reference_rows.append([
                tile(rgb, f"VAL proxy={label}, UNREVIEWED\n{row['image_id']}"),
                tile(overlay(rgb, mask), f"GT overlay | E0 IoU={float(m['foreground_iou']):.3f}\nP={float(m['foreground_precision']):.3f} R={float(m['foreground_recall']):.3f}"),
            ])
            reference_records.append({"image": row["image"], "split": "validation", "proxy": label,
                                      "scene_confirmed": False, "e0_foreground_iou": float(m["foreground_iou"])})
    pages.extend(save_pages(reference_rows, args.output / "references", "real-candidates", "UNALTERED VALIDATION REFERENCES | proxy is NOT a confirmed scene label", per_page=6))
    manifest = {
        "created_at": datetime.now(timezone.utc).isoformat(), "status": "preview_only",
        "training_approved": False, "source_project": str(args.dataset_root),
        "scene_index": str(args.scene_index), "split_dir": str(args.split_dir),
        "e0_metrics": str(args.eval_csv), "train_samples": len(selected),
        "train_dates": sorted({r["date"] for r in selected}),
        "train_foreground_ratios": [float(r["foreground_ratio"]) for r in selected],
        "unique_train_segments": len({r["capture_segment_id"] for r in selected}),
        "variant_count": len(records), "scenes": SCENES, "records": records,
        "validation_candidate_statistics_not_scene_truth": candidate_stats,
        "validation_references": reference_records, "pages": pages,
        "opened_image_files": opened, "test_image_files_opened": 0,
        "split_counts": dict(Counter(r["split"] for r in rows)),
        "limitations": [
            "All images are resized previews, not model-input crops or production training datasets.",
            "No new E0 inference; errors are from the saved August 28 validation evaluation.",
            "Photometric hypotheses are not physical calibration or confirmed real scene distributions.",
            "Highlight proxy has no water-region constraint; may affect land and hide true target evidence.",
            "Masks remain geometrically aligned, but semantic observability requires review.",
            "GT statistics are audit-only and must not become deployment or augmentation inputs.",
        ],
    }
    (args.output / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps({k: manifest[k] for k in ["status", "train_samples", "train_dates", "unique_train_segments", "variant_count", "split_counts", "validation_candidate_statistics_not_scene_truth", "test_image_files_opened"]}, indent=2))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--self-test", action="store_true")
    parser.add_argument("--dataset-root", type=Path)
    parser.add_argument("--scene-index", type=Path)
    parser.add_argument("--split-dir", type=Path)
    parser.add_argument("--eval-csv", type=Path)
    parser.add_argument("--output", type=Path)
    parser.add_argument("--count", type=int, default=20)
    parser.add_argument("--max-side", type=int, default=896)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()
    if args.self_test:
        self_test()
        return
    for key in ["dataset_root", "scene_index", "split_dir", "eval_csv", "output"]:
        if getattr(args, key) is None:
            parser.error(f"--{key.replace('_', '-')} is required")
    if args.count < 1 or args.max_side < 32:
        parser.error("--count must be positive; --max-side must be >=32")
    run(args)


if __name__ == "__main__":
    main()

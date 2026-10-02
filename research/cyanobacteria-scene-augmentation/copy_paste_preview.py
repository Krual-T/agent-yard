#!/usr/bin/env python3
"""Small train-only visual experiment reusing the project's Barrientos functions."""

from __future__ import annotations

import argparse
import importlib.util
import json
import random
import sys
from datetime import datetime, timezone
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

from prototype import read_csv, tile, validate_split


# Conservative water polygons visually reviewed on the existing 896px previews.
# These are placement ROIs, NOT ecological labels or an automatic water detector.
BACKGROUNDS = {
    "DJI_20250408140917_0091_V": {
        "condition": "open water / scattered reflection",
        "polygon": [[.08, .08], [.72, .08], [.72, .90], [.08, .90]],
    },
    "DJI_20250428134527_0001_V": {
        "condition": "water near infrastructure",
        "polygon": [[.06, .03], [.66, .03], [.66, .38], [.49, .40], [.06, .22]],
    },
    "DJI_20250902110629_0064_V": {
        "condition": "rippled water",
        "polygon": [[.08, .38], [.90, .38], [.90, .92], [.08, .92]],
    },
    "DJI_20250912110742_0099_V": {
        "condition": "water near bright reflection",
        "polygon": [[.47, .65], [.68, .65], [.68, .93], [.47, .93]],
    },
}
RECIPES = {
    "alpha_only": {"weight": .85, "feather": 0, "color_match_strength": 0.0},
    "light_feather": {"weight": .85, "feather": 2, "color_match_strength": 0.0},
    "existing_defaults": {"weight": .85, "feather": 9, "color_match_strength": .65},
}


def load_engine(path):
    spec = importlib.util.spec_from_file_location("barrientos_engine", path)
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


def save_rgb(path, rgb):
    Image.fromarray(rgb).save(path)


def draw_labels(rgb, original, added):
    result = rgb.copy().astype(np.float32)
    for mask, color in [(original > 0, [250, 165, 30]), (added > 0, [255, 40, 160])]:
        result[mask] = result[mask] * .55 + np.array(color) * .45
    return result.astype(np.uint8)


def sheet(path, rows, title, width=340, height=255):
    canvas = Image.new("RGB", (width * len(rows[0]), (height + 42) * len(rows) + 40), "#e8e8e8")
    ImageDraw.Draw(canvas).text((10, 12), title, fill="black")
    for i, row in enumerate(rows):
        for j, (rgb, label) in enumerate(row):
            canvas.paste(tile(rgb, label, width, height), (j * width, 40 + i * (height + 42)))
    canvas.save(path, quality=94)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--engine", type=Path, required=True)
    parser.add_argument("--previews", type=Path, required=True)
    parser.add_argument("--split-dir", type=Path, required=True)
    parser.add_argument("--scene-index", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()
    engine = load_engine(args.engine)
    rows = read_csv(args.scene_index)
    validate_split(rows, args.split_dir)
    train = {Path(name).stem for name in (args.split_dir / "train.txt").read_text().splitlines()}
    manifest = json.loads((args.previews / "manifest.json").read_text())
    source_names = sorted({Path(r["source_image"]).stem for r in manifest["records"]})
    assert set(source_names) <= train and set(BACKGROUNDS) <= train
    args.output.mkdir(parents=True, exist_ok=False)
    (args.output / "samples").mkdir()
    (args.output / "backgrounds").mkdir()
    (args.output / "sheets").mkdir()
    # Preserve the exact imported source with the ignored runtime artifacts.
    (args.output / "engine_snapshot.py").write_text(args.engine.read_text())

    pairs, pool = {}, []
    for stem in source_names:
        pair = engine.Pair(stem, args.previews / "sources" / stem / "original.png",
                           args.previews / "sources" / stem / "mask.png")
        rgb, mask = engine.read_rgb(pair.image), engine.read_binary_mask(pair.mask)
        assert rgb.shape[:2] == mask.shape
        pairs[stem] = pair
        for component in engine.find_components(pair, min_pixels=300):
            x, y, w, h, area = component
            # Reject clipped and very large components instead of shrinking a
            # large bloom into an implausibly small object to make it fit.
            if x <= 1 or y <= 1 or x + w >= mask.shape[1] - 1 or y + h >= mask.shape[0] - 1:
                continue
            if w <= .34 * mask.shape[1] and h <= .38 * mask.shape[0] and min(w, h) >= 8:
                pool.append((pair, component))
    if not pool:
        raise ValueError("No suitable intact source components")

    rng, records, overview_rows, roi_rows = random.Random(args.seed), [], [], []
    for bg_index, (stem, info) in enumerate(BACKGROUNDS.items()):
        pair = pairs[stem]
        bg, bg_mask = engine.read_rgb(pair.image), engine.read_binary_mask(pair.mask)
        h, w = bg_mask.shape
        valid = np.zeros((h, w), np.uint8)
        polygon = np.round(np.asarray(info["polygon"]) * [w - 1, h - 1]).astype(np.int32)
        cv2.fillPoly(valid, [polygon], 1)
        # Keep a gap to existing bloom labels; no pasting over existing targets.
        occupied = cv2.dilate(bg_mask, np.ones((7, 7), np.uint8))
        valid[occupied > 0] = 0
        folder = args.output / "backgrounds" / stem
        folder.mkdir()
        save_rgb(folder / "original.png", bg)
        save_rgb(folder / "original_mask.png", bg_mask * 255)
        save_rgb(folder / "water_roi.png", valid * 255)
        roi_overlay = bg.copy()
        roi_overlay[valid > 0] = (bg[valid > 0] * .7 + np.array([30, 170, 255]) * .3).astype(np.uint8)
        cv2.polylines(roi_overlay, [polygon], True, (30, 200, 255), 2)
        roi_rows.append([(bg, info["condition"]), (roi_overlay, "Blue = eligible placement ROI")])
        used_sources = set()
        for sample_index in range(3):
            candidates = list(pool)
            rng.shuffle(candidates)
            chosen = None
            for source_pair, component in candidates:
                if source_pair.stem == stem or source_pair.stem in used_sources:
                    continue
                patch, pm = engine.extract_component(source_pair, component)
                angle, scale, flip = rng.uniform(-20, 20), rng.uniform(.8, 1.2), rng.random() < .5
                patch, pm = engine.rotate_scale_patch(patch, pm, angle, scale, flip)
                if pm.sum() < 200:
                    continue
                position = engine.choose_position(rng, pm, bg_mask, valid, attempts=2000)
                if position is not None:
                    chosen = source_pair, component, patch, pm, angle, scale, flip, position
                    break
            if chosen is None:
                raise ValueError(f"Could not fill {stem} sample {sample_index}")
            source_pair, component, patch, pm, angle, scale, flip, (x, y) = chosen
            used_sources.add(source_pair.stem)
            added = np.zeros_like(bg_mask)
            added[y:y + pm.shape[0], x:x + pm.shape[1]] = pm
            assert np.all(valid[added > 0]) and not np.any(bg_mask[added > 0])
            sample_id = f"b{bg_index + 1}_s{sample_index + 1}"
            dest = args.output / "samples" / sample_id
            dest.mkdir()
            save_rgb(dest / "donor_patch.png", patch)
            save_rgb(dest / "donor_mask.png", pm * 255)
            save_rgb(dest / "added_mask.png", added * 255)
            results, diagnostics = {}, {}
            for name, recipe in RECIPES.items():
                result, mask = engine.composite(bg, bg_mask, patch, pm, x, y, **recipe)
                assert np.array_equal(mask, bg_mask | added)
                assert np.array_equal(result[added == 0], bg[added == 0])
                assert result.shape == bg.shape and result.dtype == np.uint8
                results[name] = result
                save_rgb(dest / f"{name}.png", result)
                delta = np.abs(result.astype(np.float32) - bg.astype(np.float32)).mean(axis=2)
                diagnostics[name] = {
                    "added_region_mean_absolute_rgb_change": float(delta[added > 0].mean()),
                    "added_region_fraction_rgb_change_below_3": float((delta[added > 0] < 3).mean()),
                }
            save_rgb(dest / "combined_mask.png", mask * 255)
            label_view = draw_labels(results["light_feather"], bg_mask, added)
            save_rgb(dest / "labels_overlay.png", label_view)
            # Shared crop lets the viewer compare exactly the same donor,
            # placement and geometry under the three blending recipes.
            x0, y0 = max(0, x - 32), max(0, y - 32)
            x1, y1 = min(w, x + pm.shape[1] + 32), min(h, y + pm.shape[0] + 32)
            crop = lambda a: a[y0:y1, x0:x1]
            detail_rows = [[(bg, "Original background"), (results["light_feather"], "Light feather composite"),
                            (label_view, "Pink = new / orange = original GT")],
                           [(crop(results[n]), label) for n, label in [
                               ("alpha_only", "A: alpha .85 / no color match"),
                               ("light_feather", "B: alpha .85 / feather 2"),
                               ("existing_defaults", "C: match .65 / feather 9")]]]
            sheet(dest / "comparison.jpg", detail_rows, f"{sample_id} | PREVIEW ONLY | {info['condition']}", 440, 330)
            overview_rows.append([(bg, f"{sample_id} | original"),
                                  (results["light_feather"], "Light feather composite"),
                                  (label_view, "Pink: added / orange: existing label")])
            records.append({
                "id": sample_id, "source_stem": source_pair.stem, "background_stem": stem,
                "source_split": "train", "background_split": "train", "visual_condition": info["condition"],
                "source_component_bbox_xywh_area": list(component), "rotation_deg": angle,
                "scale": scale, "horizontal_flip": flip, "placement_xy": [x, y],
                "patch_size_wh": [pm.shape[1], pm.shape[0]], "new_foreground_pixels": int(added.sum()),
                "recipes": RECIPES, "diagnostics_not_quality_scores": diagnostics,
                "comparison": f"samples/{sample_id}/comparison.jpg", "training_approved": False,
            })
    sheet(args.output / "sheets" / "water_rois.jpg", roi_rows, "TRAIN backgrounds | conservative visually reviewed water ROIs", 480, 360)
    for i in range(0, len(overview_rows), 3):
        sheet(args.output / "sheets" / f"overview-{i // 3 + 1:02d}.jpg", overview_rows[i:i + 3],
              "Real bloom patches + real water backgrounds | PREVIEW ONLY")
    sheet(args.output / "sheets" / "representatives.jpg", overview_rows[::3],
          "Four backgrounds | original / light-feather composite / combined label")
    output_manifest = {
        "created_at": datetime.now(timezone.utc).isoformat(), "status": "visual_preview_only",
        "training_approved": False, "seed": args.seed, "engine_path": str(args.engine),
        "input_previews": str(args.previews), "split_dir": str(args.split_dir),
        "preview_max_side": 896, "source_images_examined": len(source_names),
        "eligible_source_components": len(pool), "backgrounds": BACKGROUNDS,
        "geometry_pairs": len(records), "composites": len(records) * len(RECIPES),
        "checks": ["train/date isolation", "all new foreground inside explicit ROI",
                   "no overlap with original foreground", "combined mask equals union",
                   "no RGB changes outside added foreground"],
        "limitations": ["ROI reviewed by agent, not field truth", "not physical reflection synthesis",
                        "source labels inherited, ecological validity not re-annotated",
                        "pixel scale is not calibrated physical scale", "no training or inference"],
        "samples": records,
    }
    (args.output / "manifest.json").write_text(json.dumps(output_manifest, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps({k: output_manifest[k] for k in ["source_images_examined", "eligible_source_components", "geometry_pairs", "composites", "checks"]}, indent=2))


if __name__ == "__main__":
    main()

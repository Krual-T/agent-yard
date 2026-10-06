#!/usr/bin/env python3
"""Explain existing router decisions; optionally probe scene labels on cached features."""
import argparse
import csv
import json
import statistics
from collections import Counter
from pathlib import Path

EXPERTS = ("dark_shadow", "low_contrast", "glare_wave")
COUNTS = ("tn", "fp", "fn", "tp")


def metrics(rows, choices):
    c = {k: sum(r["performance"][m]["confusion"][k] for r, m in zip(rows, choices)) for k in COUNTS}
    fg = c["tp"] / (c["tp"] + c["fp"] + c["fn"])
    bg = c["tn"] / (c["tn"] + c["fp"] + c["fn"])
    return {"foreground_iou": fg, "background_iou": bg, "miou": (fg + bg) / 2, "confusion": c}


def quality(row, model):
    return row["performance"][model]["foreground_iou"]


def analyze(rows, predictions):
    selected = [predictions[r["image"]]["selected"] for r in rows]
    pooled = metrics(rows, ["pooled"] * len(rows))
    baseline_iou = pooled["foreground_iou"]
    target_max, target_margin = [], []
    for r in rows:
        q = [quality(r, m) for m in EXPERTS]
        total = sum(q)
        p = sorted([v / total for v in q] if total else [1 / 3] * 3)
        target_max.append(p[-1])
        target_margin.append(p[-1] - p[-2])
    result = {
        "views": len(rows), "sources": len({r["source_id"] for r in rows}),
        "three_experts_all_strictly_worse_than_pooled": sum(quality(r, "pooled") > max(quality(r, m) for m in EXPERTS) for r in rows),
        "target_max_mean": statistics.mean(target_max), "target_max_median": statistics.median(target_max),
        "target_max_below_point4": sum(p < .4 for p in target_max),
        "target_top2_margin_median": statistics.median(target_margin),
        "baseline": pooled, "policies": {}, "by_scene": {}, "date_winner_counts": {},
    }
    for date in sorted({r["date"] for r in rows}):
        result["date_winner_counts"][date] = dict(Counter(max(EXPERTS, key=lambda m: quality(r, m)) for r in rows if r["date"] == date))
    for label, choices in (("actual_router", selected), ("known_scene", [r["scene"] for r in rows])):
        diff = [quality(r, m) - quality(r, "pooled") for r, m in zip(rows, choices)]
        # Exact contribution to the sign of aggregate fgIoU change at fixed baseline IoU.
        gain = []
        for r, m in zip(rows, choices):
            a, b = (r["performance"][n]["confusion"] for n in (m, "pooled"))
            gain.append((a["tp"] - b["tp"]) - baseline_iou * sum(a[k] - b[k] for k in ("tp", "fp", "fn")))
        output = metrics(rows, choices)
        union = sum(output["confusion"][k] for k in ("tp", "fp", "fn"))
        assert abs(sum(gain) / union - (output["foreground_iou"] - baseline_iou)) < 1e-12
        result["policies"][label] = {
            **output, "wins_vs_pooled": sum(x > 1e-12 for x in diff),
            "losses_vs_pooled": sum(x < -1e-12 for x in diff),
            "mean_per_image_iou_delta": statistics.mean(diff),
            "loss_above_5pp_vs_pooled": sum(x < -.05 for x in diff),
            "positive_global_contribution_pixels": sum(max(0, x) for x in gain),
            "negative_global_contribution_pixels": sum(min(0, x) for x in gain),
        }
    for scene in EXPERTS:
        rs = [r for r in rows if r["scene"] == scene]
        choices = [predictions[r["image"]]["selected"] for r in rs]
        diff = [quality(r, m) - quality(r, scene) for r, m in zip(rs, choices)]
        result["by_scene"][scene] = {
            "selection_counts": dict(Counter(choices)), "views": len(rs),
            "departure_from_scene": sum(m != scene for m in choices),
            "improvements_vs_scene": sum(x > 1e-12 for x in diff), "worsening_vs_scene": sum(x < -1e-12 for x in diff),
            "same_scene": metrics(rs, [scene] * len(rs)), "actual_router": metrics(rs, choices),
        }
    return result


def scene_probe(args, rows):
    import numpy as np
    import torch
    from train_rgb_router import fit, seed_all
    torch.set_num_threads(4)
    seed_all(42)
    cache = torch.load(args.features, map_location="cpu", weights_only=True)
    if cache["images"] != [r["image"] for r in rows]:
        raise ValueError("Feature cache and matrix image order differ")
    x = cache["features"].float().to(args.device)
    target = torch.nn.functional.one_hot(torch.tensor([EXPERTS.index(r["scene"]) for r in rows]), 3).float().to(args.device)
    dates = sorted({r["date"] for r in rows})
    prediction = np.full(len(rows), -1, dtype=int)
    folds = []
    for f, outer in enumerate(dates):
        inner = dates[(f + 1) % len(dates)]
        train = [i for i, r in enumerate(rows) if r["date"] not in (outer, inner)]
        val = [i for i, r in enumerate(rows) if r["date"] == inner]
        held = [i for i, r in enumerate(rows) if r["date"] == outer]
        refit = [i for i, r in enumerate(rows) if r["date"] != outer]
        _, best, _ = fit(x, target, train, val, 50, 42, 7)
        model, _, _ = fit(x, target, refit, None, best, 42, 7)
        with torch.no_grad():
            prediction[held] = model(x[held]).argmax(1).cpu().numpy()
        folds.append({"outer_date": outer, "inner_date": inner, "epoch": best,
                      "scene_accuracy": float((prediction[held] == target[held].argmax(1).cpu().numpy()).mean())})
        print(f"scene probe {outer} epoch={best} accuracy={folds[-1]['scene_accuracy']:.3f}", flush=True)
    assert (prediction >= 0).all()
    choices = [EXPERTS[i] for i in prediction]
    return {"purpose": "diagnostic for scene separability; no deployment checkpoint or test use",
            "scope": "same frozen features, head, six outer dates and inner protocol; one-hot scene CE replaces quality KL",
            "scene_accuracy": float((prediction == target.argmax(1).cpu().numpy()).mean()),
            "routed_metrics": metrics(rows, choices), "folds": folds,
            "by_scene": {scene: metrics([r for r in rows if r["scene"] == scene],
                                        [m for r, m in zip(rows, choices) if r["scene"] == scene]) for scene in EXPERTS}}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--matrix", type=Path, required=True)
    p.add_argument("--predictions", type=Path, required=True)
    p.add_argument("--output", type=Path, required=True)
    p.add_argument("--features", type=Path)
    p.add_argument("--device", default="cuda")
    args = p.parse_args()
    rows = [json.loads(x) for x in args.matrix.read_text().splitlines()]
    with args.predictions.open() as stream:
        predictions = {r["image"]: r for r in csv.DictReader(stream)}
    if set(predictions) != {r["image"] for r in rows}:
        raise ValueError("Prediction and matrix coverage differ")
    result = analyze(rows, predictions)
    if args.features:
        result["scene_probe"] = scene_probe(args, rows)
    with args.output.open("x") as stream:
        json.dump(result, stream, ensure_ascii=False, indent=2, allow_nan=False)
        stream.write("\n")
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()

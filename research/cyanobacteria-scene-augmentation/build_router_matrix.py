#!/usr/bin/env python3
"""Build routing supervision from aligned frozen-expert evaluations."""
import argparse
import json
from collections import Counter
from itertools import combinations
from pathlib import Path

from analyze_epoch_complementarity import metrics
from summarize_experts import COUNTS, read_csv

EXPERTS = ("dark_shadow", "low_contrast", "glare_wave")
MODELS = (*EXPERTS, "pooled")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input-dir", type=Path, required=True)
    parser.add_argument("--output-dir", type=Path, required=True)
    parser.add_argument("--split", choices=("train", "validation", "test"), default="validation")
    parser.add_argument("--models", nargs="+", choices=MODELS, default=list(MODELS))
    parser.add_argument("--nested-input", action="store_true", help="Read MODEL/per_image_metrics.csv")
    parser.add_argument("--samples", type=Path, help="Dataset samples.jsonl; enforce exact split coverage")
    args = parser.parse_args()
    if not set(EXPERTS).issubset(args.models):
        raise ValueError("All three candidate experts are required")
    tables = {m: read_csv(args.input_dir / (f"{m}/per_image_metrics.csv" if args.nested_input else f"{m}.csv"),
                          ("image", "group", *COUNTS)) for m in args.models}
    names = sorted(tables[EXPERTS[0]])
    if any(set(t) != set(names) for t in tables.values()):
        raise ValueError("Model evaluations must cover identical image names")
    samples = None
    if args.samples:
        samples = {r["image"]: r for line in args.samples.read_text().splitlines()
                   if line.strip() for r in [json.loads(line)] if r["source_split"] == args.split}
        if set(samples) != set(names):
            raise ValueError("Evaluation coverage differs from requested dataset split")
    records = []
    for name in names:
        source, variant = Path(name).stem.rsplit("__", 1)
        scene, level = variant.rsplit("_", 1)
        if scene not in EXPERTS or level not in ("weak", "medium", "strong"):
            raise ValueError(f"Unexpected augmented image: {name}")
        dates = {t[name]["group"] for t in tables.values()}
        if len(dates) != 1:
            raise ValueError(f"Date groups disagree: {name}")
        if samples is not None:
            sample = samples[name]
            if (Path(sample["source_image"]).stem, sample["scene"], sample["level"], str(sample["source_date"])) != (source, scene, level, str(next(iter(dates)))):
                raise ValueError(f"Dataset provenance disagrees: {name}")
        performance = {}
        for model, table in tables.items():
            counts = {k: int(table[name][k]) for k in COUNTS}
            if min(counts.values()) < 0 or not sum(counts.values()):
                raise ValueError(f"Invalid confusion counts: {model}/{name}")
            scores = metrics(counts)
            performance[model] = {"confusion": counts, **{
                k: scores[k] for k in ("foreground_iou", "background_iou", "miou")}}
        truths = {(p["confusion"]["tp"] + p["confusion"]["fn"],
                   p["confusion"]["tn"] + p["confusion"]["fp"])
                  for p in performance.values()}
        if len(truths) != 1:
            raise ValueError(f"Ground-truth pixel counts disagree: {name}")
        q = {m: p["foreground_iou"] for m, p in performance.items()}
        ranking = sorted(EXPERTS, key=lambda m: q[m], reverse=True)
        best = q[ranking[0]]
        records.append({
            "image": name, "source_id": source, "date": next(iter(dates)),
            "split": args.split, "scene": scene, "level": level,
            "performance": performance, "winner": ranking[0],
            "top2_margin": best - q[ranking[1]],
            "same_scene_regret": best - q[scene],
            "regret": {m: best - q[m] for m in EXPERTS},
            **({"gain_over_pooled": {m: q[m] - q["pooled"] for m in EXPERTS}} if "pooled" in q else {}),
            "pairwise_gap": {f"{a}:{b}": q[a] - q[b] for a, b in combinations(EXPERTS, 2)},
        })
    summary = {
        "scope": f"{args.split} frozen-expert performance; pooled if present is reference only",
        "supervision_note": ("In-sample expert performance, not unseen-sample performance" if args.split == "train"
                             else "Held-out from expert gradient training; validation used for checkpoint selection"),
        "views": len(records), "source_images": len({r["source_id"] for r in records}),
        "date_groups": dict(sorted(Counter(r["date"] for r in records).items())),
        "expert_order": EXPERTS, "reference": "pooled" if "pooled" in tables else None,
        "winner_counts": dict(Counter(r["winner"] for r in records)),
        "top2_margin_below_1pp": sum(r["top2_margin"] < 0.01 for r in records),
        "top2_margin_below_5pp": sum(r["top2_margin"] < 0.05 for r in records),
        "same_scene_strictly_suboptimal": sum(r["same_scene_regret"] > 1e-12 for r in records),
        "same_scene_regret_above_5pp": sum(r["same_scene_regret"] > 0.05 for r in records),
        "tie_break": "dark_shadow, low_contrast, glare_wave; gaps preserve ties",
        "iou_convention": "count ratios; zero denominator maps to zero as in existing evaluation",
        "input_dir": str(args.input_dir),
    }
    args.output_dir.mkdir(parents=True, exist_ok=True)
    with (args.output_dir / "performance_matrix.jsonl").open("w", encoding="utf-8") as out:
        for record in records:
            out.write(json.dumps(record, ensure_ascii=False, allow_nan=False) + "\n")
    (args.output_dir / "summary.json").write_text(
        json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()

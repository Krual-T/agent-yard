#!/usr/bin/env python3
"""Attribute fixed-checkpoint errors and global-IoU gaps; no fitting or selection."""
import argparse
import csv
import json
from pathlib import Path

import numpy as np
from train_rgb_router import EXPERTS, global_oracle, summarize, write_json


def analyze(project, split, output):
    root = project / "experiments"
    rows = [json.loads(x) for x in (root / f"router-split-20261007/{split}-matrix/performance_matrix.jsonl").read_text().splitlines()]
    run = root / "router-diagnostic-full-20261007/low_lr"
    path = run / ("test-rgb/predictions.csv" if split == "test" else f"epochs/epoch-012/{split}.csv")
    with path.open() as f:
        saved = list(csv.DictReader(f))
    indexed = {r["image"]: r for r in saved}
    assert len(indexed) == len(saved) == len(rows)
    ordered = [indexed[r["image"]] for r in rows]
    selected = [r["selected"] for r in ordered]
    probability = np.array([[float(r[e if split == "test" else "prob_" + e]) for e in EXPERTS] for r in ordered])
    chosen = np.array([EXPERTS.index(e) for e in selected])
    assert np.array_equal(probability.argmax(1), chosen)
    q = np.array([[r["performance"][e]["foreground_iou"] for e in EXPERTS] for r in rows])
    counts = np.array([[[r["performance"][e]["confusion"][k] for k in ("tn", "fp", "fn", "tp")] for e in EXPERTS] for r in rows])
    ids = np.arange(len(rows))
    fg = counts[:, 0, 2] + counts[:, 0, 3]
    area = counts[:, 0].sum(1)
    cover = fg / area
    regret = q.max(1) - q[ids, chosen]
    per_image = [EXPERTS[i] for i in q.argmax(1)]
    # Foreground-IoU ties (especially empty GT) must not be arbitrarily penalized.
    # Maximize global IoU subject to choosing a per-image foreground-IoU maximizer.
    allowed = q >= q.max(1, keepdims=True) - 1e-12
    tied_best = list(per_image)
    for _ in range(100):
        tied_counts = summarize(rows, tied_best)["confusion"]
        n = tied_counts["tp"]
        d = n + tied_counts["fp"] + tied_counts["fn"]
        next_choices = [max([e for j,e in enumerate(EXPERTS) if allowed[i,j]],
                           key=lambda e: row["performance"][e]["confusion"]["tp"] * d
                           - row["performance"][e]["confusion"]["fp"] * n) for i,row in enumerate(rows)]
        nxt = summarize(rows, next_choices)["confusion"]
        residual = nxt["tp"] * d - (nxt["tp"] + nxt["fp"] + nxt["fn"]) * n
        assert residual >= 0
        tied_best = next_choices
        if residual == 0:
            break
    else:
        raise RuntimeError("Tie-constrained oracle did not converge")
    oracle = global_oracle(rows)
    oidx = np.array([EXPERTS.index(e) for e in oracle])
    actual = summarize(rows, selected)
    optimal = summarize(rows, oracle)
    ratio = optimal["foreground_iou"]
    union = counts[:, :, 1:].sum(2)
    utility = counts[:, :, 3] - ratio * union
    losses = utility.max(1) - utility[ids, chosen]
    denominator = int(union[ids, chosen].sum())
    contribution = losses / denominator * 100
    assert np.isclose(contribution.sum(), 100 * (ratio - actual["foreground_iou"]), atol=1e-10)
    assert losses.min() > -1e-6
    selected_qbest = regret <= 1e-12
    conflict = q[ids, oidx] < q.max(1) - 1e-12
    own = np.array([EXPERTS.index(r["scene"]) for r in rows])
    own_best = q[ids, own] >= q.max(1) - 1e-12
    confidence = probability.max(1)
    coverage = np.select([cover == 0, cover < .01, cover < .1, cover < .5], ["empty", "0-1%", "1-10%", "10-50%"], default="50-100%")

    def group(mask):
        ix = np.flatnonzero(mask)
        if not len(ix):
            return {"views": 0, "global_gap_contribution_pp": 0.}
        nonempty = ix[fg[ix] > 0]
        return {"views": len(ix), "mean_regret_pp": float(regret[ix].mean() * 100),
                "regret_over_5pp": int((regret[ix] > .05).sum()),
                "qbest_fraction": float(selected_qbest[ix].mean()),
                "route_matches_scene_fraction": float((chosen[ix] == own[ix]).mean()),
                "own_scene_best_nonempty_fraction": float(own_best[nonempty].mean()) if len(nonempty) else None,
                "global_target_conflict_views": int(conflict[ix].sum()),
                "global_gap_contribution_pp": float(contribution[ix].sum()),
                "actual": summarize([rows[i] for i in ix], [selected[i] for i in ix]),
                "global_oracle_same_policy": summarize([rows[i] for i in ix], [oracle[i] for i in ix])}

    summary = {"split": split, "actual": actual, "per_image_fg_oracle": summarize(rows, per_image),
               "per_image_fg_oracle_best_ties": summarize(rows, tied_best),
               "global_fg_oracle": optimal, "all": group(np.ones(len(rows), bool)),
               "decomposition": {"selected_is_per_image_optimal": group(selected_qbest),
                                 "selected_is_per_image_suboptimal": group(~selected_qbest)},
               "confident_severe_errors": group((confidence >= .9) & (regret > .05)),
               "confident_views": int((confidence >= .9).sum()),
               "all_experts_below_30pct_nonempty": group((q.max(1) < .3) & (fg > 0)),
               "global_vs_per_image_policy_disagreements": int((oidx != q.argmax(1)).sum()),
               "strict_global_vs_per_image_conflicts": int(conflict.sum())}
    for field in ("scene", "date", "level"):
        summary["by_" + field] = {v: group(np.array([r[field] == v for r in rows])) for v in sorted({r[field] for r in rows})}
    summary["by_foreground_coverage"] = {v: group(coverage == v) for v in ("empty", "0-1%", "1-10%", "10-50%", "50-100%")}
    summary["source_concentration"] = []
    by_source = {}
    for i, r in enumerate(rows):
        by_source.setdefault(r["source_id"], []).append(i)
    ranked = sorted(by_source, key=lambda s: -sum(contribution[by_source[s]]))
    for n in (1, 5, 10, 20):
        ix = [i for source in ranked[:n] for i in by_source[source]]
        summary["source_concentration"].append({"top_sources": n, "gap_contribution_pp": float(contribution[ix].sum())})
    details = []
    for i, row in enumerate(rows):
        details.append({**row, "selected": selected[i], "probabilities": dict(zip(EXPERTS, map(float, probability[i]))),
                        "global_choice": oracle[i], "per_image_choice": per_image[i], "regret_pp": float(regret[i] * 100),
                        "global_gap_contribution_pp": float(contribution[i]), "foreground_fraction": float(cover[i]),
                        "per_image_best": bool(selected_qbest[i]), "strict_target_conflict": bool(conflict[i])})
    fields = ["image", "source_id", "date", "scene", "level", "selected", "global_choice", "per_image_choice",
              "regret_pp", "global_gap_contribution_pp", "foreground_fraction", "per_image_best", "strict_target_conflict"]
    with (output / f"{split}-errors.csv").open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        w.writerows({k:r[k] for k in fields} for r in details)
    return summary, details


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--project", required=True, type=Path)
    p.add_argument("--output", required=True, type=Path)
    args = p.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    summaries, details = {}, {}
    for split in ("train", "validation", "test"):
        summaries[split], details[split] = analyze(args.project, split, args.output)
    # A train-only coefficient tests the target definition, not learned routing.
    ratio = summaries["train"]["actual"]["foreground_iou"]
    utility_probe = {}
    for split, rows in details.items():
        choices = [max(EXPERTS, key=lambda e: r["performance"][e]["confusion"]["tp"]
                       - ratio * r["performance"][e]["confusion"]["fp"]) for r in rows]
        utility_probe[split] = summarize(rows, choices)
    report = {"scope": "Fixed low_lr validation-selected checkpoint; descriptive train/validation/test error analysis, no fitting. All images augmented. Train experts are evaluated in-sample.",
              "global_gap_attribution": "At oracle ratio R, per-image residual max(TP-R*union)-(TP_selected-R*union_selected), divided by actual total union; contributions sum exactly to global fgIoU gap. Not independent per-group achievable gains.",
              "splits": summaries,
              "train_fixed_utility_oracle": {"formula": "TP - lambda * FP", "lambda": ratio,
                  "scope": "Uses ground truth to choose experts, NOT a trained router. Coefficient from train only, no fitting on validation/test.",
                  "splits": utility_probe}}
    cases, seen = [], set()
    def pick(split, purpose, predicate, key):
        choices = [r for r in details[split] if predicate(r) and r["source_id"] not in seen]
        if choices:
            row = max(choices, key=key)
            seen.add(row["source_id"])
            cases.append({**row, "purpose": purpose})
    pick("test", "Global target conflict", lambda r:r["per_image_best"] and r["strict_target_conflict"], lambda r:r["global_gap_contribution_pp"])
    pick("test", "Low contrast routing miss", lambda r:r["scene"] == "low_contrast" and r["regret_pp"] > 5, lambda r:r["global_gap_contribution_pp"])
    pick("test", "Dark routing miss", lambda r:r["scene"] == "dark_shadow" and r["regret_pp"] > 5, lambda r:r["global_gap_contribution_pp"])
    pick("test", "All experts struggle", lambda r:r["foreground_fraction"] > .1 and max(r["performance"][e]["foreground_iou"] for e in EXPERTS) < .3, lambda r:r["foreground_fraction"])
    pick("validation", "Validation low contrast miss", lambda r:r["scene"] == "low_contrast" and r["regret_pp"] > 5, lambda r:r["global_gap_contribution_pp"])
    pick("validation", "Low contrast correct control", lambda r:r["scene"] == "low_contrast" and r["per_image_best"] and r["foreground_fraction"] > .1, lambda r:r["performance"][r["selected"]]["foreground_iou"])
    write_json(args.output / "analysis.json", report)
    write_json(args.output / "cases.json", cases)
    for s,v in summaries.items():
        print(json.dumps({"split":s,"actual_fg":v["actual"]["foreground_iou"],"per_image_oracle_fg":v["per_image_fg_oracle"]["foreground_iou"],"global_oracle_fg":v["global_fg_oracle"]["foreground_iou"],"coverage":{k:x["global_gap_contribution_pp"] for k,x in v["by_foreground_coverage"].items()},"qbest_gap":v["decomposition"]["selected_is_per_image_optimal"]["global_gap_contribution_pp"]}), flush=True)


if __name__ == "__main__":
    main()
